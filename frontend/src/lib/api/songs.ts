// Basic types for the Songs API - defined locally to avoid import issues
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
  createdAt: string;
  updatedAt: string;
  uploadedBy: string;
  purchasedBy?: string;
  purchasedAt?: string;
  duration?: number;
  bitrate?: number;
  tags?: string[];
  availableFormats?: AudioFormat[];
}

export interface AudioFormat {
  format: string;
  url: string;
  fileSize: number;
  duration: number;
}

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

// API-specific interfaces that extend the shared types
export interface SongAPIResponse extends ApiResponse {
  data: Song[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

export interface SongDetailResponse extends ApiResponse<Song> {}

export interface SongPreviewResponse extends ApiResponse {
  data: {
    previewUrl: string;
    format: string;
    expiresAt: string;
  };
}

export interface SongResponse extends ApiResponse<Song> {}
export interface PreviewResponse extends ApiResponse {
  data: {
    previewUrl: string;
    format: string;
    expiresAt: string;
  };
}


class SongsAPI {
  private baseURL = '/api/songs';

  /**
   * Get all available songs with pagination and filtering
   */
  async getSongs(params: SongSearchParams = {}): Promise<SongsResponse> {
    const searchParams = new URLSearchParams();

    // Convert params to query string
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        searchParams.append(key, value.toString());
      }
    });

    const url = `${this.baseURL}${searchParams.toString() ? `?${searchParams.toString()}` : ''}`;

    const response = await fetch(url);

    if (!response.ok) {
      throw new Error(`Failed to fetch songs: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data;
  }

  /**
   * Get a single song by ID
   */
  async getSongById(id: string): Promise<SongResponse> {
    const response = await fetch(`${this.baseURL}/${id}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Song not found');
      }
      throw new Error(`Failed to fetch song: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data;
  }

  /**
   * Get preview URL for a song
   */
  async getPreviewUrl(songId: string, format: 'mp3' | 'wav' | 'flac' | 'aac' = 'mp3'): Promise<PreviewResponse> {
    const response = await fetch(`${this.baseURL}/${songId}/preview?format=${format}`);

    if (!response.ok) {
      if (response.status === 404) {
        throw new Error('Song not found');
      }
      if (response.status === 400) {
        throw new Error('Invalid audio format');
      }
      throw new Error(`Failed to get preview URL: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data;
  }

  /**
   * Get songs by genre
   */
  async getSongsByGenre(genre: string, limit: number = 20): Promise<Song[]> {
    const response = await fetch(`${this.baseURL}/genre/${encodeURIComponent(genre)}?limit=${limit}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch songs by genre: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data.data;
  }

  /**
   * Get popular songs
   */
  async getPopularSongs(limit: number = 10): Promise<Song[]> {
    const response = await fetch(`${this.baseURL}/popular?limit=${limit}`);

    if (!response.ok) {
      throw new Error(`Failed to fetch popular songs: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data.data;
  }

  /**
   * Search songs (alias for getSongs with search parameter)
   */
  async searchSongs(query: string, params: Omit<SongSearchParams, 'search'> = {}): Promise<SongsResponse> {
    return this.getSongs({
      ...params,
      search: query,
    });
  }

  /**
   * Check if user has access to a song (requires authentication)
   */
  async checkAccess(songId: string): Promise<{ hasAccess: boolean; reason?: string }> {
    try {
      const response = await fetch(`${this.baseURL}/${songId}/access-check`, {
        credentials: 'include', // Include cookies for authentication
      });

      if (!response.ok) {
        if (response.status === 401) {
          return { hasAccess: false, reason: 'Authentication required' };
        }
        throw new Error(`Failed to check access: ${response.statusText}`);
      }

      const data = await response.json();
      return {
        hasAccess: data.hasAccess,
        reason: data.reason,
      };
    } catch (error) {
      console.error('Error checking song access:', error);
      return { hasAccess: false, reason: 'Failed to verify access' };
    }
  }

  /**
   * Create a reservation for song purchase (requires authentication)
   */
  async createReservation(
    songId: string,
    userId: string,
    expiresMinutes: number = 10
  ): Promise<{ reservation: any; expiresAt: string }> {
    const response = await fetch(`${this.baseURL}/${songId}/reserve`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${this.getAuthToken()}`,
      },
      body: JSON.stringify({
        userId,
        expiresMinutes,
      }),
      credentials: 'include',
    });

    if (!response.ok) {
      if (response.status === 401) {
        throw new Error('Authentication required');
      }
      if (response.status === 409) {
        throw new Error('Song is currently reserved by another user');
      }
      throw new Error(`Failed to create reservation: ${response.statusText}`);
    }

    const data = await response.json();

    if (!data.success) {
      throw new Error('API returned unsuccessful response');
    }

    return data.data;
  }

  /**
   * Release a song reservation
   */
  async releaseReservation(reservationId: string): Promise<void> {
    const response = await fetch(`${this.baseURL}/reserve/${reservationId}`, {
      method: 'DELETE',
      credentials: 'include',
    });

    if (!response.ok) {
      throw new Error(`Failed to release reservation: ${response.statusText}`);
    }
  }

  /**
   * Get authenticated token from localStorage or cookie
   */
  private getAuthToken(): string {
    // Try localStorage first, then cookie
    if (typeof window !== 'undefined') {
      const token = localStorage.getItem('auth_token');
      if (token) return token;
    }
    return '';
  }

  /**
   * Utility method to validate song ID format
   */
  static isValidSongId(id: string): boolean {
    // UUID validation regex
    const uuidRegex = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
    return uuidRegex.test(id);
  }

  /**
   * Utility method to validate audio format
   */
  static isValidAudioFormat(format: string): format is 'mp3' | 'wav' | 'flac' | 'aac' {
    return ['mp3', 'wav', 'flac', 'aac'].includes(format.toLowerCase());
  }

  /**
   * Create a reusable AbortController for timeout handling
   */
  createTimeoutController(timeoutMs: number = 10000): AbortController {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), timeoutMs);
    return controller;
  }
}

// Export singleton instance
export const songsAPI = new SongsAPI();

// Export types for external use
export type { SongsAPI };
export { SongAPIResponse, SongDetailResponse, SongPreviewResponse };