import { Router } from 'express';
import { authenticate, requireHQ } from '../../middleware/auth.middleware';
import {
  listItems, getItem, createItem, updateItem, removeItem,
  getOutletMenu, assignItem, updateOutletMenuEntry, removeFromOutlet,
} from './menu.controller';

const router = Router();

router.use(authenticate, requireHQ);

// Master menu CRUD
router.get('/', listItems);
router.post('/', createItem);
router.get('/:id', getItem);
router.put('/:id', updateItem);
router.delete('/:id', removeItem);

// Outlet menu assignments (mounted under /outlets/:outletId/menu in app.ts)
export const outletMenuRouter = Router({ mergeParams: true });
outletMenuRouter.use(authenticate, requireHQ);
outletMenuRouter.get('/', getOutletMenu);
outletMenuRouter.post('/', assignItem);
outletMenuRouter.put('/:menuItemId', updateOutletMenuEntry);
outletMenuRouter.delete('/:menuItemId', removeFromOutlet);

export default router;
