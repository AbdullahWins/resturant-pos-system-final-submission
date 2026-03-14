import { AppError } from '../../middleware/error.middleware';
import { prisma } from "../../config/database";
import * as repo from "./sales.repository";
import { Sale, SaleItem } from "../../types";
import { toNumber } from "../../utils/prisma";
import { cacheKeys, cachePrefixes } from "../../cache/cache-keys";
import { cacheService } from "../../cache/cache.service";

interface CreateSaleItem {
  menu_item_id: string;
  quantity: number;
}

export async function createSale(
  outletId: string,
  items: CreateSaleItem[],
): Promise<Sale & { items: SaleItem[] }> {
  if (!items.length)
    throw new AppError(400, "Sale must have at least one item");

  // Fetch effective prices from outlet menu (price_override or base_price)
  const menuItemIds = items.map((i) => i.menu_item_id);
  const prices = await prisma.outletMenuItem.findMany({
    where: {
      outlet_id: outletId,
      menu_item_id: { in: menuItemIds },
    },
    include: {
      menu_item: {
        select: {
          base_price: true,
        },
      },
    },
  });

  const priceMap = new Map(
    prices.map((entry) => [
      entry.menu_item_id,
      {
        effective_price: toNumber(
          entry.price_override ?? entry.menu_item.base_price,
        ),
        is_available: entry.is_available,
      },
    ]),
  );

  // Validate all items exist and are available
  for (const item of items) {
    const entry = priceMap.get(item.menu_item_id);
    if (!entry)
      throw new AppError(
        400,
        `Menu item ${item.menu_item_id} not assigned to this outlet`,
      );
    if (!entry.is_available)
      throw new AppError(
        400,
        `Menu item ${item.menu_item_id} is not available`,
      );
    if (item.quantity < 1)
      throw new AppError(400, "Quantity must be at least 1");
  }

  const itemsWithPrice = items.map((i) => ({
    menu_item_id: i.menu_item_id,
    quantity: i.quantity,
    unit_price: priceMap.get(i.menu_item_id)!.effective_price,
  }));

  try {
    const sale = await repo.createSaleWithItems(outletId, itemsWithPrice);
    await Promise.all([
      cacheService.invalidateKey(cacheKeys.salesByOutlet(outletId)),
      cacheService.invalidateKey(cacheKeys.inventoryByOutlet(outletId)),
      cacheService.invalidateKey(cacheKeys.outletMenu(outletId)),
      cacheService.invalidateByPrefixes([cachePrefixes.reports]),
    ]);

    return sale;
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "";
    if (msg.includes("Insufficient stock")) {
      throw new AppError(409, msg);
    }
    throw err;
  }
}

export async function listSales(
  outletId: string,
): Promise<(Sale & { items: (SaleItem & { menu_item_name: string })[] })[]> {
  return cacheService.getOrSet(
    cacheKeys.salesByOutlet(outletId),
    () => repo.getSalesByOutlet(outletId),
    { ttlSec: 60, l1TtlSec: 15 },
  );
}
