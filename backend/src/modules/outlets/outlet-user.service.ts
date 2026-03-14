import { AppError } from '../../middleware/error.middleware';
import * as repo from './outlet-user.repository';

export async function getOutletUser(outletId: string) {
  return repo.getOutletUser(outletId);
}

export async function upsertOutletUser(outletId: string, email: string, password?: string) {
  const existing = await repo.getOutletUser(outletId);

  if (!existing) {
    if (!password) throw new AppError(400, 'Password is required when creating a new user');
    return repo.createOutletUser(outletId, email, password);
  }

  // Update existing
  const updated = await repo.updateOutletUser(outletId, { email, password });
  if (!updated) throw new AppError(404, 'Outlet user not found');
  return updated;
}
