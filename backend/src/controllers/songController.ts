import { Request, Response } from 'express';
import { z } from 'zod';
import { songSearchSchema } from '../../shared/validation';
import { SongService } from '../services/songService';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../middleware/errorHandler';

export class SongController {
  // GET /api/songs - Get all available songs
  getSongs = asyncHandler(async (req: Request, res: Response) => {
    const params = songSearchSchema.parse(req.query);
    const result = await SongService.getSongs(params);

    res.status(200).json({
      success: true,
      data: result.songs,
      pagination: result.pagination,
    });
  });

  // GET /api/songs/:id - Get song details
  getSongById = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;

    const song = await SongService.getSongById(id);

    res.status(200).json({
      success: true,
      data: song,
    });
  });

  // GET /api/songs/:id/preview - Get song preview URL
  getPreviewUrl = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { format = 'mp3' } = req.query as { format?: string };

    // Validate format
    const validFormats = ['mp3', 'wav', 'flac', 'aac'];
    if (!validFormats.includes(format)) {
      throw new AppError('Invalid audio format', 400);
    }

    const previewUrl = await SongService.getPreviewUrl(id, format as any);

    res.status(200).json({
      success: true,
      data: {
        previewUrl,
        format,
        expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(), // 1 hour
      },
    });
  });

  // GET /api/songs/genre/:genre - Get songs by genre
  getSongsByGenre = asyncHandler(async (req: Request, res: Response) => {
    const { genre } = req.params;
    const { limit = '20' } = req.query as { limit?: string };

    const songs = await SongService.getSongsByGenre(genre, parseInt(limit));

    res.status(200).json({
      success: true,
      data: songs,
    });
  });

  // GET /api/songs/popular - Get popular songs
  getPopularSongs = asyncHandler(async (req: Request, res: Response) => {
    const { limit = '10' } = req.query as { limit?: string };

    const songs = await SongService.getPopularSongs(parseInt(limit));

    res.status(200).json({
      success: true,
      data: songs,
    });
  });

  // POST /api/songs/:id/reserve - Create song reservation (for purchase flow)
  createReservation = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const { userId } = req.body;
    const { expiresMinutes = 10 } = req.body;

    if (!userId) {
      throw new AppError('User ID is required', 400);
    }

    const reservation = await SongService.createReservation(id, userId, expiresMinutes);

    res.status(201).json({
      success: true,
      data: {
        reservation,
        expiresAt: reservation.expiresAt,
      },
    });
  });

  // DELETE /api/songs/:id/reserve/:reservationId - Release song reservation
  releaseReservation = asyncHandler(async (req: Request, res: Response) => {
    const { reservationId } = req.params;

    await SongService.releaseReservation(reservationId);

    res.status(200).json({
      success: true,
      message: 'Reservation released',
    });
  });

  // GET /api/songs/:id/access-check - Check if user has access to song
  checkAccess = asyncHandler(async (req: Request, res: Response) => {
    const { id } = req.params;
    const userId = req.user?.id; // Will be populated by auth middleware

    if (!userId) {
      return res.status(200).json({
        success: true,
        hasAccess: false,
        reason: 'Not authenticated',
      });
    }

    const hasAccess = await SongService.getFullAccess(userId, id);

    res.status(200).json({
      success: true,
      hasAccess,
    });
  });
}