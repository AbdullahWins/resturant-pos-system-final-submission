import { AppError } from '../../middleware/error.middleware';
import * as repo from './inventory.repository';
import { Inventory } from '../../types';
import { cacheKeys } from "../../cache/cache-keys";
import { cacheService } from "../../cache/cache.service";

export async function getInventory(
  outletId: string,
): Promise<(Inventory & { menu_item_name: string; category: string })[]> {
  return cacheService.getOrSet(
    cacheKeys.inventoryByOutlet(outletId),
    () => repo.getOutletInventory(outletId),
    { ttlSec: 60, l1TtlSec: 15 },
  );
}

export async function setStock(
  outletId: string,
  menuItemId: string,
  quantity: number,
): Promise<Inventory> {
  if (quantity < 0) throw new AppError(400, "Quantity cannot be negative");

  const updated = await repo.upsertInventory(outletId, menuItemId, quantity);
  await Promise.all([
    cacheService.invalidateKey(cacheKeys.inventoryByOutlet(outletId)),
    cacheService.invalidateKey(cacheKeys.outletMenu(outletId)),
  ]);

  return updated;
}
