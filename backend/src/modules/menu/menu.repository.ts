import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { MenuItem, OutletMenuItem } from "../../types";
import { isPrismaRecordNotFound, toNumber } from "../../utils/prisma";

type OutletMenuWithPricing = OutletMenuItem &
  MenuItem & { effective_price: number; stock: number };

function mapMenuItem(item: {
  id: string;
  name: string;
  description: string | null;
  base_price: Prisma.Decimal;
  category: string;
  is_active: boolean;
  created_at: Date;
}): MenuItem {
  return {
    ...item,
    base_price: toNumber(item.base_price),
  };
}

function mapOutletMenuItem(item: {
  outlet_id: string;
  menu_item_id: string;
  price_override: Prisma.Decimal | null;
  is_available: boolean;
  created_at: Date;
}): OutletMenuItem {
  return {
    ...item,
    price_override:
      item.price_override === null ? null : toNumber(item.price_override),
  };
}

export async function getAllMenuItems(): Promise<MenuItem[]> {
  const rows = await prisma.menuItem.findMany({
    orderBy: [{ category: "asc" }, { name: "asc" }],
  });
  return rows.map(mapMenuItem);
}

export async function getMenuItemById(id: string): Promise<MenuItem | null> {
  const row = await prisma.menuItem.findUnique({ where: { id } });
  return row ? mapMenuItem(row) : null;
}

export async function createMenuItem(data: {
  name: string;
  description: string | null;
  base_price: number;
  category: string;
}): Promise<MenuItem> {
  const row = await prisma.menuItem.create({
    data,
  });
  return mapMenuItem(row);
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
): Promise<MenuItem | null> {
  const updateData: Prisma.MenuItemUpdateInput = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.description !== undefined) updateData.description = data.description;
  if (data.base_price !== undefined) updateData.base_price = data.base_price;
  if (data.category !== undefined) updateData.category = data.category;
  if (data.is_active !== undefined) updateData.is_active = data.is_active;

  if (Object.keys(updateData).length === 0) return null;

  try {
    const row = await prisma.menuItem.update({
      where: { id },
      data: updateData,
    });
    return mapMenuItem(row);
  } catch (error) {
    if (isPrismaRecordNotFound(error)) return null;
    throw error;
  }
}

export async function deleteMenuItem(id: string): Promise<boolean> {
  const { count } = await prisma.menuItem.deleteMany({ where: { id } });
  return count > 0;
}

// Outlet menu assignment
export async function getOutletMenuItems(
  outletId: string,
): Promise<OutletMenuWithPricing[]> {
  const [rows, inventoryRows] = await Promise.all([
    prisma.outletMenuItem.findMany({
      where: { outlet_id: outletId },
      include: {
        menu_item: true,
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
      },
    }),
  ]);

  const stockByItemId = new Map(
    inventoryRows.map((entry) => [entry.menu_item_id, entry.quantity]),
  );

  return rows.map((row) => {
    const priceOverride =
      row.price_override === null ? null : toNumber(row.price_override);
    const basePrice = toNumber(row.menu_item.base_price);

    return {
      ...mapMenuItem(row.menu_item),
      ...mapOutletMenuItem(row),
      effective_price: priceOverride ?? basePrice,
      stock: stockByItemId.get(row.menu_item_id) ?? 0,
    };
  });
}

export async function assignMenuItemToOutlet(data: {
  outlet_id: string;
  menu_item_id: string;
  price_override: number | null;
}): Promise<OutletMenuItem> {
  const row = await prisma.outletMenuItem.upsert({
    where: {
      outlet_id_menu_item_id: {
        outlet_id: data.outlet_id,
        menu_item_id: data.menu_item_id,
      },
    },
    update: {
      price_override: data.price_override,
      is_available: true,
    },
    create: {
      outlet_id: data.outlet_id,
      menu_item_id: data.menu_item_id,
      price_override: data.price_override,
    },
  });

  return mapOutletMenuItem(row);
}

export async function updateOutletMenuItem(
  outletId: string,
  menuItemId: string,
  data: Partial<{ price_override: number | null; is_available: boolean }>,
): Promise<OutletMenuItem | null> {
  const updateData: Prisma.OutletMenuItemUpdateInput = {};
  if (data.price_override !== undefined)
    updateData.price_override = data.price_override;
  if (data.is_available !== undefined)
    updateData.is_available = data.is_available;

  if (Object.keys(updateData).length === 0) return null;

  try {
    const row = await prisma.outletMenuItem.update({
      where: {
        outlet_id_menu_item_id: {
          outlet_id: outletId,
          menu_item_id: menuItemId,
        },
      },
      data: updateData,
    });
    return mapOutletMenuItem(row);
  } catch (error) {
    if (isPrismaRecordNotFound(error)) return null;
    throw error;
  }
}

export async function removeOutletMenuItem(
  outletId: string,
  menuItemId: string,
): Promise<boolean> {
  const { count } = await prisma.outletMenuItem.deleteMany({
    where: {
      outlet_id: outletId,
      menu_item_id: menuItemId,
    },
  });
  return count > 0;
}
