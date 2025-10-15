import { prisma } from '../config/prisma';
import { AudioFormat, AudioType } from '@prisma/client';
import { AppError } from '../middleware/errorHandler';
import { s3Config } from '../config/aws';

export class SongService {
  // Get all available songs with pagination and filtering
  async getSongs(params: {
    page?: number;
    limit?: number;
    genre?: string;
    minPrice?: number;
    maxPrice?: number;
    search?: string;
    sortBy?: 'title' | 'artist' | 'genre' | 'price' | 'createdAt' | 'popularity';
    sortOrder?: 'asc' | 'desc';
  }) {
    const {
      page = 1,
      limit = 20,
      genre,
      minPrice,
      maxPrice,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = params;

    const skip = (page - 1) * limit;

    const where: any = {
      isAvailable: true,
      sold: false,
    };

    // Add genre filter
    if (genre) {
      where.genre = {
        contains: genre,
        mode: 'insensitive',
      };
    }

    // Add price range filter
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) {
        where.price.gte = minPrice;
      }
      if (maxPrice !== undefined) {
        where.price.lte = maxPrice;
      }
    }

    // Add search filter
    if (search) {
      where.OR = [
        {
          title: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          artist: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          genre: {
            contains: search,
            mode: 'insensitive',
          },
        },
        {
          tags: {
            hasSome: {
              string: {
                contains: search,
                mode: 'insensitive',
              },
            },
          },
        },
      ];
    }

    const orderBy: any = {};
    orderBy[sortBy] = sortOrder;

    const [songs, total] = await Promise.all([
      prisma.song.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        select: {
          id: true,
          title: true,
          artist: true,
          genre: true,
          description: true,
          price: true,
          thumbnailUrl: true,
          previewUrl: true,
          fullSongUrl: true,
          likes: true,
          reviews: true,
          sold: true,
          createdAt: true,
        },
      }),
      prisma.song.count({ where }),
    ]);

    return {
      songs,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
        hasNext: page * limit < total,
        hasPrev: page > 1,
      },
    };
  }

  // Get song by ID
  async getSongById(id: string) {
    const song = await prisma.song.findUnique({
      where: { id, isAvailable: true, sold: false },
      select: {
        id: true,
        title: true,
        artist: true,
        genre: true,
        description: true,
        price: true,
        thumbnailUrl: true,
        previewUrl: true,
        fullSongUrl: true,
        likes: true,
        reviews: true,
        sold: true,
        createdAt: true,
        updatedAt: true,
      },
    });

    if (!song) {
      throw new AppError('Song not found', 404);
    }

    return song;
  }

  // Check if preview file exists
  async getPreviewUrl(songId: string, format: AudioFormat = AudioFormat.MP3) {
    const song = await prisma.song.findUnique({
      where: { id: songId },
      select: { previewUrl: true, availableFormats: true },
    });

    if (!song) {
      throw new AppError('Song not found', 404);
    }

    // Check if the requested format is available
    if (!song.availableFormats.includes(format)) {
      throw new AppError(`Format ${format} not available for this song`, 400);
    }

    // Generate signed URL for the preview
    const previewKey = `${song.previewUrl}.${format}`;

    try {
      const signedUrl = await this.generateSignedUrl(previewKey);
      return signedUrl;
    } catch (error) {
      throw new AppError('Failed to generate preview URL', 500);
    }
  }

  // Helper method to generate signed URL
  private async generateSignedUrl(key: string): Promise<string> {
    const { generateSignedUrl } = await import('../config/aws');
    return generateSignedUrl(key, 3600); // 1 hour expiry
  }

  // Check if full file exists (for download verification)
  async getFullAccess(userId: string, songId: string): Promise<boolean> {
    const [song, purchase] = await Promise.all([
      prisma.song.findUnique({
        where: { id: songId },
        select: { id: true, isAvailable: true, purchasedBy: true },
      }),
      prisma.purchase.findFirst({
        where: {
          userId,
          songId,
          status: 'COMPLETED',
        },
      }),
    ]);

    // User has access if they purchased the song
    return !!(song && purchase && song.purchasedBy === userId && !song.isAvailable);
  }

  // Create song reservation (for purchase flow)
  async createReservation(songId: string, userId: string, expiresMinutes: number = 10) {
    const existingReservation = await prisma.songReservation.findFirst({
      where: {
        songId,
        expiresAt: {
          gt: new Date(),
        },
      },
    });

    if (existingReservation) {
      throw new AppError('Song is currently reserved by another user', 409);
    }

    const expiresAt = new Date(Date.now() + expiresMinutes * 60 * 1000);

    const reservation = await prisma.songReservation.create({
      data: {
        songId,
        userId,
        expiresAt,
      },
      });

    return reservation;
  }

  // Release song reservation
  async releaseReservation(reservationId: string) {
    await prisma.songReservation.delete({
      where: { id: reservationId },
    });
  }

  // Get popular songs (for analytics)
  async getPopularSongs(limit: number = 10) {
    const songs = await prisma.song.findMany({
      where: { isAvailable: true, sold: false },
      take: limit,
      orderBy: {
        purchases: {
          _count: 'desc',
        },
      },
      include: {
        _count: {
          select: {
            _all: true,
          },
        },
      },
    });

    return songs;
  }

  // Get songs by genre
  async getSongsByGenre(genre: string, limit: number = 20) {
    return prisma.song.findMany({
      where: { genre, isAvailable: true, sold: false },
      take: limit,
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        title: true,
        artist: true,
        genre: true,
        description: true,
        price: true,
        thumbnailUrl: true,
        previewUrl: true,
        fullSongUrl: true,
        likes: true,
        reviews: true,
        sold: true,
        createdAt: true,
      },
    });
  }
}