import { prisma } from '../config/prisma';
import { AppError } from '../middleware/errorHandler';
import { analyticsService } from './analyticsService';

export interface CreatePurchaseRequest {
  songId: string;
  userId: string;
  amount: number;
  currency?: string;
  paymentMethodId?: string;
}

export interface CreatePurchaseResponse {
  success: boolean;
  purchase?: any;
  checkoutUrl?: string;
  sessionId?: string;
  message: string;
}

export interface UserPurchasesResponse {
  success: boolean;
  purchases: any[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface CheckoutSessionRequest {
  songId: string;
  userId: string;
  successUrl?: string;
  cancelUrl?: string;
}

export interface CheckoutSessionResponse {
  success: boolean;
  sessionId?: string;
  checkoutUrl?: string;
  message: string;
}

export class PurchaseService {
  /**
   * Create a new purchase record
   * @param purchaseData - Purchase data
   * @returns Promise<CreatePurchaseResponse> - Purchase creation result
   */
  async createPurchase(purchaseData: CreatePurchaseRequest): Promise<CreatePurchaseResponse> {
    try {
      const { songId, userId, amount, currency = 'USD', paymentMethodId } = purchaseData;

      // Validate input
      if (!songId || !userId || !amount || amount <= 0) {
        throw new AppError('Invalid purchase data provided', 400);
      }

      // Check if song exists and is available
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { id: true, title: true, price: true, isAvailable: true, sold: false, uploadedBy: true }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      if (!song.isAvailable) {
        throw new AppError('Song is not available for purchase', 400);
      }

      if (song.sold) {
        throw new AppError('Song has already been sold', 400);
      }

      // Check if user exists
      const user = await prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true }
      });

      if (!user) {
        throw new AppError('User not found', 404);
      }

      // Check if user has already purchased this song
      const existingPurchase = await prisma.purchase.findFirst({
        where: {
          userId,
          songId,
          status: 'COMPLETED',
        },
        select: { id: true }
      });

      if (existingPurchase) {
        throw new AppError('You have already purchased this song', 400);
      }

      // Validate amount matches song price
      if (amount < parseFloat(song.price.toString())) {
        throw new AppError('Invalid purchase amount', 400);
      }

      // Create purchase record
      const purchase = await prisma.$transaction(async (tx) => {
        // Create purchase record
        const newPurchase = await tx.purchase.create({
          data: {
            userId,
            songId,
            amount: song.price,
            currency,
            status: 'COMPLETED',
            stripePaymentIntentId: paymentMethodId || 'offline_payment',
            stripeCheckoutSessionId: `offline_${Date.now()}`,
            downloadAccessExpires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
          include: {
            song: {
              select: {
                id: true,
                title: true,
                artist: true,
                genre: true,
                previewUrl: true,
                fullUrl: true,
                stemsUrl: true,
                lyricsUrl: true,
              }
            }
          }
        });

        // Mark song as sold
        await tx.song.update({
          where: { id: songId },
          data: {
            sold: true,
            purchasedBy: userId,
            purchasedAt: new Date(),
          }
        });

        return newPurchase;
      });

      // Track analytics
      await analyticsService.trackPurchase(songId, userId, amount, {
        currency,
        paymentMethod: paymentMethodId ? 'stripe' : 'offline',
        songTitle: song.title,
      });

      return {
        success: true,
        purchase,
        message: 'Purchase completed successfully',
      };
    } catch (error) {
      console.error('Error creating purchase:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create purchase', 500);
    }
  }

