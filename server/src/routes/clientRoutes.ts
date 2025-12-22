import express from 'express';
import { getClients, getClient, createClient, updateClient, deleteClient, addSubscription, addAddon, removeClientAddon, removeClientSubscription, regenerateClientKeys, updateClientSubscription, updateClientAddon, getDashboardStats } from '../controllers/clientController';
import { recordClientPayment, getClientLedger } from '../controllers/ledgerController';
import { authenticateToken, requireRole } from '../middleware/authMiddleware';

const router = express.Router();

// router.use(authenticateToken); // Protect all client routes
router.use(authenticateToken); // Protect all client routes

import { upsertConfig, getConfig } from '../controllers/commissionController';


router.get('/', getClients);
router.get('/stats', requireRole('ADMIN'), getDashboardStats);
router.get('/:id', getClient);
router.post('/', requireRole('ADMIN'), createClient); // Only admin can create clients
router.put('/:id', requireRole('ADMIN'), updateClient);
// router.put('/:id', updateClient); // TEMP: Public for testing
router.delete('/:id', requireRole('ADMIN'), deleteClient);
router.post('/:id/regenerate-keys', requireRole('ADMIN'), regenerateClientKeys);

router.post('/:id/subscriptions', requireRole('ADMIN'), addSubscription);
router.put('/:id/subscriptions/:subId', requireRole('ADMIN'), updateClientSubscription);
router.delete('/:id/subscriptions/:subId', requireRole('ADMIN'), removeClientSubscription);
router.post('/:id/addons', requireRole('ADMIN'), addAddon);
router.put('/:id/addons/:addonId', requireRole('ADMIN'), updateClientAddon);
router.delete('/:id/addons/:addonId', requireRole('ADMIN'), removeClientAddon);

router.get('/:id/commission', requireRole('ADMIN'), getConfig);
router.put('/:id/commission', requireRole('ADMIN'), upsertConfig);

// Ledger Routes (Admin only)
router.post('/:clientId/ledger', requireRole('ADMIN'), recordClientPayment);
router.get('/:clientId/ledger', requireRole('ADMIN'), getClientLedger);

export default router;
