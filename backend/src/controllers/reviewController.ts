import { Request, Response } from 'express';
import { z } from 'zod';
import { reviewService } from '../services/reviewService';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../middleware/errorHandler';

// Validation schemas
const createReviewSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  userId: z.string().uuid('Invalid user ID format'),
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5'),
  title: z.string().max(200, 'Title must be less than 200 characters').optional(),
  content: z.string().max(2000, 'Content must be less than 2000 characters').optional(),
  isVerified: z.boolean().optional(),
});

const updateReviewSchema = z.object({
  rating: z.number().int().min(1, 'Rating must be at least 1').max(5, 'Rating must be at most 5').optional(),
  title: z.string().max(200, 'Title must be less than 200 characters').optional(),
  content: z.string().max(2000, 'Content must be less than 2000 characters').optional(),
}).refine(data => Object.keys(data).length > 0, {
  message: 'At least one field must be provided for update',
});

const getReviewsSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  page: z.coerce.number().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().min(1, 'Limit must be at least 1').max(100, 'Limit must be at most 100').default(10),
  sortBy: z.enum(['createdAt', 'rating', 'helpful'], {
    errorMap: () => ({ message: 'Sort by must be one of: createdAt, rating, helpful' })
  }).default('createdAt'),
  sortOrder: z.enum(['asc', 'desc'], {
    errorMap: () => ({ message: 'Sort order must be either asc or desc' })
  }).default('desc'),
});

const getUserReviewsSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
  page: z.coerce.number().min(1, 'Page must be at least 1').default(1),
  limit: z.coerce.number().min(1, 'Limit must be at least 1').max(100, 'Limit must be at most 100').default(10),
});

const reviewStatsSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
});

const markHelpfulSchema = z.object({
  reviewId: z.string().uuid('Invalid review ID format'),
  userId: z.string().uuid('Invalid user ID format'),
});

const batchStatsSchema = z.object({
  songIds: z.array(z.string().uuid('Invalid song ID format')).min(1, 'At least one song ID is required').max(50, 'Maximum 50 song IDs allowed'),
});

/**
 * @swagger
 * components:
 *   schemas:
 *     Review:
 *       type: object
 *       required:
 *         - id
 *         - userId
 *         - songId
 *         - rating
 *         - createdAt
 *         - updatedAt
 *       properties:
 *         id:
 *           type: string
 *           format: uuid
 *           description: Unique identifier for the review
 *         userId:
 *           type: string
 *           format: uuid
 *           description: ID of the user who wrote the review
 *         songId:
 *           type: string
 *           format: uuid
 *           description: ID of the song being reviewed
 *         rating:
 *           type: integer
 *           minimum: 1
 *           maximum: 5
 *           description: Star rating (1-5)
 *         title:
 *           type: string
 *           maxLength: 200
 *           description: Optional review title
 *         content:
 *           type: string
 *           maxLength: 2000
 *           description: Optional review content
 *         isVerified:
 *           type: boolean
 *           description: Whether the reviewer purchased the song
 *         helpful:
 *           type: integer
 *           default: 0
 *           description: Number of users who found this review helpful
 *         createdAt:
 *           type: string
 *           format: date-time
 *           description: When the review was created
 *         updatedAt:
 *           type: string
 *           format: date-time
 *           description: When the review was last updated
 *         user:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             name:
 *               type: string
 *             avatar:
 *               type: string
 *               format: uri
 *         song:
 *           type: object
 *           properties:
 *             id:
 *               type: string
 *               format: uuid
 *             title:
 *               type: string
 *             artist:
 *               type: string
 *             thumbnailUrl:
 *               type: string
 *               format: uri
 *
 *     ReviewStats:
 *       type: object
 *       properties:
 *         averageRating:
 *           type: number
 *           format: float
 *           description: Average rating for the song
 *         totalReviews:
 *           type: integer
 *           description: Total number of reviews
 *         ratingDistribution:
 *           type: object
 *           properties:
 *             1:
 *               type: integer
 *               description: Number of 1-star reviews
 *             2:
 *               type: integer
 *               description: Number of 2-star reviews
 *             3:
 *               type: integer
 *               description: Number of 3-star reviews
 *             4:
 *               type: integer
 *               description: Number of 4-star reviews
 *             5:
 *               type: integer
 *               description: Number of 5-star reviews
 *         verifiedReviews:
 *           type: integer
 *           description: Number of verified purchase reviews
 *         recentReviews:
 *           type: array
 *           items:
 *             $ref: '#/components/schemas/Review'
 *           description: Recent 5 reviews for the song
 *
 *     Error:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: false
 *         error:
 *           type: string
 *           description: Error message
 *         code:
 *           type: string
 *           description: Error code
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: When the error occurred
 *
 *     SuccessResponse:
 *       type: object
 *       properties:
 *         success:
 *           type: boolean
 *           example: true
 *         data:
 *           type: object
 *           description: Response data
 *         message:
 *           type: string
 *           description: Success message
 *         timestamp:
 *           type: string
 *           format: date-time
 *           description: Response timestamp
 */

