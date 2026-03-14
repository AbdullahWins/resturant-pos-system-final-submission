import { env } from "../config/env";
import { getRedisClient } from "../config/redis";
import { L1Cache } from "./l1-cache";

type CacheOptions = {
  ttlSec?: number;
  l1TtlSec?: number;
  skipL1?: boolean;
  skipL2?: boolean;
};

class MultiLayerCacheService {
  private readonly l1 = new L1Cache(env.CACHE_L1_MAX_ITEMS);
  private readonly inflight = new Map<string, Promise<unknown>>();
  private redisSuspendedUntil = 0;

  async getOrSet<T>(
    key: string,
    loader: () => Promise<T>,
    options: CacheOptions = {},
  ): Promise<T> {
    if (!options.skipL1) {
      const cached = this.l1.get<T>(key);
      if (cached !== null) return cached;
    }

    const existingRequest = this.inflight.get(key) as Promise<T> | undefined;
    if (existingRequest) return existingRequest;

    const request = this.loadAndPopulate<T>(key, loader, options)
      .finally(() => {
        this.inflight.delete(key);
      });

    this.inflight.set(key, request);
    return request;
  }

  async invalidateKey(key: string): Promise<void> {
    this.l1.delete(key);
    await this.safeRedisDelete([key]);
  }

  async invalidateByPrefixes(prefixes: string[]): Promise<void> {
    if (prefixes.length === 0) return;

    this.l1.deleteByPrefixes(prefixes);
    await this.safeRedisDeleteByPrefixes(prefixes);
  }

  private async loadAndPopulate<T>(
    key: string,
    loader: () => Promise<T>,
    options: CacheOptions,
  ): Promise<T> {
    if (!options.skipL2) {
      const fromRedis = await this.safeRedisGet(key);
      if (fromRedis !== null) {
        try {
          const parsed = JSON.parse(fromRedis) as T;
          this.setL1IfEnabled(key, parsed, options);
          return parsed;
        } catch (error) {
          console.warn(`Failed to parse cache payload for key ${key}. Purging key.`, error);
          await this.safeRedisDelete([key]);
        }
      }
    }

    const fresh = await loader();

    if (fresh === undefined) {
      return fresh;
    }

    this.setL1IfEnabled(key, fresh, options);

    if (!options.skipL2) {
      const serialized = JSON.stringify(fresh);
      const ttlSec = this.resolveRedisTtl(options.ttlSec);
      await this.safeRedisSet(key, serialized, ttlSec);
    }

    return fresh;
  }

  private setL1IfEnabled<T>(key: string, value: T, options: CacheOptions): void {
    if (options.skipL1) return;

    const ttlSec = options.l1TtlSec ?? Math.min(this.resolveRedisTtl(options.ttlSec), env.CACHE_L1_TTL_SEC);
    this.l1.set(key, value, ttlSec);
  }

  private resolveRedisTtl(baseTtlSec?: number): number {
    const ttlSec = baseTtlSec ?? env.CACHE_DEFAULT_TTL_SEC;
    const jitterRange = Math.max(0, Math.min(env.CACHE_TTL_JITTER_RATIO, 0.9));
    const jitterMultiplier = 1 - Math.random() * jitterRange;
    return Math.max(1, Math.round(ttlSec * jitterMultiplier));
  }

  private async safeRedisGet(key: string): Promise<string | null> {
    if (!this.canUseRedis()) return null;

    try {
      const client = await getRedisClient();
      if (!client) return null;
      return await client.get(this.prefixedRedisKey(key));
    } catch (error) {
      this.handleRedisError("read", key, error);
      return null;
    }
  }

  private async safeRedisSet(key: string, value: string, ttlSec: number): Promise<void> {
    if (!this.canUseRedis()) return;

    try {
      const client = await getRedisClient();
      if (!client) return;
      await client.set(this.prefixedRedisKey(key), value, { EX: ttlSec });
    } catch (error) {
      this.handleRedisError("write", key, error);
    }
  }

  private async safeRedisDelete(keys: string[]): Promise<void> {
    if (keys.length === 0 || !this.canUseRedis()) return;

    try {
      const client = await getRedisClient();
      if (!client) return;
      await client.del(keys.map((key) => this.prefixedRedisKey(key)));
    } catch (error) {
      this.handleRedisError("delete", keys.join(","), error);
    }
  }

  private async safeRedisDeleteByPrefixes(prefixes: string[]): Promise<void> {
    if (prefixes.length === 0 || !this.canUseRedis()) return;

    try {
      const client = await getRedisClient();
      if (!client) return;

      for (const prefix of prefixes) {
        const pattern = `${this.prefixedRedisKey(prefix)}*`;
        let cursor = "0";

        do {
          const result = await client.scan(cursor, {
            MATCH: pattern,
            COUNT: env.CACHE_INVALIDATION_SCAN_COUNT,
          });

          cursor = result.cursor;
          if (result.keys.length > 0) {
            await client.del(result.keys);
          }
        } while (cursor !== "0");
      }
    } catch (error) {
      this.handleRedisError("prefix-delete", prefixes.join(","), error);
    }
  }

  private prefixedRedisKey(key: string): string {
    return `${env.REDIS_KEY_PREFIX}${key}`;
  }

  private canUseRedis(): boolean {
    return env.REDIS_ENABLED && Date.now() >= this.redisSuspendedUntil;
  }

  private handleRedisError(operation: string, key: string, error: unknown): void {
    this.redisSuspendedUntil = Date.now() + env.REDIS_FAILURE_BACKOFF_MS;
    console.error(`Redis cache ${operation} failed for key/prefix ${key}:`, error);
  }
}

export const cacheService = new MultiLayerCacheService();
