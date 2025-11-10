import { razorpay } from '../config/razorpay.js';
import Order from '../models/Order.js';
import Tournament from '../models/Tournament.js';
import crypto from 'crypto';

// @desc    Create Razorpay Order
// @route   POST /api/payment/create-order
// @access  Public
export const createOrder = async (req, res) => {
  try {
    const { tournamentId, amount, playerDetails } = req.body;

    // Validate input
    if (!tournamentId || !amount) {
      return res.status(400).json({
        success: false,
        message: 'Tournament ID and amount are required'
      });
    }

    // Get tournament details
    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Check if tournament is full
    if (tournament.currentParticipants >= tournament.maxParticipants) {
      return res.status(400).json({
        success: false,
        message: 'Tournament is full'
      });
    }

    // Create Razorpay order
    const options = {
      amount: amount * 100, // Convert to paise (₹1 = 100 paise)
      currency: 'INR',
      receipt: `trn_${Date.now()}`,
      notes: {
        tournamentId: tournamentId,
        tournamentName: tournament.name,
        playerEmail: playerDetails.email || playerDetails.contactNo
      }
    };

    const razorpayOrder = await razorpay.orders.create(options);

    // Save order to database with dynamic player details
    const order = await Order.create({
      userId: null,
      tournamentId,
      tournamentName: tournament.name,
      amount,
      currency: 'INR',
      razorpayOrderId: razorpayOrder.id,
      status: 'created',
      playerDetails // NEW: This now contains dynamic form data
    });

    res.status(201).json({
      success: true,
      order: {
        id: razorpayOrder.id,
        amount: razorpayOrder.amount,
        currency: razorpayOrder.currency,
        orderId: order._id
      },
      key: process.env.RAZORPAY_KEY_ID
    });
  } catch (error) {
    console.error('Create order error:', error);
    res.status(500).json({
      success: false,
      message: 'Failed to create order',
      error: error.message
    });
  }
};

// @desc    Verify Payment and Register for Tournament
// @route   POST /api/payment/verify
// @access  Public
export const verifyPayment = async (req, res) => {
  try {
    const { 
      razorpay_order_id, 
      razorpay_payment_id, 
      razorpay_signature,
      tournamentId 
    } = req.body;

    // Validate input
    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing payment details'
      });
    }

    // Verify signature
    const body = razorpay_order_id + '|' + razorpay_payment_id;
    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (!isAuthentic) {
      return res.status(400).json({
        success: false,
        message: 'Payment verification failed'
      });
    }

    // Update order status
    const order = await Order.findOne({ razorpayOrderId: razorpay_order_id });
    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Order not found'
      });
    }

    order.razorpayPaymentId = razorpay_payment_id;
    order.razorpaySignature = razorpay_signature;
    order.status = 'paid';
    await order.save();

    // Register user for tournament
    const tournament = await Tournament.findById(tournamentId);
    if (!tournament) {
      return res.status(404).json({
        success: false,
        message: 'Tournament not found'
      });
    }

    // Check if already registered (by email or contact number)
    const playerEmail = order.playerDetails.email || order.playerDetails.contactNo;
    const alreadyRegistered = tournament.registeredPlayers.some(
      player => player.email === playerEmail || 
                player.formData?.get('email') === playerEmail ||
                player.formData?.get('contactNo') === playerEmail
    );

    if (!alreadyRegistered) {
      // NEW: Store dynamic form data
      const formDataMap = new Map();
      const uploadedFilesMap = new Map();

      // Convert playerDetails to Map for storage
      Object.keys(order.playerDetails).forEach(key => {
        const value = order.playerDetails[key];
        
        // Check if it's a file field (contains file path or base64)
        if (key === 'photoId' || key === 'screenshotUpload') {
          if (value) {
            uploadedFilesMap.set(key, value);
          }
        } else {
          formDataMap.set(key, value);
        }
      });

      tournament.registeredPlayers.push({
        userId: null, // No userId for guest registration
        name: order.playerDetails.name || 'Guest Player',
        email: playerEmail,
        registeredAt: new Date(),
        formData: formDataMap, // NEW: Dynamic form data
        uploadedFiles: uploadedFilesMap // NEW: Uploaded files
      });
      
      tournament.currentParticipants += 1;
      await tournament.save();
    }

    res.status(200).json({
      success: true,
      message: 'Payment verified and registration successful',
      orderId: order._id,
      paymentId: razorpay_payment_id
    });

  } catch (error) {
    console.error('Verify payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Payment verification failed',
      error: error.message
    });
  }
};

// @desc    Get Razorpay Key
// @route   GET /api/payment/key
// @access  Public
export const getRazorpayKey = async (req, res) => {
  res.status(200).json({
    success: true,
    key: process.env.RAZORPAY_KEY_ID
  });
};