import { useState, useEffect, useCallback, useMemo } from 'react';
import { toast } from 'react-hot-toast';

// Types
interface ReviewStats {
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
  recentReviews?: any[];
}

interface Review {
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

interface PaginatedReviewsResponse {
  reviews: Review[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
  stats: {
    averageRating: number;
    totalReviews: number;
  };
}

interface UseReviewsOptions {
  enableAutoRefresh?: boolean;
  refreshInterval?: number;
  retryAttempts?: number;
  retryDelay?: number;
}

interface CacheEntry {
  data: ReviewStats;
  timestamp: number;
  ttl: number;
}

// Cache configuration
const CACHE_TTL = 5 * 60 * 1000; // 5 minutes
const MAX_CACHE_SIZE = 100;

// In-memory cache
const reviewStatsCache = new Map<string, CacheEntry>();

// Cleanup old cache entries periodically
setInterval(() => {
  const now = Date.now();
  const keysToDelete: string[] = [];

  // Collect expired entries
  reviewStatsCache.forEach((entry, key) => {
    if (now - entry.timestamp > entry.ttl) {
      keysToDelete.push(key);
    }
  });

  // Delete expired entries
  keysToDelete.forEach(key => reviewStatsCache.delete(key));

  // Limit cache size
  if (reviewStatsCache.size > MAX_CACHE_SIZE) {
    const entries = Array.from(reviewStatsCache.entries());
    entries.sort((a, b) => a[1].timestamp - b[1].timestamp);
    const toDelete = entries.slice(0, entries.length - MAX_CACHE_SIZE);
    toDelete.forEach(([key]) => reviewStatsCache.delete(key));
  }
}, 60 * 1000); // Cleanup every minute

// API configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';

class ReviewService {
  private baseURL: string;

  constructor(baseURL: string = API_BASE_URL) {
    this.baseURL = baseURL;
  }

  private async fetchWithRetry<T>(
    url: string,
    options: RequestInit = {},
    retryAttempts: number = 3,
    retryDelay: number = 1000
  ): Promise<T> {
    let lastError: Error;

    for (let attempt = 0; attempt <= retryAttempts; attempt++) {
      try {
        const response = await fetch(url, {
          ...options,
          headers: {
            'Content-Type': 'application/json',
            ...options.headers,
          },
        });

        if (!response.ok) {
          throw new Error(`HTTP ${response.status}: ${response.statusText}`);
        }

        const data = await response.json();

        if (!data.success) {
          throw new Error(data.error || 'Request failed');
        }

        return data.data || data;
      } catch (error) {
        lastError = error as Error;

        if (attempt < retryAttempts) {
          // Exponential backoff
          const delay = retryDelay * Math.pow(2, attempt);
          await new Promise(resolve => setTimeout(resolve, delay));
        }
      }
    }

    throw lastError!;
  }

  async getReviewStats(songId: string): Promise<ReviewStats> {
    // Check cache first
    const cached = reviewStatsCache.get(songId);
    const now = Date.now();

    if (cached && (now - cached.timestamp) < cached.ttl) {
      return cached.data;
    }

    const url = `${this.baseURL}/api/v1/reviews/stats/${songId}`;
    const data = await this.fetchWithRetry<ReviewStats>(url);

    // Cache the result
    reviewStatsCache.set(songId, {
      data,
      timestamp: now,
      ttl: CACHE_TTL,
    });

    return data;
  }

  async getBatchReviewStats(songIds: string[]): Promise<Record<string, ReviewStats>> {
    // Check cache for each song ID
    const uncachedIds: string[] = [];
    const results: Record<string, ReviewStats> = {};

    songIds.forEach(songId => {
      const cached = reviewStatsCache.get(songId);
      const now = Date.now();

      if (cached && (now - cached.timestamp) < cached.ttl) {
        results[songId] = cached.data;
      } else {
        uncachedIds.push(songId);
      }
    });

    // Fetch uncached data
    if (uncachedIds.length > 0) {
      const url = `${this.baseURL}/api/v1/reviews/batch/stats`;
      const batchData = await this.fetchWithRetry<Record<string, ReviewStats>>(url, {
        method: 'POST',
        body: JSON.stringify({ songIds: uncachedIds }),
      });

      // Cache the results
      const now = Date.now();
      Object.entries(batchData).forEach(([songId, stats]) => {
        reviewStatsCache.set(songId, {
          data: stats,
          timestamp: now,
          ttl: CACHE_TTL,
        });
        results[songId] = stats;
      });
    }

    return results;
  }

  async getSongReviews(
    songId: string,
    page: number = 1,
    limit: number = 10,
    sortBy: 'createdAt' | 'rating' | 'helpful' = 'createdAt',
    sortOrder: 'asc' | 'desc' = 'desc'
  ): Promise<PaginatedReviewsResponse> {
    const params = new URLSearchParams({
      page: page.toString(),
      limit: limit.toString(),
      sortBy,
      sortOrder,
    });

    const url = `${this.baseURL}/api/v1/reviews/song/${songId}?${params}`;
    return this.fetchWithRetry<PaginatedReviewsResponse>(url);
  }

  async createReview(reviewData: {
    songId: string;
    userId: string;
    rating: number;
    title?: string;
    content?: string;
  }): Promise<Review> {
    const url = `${this.baseURL}/api/v1/reviews`;

    // Invalidate cache for this song
    reviewStatsCache.delete(reviewData.songId);

    return this.fetchWithRetry<Review>(url, {
      method: 'POST',
      body: JSON.stringify(reviewData),
    });
  }

