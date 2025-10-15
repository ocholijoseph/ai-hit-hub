import { z } from 'zod';

// User validation schemas
export const registerSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number'),
});

export const loginSchema = z.object({
  email: z.string().email('Invalid email address'),
  password: z.string().min(1, 'Password is required'),
});

export const updateProfileSchema = z.object({
  name: z.string().min(2, 'Name must be at least 2 characters').max(100).optional(),
  avatar: z.string().url('Invalid avatar URL').optional(),
});

// Song validation schemas
export const uploadSongSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  artist: z.string().min(1, 'Artist is required').max(100),
  genre: z.string().min(1, 'Genre is required').max(50),
  description: z.string().max(1000).optional(),
  price: z.number().min(0.99, 'Minimum price is $0.99').max(999.99, 'Maximum price is $999.99'),
  isHitlist: z.boolean().default(false),
  duration: z.number().min(1, 'Duration must be positive'),
  bitrate: z.number().min(128000, 'Minimum bitrate is 128kbps'),
  coverImageUrl: z.string().url().optional(),
  tags: z.array(z.string().max(50)).max(10, 'Maximum 10 tags'),
  availableFormats: z
    .array(z.enum(['mp3', 'wav', 'flac', 'aac']))
    .min(1, 'At least one format required'),
});

export const updateSongSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200).optional(),
  artist: z.string().min(1, 'Artist is required').max(100).optional(),
  genre: z.string().min(1, 'Genre is required').max(50).optional(),
  description: z.string().max(1000).optional(),
  price: z.number().min(0.99, 'Minimum price is $0.99').max(999.99, 'Maximum price is $999.99').optional(),
  isAvailable: z.boolean().optional(),
  tags: z.array(z.string().max(50)).max(10, 'Maximum 10 tags').optional(),
});

// Purchase validation schemas
export const checkoutSchema = z.object({
  songId: z.string().uuid('Invalid song ID'),
});

export const bidSchema = z.object({
  amount: z.number().min(0.01, 'Minimum bid is $0.01'),
});

// Search and filter schemas
export const songSearchSchema = z.object({
  page: z.coerce.number().min(1).default(1),
  limit: z.coerce.number().min(1).max(100).default(20),
  genre: z.string().optional(),
  minPrice: z.number().min(0).optional(),
  maxPrice: z.number().min(0).optional(),
  search: z.string().optional(),
  sortBy: z
    .enum(['title', 'artist', 'genre', 'price', 'createdAt', 'popularity'])
    .default('createdAt'),
  sortOrder: z.enum(['asc', 'desc']).default('desc'),
});

// Admin validation schemas
export const adminUserManagementSchema = z.object({
  role: z.enum(['USER', 'ADMIN']),
  emailVerified: z.boolean(),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type UploadSongInput = z.infer<typeof uploadSongSchema>;
export type UpdateSongInput = z.infer<typeof updateSongSchema>;
export type CheckoutInput = z.infer<typeof checkoutSchema>;
export type BidInput = z.infer<typeof bidSchema>;
export type SongSearchParams = z.infer<typeof songSearchSchema>;
export type AdminUserManagementInput = z.infer<typeof adminUserManagementSchema>;