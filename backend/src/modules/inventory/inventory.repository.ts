import { prisma } from "../../config/database";
import { Inventory } from "../../types";

export async function getOutletInventory(
  outletId: string,
): Promise<(Inventory & { menu_item_name: string; category: string })[]> {
  const [assignedItems, inventoryItems] = await Promise.all([
    prisma.outletMenuItem.findMany({
      where: { outlet_id: outletId },
      include: {
        menu_item: {
          select: {
            name: true,
            category: true,
          },
        },
      },
      orderBy: [
        { menu_item: { category: "asc" } },
        { menu_item: { name: "asc" } },
      ],
    }),
    prisma.inventory.findMany({
      where: { outlet_id: outletId },
      select: {
        menu_item_id: true,
        quantity: true,
        updated_at: true,
      },
    }),
  ]);

  const inventoryByItem = new Map(
    inventoryItems.map((item) => [item.menu_item_id, item]),
  );

  return assignedItems.map((item) => {
    const inventory = inventoryByItem.get(item.menu_item_id);
    return {
      outlet_id: item.outlet_id,
      menu_item_id: item.menu_item_id,
      quantity: inventory?.quantity ?? 0,
      updated_at: inventory?.updated_at ?? new Date(),
      menu_item_name: item.menu_item.name,
      category: item.menu_item.category,
    };
  });
}

export async function getInventoryItem(
  outletId: string,
  menuItemId: string,
): Promise<Inventory | null> {
  return prisma.inventory.findUnique({
    where: {
      outlet_id_menu_item_id: {
        outlet_id: outletId,
        menu_item_id: menuItemId,
      },
    },
  });
}

export async function upsertInventory(
  outletId: string,
  menuItemId: string,
  quantity: number,
): Promise<Inventory> {
  return prisma.inventory.upsert({
    where: {
      outlet_id_menu_item_id: {
        outlet_id: outletId,
        menu_item_id: menuItemId,
      },
    },
    update: {
      quantity,
    },
    create: {
      outlet_id: outletId,
      menu_item_id: menuItemId,
      quantity,
    },
  });
}
