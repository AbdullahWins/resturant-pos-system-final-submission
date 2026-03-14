import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './sales.service';

const createSaleSchema = z.object({
  items: z.array(
    z.object({
      menu_item_id: z.string().uuid(),
      quantity: z.number().int().min(1),
    }),
  ).min(1),
});

export async function createSale(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const outletId = req.user!.outletId!;
    const { items } = createSaleSchema.parse(req.body);
    const data = await service.createSale(outletId, items);
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
}

export async function listSales(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const outletId = req.user!.outletId!;
    const data = await service.listSales(outletId);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}
