import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { analyticsService } from './analyticsService';

export interface CreateReviewRequest {
  songId: string;
  userId: string;
  rating: number;
  title?: string;
  content?: string;
  isVerified?: boolean;
}

export interface UpdateReviewRequest {
  rating?: number;
  title?: string;
  content?: string;
}

export interface ReviewResponse {
  success: boolean;
  review?: any;
  message: string;
}

export interface ReviewStatsResponse {
  success: boolean;
  stats: {
    averageRating: number;
    totalReviews: number;
    ratingDistribution: {
      1: number;
      2: number;
      3: number;
      4: number;
      5: number;
    };
    verifiedReviews: number;
    recentReviews: any[];
  };
}

export interface ReviewsListResponse {
  success: boolean;
  reviews: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  stats: {
    averageRating: number;
    totalReviews: number;
  };
}

export class ReviewService {
  /**
   * Create a new review
   * @param reviewData - Review creation data
   * @returns Promise<ReviewResponse> - Review creation result
   */
  async createReview(reviewData: CreateReviewRequest): Promise<ReviewResponse> {
    try {
      const { songId, userId, rating, title, content, isVerified = false } = reviewData;

      // Validate input
      if (!songId || !userId || !rating) {
        throw new AppError('Song ID, user ID, and rating are required', 400);
      }

      if (rating < 1 || rating > 5) {
        throw new AppError('Rating must be between 1 and 5', 400);
      }

      // Check if song exists
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { id: true, title: true, purchasedBy: true }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true }
      });

      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Check if user has already reviewed this song
      const existingReview = await prisma.review.findFirst({
        where: { userId, songId },
        select: { id: true }
      });

      if (existingReview) {
        throw new AppError('You have already reviewed this song', 400);
      }

      // Check if user has purchased this song (for verified reviews)
      let verifiedStatus = isVerified;
      if (song.purchasedBy === userId) {
        verifiedStatus = true;
      }

      // Create review with transaction to update song's review count
      const result = await prisma.$transaction(async (tx) => {
        const review = await tx.review.create({
          data: {
            userId,
            songId,
            rating,
            title,
            content,
            isVerified: verifiedStatus,
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              }
            },
            song: {
              select: {
                id: true,
                title: true,
                artist: true,
                thumbnailUrl: true,
              }
            }
          }
        });

        // Update song's review count and calculate new average rating
        const allReviews = await tx.review.findMany({
          where: { songId },
          select: { rating: true }
        });

        const averageRating = allReviews.reduce((sum, review) => sum + review.rating, 0) / allReviews.length;

        await tx.song.update({
          where: { id: songId },
          data: {
            reviews: allReviews.length,
            // Note: In a real implementation, you might want to add an averageRating field to the Song model
          }
        });

        return { review, averageRating };
      });

      // Track analytics
      await analyticsService.trackReview(songId, userId, rating, {
        isVerified: verifiedStatus,
        hasTitle: !!title,
        hasContent: !!content,
        songTitle: song.title,
      });

      return {
        success: true,
        review: result.review,
        message: 'Review created successfully',
      };
    } catch (error) {
      console.error('Error creating review:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create review', 500);
    }
  }

  /**
   * Update an existing review
   * @param reviewId - Review ID
   * @param userId - User ID (for authorization)
   * @param updateData - Update data
   * @returns Promise<ReviewResponse> - Update result
   */
  async updateReview(reviewId: string, userId: string, updateData: UpdateReviewRequest): Promise<ReviewResponse> {
    try {
      if (!reviewId || !userId) {
        throw new AppError('Review ID and user ID are required', 400);
      }

      // Validate rating if provided
      if (updateData.rating && (updateData.rating < 1 || updateData.rating > 5)) {
        throw new AppError('Rating must be between 1 and 5', 400);
      }

      // Check if review exists and belongs to user
      const existingReview = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        include: {
          song: { select: { id: true, title: true } }
        }
      });

      if (!existingReview) {
        throw new AppError('Review not found or access denied', 404);
      }

      // Update review
      const updatedReview = await prisma.$transaction(async (tx) => {
        const review = await tx.review.update({
          where: { id: reviewId },
          data: {
            ...updateData,
            updatedAt: new Date(),
          },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              }
            },
            song: {
              select: {
                id: true,
                title: true,
                artist: true,
                thumbnailUrl: true,
              }
            }
          }
        });

        // Recalculate average rating for the song
        const allReviews = await tx.review.findMany({
          where: { songId: existingReview.songId },
          select: { rating: true }
        });

        const averageRating = allReviews.reduce((sum, review) => sum + review.rating, 0) / allReviews.length;

        await tx.song.update({
          where: { id: existingReview.songId },
          data: { reviews: allReviews.length }
        });

        return { review, averageRating };
      });

      // Track analytics
      await analyticsService.trackReviewUpdate(existingReview.songId, userId, {
        previousRating: existingReview.rating,
        newRating: updateData.rating || existingReview.rating,
        songTitle: existingReview.song.title,
      });

      return {
        success: true,
        review: updatedReview.review,
        message: 'Review updated successfully',
      };
    } catch (error) {
      console.error('Error updating review:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to update review', 500);
    }
  }

  /**
   * Delete a review
   * @param reviewId - Review ID
   * @param userId - User ID (for authorization)
   * @returns Promise<ReviewResponse> - Deletion result
   */
  async deleteReview(reviewId: string, userId: string): Promise<ReviewResponse> {
    try {
      if (!reviewId || !userId) {
        throw new AppError('Review ID and user ID are required', 400);
      }

      // Check if review exists and belongs to user
      const existingReview = await prisma.review.findFirst({
        where: { id: reviewId, userId },
        include: {
          song: { select: { id: true, title: true } }
        }
      });

      if (!existingReview) {
        throw new AppError('Review not found or access denied', 404);
      }

      // Delete review with transaction to update song's review count
      await prisma.$transaction(async (tx) => {
        await tx.review.delete({
          where: { id: reviewId }
        });

        // Update song's review count
        const remainingReviews = await tx.review.findMany({
          where: { songId: existingReview.songId },
          select: { rating: true }
        });

        await tx.song.update({
          where: { id: existingReview.songId },
          data: { reviews: remainingReviews.length }
        });
      });

      // Track analytics
      await analyticsService.trackReviewDelete(existingReview.songId, userId, {
        deletedRating: existingReview.rating,
        songTitle: existingReview.song.title,
      });

      return {
        success: true,
        message: 'Review deleted successfully',
      };
    } catch (error) {
      console.error('Error deleting review:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to delete review', 500);
    }
  }

  /**
   * Get reviews for a song with pagination
   * @param songId - Song ID
   * @param page - Page number
   * @param limit - Items per page
   * @param sortBy - Sort field
   * @param sortOrder - Sort order
   * @returns Promise<ReviewsListResponse> - Reviews list
   */
  async getSongReviews(
    songId: string,
    page: number = 1,
    limit: number = 10,
    sortBy: 'createdAt' | 'rating' | 'helpful' = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<ReviewsListResponse> {
    try {
      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      const skip = (page - 1) * limit;

      // Validate pagination
      if (page < 1 || limit < 1 || limit > 100) {
        throw new AppError('Invalid pagination parameters', 400);
      }

      // Get total count and reviews with pagination
      const [total, reviews] = await Promise.all([
        prisma.review.count({
          where: { songId }
        }),
        prisma.review.findMany({
          where: { songId },
          skip,
          take: limit,
          orderBy: { [sortBy]: sortOrder },
          include: {
            user: {
              select: {
                id: true,
                name: true,
                avatar: true,
              }
            }
          }
        })
      ]);

      const totalPages = Math.ceil(total / limit);
      const averageRating = reviews.length > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
        : 0;

      return {
        success: true,
        reviews,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
        stats: {
          averageRating: Math.round(averageRating * 10) / 10,
          totalReviews: total,
        },
      };
    } catch (error) {
      console.error('Error getting song reviews:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get song reviews', 500);
    }
  }

  /**
   * Get review statistics for a song
   * @param songId - Song ID
   * @returns Promise<ReviewStatsResponse> - Review statistics
   */
  async getReviewStats(songId: string): Promise<ReviewStatsResponse> {
    try {
      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      const reviews = await prisma.review.findMany({
        where: { songId },
        select: {
          rating: true,
          isVerified: true,
          createdAt: true,
        },
        orderBy: { createdAt: 'desc' }
      });

      const totalReviews = reviews.length;
      const averageRating = totalReviews > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
        : 0;

      // Calculate rating distribution
      const ratingDistribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      reviews.forEach(review => {
        ratingDistribution[review.rating as keyof typeof ratingDistribution]++;
      });

      const verifiedReviews = reviews.filter(review => review.isVerified).length;

      // Get recent reviews (last 5)
      const recentReviewIds = reviews.slice(0, 5).map(review => review.id);
      const recentReviews = recentReviewIds.length > 0
        ? await prisma.review.findMany({
            where: {
              id: { in: recentReviewIds }
            },
            include: {
              user: {
                select: {
                  id: true,
                  name: true,
                  avatar: true,
                }
              }
            },
            orderBy: { createdAt: 'desc' }
          })
        : [];

      return {
        success: true,
        stats: {
          averageRating: Math.round(averageRating * 10) / 10,
          totalReviews,
          ratingDistribution,
          verifiedReviews,
          recentReviews,
        },
      };
    } catch (error) {
      console.error('Error getting review stats:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get review statistics', 500);
    }
  }

  /**
   * Get user's reviews
   * @param userId - User ID
   * @param page - Page number
   * @param limit - Items per page
   * @returns Promise<ReviewsListResponse> - User's reviews
   */
  async getUserReviews(
    userId: string,
    page: number = 1,
    limit: number = 10
  ): Promise<ReviewsListResponse> {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const skip = (page - 1) * limit;

      const [total, reviews] = await Promise.all([
        prisma.review.count({
          where: { userId }
        }),
        prisma.review.findMany({
          where: { userId },
          skip,
          take: limit,
          orderBy: { createdAt: 'desc' },
          include: {
            song: {
              select: {
                id: true,
                title: true,
                artist: true,
                thumbnailUrl: true,
              }
            }
          }
        })
      ]);

      const totalPages = Math.ceil(total / limit);
      const averageRating = reviews.length > 0
        ? reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length
        : 0;

      return {
        success: true,
        reviews,
        pagination: {
          page,
          limit,
          total,
          totalPages,
          hasNext: page < totalPages,
          hasPrev: page > 1,
        },
        stats: {
          averageRating: Math.round(averageRating * 10) / 10,
          totalReviews: total,
        },
      };
    } catch (error) {
      console.error('Error getting user reviews:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get user reviews', 500);
    }
  }

  /**
   * Mark a review as helpful
   * @param reviewId - Review ID
   * @param userId - User ID (who finds it helpful)
   * @returns Promise<ReviewResponse> - Update result
   */
  async markReviewHelpful(reviewId: string, userId: string): Promise<ReviewResponse> {
    try {
      if (!reviewId || !userId) {
        throw new AppError('Review ID and user ID are required', 400);
      }

      // Check if review exists
      const review = await prisma.review.findUnique({
        where: { id: reviewId },
        select: { id: true, songId: true }
      });

      if (!review) {
        throw new AppError('Review not found', 404);
      }

      // In a real implementation, you might want to track which users found a review helpful
      // to prevent duplicate helpful votes. For now, we'll just increment the count.
      const updatedReview = await prisma.review.update({
        where: { id: reviewId },
        data: {
          helpful: {
            increment: 1
          }
        },
        include: {
          user: {
            select: {
              id: true,
              name: true,
              avatar: true,
            }
          }
        }
      });

      return {
        success: true,
        review: updatedReview,
        message: 'Review marked as helpful',
      };
    } catch (error) {
      console.error('Error marking review helpful:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to mark review as helpful', 500);
    }
  }

  /**
   * Get review summary for multiple songs (batch operation)
   * @param songIds - Array of song IDs
   * @returns Promise<Record<string, any>> - Review summary for each song
   */
  async getBatchReviewStats(songIds: string[]): Promise<Record<string, any>> {
    try {
      if (!songIds || songIds.length === 0) {
        return {};
      }

      const reviews = await prisma.review.findMany({
        where: {
          songId: { in: songIds }
        },
        select: {
          songId: true,
          rating: true,
          isVerified: true,
        }
      });

      // Group reviews by songId
      const reviewsBySong: Record<string, any[]> = {};
      reviews.forEach(review => {
        if (!reviewsBySong[review.songId]) {
          reviewsBySong[review.songId] = [];
        }
        reviewsBySong[review.songId].push(review);
      });

      // Calculate stats for each song
      const stats: Record<string, any> = {};
      songIds.forEach(songId => {
        const songReviews = reviewsBySong[songId] || [];
        const totalReviews = songReviews.length;
        const averageRating = totalReviews > 0
          ? songReviews.reduce((sum, review) => sum + review.rating, 0) / totalReviews
          : 0;
        const verifiedReviews = songReviews.filter(review => review.isVerified).length;

        stats[songId] = {
          averageRating: Math.round(averageRating * 10) / 10,
          totalReviews,
          verifiedReviews,
        };
      });

      return stats;
    } catch (error) {
      console.error('Error getting batch review stats:', error);
      throw new AppError('Failed to get batch review statistics', 500);
    }
  }
}

export const reviewService = new ReviewService();