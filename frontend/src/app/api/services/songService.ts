import S3Service from './s3Service';

export interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  release_year?: number;
  duration?: number;

  // S3 Keys
  preview_s3_key?: string;
  full_s3_key?: string;
  stems_s3_key?: string;
  lyrics_s3_key?: string;

  // Asset metadata
  preview_format?: string;
  full_format?: string;
  stems_format?: string;
  lyrics_format?: string;

  // Commercial info
  price: number;
  currency: string;

  // Status
  status: 'available' | 'sold' | 'draft' | 'removed';
  is_exclusive: boolean;

  // Display
  description?: string;
  tags?: string[];
  cover_image_url?: string;

  // Analytics
  preview_count: number;
  purchase_count: number;
  view_count: number;

  // Timestamps
  created_at: string;
  updated_at: string;
  published_at?: string;
}

export interface CreateSongData {
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  release_year?: number;
  duration?: number;
  price: number;
  description?: string;
  tags?: string[];
  cover_image_url?: string;
  is_exclusive?: boolean;
}

export interface PurchaseData {
  user_id: string;
  song_id: string;
  amount: number;
  currency?: string;
  payment_method?: string;
  transaction_id?: string;
}

export interface Purchase {
  id: string;
  user_id: string;
  song_id: string;
  amount: number;
  currency: string;
  status: 'pending' | 'completed' | 'failed' | 'refunded';
  access_granted_at?: string;
  created_at: string;
  // Song details included in join
  song?: Song;
}

export interface AssetDownloadUrls {
  preview?: string;
  full?: string;
  stems?: string;
  lyrics?: string;
  expires_at: string;
}

// Mock data store (replace with database in production)
let songs: Song[] = [
  {
    id: '1',
    title: 'Electric Dreams',
    artist: 'Neon Nights',
    album: 'Future Sounds',
    genre: 'Electronic',
    release_year: 2024,
    duration: 245,
    preview_s3_key: 'songs/1/preview/preview.mp3',
    full_s3_key: 'songs/1/full/full.wav',
    stems_s3_key: 'songs/1/stems/stems.zip',
    lyrics_s3_key: 'songs/1/lyrics/lyrics.txt',
    preview_format: 'mp3',
    full_format: 'wav',
    stems_format: 'zip',
    lyrics_format: 'txt',
    price: 29.99,
    currency: 'USD',
    status: 'available',
    is_exclusive: true,
    description: 'A futuristic electronic track with mesmerizing synths and driving beats.',
    tags: ['electronic', 'synthwave', 'futuristic'],
    cover_image_url: 'https://picsum.photos/seed/electric-dreams/400/400.jpg',
    preview_count: 156,
    purchase_count: 0,
    view_count: 1243,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Urban Rhythm',
    artist: 'Street Poets',
    album: 'City Lights',
    genre: 'Hip Hop',
    release_year: 2024,
    duration: 267,
    preview_s3_key: 'songs/2/preview/preview.mp3',
    full_s3_key: 'songs/2/full/full.wav',
    stems_s3_key: 'songs/2/stems/stems.zip',
    lyrics_s3_key: 'songs/2/lyrics/lyrics.txt',
    preview_format: 'mp3',
    full_format: 'wav',
    stems_format: 'zip',
    lyrics_format: 'txt',
    price: 49.99,
    currency: 'USD',
    status: 'available',
    is_exclusive: true,
    description: 'Hard-hitting hip hop with authentic street poetry and urban storytelling.',
    tags: ['hip-hop', 'urban', 'poetry', 'rap'],
    cover_image_url: 'https://picsum.photos/seed/urban-rhythm/400/400.jpg',
    preview_count: 89,
    purchase_count: 0,
    view_count: 567,
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    published_at: new Date().toISOString(),
  },
];

let purchases: Purchase[] = [];

export class SongService {
  // SONG MANAGEMENT

