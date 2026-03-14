import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './inventory.service';

const setStockSchema = z.object({ quantity: z.number().int().min(0) });

export async function getInventory(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const outletId = req.user!.outletId!;
    res.json({ success: true, data: await service.getInventory(outletId) });
  } catch (e) { next(e); }
}

export async function setStock(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const outletId = req.user!.outletId!;
    const { quantity } = setStockSchema.parse(req.body);
    const data = await service.setStock(outletId, req.params.menuItemId, quantity);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}
