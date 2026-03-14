import { Request, Response, NextFunction } from 'express';
import { getOutletMenu } from '../menu/menu.service';

export async function getMyMenu(req: Request, res: Response, next: NextFunction): Promise<void> {
  try {
    const outletId = req.user!.outletId!;
    const data = await getOutletMenu(outletId);
    res.json({ success: true, data });
  } catch (e) { next(e); }
}
