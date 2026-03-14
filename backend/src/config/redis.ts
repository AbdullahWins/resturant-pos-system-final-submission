import { createClient } from "redis";
import { env } from "./env";

type RedisClient = ReturnType<typeof createClient>;

let redisClient: RedisClient | null = null;
let connectPromise: Promise<RedisClient | null> | null = null;

function buildRedisClient(): RedisClient {
  const client = createClient({
    url: env.REDIS_URL,
    socket: {
      connectTimeout: env.REDIS_CONNECT_TIMEOUT_MS,
      reconnectStrategy(retries): number {
        return Math.min(100 + retries * 100, 2_000);
      },
    },
  });

  client.on("error", (error) => {
    console.error("Redis client error:", error);
  });

  client.on("reconnecting", () => {
    console.warn("Redis reconnecting...");
  });

  return client;
}

export async function getRedisClient(): Promise<RedisClient | null> {
  if (!env.REDIS_ENABLED) return null;

  if (redisClient?.isOpen) return redisClient;
  if (connectPromise) return connectPromise;

  if (!redisClient) {
    redisClient = buildRedisClient();
  }

  connectPromise = (async () => {
    try {
      await redisClient!.connect();
      console.log(`Redis cache connected at ${env.REDIS_URL}`);
      return redisClient;
    } catch (error) {
      console.error("Redis cache connection failed. Continuing without Redis cache.", error);
      try {
        redisClient?.disconnect();
      } catch {
        // Ignore disconnect errors while handling initial connection failure.
      }
      redisClient = null;
      return null;
    } finally {
      connectPromise = null;
    }
  })();

  return connectPromise;
}

export async function initializeRedisConnection(): Promise<void> {
  await getRedisClient();
}

export async function closeRedisClient(): Promise<void> {
  if (!redisClient) return;

  try {
    if (redisClient.isOpen) {
      await redisClient.quit();
    } else {
      redisClient.disconnect();
    }
  } catch (error) {
    console.error("Failed to close Redis client cleanly:", error);
  } finally {
    redisClient = null;
  }
}
