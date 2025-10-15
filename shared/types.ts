// Shared types between frontend and backend

export interface User {
  id: string;
  email: string;
  name: string;
  role: 'ADMIN' | 'USER';
  avatar?: string;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  description?: string;
  price: number;
  isHitlist: boolean;
  isAvailable: boolean;
  duration: number;
  bitrate: number;
  coverImageUrl?: string;
  tags: string[];
  availableFormats: ('mp3' | 'wav' | 'flac' | 'aac')[];
  createdAt: string;
  updatedAt: string;
}

export interface Purchase {
  id: string;
  userId: string;
  songId: string;
  amount: number;
  currency: string;
  status: 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';
  createdAt: string;
  song: Song;
}

export interface Bid {
  id: string;
  songId: string;
  userId: string;
  amount: number;
  status: 'ACTIVE' | 'ACCEPTED' | 'EXPIRED' | 'OUTBID';
  expiresAt: string;
  createdAt: string;
}

export interface DownloadLinks {
  fullSong: string;
  stems: string;
  lyrics: string;
  expiresAt: string;
}

export interface ApiError {
  error: string;
  message: string;
  code?: string;
  details?: any;
}

export interface PaginationInfo {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
  hasNext: boolean;
  hasPrev: boolean;
}

export interface ApiResponse<T> {
  data?: T;
  pagination?: PaginationInfo;
  error?: ApiError;
}

export interface SongSearchParams {
  page?: number;
  limit?: number;
  genre?: string;
  minPrice?: number;
  maxPrice?: number;
  search?: string;
  sortBy?: 'title' | 'artist' | 'genre' | 'price' | 'createdAt' | 'popularity';
  sortOrder?: 'asc' | 'desc';
}

export interface CheckoutRequest {
  songId: string;
}

export interface CheckoutResponse {
  sessionId: string;
  reservationExpiresAt: string;
}

export interface BidRequest {
  amount: number;
}