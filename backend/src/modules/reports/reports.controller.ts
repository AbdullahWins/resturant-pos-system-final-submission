import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './reports.service';

const isoDateOrDateTime = z.string().refine(
  (value) => !Number.isNaN(Date.parse(value)),
  'Must be a valid ISO date or datetime string',
);

const revenueQuerySchema = z.object({
  start_date: isoDateOrDateTime.optional(),
  end_date: isoDateOrDateTime.optional(),
});

const topItemsQuerySchema = z.object({
  outlet_id: z.string().uuid().optional(),
});

export async function revenue(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { start_date, end_date } = revenueQuerySchema.parse(req.query);
    const data = await service.getRevenue(start_date, end_date);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

export async function topItems(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const { outlet_id } = topItemsQuerySchema.parse(req.query);
    const data = await service.getTopItems(outlet_id);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}
