import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { findUserByEmail } from './auth.repository';
import { env } from '../../config/env';
import { AppError } from '../../middleware/error.middleware';
import { JwtPayload } from '../../types';

export async function login(email: string, password: string): Promise<{ token: string; user: { id: string; email: string; role: string; outletId: string | null } }> {
  const user = await findUserByEmail(email);
  if (!user) throw new AppError(401, 'Invalid email or password');

  const valid = await bcrypt.compare(password, user.password_hash);
  if (!valid) throw new AppError(401, 'Invalid email or password');

  const payload: JwtPayload = {
    userId: user.id,
    role: user.role,
    outletId: user.outlet_id,
  };

  const token = jwt.sign(payload, env.JWT_SECRET, {
    expiresIn: env.JWT_EXPIRES_IN as jwt.SignOptions['expiresIn'],
  });

  return {
    token,
    user: {
      id: user.id,
      email: user.email,
      role: user.role,
      outletId: user.outlet_id,
    },
  };
}
