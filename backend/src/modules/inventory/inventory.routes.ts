import { Router } from 'express';
import { authenticate, requireOutlet } from '../../middleware/auth.middleware';
import { getInventory, setStock } from './inventory.controller';

const router = Router();
router.use(authenticate, requireOutlet);

router.get('/', getInventory);
router.put('/:menuItemId', setStock);

export default router;
