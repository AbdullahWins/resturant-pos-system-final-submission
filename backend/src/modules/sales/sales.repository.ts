import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { Sale, SaleItem } from "../../types";
import { toNumber } from "../../utils/prisma";

type TransactionClient = Prisma.TransactionClient;

function mapSale(sale: {
  id: string;
  outlet_id: string;
  receipt_number: string;
  total_amount: Prisma.Decimal;
  created_at: Date;
}): Sale {
  return {
    ...sale,
    total_amount: toNumber(sale.total_amount),
  };
}

function mapSaleItem(item: {
  id: string;
  sale_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: Prisma.Decimal;
  subtotal: Prisma.Decimal;
}): SaleItem {
  return {
    ...item,
    unit_price: toNumber(item.unit_price),
    subtotal: toNumber(item.subtotal),
  };
}

export async function getNextReceiptNumber(
  client: TransactionClient,
  outletId: string,
): Promise<string> {
  await client.receiptCounter.upsert({
    where: { outlet_id: outletId },
    update: {},
    create: {
      outlet_id: outletId,
      last_number: 0,
    },
  });

  const row = await client.receiptCounter.update({
    where: { outlet_id: outletId },
    data: {
      last_number: {
        increment: 1,
      },
    },
    select: {
      last_number: true,
    },
  });

  const num = row.last_number;
  // Format: <OUTLET_CODE_PREFIX>-<ZERO_PADDED_NUMBER>  e.g. RCP-000042
  return `RCP-${String(num).padStart(6, "0")}`;
}

export async function deductInventory(
  client: TransactionClient,
  outletId: string,
  menuItemId: string,
  qty: number,
): Promise<void> {
  const result = await client.inventory.updateMany({
    where: {
      outlet_id: outletId,
      menu_item_id: menuItemId,
      quantity: {
        gte: qty,
      },
    },
    data: {
      quantity: {
        decrement: qty,
      },
    },
  });

  if (result.count === 0) {
    throw new Error(`Insufficient stock for menu item ${menuItemId}`);
  }
}

export async function createSaleWithItems(
  outletId: string,
  items: Array<{ menu_item_id: string; quantity: number; unit_price: number }>,
): Promise<Sale & { items: SaleItem[] }> {
  const maxRetries = 3;

  for (let attempt = 1; attempt <= maxRetries; attempt += 1) {
    try {
      return await prisma.$transaction(
        async (tx) => {
          const receiptNumber = await getNextReceiptNumber(tx, outletId);
          const totalAmount = items.reduce(
            (sum, i) => sum + i.unit_price * i.quantity,
            0,
          );

          const sale = await tx.sale.create({
            data: {
              outlet_id: outletId,
              receipt_number: receiptNumber,
              total_amount: totalAmount,
            },
          });

          const saleItems: SaleItem[] = [];
          for (const item of items) {
            await deductInventory(
              tx,
              outletId,
              item.menu_item_id,
              item.quantity,
            );

            const createdItem = await tx.saleItem.create({
              data: {
                sale_id: sale.id,
                menu_item_id: item.menu_item_id,
                quantity: item.quantity,
                unit_price: item.unit_price,
                subtotal: item.unit_price * item.quantity,
              },
            });

            saleItems.push(mapSaleItem(createdItem));
          }

          return { ...mapSale(sale), items: saleItems };
        },
        {
          isolationLevel: Prisma.TransactionIsolationLevel.Serializable,
        },
      );
    } catch (error) {
      const isSerializationConflict =
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === "P2034";

      if (!isSerializationConflict || attempt === maxRetries) {
        throw error;
      }
    }
  }

  throw new Error("Failed to create sale after retrying transaction conflicts");
}

export async function getSalesByOutlet(
  outletId: string,
): Promise<(Sale & { items: (SaleItem & { menu_item_name: string })[] })[]> {
  const sales = await prisma.sale.findMany({
    where: {
      outlet_id: outletId,
    },
    include: {
      sale_items: {
        include: {
          menu_item: {
            select: {
              name: true,
            },
          },
        },
      },
    },
    orderBy: {
      created_at: "desc",
    },
    take: 100,
  });

  return sales.map((sale) => ({
    ...mapSale(sale),
    items: sale.sale_items.map((item) => ({
      ...mapSaleItem(item),
      menu_item_name: item.menu_item.name,
    })),
  }));
}
