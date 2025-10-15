import { Request, Response } from 'express';
import { z } from 'zod';
import { likeService, LikeRequest } from '../services/likeService';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../middleware/errorHandler';

// Validation schemas
const toggleLikeSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  userId: z.string().uuid('Invalid user ID format'),
});

const getLikeStatusSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  userId: z.string().uuid('Invalid user ID format').optional(),
});

const getUserLikedSongsSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

export class LikeController {
  /**
   * Toggle like status for a song
   * POST /api/like
   */
  toggleLike = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Validate request body
      const validatedData = toggleLikeSchema.parse(req.body) as LikeRequest;

      // Toggle like status
      const result = await likeService.toggleLike(
        validatedData.songId,
        validatedData.userId
      );

      // Return success response
      res.status(200).json({
        success: true,
        data: {
          liked: result.liked,
          likeCount: result.likeCount,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in toggleLike controller:', error);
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
   * Get like status for a song
   * GET /api/like/status?songId=xxx&userId=xxx
   */
  getLikeStatus = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Validate query parameters
      const { songId, userId } = getLikeStatusSchema.parse(req.query);

      // Get like status
      const result = await likeService.getLikeStatus(songId, userId || '');

      // Return success response
      res.status(200).json({
        success: true,
        data: {
          liked: result.liked,
          likeCount: result.likeCount,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getLikeStatus controller:', error);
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
   * Get all songs liked by a user
   * GET /api/like/user/:userId?page=1&limit=20
   */
  getUserLikedSongs = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const { page, limit } = getUserLikedSongsSchema.parse({
        userId,
        ...req.query,
      });

      // Get user's liked songs
      const result = await likeService.getUserLikedSongs(userId, page, limit);

      // Return success response
      res.status(200).json({
        success: true,
        data: {
          songs: result.songs,
          pagination: {
            page: result.page,
            limit,
            total: result.total,
            totalPages: result.totalPages,
            hasNext: result.page < result.totalPages,
            hasPrev: result.page > 1,
          },
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getUserLikedSongs controller:', error);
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
   * Get like statistics for a song
   * GET /api/like/stats/:songId
   */
  getSongLikeStats = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { songId } = req.params;

      // Validate songId
      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      // Get song like statistics
      const result = await likeService.getSongLikeStats(songId);

      // Return success response
      res.status(200).json({
        success: true,
        data: {
          totalLikes: result.totalLikes,
          recentLikes: result.recentLikes,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getSongLikeStats controller:', error);
      throw error;
    }
  });

  /**
   * Bulk unlike songs for a user (admin use)
   * DELETE /api/like/user/:userId/bulk
   */
  bulkUnlikeSongs = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;

      // Validate userId
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      // Bulk unlike songs
      const deletedCount = await likeService.bulkUnlikeSongs(userId);

      // Return success response
      res.status(200).json({
        success: true,
        data: {
          deletedCount,
        },
        message: `Successfully unliked ${deletedCount} songs`,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in bulkUnlikeSongs controller:', error);
      throw error;
    }
  });

  /**
   * Health check for like service
   * GET /api/like/health
   */
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Perform a simple database query to check health
      await likeService.getLikeStatus('00000000-0000-0000-0000-000000000000', '');

      res.status(200).json({
        success: true,
        status: 'healthy',
        service: 'like-service',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
      });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(503).json({
        success: false,
        status: 'unhealthy',
        service: 'like-service',
        timestamp: new Date().toISOString(),
        error: 'Service unavailable',
      });
    }
  });

  /**
   * Get like analytics (admin use)
   * GET /api/like/analytics?songId=xxx&timeRange=30d
   */
  getLikeAnalytics = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { songId, timeRange = '30d' } = req.query;

      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      // This would typically call an analytics service
      // For now, return basic statistics
      const stats = await likeService.getSongLikeStats(songId as string);

      res.status(200).json({
        success: true,
        data: {
          songId,
          timeRange,
          totalLikes: stats.totalLikes,
          recentLikesCount: stats.recentLikes.length,
          recentLikes: stats.recentLikes,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getLikeAnalytics controller:', error);
      throw error;
    }
  });
}

export const likeController = new LikeController();