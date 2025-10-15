import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { analyticsService } from './analyticsService';

export interface LikeRequest {
  songId: string;
  userId: string;
}

export interface LikeResponse {
  success: boolean;
  liked: boolean;
  likeCount: number;
  message: string;
}

export class LikeService {
  /**
   * Toggle like status for a song
   * @param songId - The ID of the song to like/unlike
   * @param userId - The ID of the user performing the action
   * @returns Promise<LikeResponse> - Result of the like operation
   */
  async toggleLike(songId: string, userId: string): Promise<LikeResponse> {
    try {
      // Validate input parameters
      if (!songId || !userId) {
        throw new AppError('Song ID and User ID are required', 400);
      }

      // Check if song exists
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { id: true, likes: true, isAvailable: true }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      if (!song.isAvailable) {
        throw new AppError('Song is not available for liking', 400);
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true }
      });

      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Check if user has already liked the song
      const existingLike = await prisma.like.findUnique({
        where: {
          userId_songId: {
            userId,
            songId
          }
        }
      });

      let liked: boolean;
      let likeCount: number;
      let message: string;

      if (existingLike) {
        // Unlike the song
        await prisma.$transaction(async (tx) => {
          // Delete the like record
          await tx.like.delete({
            where: {
              userId_songId: {
                userId,
                songId
              }
            }
          });

          // Decrement the song's like count
          await tx.song.update({
            where: { id: songId },
            data: {
              likes: {
                decrement: 1
              }
            }
          });
        });

        liked = false;
        likeCount = Math.max(0, song.likes - 1);
        message = 'Song unliked successfully';

        // Track analytics for unlike
        await analyticsService.trackUnlike(userId, songId);
      } else {
        // Like the song
        await prisma.$transaction(async (tx) => {
          // Create the like record
          await tx.like.create({
            data: {
              userId,
              songId
            }
          });

          // Increment the song's like count
          await tx.song.update({
            where: { id: songId },
            data: {
              likes: {
                increment: 1
              }
            }
          });
        });

        liked = true;
        likeCount = song.likes + 1;
        message = 'Song liked successfully';

        // Track analytics for like
        await analyticsService.trackLike(userId, songId);
      }

      return {
        success: true,
        liked,
        likeCount,
        message
      };
    } catch (error) {
      console.error('Error toggling like:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to toggle like status', 500);
    }
  }

  /**
   * Get like status for a song for a specific user
   * @param songId - The ID of the song
   * @param userId - The ID of the user
   * @returns Promise<{ liked: boolean; likeCount: number }> - Like status and count
   */
  async getLikeStatus(songId: string, userId: string): Promise<{ liked: boolean; likeCount: number }> {
    try {
      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      // Get song like count
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { likes: true }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      // Check if user has liked the song (if userId provided)
      let liked = false;
      if (userId) {
        const like = await prisma.like.findUnique({
          where: {
            userId_songId: {
              userId,
              songId
            }
          }
        });
        liked = !!like;
      }

      return {
        liked,
        likeCount: song.likes
      };
    } catch (error) {
      console.error('Error getting like status:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get like status', 500);
    }
  }

  /**
   * Get all songs liked by a user
   * @param userId - The ID of the user
   * @param page - Page number for pagination
   * @param limit - Number of items per page
   * @returns Promise<{ songs: Song[]; total: number; page: number; totalPages: number }> - Liked songs with pagination
   */
  async getUserLikedSongs(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<{
    songs: any[];
    total: number;
    page: number;
    totalPages: number;
  }> {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const skip = (page - 1) * limit;

      // Get total count of liked songs
      const total = await prisma.like.count({
        where: { userId }
      });

      // Get liked songs with pagination
      const likes = await prisma.like.findMany({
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
              genre: true,
              description: true,
              price: true,
              thumbnailUrl: true,
              previewUrl: true,
              likes: true,
              reviews: true,
              createdAt: true
            }
          }
        }
      });

      const songs = likes.map(like => like.song);
      const totalPages = Math.ceil(total / limit);

      return {
        songs,
        total,
        page,
        totalPages
      };
    } catch (error) {
      console.error('Error getting user liked songs:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get liked songs', 500);
    }
  }

  /**
   * Get like statistics for a song
   * @param songId - The ID of the song
   * @returns Promise<{ totalLikes: number; likedByUsers: Array<{ userId: string; createdAt: Date }> }> - Like statistics
   */
  async getSongLikeStats(songId: string): Promise<{
    totalLikes: number;
    recentLikes: Array<{ userId: string; createdAt: Date }>;
  }> {
    try {
      if (!songId) {
        throw new AppError('Song ID is required', 400);
      }

      // Get total likes from song record
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { likes: true }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      // Get recent likes (last 10)
      const recentLikes = await prisma.like.findMany({
        where: { songId },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          userId: true,
          createdAt: true
        }
      });

      return {
        totalLikes: song.likes,
        recentLikes
      };
    } catch (error) {
      console.error('Error getting song like stats:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get like statistics', 500);
    }
  }

  /**
   * Bulk unlike songs for a user (useful for account deletion)
   * @param userId - The ID of the user
   * @returns Promise<number> - Number of songs unliked
   */
  async bulkUnlikeSongs(userId: string): Promise<number> {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      // Get all likes for the user
      const likes = await prisma.like.findMany({
        where: { userId },
        select: { songId: true }
      });

      // Delete all likes and update song counts
      let deletedCount = 0;
      await prisma.$transaction(async (tx) => {
        // Delete all likes for the user
        const result = await tx.like.deleteMany({
          where: { userId }
        });
        deletedCount = result.count;

        // Update like counts for all affected songs
        for (const like of likes) {
          await tx.song.update({
            where: { id: like.songId },
            data: {
              likes: {
                decrement: 1
              }
            }
          });
        }
      });

      return deletedCount;
    } catch (error) {
      console.error('Error bulk unliking songs:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to bulk unlike songs', 500);
    }
  }
}

export const likeService = new LikeService();