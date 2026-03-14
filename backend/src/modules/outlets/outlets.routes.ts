import { Router } from 'express';
import { list, getOne, create, update, remove } from './outlets.controller';
import { getUser, upsertUser } from './outlet-user.controller';
import { authenticate, requireHQ } from '../../middleware/auth.middleware';

const router = Router();

router.use(authenticate, requireHQ);

router.get('/', list);
router.get('/:id', getOne);
router.post('/', create);
router.put('/:id', update);
router.delete('/:id', remove);

// Outlet user management
router.get('/:id/user', getUser);
router.put('/:id/user', upsertUser);

export default router;
