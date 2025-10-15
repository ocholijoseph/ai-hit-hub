import { Router } from 'express';
import { authMiddleware } from '../middleware/auth';
import { SongController } from '../controllers/songController';

const router = Router();

// Public routes (no authentication required)
router.get('/', SongController.getSongs);
router.get('/genre/:genre', SongController.getSongsByGenre);
router.get('/popular', SongController.getPopularSongs);

// Song-specific routes
router.get('/:id', SongController.getSongById);
router.get('/:id/preview', SongController.getPreviewUrl);

// Protected routes (authentication required)
router.get('/:id/access-check', authMiddleware, SongController.checkAccess);

// Purchase flow routes
router.post('/:id/reserve', authMiddleware, SongController.createReservation);
router.delete('/:id/reserve/:reservationId', SongController.releaseReservation);

export default router;