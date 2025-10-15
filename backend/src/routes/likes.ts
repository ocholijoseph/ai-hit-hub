import { Router } from 'express';
import { likeController } from '../controllers/likeController';
import { authMiddleware } from '../middleware/auth';
import { rateLimit } from 'express-rate-limit';

const router = Router();

// Rate limiting for like operations
const likeRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 30, // Limit each IP to 30 like requests per minute
  message: {
    error: 'Too many like requests, please try again later.',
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
 * @route   POST /api/like
 * @desc    Toggle like status for a song
 * @access  Public (with optional auth for better tracking)
 */
router.post('/', likeRateLimit, likeController.toggleLike);

/**
 * @route   GET /api/like/status
 * @desc    Get like status for a song
 * @access  Public
 */
router.get('/status', readRateLimit, likeController.getLikeStatus);

/**
 * @route   GET /api/like/user/:userId
 * @desc    Get all songs liked by a user
 * @access  Public
 */
router.get('/user/:userId', readRateLimit, likeController.getUserLikedSongs);

/**
 * @route   GET /api/like/stats/:songId
 * @desc    Get like statistics for a song
 * @access  Public
 */
router.get('/stats/:songId', readRateLimit, likeController.getSongLikeStats);

/**
 * @route   GET /api/like/health
 * @desc    Health check for like service
 * @access  Public
 */
router.get('/health', likeController.healthCheck);

/**
 * @route   DELETE /api/like/user/:userId/bulk
 * @desc    Bulk unlike songs for a user (admin use)
 * @access  Private (Admin only)
 */
router.delete('/user/:userId/bulk', authMiddleware, likeController.bulkUnlikeSongs);

/**
 * @route   GET /api/like/analytics
 * @desc    Get like analytics (admin use)
 * @access  Private (Admin only)
 */
router.get('/analytics', authMiddleware, readRateLimit, likeController.getLikeAnalytics);

export default router;