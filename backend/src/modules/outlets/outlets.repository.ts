import { Prisma } from "@prisma/client";
import { prisma } from "../../config/database";
import { Outlet } from "../../types";
import { isPrismaRecordNotFound } from "../../utils/prisma";

export async function getAllOutlets(): Promise<Outlet[]> {
  return prisma.outlet.findMany({
    orderBy: { created_at: "desc" },
  });
}

export async function getOutletById(id: string): Promise<Outlet | null> {
  return prisma.outlet.findUnique({ where: { id } });
}

export async function createOutlet(data: {
  name: string;
  address: string;
  code: string;
}): Promise<Outlet> {
  return prisma.outlet.create({ data });
}

export async function updateOutlet(
  id: string,
  data: Partial<{
    name: string;
    address: string;
    code: string;
    is_active: boolean;
  }>,
): Promise<Outlet | null> {
  const updateData: Prisma.OutletUpdateInput = {};
  if (data.name !== undefined) updateData.name = data.name;
  if (data.address !== undefined) updateData.address = data.address;
  if (data.code !== undefined) updateData.code = data.code;
  if (data.is_active !== undefined) updateData.is_active = data.is_active;

  if (Object.keys(updateData).length === 0) return null;

  try {
    return await prisma.outlet.update({
      where: { id },
      data: updateData,
    });
  } catch (error) {
    if (isPrismaRecordNotFound(error)) return null;
    throw error;
  }
}

export async function deleteOutlet(id: string): Promise<boolean> {
  const { count } = await prisma.outlet.deleteMany({ where: { id } });
  return count > 0;
}