  /**
   * Get user's purchase history
   * @param userId - User ID
   * @param page - Page number
   * @param limit - Items per page
   * @returns Promise<UserPurchasesResponse> - User purchases
   */
  async getUserPurchases(
    userId: string,
    page: number = 1,
    limit: number = 20
  ): Promise<UserPurchasesResponse> {
    try {
      if (!userId) {
        throw new AppError('User ID is required', 400);
      }

      const skip = (page - 1) * limit;

      // Get total count
      const total = await prisma.purchase.count({
        where: {
          userId,
          status: 'COMPLETED',
        },
      });

      // Get purchases with pagination
      const purchases = await prisma.purchase.findMany({
        where: {
          userId,
          status: 'COMPLETED',
        },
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
              createdAt: true,
            }
          }
        }
      });

      const totalPages = Math.ceil(total / limit);

      return {
        success: true,
        purchases,
        pagination: {
          page,
          limit,
          total,
          totalPages,
        },
      };
    } catch (error) {
      console.error('Error getting user purchases:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get user purchases', 500);
    }
  }

  /**
   * Check if user has purchased a specific song
   * @param userId - User ID
   * @param songId - Song ID
   * @returns Promise<boolean> - Whether user has purchased the song
   */
  async hasUserPurchasedSong(userId: string, songId: string): Promise<boolean> {
    try {
      if (!userId || !songId) {
        return false;
      }

      const purchase = await prisma.purchase.findFirst({
        where: {
          userId,
          songId,
          status: 'COMPLETED',
        },
        select: { id: true }
      });

      return !!purchase;
    } catch (error) {
      console.error('Error checking purchase status:', error);
      return false;
    }
  }

  /**
   * Create a Stripe checkout session
   * @param sessionData - Checkout session data
   * @returns Promise<CheckoutSessionResponse> - Checkout session
   */
  async createCheckoutSession(sessionData: CheckoutSessionRequest): Promise<CheckoutSessionResponse> {
    try {
      const { songId, userId, successUrl, cancelUrl } = sessionData;

      if (!songId || !userId) {
        throw new AppError('Song ID and User ID are required', 400);
      }

      // Check if song exists and is available
      const song = await prisma.song.findUnique({
        where: { id: songId },
        select: { id: true, title: true, price: true, isAvailable: true, sold: false }
      });

      if (!song) {
        throw new AppError('Song not found', 404);
      }

      if (!song.isAvailable) {
        throw new AppError('Song is not available for purchase', 400);
      }

      if (song.sold) {
        throw new AppError('Song has already been sold', 400);
      }

      // Check if user has already purchased this song
      const hasPurchased = await this.hasUserPurchasedSong(userId, songId);
      if (hasPurchased) {
        throw new AppError('You have already purchased this song', 400);
      }

      // Import Stripe only when needed
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

      // Create Stripe checkout session
      const session = await stripe.checkout.sessions.create({
        payment_method_types: ['card'],
        mode: 'payment',
        customer_email: undefined, // Will be set from user email
        line_items: [
          {
            price_data: {
              currency: 'usd',
              product_data: {
                name: song.title,
                description: `AI-generated song: ${song.title}`,
                images: song.thumbnailUrl ? [song.thumbnailUrl] : undefined,
              },
              unit_amount: Math.round(parseFloat(song.price.toString()) * 100), // Convert to cents
            },
            quantity: 1,
          },
        ],
        metadata: {
          songId,
          userId,
        },
        success_url: successUrl || `${process.env.FRONTEND_URL}/purchase/success?session_id={CHECKOUT_SESSION_ID}`,
        cancel_url: cancelUrl || `${process.env.FRONTEND_URL}/purchase/canceled`,
        expires_at: Math.floor(Date.now() / 1000) + (30 * 60), // 30 minutes
      });

      // Create a reservation for the song
      await prisma.songReservation.create({
        data: {
          songId,
          userId,
          expiresAt: new Date(Date.now() + 30 * 60 * 1000), // 30 minutes
        },
      });

      return {
        success: true,
        sessionId: session.id,
        checkoutUrl: session.url,
        message: 'Checkout session created successfully',
      };
    } catch (error) {
      console.error('Error creating checkout session:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to create checkout session', 500);
    }
  }

  /**
   * Handle Stripe webhook for checkout completion
   * @param sessionId - Stripe session ID
   * @returns Promise<void>
   */
  async handleWebhookSuccess(sessionId: string): Promise<void> {
    try {
      if (!sessionId) {
        throw new AppError('Session ID is required', 400);
      }

      // Import Stripe only when needed
      const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);

      // Retrieve the session
      const session = await stripe.checkout.sessions.retrieve(sessionId);

      if (!session.metadata?.songId || !session.metadata?.userId) {
        throw new AppError('Invalid session metadata', 400);
      }

      const { songId, userId } = session.metadata;

      // Check if purchase already exists
      const existingPurchase = await prisma.purchase.findFirst({
        where: {
          stripeCheckoutSessionId: sessionId,
          status: 'COMPLETED',
        },
        select: { id: true }
      });

      if (existingPurchase) {
        console.log('Purchase already processed for session:', sessionId);
        return;
      }

      // Create purchase record
      await prisma.$transaction(async (tx) => {
        const purchase = await tx.purchase.create({
          data: {
            userId,
            songId,
            amount: session.amount_total ? session.amount_total / 100 : 0,
            currency: session.currency || 'USD',
            status: 'COMPLETED',
            stripePaymentIntentId: session.payment_intent as string,
            stripeCheckoutSessionId: sessionId,
            downloadAccessExpires: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000), // 30 days
          },
        });

        // Mark song as sold
        await tx.song.update({
          where: { id: songId },
          data: {
            sold: true,
            purchasedBy: userId,
            purchasedAt: new Date(),
          },
        });

        // Remove any existing reservation
        await tx.songReservation.deleteMany({
          where: { songId, userId },
        });

        // Track analytics
        await analyticsService.trackPurchase(songId, userId, session.amount_total ? session.amount_total / 100 : 0, {
          paymentMethod: 'stripe',
          sessionId,
        });

        return purchase;
      });

      console.log('Purchase completed successfully for session:', sessionId);
    } catch (error) {
      console.error('Error handling webhook success:', error);
      throw error;
    }
  }

  /**
   * Get download links for a purchased song
   * @param userId - User ID
   * @param songId - Song ID
   * @returns Promise<DownloadLinks> - Download links
   */
  async getDownloadLinks(userId: string, songId: string): Promise<any> {
    try {
      if (!userId || !songId) {
        throw new AppError('User ID and Song ID are required', 400);
      }

      const purchase = await prisma.purchase.findFirst({
        where: {
          userId,
          songId,
          status: 'COMPLETED',
        },
        include: {
          song: {
            select: {
              id: true,
              title: true,
              fullUrl: true,
              stemsUrl: true,
              lyricsUrl: true,
              downloadAccessExpires: true,
            }
          }
        }
      });

      if (!purchase) {
        throw new AppError('Purchase not found or expired', 404);
      }

      // Check if download access has expired
      if (purchase.song.downloadAccessExpires && purchase.song.downloadAccessExpires < new Date()) {
        throw new AppError('Download access has expired', 403);
      }

      // Generate download links (in production, these would be signed S3 URLs)
      const downloadLinks = {
        fullSong: purchase.song.fullUrl,
        stems: purchase.song.stemsUrl,
        lyrics: purchase.song.lyricsUrl,
        expiresAt: purchase.song.downloadAccessExpires,
      };

      return downloadLinks;
    } catch (error) {
      console.error('Error getting download links:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to get download links', 500);
    }
  }

  /**
   * Extend download access for a purchase
   * @param userId - User ID
   * @param songId - Song ID
   * @param days - Number of days to extend
   * @returns Promise<void>
   */
  async extendDownloadAccess(userId: string, songId: string, days: number = 30): Promise<void> {
    try {
      if (!userId || !songId) {
        throw new AppError('User ID and Song ID are required', 400);
      }

      const purchase = await prisma.purchase.findFirst({
        where: {
          userId,
          songId,
          status: 'COMPLETED',
        },
      });

      if (!purchase) {
        throw new AppError('Purchase not found', 404);
      }

      const newExpiresAt = new Date(Date.now() + days * 24 * 60 * 60 * 1000);

      await prisma.purchase.update({
        where: { id: purchase.id },
        data: {
          downloadAccessExpires: newExpiresAt,
        },
      });

      console.log(`Download access extended for purchase ${purchase.id} by ${days} days`);
    } catch (error) {
      console.error('Error extending download access:', error);
      if (error instanceof AppError) {
        throw error;
      }
      throw new AppError('Failed to extend download access', 500);
    }
  }
}

export const purchaseService = new PurchaseService();