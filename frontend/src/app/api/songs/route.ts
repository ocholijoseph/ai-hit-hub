import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// Mock song data generator (fallback when backend is unavailable)
const generateMockSongs = (offset: number, limit: number) => {
  const songs = [];
  const genres = ['Pop', 'Rock', 'Electronic', 'Jazz', 'Classical', 'Hip-Hop', 'Country', 'R&B'];
  const artists = [
    'The Midnight Suns', 'Neon Dreams', 'Crystal Waves', 'Urban Echo', 'Solar Flare',
    'Luna Bay', 'Golden Hour', 'Shadow Dance', 'Electric Soul', 'Velvet Thunder',
    'Cosmic Journey', 'Desert Rose', 'Ocean Drive', 'Mountain High', 'City Lights'
  ];

  const adjectives = ['Electric', 'Cosmic', 'Midnight', 'Golden', 'Crystal', 'Neon', 'Velvet', 'Shadow', 'Solar', 'Urban'];
  const nouns = ['Dreams', 'Waves', 'Echo', 'Flare', 'Suns', 'Bay', 'Hour', 'Dance', 'Soul', 'Thunder', 'Journey', 'Rose', 'Drive', 'High', 'Lights'];

  for (let i = 0; i < limit; i++) {
    const songIndex = offset + i;
    const genre = genres[Math.floor(Math.random() * genres.length)];
    const artist = artists[Math.floor(Math.random() * artists.length)];
    const adjective = adjectives[Math.floor(Math.random() * adjectives.length)];
    const noun = nouns[Math.floor(Math.random() * nouns.length)];
    const title = `${adjective} ${noun}`;

    songs.push({
      id: `song-${songIndex + 1}`,
      title,
      artist,
      albumArtUrl: `https://picsum.photos/seed/song-${songIndex + 1}/400/400.jpg`,
      duration: Math.floor(Math.random() * 240) + 120, // 2-6 minutes
      audioUrl: `https://example.com/audio/song-${songIndex + 1}.mp3`,
      genre,
      price: Math.floor(Math.random() * 50) + 5, // Random price between $5-$55
      createdAt: new Date(Date.now() - Math.random() * 30 * 24 * 60 * 60 * 1000).toISOString(), // Random date within last 30 days
    });
  }

  return songs;
};

// Transform backend song data to match frontend interface
const transformSongData = (backendSongs: any[]) => {
  return backendSongs.map(song => ({
    id: song.id,
    title: song.title,
    artist: song.artist,
    albumArtUrl: song.thumbnailUrl || `https://picsum.photos/seed/${song.id}/400/400.jpg`,
    duration: Math.floor(Math.random() * 240) + 120, // Backend doesn't have duration, use random
    audioUrl: song.previewUrl || `https://example.com/audio/${song.id}.mp3`,
    genre: song.genre,
    price: song.price || Math.floor(Math.random() * 50) + 5, // Random price between $5-$55
    createdAt: song.createdAt,
  }));
};

export async function GET(request: NextRequest) {
  try {
    // Parse query parameters
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '12');
    const search = searchParams.get('search') || '';
    const genre = searchParams.get('genre') || '';
    const sortBy = searchParams.get('sortBy') || 'createdAt';
    const sortOrder = searchParams.get('sortOrder') || 'desc';

    // Validate parameters
    if (page < 1) {
      return NextResponse.json(
        { error: 'Page must be greater than 0' },
        { status: 400 }
      );
    }

    if (limit < 1 || limit > 100) {
      return NextResponse.json(
        { error: 'Limit must be between 1 and 100' },
        { status: 400 }
      );
    }

    try {
      // Try to fetch from backend first
      const backendUrl = `${BACKEND_URL}/api/songs?page=${page}&limit=${limit}&search=${encodeURIComponent(search)}&genre=${encodeURIComponent(genre)}&sortBy=${sortBy}&sortOrder=${sortOrder}`;

      const response = await fetch(backendUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();

        if (data.success && data.data) {
          // Transform backend data to match frontend interface
          const transformedSongs = transformSongData(data.data);

          return NextResponse.json({
            songs: transformedSongs,
            hasMore: data.pagination?.hasNext || false,
            page: data.pagination?.page || page,
            totalPages: data.pagination?.totalPages || 1,
            totalSongs: data.pagination?.total || transformedSongs.length,
            pagination: data.pagination,
          }, {
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            },
          });
        }
      }

      console.warn('Backend request failed, falling back to mock data');
    } catch (backendError) {
      console.warn('Backend unavailable, using mock data:', backendError);
    }

    // Fallback to mock data if backend is unavailable
    console.log('Using mock song data');

    // Generate songs dynamically based on page
    const totalSongs = 150; // Total available songs in our mock database
    const startIndex = (page - 1) * limit;
    let songs = generateMockSongs(startIndex, limit);

    // Apply search filter if provided
    if (search.trim()) {
      const searchLower = search.toLowerCase();
      songs = songs.filter(song =>
        song.title.toLowerCase().includes(searchLower) ||
        song.artist.toLowerCase().includes(searchLower)
      );
    }

    // Apply genre filter if provided
    if (genre.trim()) {
      const genreLower = genre.toLowerCase();
      songs = songs.filter(song =>
        song.genre.toLowerCase() === genreLower
      );
    }

    // Apply sorting
    songs.sort((a, b) => {
      let comparison = 0;

      switch (sortBy) {
        case 'title':
          comparison = a.title.localeCompare(b.title);
          break;
        case 'artist':
          comparison = a.artist.localeCompare(b.artist);
          break;
        case 'duration':
          comparison = a.duration - b.duration;
          break;
        case 'createdAt':
        default:
          comparison = new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime();
          break;
      }

      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Calculate pagination info
    const hasMore = startIndex + limit < totalSongs;
    const totalPages = Math.ceil(totalSongs / limit);

    const response = {
      songs,
      hasMore,
      page,
      totalPages,
      totalSongs,
      pagination: {
        page,
        limit,
        total: totalSongs,
        totalPages,
        hasNext: hasMore,
        hasPrev: page > 1,
      }
    };

    return NextResponse.json(response, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
        'Cache-Control': 'no-cache, no-store, must-revalidate',
        'Pragma': 'no-cache',
        'Expires': '0',
      },
    });

  } catch (error) {
    console.error('API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}