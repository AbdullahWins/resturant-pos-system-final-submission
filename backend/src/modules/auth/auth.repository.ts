import { prisma } from "../../config/database";
import { User } from "../../types";

function mapUser(user: {
  id: string;
  email: string;
  password_hash: string;
  role: string;
  outlet_id: string | null;
  created_at: Date;
}): User {
  return {
    ...user,
    role: user.role as User["role"],
  };
}

export async function findUserByEmail(email: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { email } });
  return user ? mapUser(user) : null;
}

export async function findUserById(id: string): Promise<User | null> {
  const user = await prisma.user.findUnique({ where: { id } });
  return user ? mapUser(user) : null;
}