export class ReviewController {
  /**
   * Create a new review
   * @swagger
   * /api/v1/reviews:
   *   post:
   *     tags: [Reviews]
   *     summary: Create a new review
   *     description: Create a new review for a song. Users can only review each song once.
   *     operationId: createReview
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - songId
   *               - userId
   *               - rating
   *             properties:
   *               songId:
   *                 type: string
   *                 format: uuid
   *                 description: ID of the song to review
   *               userId:
   *                 type: string
   *                 format: uuid
   *                 description: ID of the user writing the review
   *               rating:
   *                 type: integer
   *                 minimum: 1
   *                 maximum: 5
   *                 description: Star rating (1-5)
   *               title:
   *                 type: string
   *                 maxLength: 200
   *                 description: Optional review title
   *               content:
   *                 type: string
   *                 maxLength: 2000
   *                 description: Optional review content
   *               isVerified:
   *                 type: boolean
   *                 description: Whether the reviewer purchased the song (auto-detected if not provided)
   *             example:
   *               songId: "550e8400-e29b-41d4-a716-446655440000"
   *               userId: "550e8400-e29b-41d4-a716-446655440001"
   *               rating: 5
   *               title: "Amazing AI-generated song!"
   *               content: "This is one of the best AI songs I've ever heard. The quality is incredible!"
   *     responses:
   *       201:
   *         description: Review created successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         review:
   *                           $ref: '#/components/schemas/Review'
   *                         averageRating:
   *                           type: number
   *                           format: float
   *                           description: New average rating for the song
   *       400:
   *         description: Bad request - Invalid input or user already reviewed this song
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: Song or user not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  createReview = asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = createReviewSchema.parse(req.body);

      const result = await reviewService.createReview(validatedData);

      res.status(201).json({
        success: true,
        data: {
          review: result.review,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in createReview controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Update an existing review
   * @swagger
   * /api/v1/reviews/{reviewId}:
   *   patch:
   *     tags: [Reviews]
   *     summary: Update a review
   *     description: Update an existing review. Users can only update their own reviews.
   *     operationId: updateReview
   *     parameters:
   *       - in: path
   *         name: reviewId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the review to update
   *       - in: header
   *         name: X-User-ID
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the user updating the review
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             properties:
   *               rating:
   *                 type: integer
   *                 minimum: 1
   *                 maximum: 5
   *                 description: Updated star rating (1-5)
   *               title:
   *                 type: string
   *                 maxLength: 200
   *                 description: Updated review title
   *               content:
   *                 type: string
   *                 maxLength: 2000
   *                 description: Updated review content
   *             example:
   *               rating: 4
   *               title: "Updated title"
   *               content: "Updated review content"
   *     responses:
   *       200:
   *         description: Review updated successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         review:
   *                           $ref: '#/components/schemas/Review'
   *       400:
   *         description: Bad request - Invalid input
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: Review not found or access denied
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  updateReview = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { reviewId } = req.params;
      const userId = req.headers['x-user-id'] as string;

      const validatedData = updateReviewSchema.parse(req.body);

      const result = await reviewService.updateReview(reviewId, userId, validatedData);

      res.status(200).json({
        success: true,
        data: {
          review: result.review,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in updateReview controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Delete a review
   * @swagger
   * /api/v1/reviews/{reviewId}:
   *   delete:
   *     tags: [Reviews]
   *     summary: Delete a review
   *     description: Delete an existing review. Users can only delete their own reviews.
   *     operationId: deleteReview
   *     parameters:
   *       - in: path
   *         name: reviewId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the review to delete
   *       - in: header
   *         name: X-User-ID
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the user deleting the review
   *     responses:
   *       200:
   *         description: Review deleted successfully
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/SuccessResponse'
   *       404:
   *         description: Review not found or access denied
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  deleteReview = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { reviewId } = req.params;
      const userId = req.headers['x-user-id'] as string;

      const result = await reviewService.deleteReview(reviewId, userId);

      res.status(200).json({
        success: true,
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in deleteReview controller:', error);
      throw error;
    }
  });

  /**
   * Get reviews for a song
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
   *         description: ID of the song to get reviews for
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number for pagination
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 10
   *         description: Number of reviews per page
   *       - in: query
   *         name: sortBy
   *         schema:
   *           type: string
   *           enum: [createdAt, rating, helpful]
   *           default: createdAt
   *         description: Field to sort reviews by
   *       - in: query
   *         name: sortOrder
   *         schema:
   *           type: string
   *           enum: [asc, desc]
   *           default: desc
   *         description: Sort order (ascending or descending)
   *     responses:
   *       200:
   *         description: Reviews retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         reviews:
   *                           type: array
   *                           items:
   *                             $ref: '#/components/schemas/Review'
   *                         pagination:
   *                           type: object
   *                           properties:
   *                             page:
   *                               type: integer
   *                             limit:
   *                               type: integer
   *                             total:
   *                               type: integer
   *                             totalPages:
   *                               type: integer
   *                             hasNext:
   *                               type: boolean
   *                             hasPrev:
   *                               type: boolean
   *                         stats:
   *                           type: object
   *                           properties:
   *                             averageRating:
   *                               type: number
   *                               format: float
   *                             totalReviews:
   *                               type: integer
   *       400:
   *         description: Bad request - Invalid parameters
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: Song not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  getSongReviews = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { songId } = req.params;
      const queryParams = {
        songId,
        ...req.query,
      };

      const validatedData = getReviewsSchema.parse(queryParams);

      const result = await reviewService.getSongReviews(
        validatedData.songId,
        validatedData.page,
        validatedData.limit,
        validatedData.sortBy,
        validatedData.sortOrder
      );

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getSongReviews controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Get review statistics for a song
   * @swagger
   * /api/v1/reviews/stats/{songId}:
   *   get:
   *     tags: [Reviews]
   *     summary: Get review statistics for a song
   *     description: Get comprehensive review statistics for a specific song including rating distribution and recent reviews.
   *     operationId: getReviewStats
   *     parameters:
   *       - in: path
   *         name: songId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the song to get stats for
   *     responses:
   *       200:
   *         description: Review statistics retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       $ref: '#/components/schemas/ReviewStats'
   *       404:
   *         description: Song not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  getReviewStats = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { songId } = req.params;

      const validatedData = reviewStatsSchema.parse({ songId });

      const result = await reviewService.getReviewStats(validatedData.songId);

      res.status(200).json({
        success: true,
        data: result.stats,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getReviewStats controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Get user's reviews
   * @swagger
   * /api/v1/reviews/user/{userId}:
   *   get:
   *     tags: [Reviews]
   *     summary: Get user's reviews
   *     description: Get all reviews written by a specific user.
   *     operationId: getUserReviews
   *     parameters:
   *       - in: path
   *         name: userId
   *         required: true
   *         schema:
   *           type: string
   *           format: uuid
   *         description: ID of the user to get reviews for
   *       - in: query
   *         name: page
   *         schema:
   *           type: integer
   *           minimum: 1
   *           default: 1
   *         description: Page number for pagination
   *       - in: query
   *         name: limit
   *         schema:
   *           type: integer
   *           minimum: 1
   *           maximum: 100
   *           default: 10
   *         description: Number of reviews per page
   *     responses:
   *       200:
   *         description: User reviews retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         reviews:
   *                           type: array
   *                           items:
   *                             $ref: '#/components/schemas/Review'
   *                         pagination:
   *                           type: object
   *                           properties:
   *                             page:
   *                               type: integer
   *                             limit:
   *                               type: integer
   *                             total:
   *                               type: integer
   *                             totalPages:
   *                               type: integer
   *                             hasNext:
   *                               type: boolean
   *                             hasPrev:
   *                               type: boolean
   *                         stats:
   *                           type: object
   *                           properties:
   *                             averageRating:
   *                               type: number
   *                               format: float
   *                             totalReviews:
   *                               type: integer
   *       400:
   *         description: Bad request - Invalid parameters
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: User not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  getUserReviews = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const queryParams = {
        userId,
        ...req.query,
      };

      const validatedData = getUserReviewsSchema.parse(queryParams);

      const result = await reviewService.getUserReviews(
        validatedData.userId,
        validatedData.page,
        validatedData.limit
      );

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getUserReviews controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Mark a review as helpful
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
   *         description: ID of the review to mark as helpful
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - userId
   *             properties:
   *               userId:
   *                 type: string
   *                 format: uuid
   *                 description: ID of the user marking the review as helpful
   *             example:
   *               userId: "550e8400-e29b-41d4-a716-446655440001"
   *     responses:
   *       200:
   *         description: Review marked as helpful successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         review:
   *                           $ref: '#/components/schemas/Review'
   *       400:
   *         description: Bad request - Invalid input
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       404:
   *         description: Review not found
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  markReviewHelpful = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { reviewId } = req.params;

      const validatedData = markHelpfulSchema.parse(req.body);

      const result = await reviewService.markReviewHelpful(reviewId, validatedData.userId);

      res.status(200).json({
        success: true,
        data: {
          review: result.review,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in markReviewHelpful controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Get batch review statistics
   * @swagger
   * /api/v1/reviews/batch/stats:
   *   post:
   *     tags: [Reviews]
   *     summary: Get batch review statistics
   *     description: Get review statistics for multiple songs in a single request. Useful for loading multiple song cards.
   *     operationId: getBatchReviewStats
   *     requestBody:
   *       required: true
   *       content:
   *         application/json:
   *           schema:
   *             type: object
   *             required:
   *               - songIds
   *             properties:
   *               songIds:
   *                 type: array
   *                 items:
   *                   type: string
   *                   format: uuid
   *                 minItems: 1
   *                 maxItems: 50
   *                 description: Array of song IDs to get stats for
   *             example:
   *               songIds:
   *                 - "550e8400-e29b-41d4-a716-446655440000"
   *                 - "550e8400-e29b-41d4-a716-446655440001"
   *                 - "550e8400-e29b-41d4-a716-446655440002"
   *     responses:
   *       200:
   *         description: Batch review statistics retrieved successfully
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       description: Review statistics keyed by song ID
   *                       additionalProperties:
   *                         type: object
   *                         properties:
   *                           averageRating:
   *                             type: number
   *                             format: float
   *                           totalReviews:
   *                             type: integer
   *                           verifiedReviews:
   *                             type: integer
   *       400:
   *         description: Bad request - Invalid input
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   *       500:
   *         description: Internal server error
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  getBatchReviewStats = asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = batchStatsSchema.parse(req.body);

      const result = await reviewService.getBatchReviewStats(validatedData.songIds);

      res.status(200).json({
        success: true,
        data: result,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getBatchReviewStats controller:', error);
      if (error instanceof z.ZodError) {
        throw new AppError(
          `Validation error: ${error.errors.map(e => e.message).join(', ')}`,
          400
        );
      }
      throw error;
    }
  });

  /**
   * Health check for review service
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
   *         content:
   *           application/json:
   *             schema:
   *               allOf:
   *                 - $ref: '#/components/schemas/SuccessResponse'
   *                 - type: object
   *                   properties:
   *                     data:
   *                       type: object
   *                       properties:
   *                         status:
   *                           type: string
   *                           example: healthy
   *                         service:
   *                           type: string
   *                           example: review-service
   *                         version:
   *                           type: string
   *                           example: 1.0.0
   *       503:
   *         description: Service unavailable
   *         content:
   *           application/json:
   *             schema:
   *               $ref: '#/components/schemas/Error'
   */
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Perform a simple database query to check health
      await reviewService.getReviewStats('00000000-0000-0000-0000-000000000000');

      res.status(200).json({
        success: true,
        data: {
          status: 'healthy',
          service: 'review-service',
          version: '1.0.0',
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Review service health check failed:', error);
      res.status(503).json({
        success: false,
        error: 'Service unavailable',
        service: 'review-service',
        timestamp: new Date().toISOString(),
      });
    }
  });
}

export const reviewController = new ReviewController();