import { Router } from 'express';
import { loginController, meController } from './auth.controller';
import { authenticate } from '../../middleware/auth.middleware';

const router = Router();

router.post('/login', loginController);
router.get('/me', authenticate, meController);

export default router;
