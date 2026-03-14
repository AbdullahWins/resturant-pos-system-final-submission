import { AppError } from '../../middleware/error.middleware';
import * as repo from './outlets.repository';
import { Outlet } from '../../types';
import { cacheKeys, cachePrefixes } from "../../cache/cache-keys";
import { cacheService } from "../../cache/cache.service";

async function invalidateOutletCaches(): Promise<void> {
  await cacheService.invalidateByPrefixes([
    cachePrefixes.outlets,
    cachePrefixes.reports,
  ]);
}

export async function listOutlets(): Promise<Outlet[]> {
  return cacheService.getOrSet(
    cacheKeys.outletsAll(),
    () => repo.getAllOutlets(),
    { ttlSec: 300, l1TtlSec: 45 },
  );
}

export async function getOutlet(id: string): Promise<Outlet> {
  const outlet = await cacheService.getOrSet(
    cacheKeys.outletById(id),
    () => repo.getOutletById(id),
    { ttlSec: 300, l1TtlSec: 45 },
  );
  if (!outlet) throw new AppError(404, "Outlet not found");
  return outlet;
}

export async function createOutlet(data: {
  name: string;
  address: string;
  code: string;
}): Promise<Outlet> {
  const created = await repo.createOutlet(data);
  await invalidateOutletCaches();
  return created;
}

export async function updateOutlet(
  id: string,
  data: Partial<{
    name: string;
    address: string;
    code: string;
    is_active: boolean;
  }>,
): Promise<Outlet> {
  const outlet = await repo.updateOutlet(id, data);
  if (!outlet) throw new AppError(404, "Outlet not found");

  await invalidateOutletCaches();
  return outlet;
}

export async function removeOutlet(id: string): Promise<void> {
  const deleted = await repo.deleteOutlet(id);
  if (!deleted) throw new AppError(404, "Outlet not found");

  await invalidateOutletCaches();
}
