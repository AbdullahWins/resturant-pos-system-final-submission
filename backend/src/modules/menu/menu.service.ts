import { AppError } from '../../middleware/error.middleware';
import * as repo from './menu.repository';
import { MenuItem, OutletMenuItem } from '../../types';
import { cacheKeys, cachePrefixes } from "../../cache/cache-keys";
import { cacheService } from "../../cache/cache.service";

async function invalidateMenuCaches(outletId?: string): Promise<void> {
  const prefixes = [cachePrefixes.menu, cachePrefixes.reports];

  if (outletId) {
    prefixes.push(`${cachePrefixes.outletMenu}${outletId}`);
  } else {
    prefixes.push(cachePrefixes.outletMenu);
  }

  await cacheService.invalidateByPrefixes(prefixes);
}

export async function listMenuItems(): Promise<MenuItem[]> {
  return cacheService.getOrSet(
    cacheKeys.menuAll(),
    () => repo.getAllMenuItems(),
    { ttlSec: 300, l1TtlSec: 45 },
  );
}

export async function getMenuItem(id: string): Promise<MenuItem> {
  const item = await cacheService.getOrSet(
    cacheKeys.menuById(id),
    () => repo.getMenuItemById(id),
    { ttlSec: 300, l1TtlSec: 45 },
  );
  if (!item) throw new AppError(404, "Menu item not found");
  return item;
}

export async function createMenuItem(data: {
  name: string;
  description?: string | null;
  base_price: number;
  category: string;
}): Promise<MenuItem> {
  const created = await repo.createMenuItem({
    ...data,
    description: data.description ?? null,
  });
  await invalidateMenuCaches();
  return created;
}

export async function updateMenuItem(
  id: string,
  data: Partial<{
    name: string;
    description: string | null;
    base_price: number;
    category: string;
    is_active: boolean;
  }>,
): Promise<MenuItem> {
  const item = await repo.updateMenuItem(id, data);
  if (!item) throw new AppError(404, "Menu item not found");

  await invalidateMenuCaches();
  return item;
}

export async function removeMenuItem(id: string): Promise<void> {
  const deleted = await repo.deleteMenuItem(id);
  if (!deleted) throw new AppError(404, "Menu item not found");

  await invalidateMenuCaches();
}

export async function getOutletMenu(
  outletId: string,
): Promise<
  (OutletMenuItem & MenuItem & { effective_price: number; stock: number })[]
> {
  return cacheService.getOrSet(
    cacheKeys.outletMenu(outletId),
    () => repo.getOutletMenuItems(outletId),
    { ttlSec: 90, l1TtlSec: 20 },
  );
}

export async function assignToOutlet(data: {
  outlet_id: string;
  menu_item_id: string;
  price_override?: number | null;
}): Promise<OutletMenuItem> {
  const assigned = await repo.assignMenuItemToOutlet({
    ...data,
    price_override: data.price_override ?? null,
  });

  await invalidateMenuCaches(data.outlet_id);
  return assigned;
}

export async function updateOutletMenuEntry(
  outletId: string,
  menuItemId: string,
  data: Partial<{ price_override: number | null; is_available: boolean }>,
): Promise<OutletMenuItem> {
  const entry = await repo.updateOutletMenuItem(outletId, menuItemId, data);
  if (!entry) throw new AppError(404, "Outlet menu item not found");

  await invalidateMenuCaches(outletId);
  return entry;
}

export async function removeFromOutlet(
  outletId: string,
  menuItemId: string,
): Promise<void> {
  const deleted = await repo.removeOutletMenuItem(outletId, menuItemId);
  if (!deleted) throw new AppError(404, "Outlet menu item not found");

  await invalidateMenuCaches(outletId);
}
