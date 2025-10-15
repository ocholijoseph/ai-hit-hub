import { likeService } from '../services/likeService';
import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';

// Mock Prisma
jest.mock('../config/prisma', () => ({
  prisma: {
    song: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
    user: {
      findUnique: jest.fn(),
    },
    like: {
      findUnique: jest.fn(),
      create: jest.fn(),
      delete: jest.fn(),
      findMany: jest.fn(),
      count: jest.fn(),
      deleteMany: jest.fn(),
    },
    $transaction: jest.fn(),
  },
}));

// Mock analytics service
jest.mock('../services/analyticsService', () => ({
  analyticsService: {
    trackLike: jest.fn(),
    trackUnlike: jest.fn(),
  },
}));

describe('LikeService', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  describe('toggleLike', () => {
    const mockSongId = 'song-123';
    const mockUserId = 'user-123';

    it('should like a song successfully', async () => {
      // Mock song exists with 5 likes
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 5,
        isAvailable: true,
      });

      // Mock user exists
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUserId,
      });

      // Mock no existing like
      (prisma.like.findUnique as jest.Mock).mockResolvedValue(null);

      // Mock transaction success
      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          like: {
            create: jest.fn().mockResolvedValue({ id: 'like-123' }),
          },
          song: {
            update: jest.fn().mockResolvedValue({ likes: 6 }),
          },
        };
        await callback(tx);
      });

      const result = await likeService.toggleLike(mockSongId, mockUserId);

      expect(result).toEqual({
        success: true,
        liked: true,
        likeCount: 6,
        message: 'Song liked successfully',
      });

      expect(prisma.like.create).toHaveBeenCalledWith({
        data: {
          userId: mockUserId,
          songId: mockSongId,
        },
      });

      expect(prisma.song.update).toHaveBeenCalledWith({
        where: { id: mockSongId },
        data: { likes: { increment: 1 } },
      });
    });

    it('should unlike a song successfully', async () => {
      // Mock song exists with 5 likes
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 5,
        isAvailable: true,
      });

      // Mock user exists
      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUserId,
      });

      // Mock existing like
      (prisma.like.findUnique as jest.Mock).mockResolvedValue({
        id: 'like-123',
        userId: mockUserId,
        songId: mockSongId,
      });

      // Mock transaction success
      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        const tx = {
          like: {
            delete: jest.fn().mockResolvedValue({ id: 'like-123' }),
          },
          song: {
            update: jest.fn().mockResolvedValue({ likes: 4 }),
          },
        };
        await callback(tx);
      });

      const result = await likeService.toggleLike(mockSongId, mockUserId);

      expect(result).toEqual({
        success: true,
        liked: false,
        likeCount: 4,
        message: 'Song unliked successfully',
      });

      expect(prisma.like.delete).toHaveBeenCalledWith({
        where: {
          userId_songId: {
            userId: mockUserId,
            songId: mockSongId,
          },
        },
      });

      expect(prisma.song.update).toHaveBeenCalledWith({
        where: { id: mockSongId },
        data: { likes: { decrement: 1 } },
      });
    });

    it('should throw error when song is not found', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(likeService.toggleLike(mockSongId, mockUserId))
        .rejects.toThrow(new AppError('Song not found', 404));
    });

    it('should throw error when song is not available', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 5,
        isAvailable: false,
      });

      await expect(likeService.toggleLike(mockSongId, mockUserId))
        .rejects.toThrow(new AppError('Song is not available for liking', 400));
    });

    it('should throw error when user is not found', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 5,
        isAvailable: true,
      });

      (prisma.user.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(likeService.toggleLike(mockSongId, mockUserId))
        .rejects.toThrow(new AppError('User not found', 404));
    });

    it('should throw error for invalid input', async () => {
      await expect(likeService.toggleLike('', mockUserId))
        .rejects.toThrow(new AppError('Song ID and User ID are required', 400));

      await expect(likeService.toggleLike(mockSongId, ''))
        .rejects.toThrow(new AppError('Song ID and User ID are required', 400));
    });

    it('should handle database transaction errors', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 5,
        isAvailable: true,
      });

      (prisma.user.findUnique as jest.Mock).mockResolvedValue({
        id: mockUserId,
      });

      (prisma.like.findUnique as jest.Mock).mockResolvedValue(null);

      (prisma.$transaction as jest.Mock).mockRejectedValue(new Error('Database error'));

      await expect(likeService.toggleLike(mockSongId, mockUserId))
        .rejects.toThrow(new AppError('Failed to toggle like status', 500));
    });
  });

  describe('getLikeStatus', () => {
    const mockSongId = 'song-123';
    const mockUserId = 'user-123';

    it('should return like status and count', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 10,
      });

      (prisma.like.findUnique as jest.Mock).mockResolvedValue({
        id: 'like-123',
        userId: mockUserId,
        songId: mockSongId,
      });

      const result = await likeService.getLikeStatus(mockSongId, mockUserId);

      expect(result).toEqual({
        liked: true,
        likeCount: 10,
      });
    });

    it('should return false liked status when user has not liked', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 10,
      });

      (prisma.like.findUnique as jest.Mock).mockResolvedValue(null);

      const result = await likeService.getLikeStatus(mockSongId, mockUserId);

      expect(result).toEqual({
        liked: false,
        likeCount: 10,
      });
    });

    it('should return false liked status when no userId provided', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue({
        id: mockSongId,
        likes: 10,
      });

      const result = await likeService.getLikeStatus(mockSongId);

      expect(result).toEqual({
        liked: false,
        likeCount: 10,
      });

      expect(prisma.like.findUnique).not.toHaveBeenCalled();
    });

    it('should throw error when song is not found', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(likeService.getLikeStatus(mockSongId, mockUserId))
        .rejects.toThrow(new AppError('Song not found', 404));
    });

    it('should throw error for invalid songId', async () => {
      await expect(likeService.getLikeStatus('', mockUserId))
        .rejects.toThrow(new AppError('Song ID is required', 400));
    });
  });

  describe('getUserLikedSongs', () => {
    const mockUserId = 'user-123';

    it('should return paginated liked songs', async () => {
      const mockLikes = [
        {
          id: 'like-1',
          song: {
            id: 'song-1',
            title: 'Song 1',
            artist: 'Artist 1',
            genre: 'Pop',
            likes: 10,
          },
        },
        {
          id: 'like-2',
          song: {
            id: 'song-2',
            title: 'Song 2',
            artist: 'Artist 2',
            genre: 'Rock',
            likes: 15,
          },
        },
      ];

      (prisma.like.count as jest.Mock).mockResolvedValue(25);
      (prisma.like.findMany as jest.Mock).mockResolvedValue(mockLikes);

      const result = await likeService.getUserLikedSongs(mockUserId, 1, 20);

      expect(result).toEqual({
        songs: mockLikes.map(like => like.song),
        total: 25,
        page: 1,
        totalPages: 2,
      });

      expect(prisma.like.count).toHaveBeenCalledWith({ where: { userId: mockUserId } });
      expect(prisma.like.findMany).toHaveBeenCalledWith({
        where: { userId: mockUserId },
        skip: 0,
        take: 20,
        orderBy: { createdAt: 'desc' },
        include: {
          song: {
            select: expect.any(Object),
          },
        },
      });
    });

    it('should throw error for invalid userId', async () => {
      await expect(likeService.getUserLikedSongs(''))
        .rejects.toThrow(new AppError('User ID is required', 400));
    });
  });

  describe('getSongLikeStats', () => {
    const mockSongId = 'song-123';

    it('should return song like statistics', async () => {
      const mockSong = {
        id: mockSongId,
        likes: 100,
      };

      const mockRecentLikes = [
        { userId: 'user-1', createdAt: new Date() },
        { userId: 'user-2', createdAt: new Date() },
      ];

      (prisma.song.findUnique as jest.Mock).mockResolvedValue(mockSong);
      (prisma.like.findMany as jest.Mock).mockResolvedValue(mockRecentLikes);

      const result = await likeService.getSongLikeStats(mockSongId);

      expect(result).toEqual({
        totalLikes: 100,
        recentLikes: mockRecentLikes,
      });

      expect(prisma.like.findMany).toHaveBeenCalledWith({
        where: { songId: mockSongId },
        take: 10,
        orderBy: { createdAt: 'desc' },
        select: {
          userId: true,
          createdAt: true,
        },
      });
    });

    it('should throw error when song is not found', async () => {
      (prisma.song.findUnique as jest.Mock).mockResolvedValue(null);

      await expect(likeService.getSongLikeStats(mockSongId))
        .rejects.toThrow(new AppError('Song not found', 404));
    });

    it('should throw error for invalid songId', async () => {
      await expect(likeService.getSongLikeStats(''))
        .rejects.toThrow(new AppError('Song ID is required', 400));
    });
  });

  describe('bulkUnlikeSongs', () => {
    const mockUserId = 'user-123';

    it('should bulk unlike all songs for a user', async () => {
      const mockLikes = [
        { songId: 'song-1' },
        { songId: 'song-2' },
        { songId: 'song-3' },
      ];

      (prisma.like.findMany as jest.Mock).mockResolvedValue(mockLikes);

      const mockTx = {
        like: {
          deleteMany: jest.fn().mockResolvedValue({ count: 3 }),
        },
        song: {
          update: jest.fn(),
        },
      };

      (prisma.$transaction as jest.Mock).mockImplementation(async (callback) => {
        await callback(mockTx);
      });

      const result = await likeService.bulkUnlikeSongs(mockUserId);

      expect(result).toBe(3);
      expect(mockTx.like.deleteMany).toHaveBeenCalledWith({ where: { userId: mockUserId } });
      expect(mockTx.song.update).toHaveBeenCalledTimes(3);
    });

    it('should throw error for invalid userId', async () => {
      await expect(likeService.bulkUnlikeSongs(''))
        .rejects.toThrow(new AppError('User ID is required', 400));
    });
  });
});