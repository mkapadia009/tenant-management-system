import express from 'express';
import { getClients, getClient, createClient, updateClient, deleteClient, addSubscription, addAddon, removeClientAddon, removeClientSubscription, regenerateClientKeys } from '../controllers/clientController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

// router.use(authenticateToken); // Protect all client routes
router.use(authenticateToken); // Protect all client routes

import { upsertConfig, getConfig } from '../controllers/commissionController';

router.get('/', getClients);
router.get('/:id', getClient);
router.post('/', requireRole('ADMIN'), createClient); // Only admin can create clients
router.put('/:id', requireRole('ADMIN'), updateClient);
// router.put('/:id', updateClient); // TEMP: Public for testing
router.delete('/:id', requireRole('ADMIN'), deleteClient);
router.post('/:id/regenerate-keys', requireRole('ADMIN'), regenerateClientKeys);

router.post('/:id/subscriptions', requireRole('ADMIN'), addSubscription);
router.delete('/:id/subscriptions/:subId', requireRole('ADMIN'), removeClientSubscription);
router.post('/:id/addons', requireRole('ADMIN'), addAddon);
router.delete('/:id/addons/:addonId', requireRole('ADMIN'), removeClientAddon);

router.get('/:id/commission', requireRole('ADMIN'), getConfig);
router.put('/:id/commission', requireRole('ADMIN'), upsertConfig);

export default router;
