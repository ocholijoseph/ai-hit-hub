import { Router } from 'express';
import { purchaseController } from '../controllers/purchaseController';
import { authMiddleware } from '../middleware/auth';
import { rateLimit } from 'express-rate-limit';

const router = Router();

// Rate limiting for purchase operations
const purchaseRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 10, // Limit each IP to 10 purchase requests per minute
  message: {
    error: 'Too many purchase requests, please try again later.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

// Rate limiting for read operations
const readRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 100, // Limit each IP to 100 read requests per minute
  message: {
    error: 'Too many requests, please try again later.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @route   POST /api/purchases
 * @desc    Create a new purchase
 * @access  Private
 */
router.post('/', authMiddleware, purchaseRateLimit, purchaseController.createPurchase);

/**
 * @route   GET /api/purchases/user/:userId
 * @desc    Get user's purchase history
 * @access  Private
 */
router.get('/user/:userId', authMiddleware, readRateLimit, purchaseController.getUserPurchases);

/**
 * @route   GET /api/purchases/check
 * @desc    Check if user has purchased a specific song
 * @access  Private
 */
router.get('/check', authMiddleware, readRateLimit, purchaseController.checkPurchaseStatus);

/**
 * @route   POST /api/purchases/checkout
 * @desc    Create a Stripe checkout session
 * @access  Private
 */
router.post('/checkout', authMiddleware, purchaseRateLimit, purchaseController.createCheckoutSession);

/**
 * @route   POST /api/purchases/webhook/stripe
 * @desc    Handle Stripe webhook events
 * @access  Public (Stripe verifies signature)
 */
router.post('/webhook/stripe', purchaseController.handleStripeWebhook);

/**
 * @route   GET /api/purchases/download
 * @desc    Get download links for purchased songs
 * @access  Private
 */
router.get('/download', authMiddleware, readRateLimit, purchaseController.getDownloadLinks);

/**
 * @route   POST /api/purchases/extend-access
 * @desc    Extend download access for a purchase
 * @access  Private
 */
router.post('/extend-access', authMiddleware, purchaseRateLimit, purchaseController.extendDownloadAccess);

/**
 * @route   GET /api/purchases/stats
 * @desc    Get purchase statistics (admin only)
 * @access  Private (Admin only)
 */
router.get('/stats', authMiddleware, readRateLimit, purchaseController.getPurchaseStats);

/**
 * @route   GET /api/purchases/analytics/user/:userId
 * @desc    Get purchase analytics for a user
 * @access  Private
 */
router.get('/analytics/user/:userId', authMiddleware, readRateLimit, purchaseController.getUserPurchaseAnalytics);

/**
 * @route   GET /api/purchases/health
 * @desc    Health check for purchase service
 * @access  Public
 */
router.get('/health', readRateLimit, purchaseController.healthCheck);

export default router;