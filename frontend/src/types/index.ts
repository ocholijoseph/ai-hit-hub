// Shared types for the AI HitHub application

// User-related types
export interface User {
  id: string;
  name: string;
  email: string;
  avatar?: string;
  role: 'ADMIN' | 'USER';
  createdAt: string;
  updatedAt: string;
}

// Song-related types
export interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  description?: string;
  thumbnailUrl: string;
  previewUrl: string;
  fullUrl?: string;
  stemsUrl?: string;
  lyricsUrl?: string;
  price: number;
  likes: number;
  reviews: number;
  rating: number;
  sold: boolean;
  isAvailable: boolean;
  isHitlist?: boolean;
  createdAt: string;
  updatedAt: string;
  uploadedBy: string;
  purchasedBy?: string;
  purchasedAt?: string;
  duration?: number;
  bitrate?: number;
  tags?: string[];
  availableFormats?: string[] | AudioFormat[];
}

export interface AudioFormat {
  format: string;
  url: string;
  fileSize: number;
  duration: number;
}

// Review-related types
export interface Review {
  id: string;
  userId: string;
  songId: string;
  rating: number;
  title?: string;
  content?: string;
  isVerified: boolean;
  helpful: number;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    name: string;
    avatar?: string;
  };
  song: {
    id: string;
    title: string;
    artist: string;
    thumbnailUrl?: string;
  };
}

export interface ReviewStats {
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
  recentReviews?: Review[];
}

// Purchase-related types
export interface Purchase {
  id: string;
  userId: string;
  songId: string;
  amount: number;
  currency: string;
  status: PurchaseStatus;
  stripePaymentIntentId?: string;
  stripeCheckoutSessionId?: string;
  downloadAccessExpires: string;
  createdAt: string;
  updatedAt: string;
  song?: Song;
}

export type PurchaseStatus = 'PENDING' | 'COMPLETED' | 'FAILED' | 'REFUNDED';

// Like-related types
export interface Like {
  id: string;
  userId: string;
  songId: string;
  createdAt: string;
}

// API Response types
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  timestamp: string;
}

export interface PaginatedResponse<T> {
  data: T[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

// Search and filter types
export interface SongSearchParams {
  search?: string;
  genre?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: 'title' | 'price' | 'createdAt' | 'likes' | 'reviews' | 'rating';
  sortOrder?: 'asc' | 'desc';
  page?: number;
  limit?: number;
}

export interface SongsResponse extends ApiResponse {
  data: {
    songs: Song[];
    pagination: PaginatedResponse<Song>['pagination'];
  };
}

// UI Component Props
export interface BaseComponentProps {
  className?: string;
  children?: React.ReactNode;
}

// Form types
export interface CreateReviewForm {
  rating: number;
  title?: string;
  content?: string;
}

export interface CheckoutForm {
  songId: string;
  successUrl?: string;
  cancelUrl?: string;
}

// Error types
export interface AppError {
  code: string;
  message: string;
  details?: Record<string, any>;
  timestamp: string;
}

// Analytics types
export interface AnalyticsEvent {
  event: string;
  songId?: string;
  userId?: string;
  metadata?: Record<string, any>;
  timestamp: number;
}

// Audio player types
export interface AudioPlayerState {
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  volume: number;
  isMuted: boolean;
  isLoading: boolean;
  error: string | null;
}

// Loading states
export type LoadingState = 'idle' | 'loading' | 'success' | 'error';

// Notification types
export interface Notification {
  id: string;
  type: 'success' | 'error' | 'warning' | 'info';
  title: string;
  message: string;
  duration?: number;
  action?: {
    label: string;
    onClick: () => void;
  };
}

// Theme types
export interface Theme {
  colors: {
    primary: string;
    secondary: string;
    accent: string;
    background: string;
    surface: string;
    text: string;
    textSecondary: string;
    border: string;
    error: string;
    warning: string;
    success: string;
    info: string;
  };
  spacing: {
    xs: string;
    sm: string;
    md: string;
    lg: string;
    xl: string;
    xxl: string;
  };
  borderRadius: {
    sm: string;
    md: string;
    lg: string;
    xl: string;
    full: string;
  };
}

// Utility types
export type Optional<T, K extends keyof T> = Omit<T, K> & Partial<Pick<T, K>>;
export type RequiredFields<T, K extends keyof T> = T & Required<Pick<T, K>>;
export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

// Event types
export interface UIEvent<T = any> {
  type: string;
  payload?: T;
  timestamp: number;
  preventDefault?: () => void;
  stopPropagation?: () => void;
}

// Validation types
export interface ValidationRule<T = any> {
  required?: boolean;
  minLength?: number;
  maxLength?: number;
  min?: number;
  max?: number;
  pattern?: RegExp;
  custom?: (value: T) => string | null;
}

export interface ValidationResult {
  isValid: boolean;
  errors: Record<string, string[]>;
}

// Filter types
export interface FilterOption {
  label: string;
  value: string;
  count?: number;
}

export interface FilterGroup {
  label: string;
  options: FilterOption[];
  type: 'radio' | 'checkbox' | 'range';
}

// Sort types
export interface SortOption {
  label: string;
  value: string;
  field: string;
}

// Cart types (for future use)
export interface CartItem {
  id: string;
  songId: string;
  song: Song;
  quantity: number;
  addedAt: string;
}

export interface Cart {
  id: string;
  userId: string;
  items: CartItem[];
  total: number;
  currency: string;
  createdAt: string;
  updatedAt: string;
}

// Wishlist types (for future use)
export interface WishlistItem {
  id: string;
  userId: string;
  songId: string;
  song: Song;
  addedAt: string;
}

// Export commonly used type unions
export type Genre = 'Pop' | 'Electronic' | 'Hip-Hop' | 'Rock' | 'Jazz' | 'Classical' | 'Country' | 'R&B';
export type SortOrder = 'asc' | 'desc';
export type Size = 'xs' | 'sm' | 'md' | 'lg' | 'xl';
export type Variant = 'default' | 'primary' | 'secondary' | 'outline' | 'ghost';