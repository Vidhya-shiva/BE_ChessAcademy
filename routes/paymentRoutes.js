import express from 'express';
import { 
  createOrder, 
  verifyPayment, 
  getRazorpayKey 
} from '../controllers/paymentController.js';

const router = express.Router();

// All routes are PUBLIC - no authentication required
router.get('/key', getRazorpayKey);
router.post('/create-order', createOrder);
router.post('/verify', verifyPayment);

export default router;