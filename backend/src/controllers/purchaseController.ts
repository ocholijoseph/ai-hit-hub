import { Request, Response } from 'express';
import { z } from 'zod';
import { purchaseService } from '../services/purchaseService';
import { asyncHandler } from '../middleware/errorHandler';
import { AppError } from '../middleware/errorHandler';

// Validation schemas
const createPurchaseSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  userId: z.string().uuid('Invalid user ID format'),
  amount: z.number().positive('Amount must be greater than 0'),
  currency: z.string().default('USD'),
  paymentMethodId: z.string().optional(),
});

const getUserPurchasesSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
});

const checkoutSessionSchema = z.object({
  songId: z.string().uuid('Invalid song ID format'),
  userId: z.string().uuid('Invalid user ID format'),
  successUrl: z.string().url().optional(),
  cancelUrl: z.string().url().optional(),
});

const downloadLinksSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
  songId: z.string().uuid('Invalid song ID format'),
});

const extendAccessSchema = z.object({
  userId: z.string().uuid('Invalid user ID format'),
  songId: z.string().uuid('Invalid song ID format'),
  days: z.coerce.number().min(1).max(365).default(30),
});

export class PurchaseController {
  /**
   * Create a new purchase
   * POST /api/purchases
   */
  createPurchase = asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = createPurchaseSchema.parse(req.body);

      const result = await purchaseService.createPurchase(validatedData);

      res.status(201).json({
        success: true,
        data: {
          purchase: result.purchase,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in createPurchase controller:', error);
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
   * Get user's purchase history
   * GET /api/purchases/user/:userId
   */
  getUserPurchases = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const { page, limit } = getUserPurchasesSchema.parse({
        userId,
        ...req.query,
      });

      const result = await purchaseService.getUserPurchases(userId, page, limit);

      res.status(200).json({
        success: true,
        data: {
          purchases: result.purchases,
          pagination: result.pagination,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getUserPurchases controller:', error);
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
   * Check if user has purchased a specific song
   * GET /api/purchases/check?userId=xxx&songId=xxx
   */
  checkPurchaseStatus = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId, songId } = req.query;

      if (!userId || !songId) {
        throw new AppError('User ID and Song ID are required', 400);
      }

      const hasPurchased = await purchaseService.hasUserPurchasedSong(
        userId as string,
        songId as string
      );

      res.status(200).json({
        success: true,
        data: {
          hasPurchased,
        },
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in checkPurchaseStatus controller:', error);
      throw error;
    }
  });

  /**
   * Create a Stripe checkout session
   * POST /api/purchases/checkout
   */
  createCheckoutSession = asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = checkoutSessionSchema.parse(req.body);

      const result = await purchaseService.createCheckoutSession(validatedData);

      res.status(200).json({
        success: true,
        data: {
          sessionId: result.sessionId,
          checkoutUrl: result.checkoutUrl,
        },
        message: result.message,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in createCheckoutSession controller:', error);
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
   * Handle Stripe webhook for checkout completion
   * POST /api/purchases/webhook/stripe
   */
  handleStripeWebhook = asyncHandler(async (req: Request, res: Response) => {
    try {
      // This endpoint should handle raw body for Stripe webhook verification
      // For now, we'll implement a basic version

      const sig = req.headers['stripe-signature'];
      if (!sig) {
        throw new AppError('No Stripe signature found', 400);
      }

      // In production, you should verify the webhook signature
      // const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
      // const event = stripe.webhooks.constructEvent(req.body, sig, webhookSecret);

      // For now, we'll parse the body manually (this is NOT recommended for production)
      let event;
      try {
        event = JSON.parse(req.body as string);
      } catch (error) {
        throw new AppError('Invalid webhook payload', 400);
      }

      // Handle checkout.session.completed event
      if (event.type === 'checkout.session.completed') {
        const session = event.data.object;

        if (session.metadata?.songId && session.metadata?.userId) {
          await purchaseService.handleWebhookSuccess(session.id);
        }
      }

      res.status(200).json({ received: true });
    } catch (error) {
      console.error('Error in handleStripeWebhook controller:', error);
      // Webhook errors should return 200 to avoid retry loops
      res.status(200).json({ received: true });
    }
  });

  /**
   * Get download links for a purchased song
   * GET /api/purchases/download
   */
  getDownloadLinks = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId, songId } = downloadLinksSchema.parse(req.query);

      const downloadLinks = await purchaseService.getDownloadLinks(
        userId,
        songId
      );

      res.status(200).json({
        success: true,
        data: downloadLinks,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getDownloadLinks controller:', error);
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
   * Extend download access for a purchase
   * POST /api/purchases/extend-access
   */
  extendDownloadAccess = asyncHandler(async (req: Request, res: Response) => {
    try {
      const validatedData = extendAccessSchema.parse(req.body);

      await purchaseService.extendDownloadAccess(
        validatedData.userId,
        validatedData.songId,
        validatedData.days
      );

      res.status(200).json({
        success: true,
        message: 'Download access extended successfully',
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in extendDownloadAccess controller:', error);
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
   * Get purchase statistics
   * GET /api/purchases/stats
   */
  getPurchaseStats = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { timeframe = '30d' } = req.query;

      // This would typically query an analytics database
      // For now, return basic statistics

      const stats = {
        totalPurchases: 0,
        totalRevenue: 0,
        averageOrderValue: 0,
        popularGenres: [],
        recentPurchases: [],
      };

      res.status(200).json({
        success: true,
        data: stats,
        timeframe,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getPurchaseStats controller:', error);
      throw error;
    }
  });

  /**
   * Get purchase analytics for a specific user
   * GET /api/purchases/analytics/user/:userId
   */
  getUserPurchaseAnalytics = asyncHandler(async (req: Request, res: Response) => {
    try {
      const { userId } = req.params;
      const { timeframe = '30d' } = req.query;

      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      // This would typically query an analytics database
      const analytics = {
        totalSpent: 0,
        totalPurchases: 0,
        favoriteGenres: [],
        purchaseHistory: [],
        averageOrderValue: 0,
      };

      res.status(200).json({
        success: true,
        data: analytics,
        timeframe,
        timestamp: new Date().toISOString(),
      });
    } catch (error) {
      console.error('Error in getUserPurchaseAnalytics controller:', error);
      throw error;
    }
  });

  /**
   * Health check for purchase service
   * GET /api/purchases/health
   */
  healthCheck = asyncHandler(async (req: Request, res: Response) => {
    try {
      // Perform a simple database query to check health
      await purchaseService.hasUserPurchasedSong(
        '00000000-0000-0000-0000-000000000000',
        '00000000-0000-0000-0000-000000000000'
      );

      res.status(200).json({
        success: true,
        status: 'healthy',
        service: 'purchase-service',
        timestamp: new Date().toISOString(),
        version: '1.0.0',
      });
    } catch (error) {
      console.error('Health check failed:', error);
      res.status(503).json({
        success: false,
        status: 'unhealthy',
        service: 'purchase-service',
        timestamp: new Date().toISOString(),
        error: 'Service unavailable',
      });
    }
  });
}

export const purchaseController = new PurchaseController();