  async updateReview(
    reviewId: string,
    userId: string,
    updateData: {
      rating?: number;
      title?: string;
      content?: string;
    }
  ): Promise<Review> {
    const url = `${this.baseURL}/api/v1/reviews/${reviewId}`;

    // We can't easily invalidate cache without knowing the songId
    // In a real app, you might want to return the songId in the response

    return this.fetchWithRetry<Review>(url, {
      method: 'PATCH',
      headers: {
        'X-User-ID': userId,
      },
      body: JSON.stringify(updateData),
    });
  }

  async deleteReview(reviewId: string, userId: string): Promise<void> {
    const url = `${this.baseURL}/api/v1/reviews/${reviewId}`;

    // Similar to update, we can't easily invalidate cache
    // In a real app, you might want to track songId separately

    await this.fetchWithRetry<void>(url, {
      method: 'DELETE',
      headers: {
        'X-User-ID': userId,
      },
    });
  }

  async markReviewHelpful(reviewId: string, userId: string): Promise<Review> {
    const url = `${this.baseURL}/api/v1/reviews/${reviewId}/helpful`;

    return this.fetchWithRetry<Review>(url, {
      method: 'POST',
      body: JSON.stringify({ userId }),
    });
  }

  // Health check
  async healthCheck(): Promise<{ status: string }> {
    const url = `${this.baseURL}/api/v1/reviews/health`;
    return this.fetchWithRetry<{ status: string }>(url);
  }
}

// Singleton instance
const reviewService = new ReviewService();

// Hook for single song review stats
export function useReviewStats(songId: string, options: UseReviewsOptions = {}) {
  const {
    enableAutoRefresh = false,
    refreshInterval = 30 * 1000, // 30 seconds
    retryAttempts = 3,
    retryDelay = 1000,
  } = options;

  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetchStats = useCallback(async () => {
    if (!songId) return;

    try {
      setLoading(true);
      setError(null);
      const data = await reviewService.getReviewStats(songId);
      setStats(data);
    } catch (err) {
      console.error('Error fetching review stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch review stats');
    } finally {
      setLoading(false);
    }
  }, [songId]);

  // Initial fetch
  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  // Auto refresh
  useEffect(() => {
    if (!enableAutoRefresh) return;

    const interval = setInterval(fetchStats, refreshInterval);
    return () => clearInterval(interval);
  }, [enableAutoRefresh, refreshInterval, fetchStats]);

  // Manual refresh
  const refresh = useCallback(() => {
    fetchStats();
  }, [fetchStats]);

  return {
    stats,
    loading,
    error,
    refresh,
  };
}

// Hook for batch review stats
export function useBatchReviewStats(songIds: string[], options: UseReviewsOptions = {}) {
  const {
    retryAttempts = 3,
    retryDelay = 1000,
  } = options;

  const [statsMap, setStatsMap] = useState<Record<string, ReviewStats>>({});
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchBatchStats = useCallback(async () => {
    if (!songIds || songIds.length === 0) return;

    try {
      setLoading(true);
      setError(null);
      const data = await reviewService.getBatchReviewStats(songIds);
      setStatsMap(data);
    } catch (err) {
      console.error('Error fetching batch review stats:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch batch review stats');
    } finally {
      setLoading(false);
    }
  }, [songIds]);

  // Initial fetch
  useEffect(() => {
    fetchBatchStats();
  }, [fetchBatchStats]);

  // Manual refresh
  const refresh = useCallback(() => {
    fetchBatchStats();
  }, [fetchBatchStats]);

  return {
    statsMap,
    loading,
    error,
    refresh,
  };
}

// Hook for paginated reviews
export function useSongReviews(
  songId: string,
  initialPage: number = 1,
  initialLimit: number = 10
) {
  const [page, setPage] = useState(initialPage);
  const [limit, setLimit] = useState(initialLimit);
  const [sortBy, setSortBy] = useState<'createdAt' | 'rating' | 'helpful'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');
  const [data, setData] = useState<PaginatedReviewsResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const fetchReviews = useCallback(async () => {
    if (!songId) return;

    try {
      setLoading(true);
      setError(null);
      const result = await reviewService.getSongReviews(songId, page, limit, sortBy, sortOrder);
      setData(result);
    } catch (err) {
      console.error('Error fetching song reviews:', err);
      setError(err instanceof Error ? err.message : 'Failed to fetch reviews');
    } finally {
      setLoading(false);
    }
  }, [songId, page, limit, sortBy, sortOrder]);

  // Initial fetch
  useEffect(() => {
    fetchReviews();
  }, [fetchReviews]);

  // Navigation functions
  const nextPage = useCallback(() => {
    if (data?.pagination.hasNext) {
      setPage(prev => prev + 1);
    }
  }, [data?.pagination.hasNext]);

  const prevPage = useCallback(() => {
    if (data?.pagination.hasPrev) {
      setPage(prev => prev - 1);
    }
  }, [data?.pagination.hasPrev]);

  const goToPage = useCallback((newPage: number) => {
    if (data && newPage >= 1 && newPage <= data.pagination.totalPages) {
      setPage(newPage);
    }
  }, [data]);

  const updateSort = useCallback((newSortBy: typeof sortBy, newSortOrder: typeof sortOrder) => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    setPage(1); // Reset to first page when sorting changes
  }, []);

  const refresh = useCallback(() => {
    fetchReviews();
  }, [fetchReviews]);

  return {
    reviews: data?.reviews || [],
    pagination: data?.pagination,
    stats: data?.stats,
    loading,
    error,
    page,
    limit,
    sortBy,
    sortOrder,
    setPage,
    setLimit,
    setSortBy,
    setSortOrder,
    nextPage,
    prevPage,
    goToPage,
    updateSort,
    refresh,
  };
}

// Export the service instance for direct usage
export { reviewService };

// Export types
export type { ReviewStats, Review, PaginatedReviewsResponse, UseReviewsOptions };