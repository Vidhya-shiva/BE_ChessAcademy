// routes/tournamentRoutes.js
import express from 'express';
import {
  createTournament,
  getAllTournaments,
  getTournament,
  updateTournament,
  deleteTournament,
  registerForTournament,
  unregisterFromTournament
} from '../controllers/tournamentController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Public routes
router.get('/', getAllTournaments);
router.get('/:id', getTournament);

// Protected routes (require authentication)
router.delete('/:id/register', protect, unregisterFromTournament);

// Public registration (guest-friendly, no auth for QR payment)
router.post('/:id/register', registerForTournament);

// Admin only routes
router.post('/', protect, authorize('admin'), createTournament);
router.put('/:id', protect, authorize('admin'), updateTournament);
router.delete('/:id', protect, authorize('admin'), deleteTournament);

export default router;