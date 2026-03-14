import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";

type RevenueByOutletRow = {
  outlet_id: string;
  outlet_name: string;
  total_revenue: number | string;
  transaction_count: number | bigint;
};

type TopItemsByOutletRow = {
  menu_item_id: string;
  menu_item_name: string;
  total_quantity: number | bigint;
  total_revenue: number | string;
};

type TopItemsAllOutletsRow = {
  outlet_id: string;
  outlet_name: string;
  menu_item_id: string;
  menu_item_name: string;
  total_quantity: number | bigint;
};

export async function getRevenueByOutlet(
  startDate?: string,
  endDate?: string,
): Promise<
  {
    outlet_id: string;
    outlet_name: string;
    total_revenue: number;
    transaction_count: number;
  }[]
> {
  const start = startDate ? new Date(startDate) : null;
  const end = endDate ? new Date(endDate) : null;

  const rows = await prisma.$queryRaw<RevenueByOutletRow[]>(Prisma.sql`
    SELECT
      o.id AS outlet_id,
      o.name AS outlet_name,
      COALESCE(SUM(s.total_amount), 0) AS total_revenue,
      COUNT(s.id) AS transaction_count
    FROM outlets o
    LEFT JOIN sales s
      ON s.outlet_id = o.id
      ${start ? Prisma.sql`AND s.created_at >= ${start}` : Prisma.empty}
      ${end ? Prisma.sql`AND s.created_at <= ${end}` : Prisma.empty}
    GROUP BY o.id, o.name
    ORDER BY total_revenue DESC
  `);

  return rows.map((row) => ({
    outlet_id: row.outlet_id,
    outlet_name: row.outlet_name,
    total_revenue: Number(row.total_revenue),
    transaction_count: Number(row.transaction_count),
  }));
}

export async function getTopItemsByOutlet(
  outletId: string,
  limit = 5,
): Promise<
  {
    menu_item_id: string;
    menu_item_name: string;
    total_quantity: number;
    total_revenue: number;
  }[]
> {
  const rows = await prisma.$queryRaw<TopItemsByOutletRow[]>(Prisma.sql`
    SELECT
      si.menu_item_id,
      mi.name AS menu_item_name,
      SUM(si.quantity) AS total_quantity,
      SUM(si.subtotal) AS total_revenue
    FROM sale_items si
    JOIN sales s ON s.id = si.sale_id
    JOIN menu_items mi ON mi.id = si.menu_item_id
    WHERE s.outlet_id = CAST(${outletId} AS UUID)
    GROUP BY si.menu_item_id, mi.name
    ORDER BY total_quantity DESC
    LIMIT ${limit}
  `);

  return rows.map((row) => ({
    menu_item_id: row.menu_item_id,
    menu_item_name: row.menu_item_name,
    total_quantity: Number(row.total_quantity),
    total_revenue: Number(row.total_revenue),
  }));
}

export async function getTopItemsAllOutlets(limit = 5): Promise<
  {
    outlet_id: string;
    outlet_name: string;
    menu_item_id: string;
    menu_item_name: string;
    total_quantity: number;
  }[]
> {
  const rows = await prisma.$queryRaw<TopItemsAllOutletsRow[]>(Prisma.sql`
    WITH ranked AS (
      SELECT
        s.outlet_id,
        o.name AS outlet_name,
        si.menu_item_id,
        mi.name AS menu_item_name,
        SUM(si.quantity) AS total_quantity,
        ROW_NUMBER() OVER (PARTITION BY s.outlet_id ORDER BY SUM(si.quantity) DESC) AS rn
      FROM sale_items si
      JOIN sales s ON s.id = si.sale_id
      JOIN outlets o ON o.id = s.outlet_id
      JOIN menu_items mi ON mi.id = si.menu_item_id
      GROUP BY s.outlet_id, o.name, si.menu_item_id, mi.name
    )
    SELECT outlet_id, outlet_name, menu_item_id, menu_item_name, total_quantity
    FROM ranked
    WHERE rn <= ${limit}
    ORDER BY outlet_id, rn
  `);

  return rows.map((row) => ({
    outlet_id: row.outlet_id,
    outlet_name: row.outlet_name,
    menu_item_id: row.menu_item_id,
    menu_item_name: row.menu_item_name,
    total_quantity: Number(row.total_quantity),
  }));
}
