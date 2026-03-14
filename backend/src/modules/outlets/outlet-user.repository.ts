import { prisma } from "../../config/database";
import bcrypt from "bcryptjs";
import { User } from "../../types";

type OutletUserView = Pick<User, "id" | "email" | "role" | "outlet_id">;

function mapOutletUser(user: {
  id: string;
  email: string;
  role: string;
  outlet_id: string | null;
}): OutletUserView {
  return {
    ...user,
    role: user.role as User["role"],
  };
}

export async function getOutletUser(
  outletId: string,
): Promise<OutletUserView | null> {
  const user = await prisma.user.findFirst({
    where: {
      outlet_id: outletId,
      role: "outlet",
    },
    select: {
      id: true,
      email: true,
      role: true,
      outlet_id: true,
    },
  });
  return user ? mapOutletUser(user) : null;
}

export async function createOutletUser(
  outletId: string,
  email: string,
  password: string,
): Promise<OutletUserView> {
  const hash = await bcrypt.hash(password, 10);
  const user = await prisma.user.create({
    data: {
      email,
      password_hash: hash,
      role: "outlet",
      outlet_id: outletId,
    },
    select: {
      id: true,
      email: true,
      role: true,
      outlet_id: true,
    },
  });
  return mapOutletUser(user);
}

export async function updateOutletUser(
  outletId: string,
  data: { email?: string; password?: string },
): Promise<OutletUserView | null> {
  const existing = await prisma.user.findFirst({
    where: {
      outlet_id: outletId,
      role: "outlet",
    },
    select: { id: true },
  });

  if (!existing) return null;

  const updateData: { email?: string; password_hash?: string } = {};
  if (data.email) updateData.email = data.email;

  if (data.password) {
    const hash = await bcrypt.hash(data.password, 10);
    updateData.password_hash = hash;
  }

  if (Object.keys(updateData).length === 0) return null;

  const user = await prisma.user.update({
    where: { id: existing.id },
    data: updateData,
    select: {
      id: true,
      email: true,
      role: true,
      outlet_id: true,
    },
  });
  return mapOutletUser(user);
}
