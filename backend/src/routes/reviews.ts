import { Router } from 'express';
import { reviewController } from '../controllers/reviewController';
import { authMiddleware } from '../middleware/auth';
import { rateLimit } from 'express-rate-limit';

const router = Router();

// Rate limiting configurations
const reviewRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 5, // Limit each IP to 5 review requests per minute
  message: {
    error: 'Too many review requests, please try again later.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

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

const batchRateLimit = rateLimit({
  windowMs: 60 * 1000, // 1 minute
  max: 20, // Limit each IP to 20 batch requests per minute
  message: {
    error: 'Too many batch requests, please try again later.',
    retryAfter: 60
  },
  standardHeaders: true,
  legacyHeaders: false,
});

/**
 * @swagger
 * tags:
 *   - name: Reviews
 *     description: Review management endpoints for AI HitHub music platform
 */

/**
 * @swagger
 * /api/v1/reviews:
 *   post:
 *     tags: [Reviews]
 *     summary: Create a new review
 *     description: Create a new review for a song. Users can only review each song once.
 *     operationId: createReview
 *     security:
 *       - bearerAuth: []
 *     responses:
 *       201:
 *         description: Review created successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       500:
 *         description: Internal server error
 */
router.post('/', authMiddleware, reviewRateLimit, reviewController.createReview);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}:
 *   patch:
 *     tags: [Reviews]
 *     summary: Update a review
 *     description: Update an existing review. Users can only update their own reviews.
 *     operationId: updateReview
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review updated successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Review not found
 *       500:
 *         description: Internal server error
 */
router.patch('/:reviewId', authMiddleware, reviewRateLimit, reviewController.updateReview);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}:
 *   delete:
 *     tags: [Reviews]
 *     summary: Delete a review
 *     description: Delete an existing review. Users can only delete their own reviews.
 *     operationId: deleteReview
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review deleted successfully
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Review not found
 *       500:
 *         description: Internal server error
 */
router.delete('/:reviewId', authMiddleware, reviewRateLimit, reviewController.deleteReview);

/**
 * @swagger
 * /api/v1/reviews/song/{songId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get reviews for a song
 *     description: Get paginated reviews for a specific song with sorting options.
 *     operationId: getSongReviews
 *     parameters:
 *       - in: path
 *         name: songId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *       - in: query
 *         name: sortBy
 *         schema:
 *           type: string
 *           enum: [createdAt, rating, helpful]
 *           default: createdAt
 *       - in: query
 *         name: sortOrder
 *         schema:
 *           type: string
 *           enum: [asc, desc]
 *           default: desc
 *     responses:
 *       200:
 *         description: Reviews retrieved successfully
 *       400:
 *         description: Bad request
 *       404:
 *         description: Song not found
 *       500:
 *         description: Internal server error
 */
router.get('/song/:songId', readRateLimit, reviewController.getSongReviews);

/**
 * @swagger
 * /api/v1/reviews/stats/{songId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get review statistics for a song
 *     description: Get comprehensive review statistics for a specific song.
 *     operationId: getReviewStats
 *     parameters:
 *       - in: path
 *         name: songId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review statistics retrieved successfully
 *       404:
 *         description: Song not found
 *       500:
 *         description: Internal server error
 */
router.get('/stats/:songId', readRateLimit, reviewController.getReviewStats);

/**
 * @swagger
 * /api/v1/reviews/user/{userId}:
 *   get:
 *     tags: [Reviews]
 *     summary: Get user's reviews
 *     description: Get all reviews written by a specific user.
 *     operationId: getUserReviews
 *     security:
 *       - bearerAuth: []
 *     parameters:
 *       - in: path
 *         name: userId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *       - in: query
 *         name: page
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 100
 *           default: 10
 *     responses:
 *       200:
 *         description: User reviews retrieved successfully
 *       400:
 *         description: Bad request
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: User not found
 *       500:
 *         description: Internal server error
 */
router.get('/user/:userId', authMiddleware, readRateLimit, reviewController.getUserReviews);

/**
 * @swagger
 * /api/v1/reviews/{reviewId}/helpful:
 *   post:
 *     tags: [Reviews]
 *     summary: Mark a review as helpful
 *     description: Mark a review as helpful. This increments the helpful count for the review.
 *     operationId: markReviewHelpful
 *     parameters:
 *       - in: path
 *         name: reviewId
 *         required: true
 *         schema:
 *           type: string
 *           format: uuid
 *     responses:
 *       200:
 *         description: Review marked as helpful successfully
 *       400:
 *         description: Bad request
 *       404:
 *         description: Review not found
 *       500:
 *         description: Internal server error
 */
router.post('/:reviewId/helpful', reviewRateLimit, reviewController.markReviewHelpful);

/**
 * @swagger
 * /api/v1/reviews/batch/stats:
 *   post:
 *     tags: [Reviews]
 *     summary: Get batch review statistics
 *     description: Get review statistics for multiple songs in a single request.
 *     operationId: getBatchReviewStats
 *     responses:
 *       200:
 *         description: Batch review statistics retrieved successfully
 *       400:
 *         description: Bad request
 *       500:
 *         description: Internal server error
 */
router.post('/batch/stats', batchRateLimit, reviewController.getBatchReviewStats);

/**
 * @swagger
 * /api/v1/reviews/health:
 *   get:
 *     tags: [Reviews]
 *     summary: Health check for review service
 *     description: Check if the review service is healthy and operational.
 *     operationId: reviewHealthCheck
 *     responses:
 *       200:
 *         description: Service is healthy
 *       503:
 *         description: Service unavailable
 */
router.get('/health', readRateLimit, reviewController.healthCheck);

export default router;