import { Router } from 'express';
import { authenticate, requireOutlet } from '../../middleware/auth.middleware';
import { createSale, listSales } from './sales.controller';

const router = Router();
router.use(authenticate, requireOutlet);

router.get('/', listSales);
router.post('/', createSale);

export default router;
