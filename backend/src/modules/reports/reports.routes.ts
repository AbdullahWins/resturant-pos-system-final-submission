import { Router } from 'express';
import { authenticate, requireHQ } from '../../middleware/auth.middleware';
import { revenue, topItems } from './reports.controller';

const router = Router();
router.use(authenticate, requireHQ);

router.get('/revenue', revenue);
router.get('/top-items', topItems);

export default router;
