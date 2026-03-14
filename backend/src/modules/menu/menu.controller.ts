import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import * as service from './menu.service';
import { AppError } from '../../middleware/error.middleware';

const createMenuItemSchema = z.object({
  name: z.string().min(1),
  description: z.string().nullable().optional(),
  base_price: z.number().positive(),
  category: z.string().min(1),
});

const updateMenuItemSchema = createMenuItemSchema.partial().extend({
  is_active: z.boolean().optional(),
});

const assignSchema = z.object({
  menu_item_id: z.string().uuid(),
  price_override: z.number().positive().nullable().optional(),
});

const updateOutletMenuSchema = z.object({
  price_override: z.number().positive().nullable().optional(),
  is_available: z.boolean().optional(),
});

// Master menu
export async function listItems(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.listMenuItems() }); } catch (e) { next(e); }
}

export async function getItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.getMenuItem(req.params.id) }); } catch (e) { next(e); }
}

export async function createItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = createMenuItemSchema.parse(req.body);
    res.status(201).json({ success: true, data: await service.createMenuItem(body) });
  } catch (e) { next(e); }
}

export async function updateItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = updateMenuItemSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw new AppError(400, 'At least one field is required');
    res.json({ success: true, data: await service.updateMenuItem(req.params.id, body) });
  } catch (e) { next(e); }
}

export async function removeItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.removeMenuItem(req.params.id);
    res.json({ success: true, message: 'Menu item deleted' });
  } catch (e) { next(e); }
}

// Outlet menu assignments
export async function getOutletMenu(req: Request, res: Response, next: NextFunction): Promise<void> {
  try { res.json({ success: true, data: await service.getOutletMenu(req.params.outletId) }); } catch (e) { next(e); }
}

export async function assignItem(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = assignSchema.parse(req.body);
    const data = await service.assignToOutlet({ outlet_id: req.params.outletId, ...body });
    res.status(201).json({ success: true, data });
  } catch (e) { next(e); }
}

export async function updateOutletMenuEntry(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const body = updateOutletMenuSchema.parse(req.body);
    if (Object.keys(body).length === 0) throw new AppError(400, 'At least one field is required');
    const data = await service.updateOutletMenuEntry(req.params.outletId, req.params.menuItemId, body);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}

export async function removeFromOutlet(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    await service.removeFromOutlet(req.params.outletId, req.params.menuItemId);
    res.json({ success: true, message: 'Menu item removed from outlet' });
  } catch (e) { next(e); }
}
