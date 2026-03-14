import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './outlets.service';
import { AppError } from '../../middleware/error.middleware';

const createSchema = z.object({
  name: z.string().min(1),
  address: z.string().min(1),
  code: z.string().min(1).max(20),
});

const updateSchema = createSchema.partial().extend({
  is_active: z.boolean().optional(),
});

export async function list(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await service.listOutlets();
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function getOne(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const data = await service.getOutlet(req.params.id);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function create(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = createSchema.parse(req.body);
    const data = await service.createOutlet(body);
    res.status(201).json({ success: true, data });
  } catch (err) { next(err); }
}

export async function update(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = updateSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw new AppError(400, 'At least one field is required');
    const data = await service.updateOutlet(req.params.id, body);
    res.json({ success: true, data });
  } catch (err) { next(err); }
}

export async function remove(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.removeOutlet(req.params.id);
    res.json({ success: true, message: 'Outlet deleted' });
  } catch (err) { next(err); }
}
