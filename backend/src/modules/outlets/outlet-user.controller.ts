import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './outlet-user.service';

const upsertSchema = z.object({
  email: z.string().email(),
  password: z.string().min(6).optional(),
});

export async function getUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await service.getOutletUser(req.params.id);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

export async function upsertUser(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { email, password } = upsertSchema.parse(req.body);
    const data = await service.upsertOutletUser(req.params.id, email, password);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}
