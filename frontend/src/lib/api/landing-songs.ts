// API service for fetching songs on the landing page

export interface Song {
  id: string;
  title: string;
  artist: string;
  albumArtUrl: string;
  duration: number;
  audioUrl: string;
}

export interface SongsResponse {
  songs: Song[];
  hasMore: boolean;
  page: number;
  totalPages: number;
  totalSongs: number;
}

export interface FetchSongsParams {
  page?: number;
  limit?: number;
  search?: string;
  genre?: string;
  sortBy?: 'title' | 'artist' | 'duration' | 'createdAt';
  sortOrder?: 'asc' | 'desc';
}

class LandingSongsAPI {
  private baseURL = '/api/songs';

  /**
   * Fetch songs from the API with pagination support
   */
  async fetchSongs(params: FetchSongsParams = {}): Promise<SongsResponse> {
    const {
      page = 1,
      limit = 12,
      search,
      genre,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = params;

    // Build query parameters
    const queryParams = new URLSearchParams();
    queryParams.append('page', page.toString());
    queryParams.append('limit', limit.toString());

    if (search && search.trim()) {
      queryParams.append('search', search.trim());
    }

    if (genre && genre.trim()) {
      queryParams.append('genre', genre.trim());
    }

    queryParams.append('sortBy', sortBy);
    queryParams.append('sortOrder', sortOrder);

    try {
      const response = await fetch(`${this.baseURL}?${queryParams.toString()}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        cache: 'no-store', // Disable caching for fresh data
      });

      if (!response.ok) {
        // Handle different HTTP status codes
        if (response.status === 404) {
          throw new Error('Songs endpoint not found');
        } else if (response.status === 429) {
          throw new Error('Too many requests. Please try again later.');
        } else if (response.status >= 500) {
          throw new Error('Server error. Please try again later.');
        } else {
          throw new Error(`Failed to fetch songs: ${response.statusText}`);
        }
      }

      const data = await response.json();

      // Validate response structure
      if (!data || typeof data !== 'object') {
        throw new Error('Invalid response format');
      }

      // Ensure required fields exist
      if (!Array.isArray(data.songs)) {
        throw new Error('Invalid songs data format');
      }

      // Validate each song object
      const validatedSongs = data.songs.map((song: any, index: number) => {
        if (!song || typeof song !== 'object') {
          console.warn(`Invalid song object at index ${index}:`, song);
          return null;
        }

        // Required fields validation
        const requiredFields = ['id', 'title', 'artist', 'albumArtUrl', 'duration', 'audioUrl'];
        for (const field of requiredFields) {
          if (!song[field]) {
            console.warn(`Missing required field '${field}' in song at index ${index}:`, song);
            return null;
          }
        }

        return {
          id: String(song.id),
          title: String(song.title),
          artist: String(song.artist),
          albumArtUrl: String(song.albumArtUrl),
          duration: Number(song.duration),
          audioUrl: String(song.audioUrl),
        };
      }).filter(Boolean);

      return {
        songs: validatedSongs,
        hasMore: Boolean(data.hasMore),
        page: Number(data.page) || page,
        totalPages: Number(data.totalPages) || 1,
        totalSongs: Number(data.totalSongs) || validatedSongs.length,
      };

    } catch (error) {
      // Handle network errors
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Network error. Please check your connection and try again.');
      }

      // Re-throw other errors
      throw error;
    }
  }

  /**
   * Get song by ID (for individual song details)
   */
  async getSongById(id: string): Promise<Song | null> {
    try {
      const response = await fetch(`${this.baseURL}/${id}`, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          'Accept': 'application/json',
        },
        cache: 'no-store',
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null;
        }
        throw new Error(`Failed to fetch song: ${response.statusText}`);
      }

      const song = await response.json();

      // Validate song object
      if (!song || typeof song !== 'object') {
        throw new Error('Invalid song data format');
      }

      const requiredFields = ['id', 'title', 'artist', 'albumArtUrl', 'duration', 'audioUrl'];
      for (const field of requiredFields) {
        if (!song[field]) {
          throw new Error(`Missing required field '${field}' in song data`);
        }
      }

      return {
        id: String(song.id),
        title: String(song.title),
        artist: String(song.artist),
        albumArtUrl: String(song.albumArtUrl),
        duration: Number(song.duration),
        audioUrl: String(song.audioUrl),
      };

    } catch (error) {
      if (error instanceof TypeError && error.message.includes('fetch')) {
        throw new Error('Network error. Please check your connection and try again.');
      }
      throw error;
    }
  }

  /**
   * Search songs with specific query
   */
  async searchSongs(query: string, params: Omit<FetchSongsParams, 'search'> = {}): Promise<SongsResponse> {
    return this.fetchSongs({
      ...params,
      search: query,
    });
  }

  /**
   * Get songs by genre
   */
  async getSongsByGenre(genre: string, params: Omit<FetchSongsParams, 'genre'> = {}): Promise<SongsResponse> {
    return this.fetchSongs({
      ...params,
      genre,
    });
  }

  /**
   * Get popular/trending songs
   */
  async getPopularSongs(params: Omit<FetchSongsParams, 'sortBy' | 'sortOrder'> = {}): Promise<SongsResponse> {
    return this.fetchSongs({
      ...params,
      sortBy: 'createdAt',
      sortOrder: 'desc',
    });
  }

  /**
   * Create a reusable AbortController for timeout handling
   */
  createTimeoutController(timeoutMs: number = 10000): AbortController {
    const controller = new AbortController();
    setTimeout(() => controller.abort(), timeoutMs);
    return controller;
  }

  /**
   * Utility method to validate song ID format
   */
  static isValidSongId(id: string): boolean {
    // Basic validation - adjust based on your ID format
    return typeof id === 'string' && id.length > 0 && id.length <= 100;
  }

  /**
   * Utility method to validate audio URL
   */
  static isValidAudioUrl(url: string): boolean {
    try {
      const urlObj = new URL(url);
      return urlObj.protocol === 'http:' || urlObj.protocol === 'https:';
    } catch {
      return false;
    }
  }
}

// Export singleton instance
export const landingSongsAPI = new LandingSongsAPI();

// Export types for external use
export type { LandingSongsAPI };