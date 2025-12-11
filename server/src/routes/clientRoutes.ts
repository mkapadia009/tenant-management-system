import express from 'express';
import { getClients, getClient, createClient, updateClient, deleteClient, addSubscription, addAddon, regenerateClientKeys } from '../controllers/clientController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

router.use(authenticateToken); // Protect all client routes

import { upsertConfig, getConfig } from '../controllers/commissionController';

router.get('/', getClients);
router.get('/:id', getClient);
router.post('/', requireRole('ADMIN'), createClient); // Only admin can create clients
router.put('/:id', requireRole('ADMIN'), updateClient);
router.delete('/:id', requireRole('ADMIN'), deleteClient);
router.post('/:id/regenerate-keys', requireRole('ADMIN'), regenerateClientKeys);

router.post('/:id/subscriptions', requireRole('ADMIN'), addSubscription);
router.post('/:id/addons', requireRole('ADMIN'), addAddon);

router.get('/:id/commission', requireRole('ADMIN'), getConfig);
router.put('/:id/commission', requireRole('ADMIN'), upsertConfig);

export default router;