  static async getAllSongs(filters: {
    search?: string;
    genre?: string;
    status?: string;
    artist?: string;
    minPrice?: number;
    maxPrice?: number;
    page?: number;
    limit?: number;
    sortBy?: string;
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{ songs: Song[]; total: number; page: number; totalPages: number }> {
    const {
      search = '',
      genre = '',
      status = 'available',
      artist = '',
      minPrice,
      maxPrice,
      page = 1,
      limit = 20,
      sortBy = 'created_at',
      sortOrder = 'desc'
    } = filters;

    // Filter songs
    let filteredSongs = songs.filter(song => {
      const searchMatch = !search ||
        song.title.toLowerCase().includes(search.toLowerCase()) ||
        song.artist.toLowerCase().includes(search.toLowerCase()) ||
        (song.album && song.album.toLowerCase().includes(search.toLowerCase())) ||
        (song.genre && song.genre.toLowerCase().includes(search.toLowerCase()));

      const genreMatch = !genre || song.genre === genre;
      const statusMatch = !status || song.status === status;
      const artistMatch = !artist || song.artist.toLowerCase().includes(artist.toLowerCase());

      const priceMatch = (!minPrice || song.price >= minPrice) &&
                     (!maxPrice || song.price <= maxPrice);

      return searchMatch && genreMatch && statusMatch && artistMatch && priceMatch;
    });

    // Sort songs
    filteredSongs.sort((a, b) => {
      let aValue: any = a[sortBy as keyof Song] || '';
      let bValue: any = b[sortBy as keyof Song] || '';

      if (typeof aValue === 'string') aValue = aValue.toLowerCase();
      if (typeof bValue === 'string') bValue = bValue.toLowerCase();

      const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return sortOrder === 'asc' ? comparison : -comparison;
    });

    // Pagination
    const startIndex = (page - 1) * limit;
    const paginatedSongs = filteredSongs.slice(startIndex, startIndex + limit);

    return {
      songs: paginatedSongs,
      total: filteredSongs.length,
      page,
      totalPages: Math.ceil(filteredSongs.length / limit),
    };
  }

  static async getSongById(id: string): Promise<Song | null> {
    return songs.find(song => song.id === id) || null;
  }

  static async createSong(data: CreateSongData): Promise<Song> {
    const newSong: Song = {
      id: Date.now().toString(),
      title: data.title,
      artist: data.artist,
      album: data.album,
      genre: data.genre,
      release_year: data.release_year,
      duration: data.duration,
      price: data.price,
      description: data.description,
      tags: data.tags || [],
      cover_image_url: data.cover_image_url,
      is_exclusive: data.is_exclusive || false,
      status: 'draft',
      preview_count: 0,
      purchase_count: 0,
      view_count: 0,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
      published_at: null, // Will be set when published
    };

    songs.push(newSong);
    return newSong;
  }

  static async updateSong(id: string, data: Partial<Song>): Promise<Song | null> {
    const index = songs.findIndex(song => song.id === id);
    if (index === -1) return null;

    songs[index] = {
      ...songs[index],
      ...data,
      updated_at: new Date().toISOString(),
    };

    return songs[index];
  }

  static async deleteSong(id: string): Promise<boolean> {
    const index = songs.findIndex(song => song.id === id);
    if (index === -1) return false;

    songs.splice(index, 1);
    return true;
  }

  static async publishSong(id: string): Promise<Song | null> {
    const song = songs.find(s => s.id === id);
    if (!song) return null;

    song.status = 'available';
    song.published_at = new Date().toISOString();
    song.updated_at = new Date().toISOString();

    return song;
  }

  // PREVIEW URL GENERATION

  static async getPreviewUrl(songId: string, expiresIn: number = 300): Promise<string> {
    const song = await this.getSongById(songId);
    if (!song || !song.preview_s3_key) {
      throw new Error('Song or preview not found');
    }

    return S3Service.generatePresignedUrl(song.preview_s3_key, expiresIn, song.preview_format);
  }

  // DOWNLOAD URL GENERATION (for purchased users)

  static async getAssetDownloadUrls(
    songId: string,
    userId: string,
    expiresIn: number = 300
  ): Promise<AssetDownloadUrls> {
    // Check if user has purchased this song
    const purchase = purchases.find(p => p.song_id === songId && p.user_id === userId && p.status === 'completed');
    if (!purchase) {
      throw new Error('Access denied: Song not purchased');
    }

    const song = await this.getSongById(songId);
    if (!song) {
      throw new Error('Song not found');
    }

    const urls: AssetDownloadUrls = {
      expires_at: new Date(Date.now() + expiresIn * 1000).toISOString(),
    };

    // Generate URLs for available assets
    if (song.preview_s3_key) {
      urls.preview = S3Service.generatePresignedUrl(song.preview_s3_key, 300, song.preview_format);
    }
    if (song.full_s3_key) {
      urls.full = S3Service.generatePresignedUrl(song.full_s3_key, expiresIn, song.full_format);
    }
    if (song.stems_s3_key) {
      urls.stems = S3Service.generatePresignedUrl(song.stems_s3_key, expiresIn);
    }
    if (song.lyrics_s3_key) {
      urls.lyrics = S3Service.generatePresignedUrl(song.lyrics_s3_key, expiresIn, song.lyrics_format);
    }

    // Log download access
    await this.logDownloadAccess(userId, songId, purchase.id, 'full', song.full_s3_key || '');

    return urls;
  }

  // PURCHASE MANAGEMENT

  static async createPurchase(data: PurchaseData): Promise<Purchase> {
    const purchase: Purchase = {
      id: Date.now().toString(),
      user_id: data.user_id,
      song_id: data.song_id,
      amount: data.amount,
      currency: data.currency || 'USD',
      status: 'pending',
      access_granted_at: new Date().toISOString(),
      created_at: new Date().toISOString(),
    };

    purchases.push(purchase);

    // Update song status to sold (if exclusive)
    const song = songs.find(s => s.id === data.song_id);
    if (song && song.is_exclusive) {
      song.status = 'sold';
      song.purchase_count += 1;
      song.updated_at = new Date().toISOString();
    }

    return purchase;
  }

  static async confirmPurchase(purchaseId: string): Promise<Purchase | null> {
    const purchase = purchases.find(p => p.id === purchaseId);
    if (!purchase) return null;

    purchase.status = 'completed';
    purchase.updated_at = new Date().toISOString();

    // Update song purchase count
    const song = songs.find(s => s.id === purchase.song_id);
    if (song) {
      song.purchase_count += 1;
      song.updated_at = new Date().toISOString();
    }

    return purchase;
  }

  static async getUserPurchases(userId: string): Promise<Purchase[]> {
    return purchases
      .filter(p => p.user_id === userId && p.status === 'completed')
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
  }

  // ANALYTICS

  static async incrementPreviewCount(songId: string): Promise<void> {
    const song = songs.find(s => s.id === songId);
    if (song) {
      song.preview_count += 1;
      song.updated_at = new Date().toISOString();
    }
  }

  static async incrementViewCount(songId: string): Promise<void> {
    const song = songs.find(s => s.id === songId);
    if (song) {
      song.view_count += 1;
      song.updated_at = new Date().toISOString();
    }
  }

  // PRIVATE HELPER METHODS

  private static async logDownloadAccess(
    userId: string,
    songId: string,
    purchaseId: string,
    assetType: string,
    s3Key: string
  ): Promise<void> {
    // In a real implementation, this would log to a database table
    console.log('Download access logged:', {
      userId,
      songId,
      purchaseId,
      assetType,
      s3Key,
      timestamp: new Date().toISOString(),
    });
  }

  // S3 INTEGRATION (for file uploads)

  static async uploadAsset(
    songId: string,
    assetType: 'preview' | 'full' | 'stems' | 'lyrics',
    file: Buffer,
    metadata: {
      originalName: string;
      mimeType: string;
      size: number;
      uploadedBy?: string;
    }
  ): Promise<{ s3Key: string; url?: string }> {
    const s3Key = S3Service.generateS3Key(songId, assetType, metadata.originalName);

    const uploadResult = await S3Service.uploadFile(file, s3Key, {
      ...metadata,
      assetType,
      songId,
    });

    // Update song with S3 key
    const song = songs.find(s => s.id === songId);
    if (song) {
      const keyField = `${assetType}_s3_key`;
      (song as any)[keyField] = s3Key;
      song.updated_at = new Date().toISOString();
    }

    return {
      s3Key: uploadResult.s3Key,
      url: uploadResult.url,
    };
  }

  // STATISTICS

  static async getStats(): Promise<{
    totalSongs: number;
    availableSongs: number;
    soldSongs: number;
    totalRevenue: number;
    totalPurchases: number;
    popularGenres: Array<{ genre: string; count: number }>;
  }> {
    const totalSongs = songs.length;
    const availableSongs = songs.filter(s => s.status === 'available').length;
    const soldSongs = songs.filter(s => s.status === 'sold').length;
    const totalRevenue = songs.reduce((sum, song) => sum + (song.price * song.purchase_count), 0);
    const totalPurchases = purchases.filter(p => p.status === 'completed').length;

    // Popular genres
    const genreCounts: { [key: string]: number } = {};
    songs.forEach(song => {
      if (song.genre) {
        genreCounts[song.genre] = (genreCounts[song.genre] || 0) + 1;
      }
    });

    const popularGenres = Object.entries(genreCounts)
      .map(([genre, count]) => ({ genre, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);

    return {
      totalSongs,
      availableSongs,
      soldSongs,
      totalRevenue,
      totalPurchases,
      popularGenres,
    };
  }
}

export default SongService;