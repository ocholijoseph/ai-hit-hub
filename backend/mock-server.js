const express = require('express');
const cors = require('cors');

const app = express();
const PORT = process.env.PORT || 5001;

// Middleware
app.use(cors({
  origin: 'http://localhost:5000',
  credentials: true,
}));
app.use(express.json());

// Mock data
const mockSongs = [
  {
    id: '1',
    title: 'Electric Dreams',
    artist: 'AI Composer',
    genre: 'Electronic',
    description: 'A futuristic electronic track with pulsating synths and driving beats.',
    price: 29.99,
    isHitlist: true,
    isAvailable: true,
    duration: 245,
    bitrate: 320,
    coverImageUrl: null,
    tags: ['electronic', 'synth', 'futuristic', 'energetic'],
    availableFormats: ['MP3', 'WAV', 'FLAC'],
    previewUrl: 'previews/electric-dreams',
    fullUrl: 'full/electric-dreams',
    stemsUrl: 'stems/electric-dreams',
    lyricsUrl: 'lyrics/electric-dreams.txt',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Midnight Jazz',
    artist: 'AI Jazz Ensemble',
    genre: 'Jazz',
    description: 'Smooth jazz track perfect for late-night listening sessions.',
    price: 24.99,
    isHitlist: false,
    isAvailable: true,
    duration: 198,
    bitrate: 320,
    coverImageUrl: null,
    tags: ['jazz', 'smooth', 'relaxing', 'night'],
    availableFormats: ['MP3', 'WAV', 'FLAC'],
    previewUrl: 'previews/midnight-jazz',
    fullUrl: 'full/midnight-jazz',
    stemsUrl: 'stems/midnight-jazz',
    lyricsUrl: 'lyrics/midnight-jazz.txt',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'Rock Anthem',
    artist: 'AI Rock Band',
    genre: 'Rock',
    description: 'Powerful rock anthem with electric guitars and driving drums.',
    price: 34.99,
    isHitlist: true,
    isAvailable: true,
    duration: 267,
    bitrate: 320,
    coverImageUrl: null,
    tags: ['rock', 'anthem', 'energetic', 'guitar'],
    availableFormats: ['MP3', 'WAV', 'FLAC'],
    previewUrl: 'previews/rock-anthem',
    fullUrl: 'full/rock-anthem',
    stemsUrl: 'stems/rock-anthem',
    lyricsUrl: 'lyrics/rock-anthem.txt',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: '4',
    title: 'Pop Sensation',
    artist: 'AI Pop Star',
    genre: 'Pop',
    description: 'Catchy pop track with memorable hooks and modern production.',
    price: 19.99,
    isHitlist: false,
    isAvailable: true,
    duration: 212,
    bitrate: 320,
    coverImageUrl: null,
    tags: ['pop', 'catchy', 'modern', 'radio-friendly'],
    availableFormats: ['MP3', 'WAV', 'FLAC'],
    previewUrl: 'previews/pop-sensation',
    fullUrl: 'full/pop-sensation',
    stemsUrl: 'stems/pop-sensation',
    lyricsUrl: 'lyrics/pop-sensation.txt',
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
];

// Health check
app.get('/health', (req, res) => {
  res.json({
    status: 'OK',
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development',
    version: '1.0.0',
    services: {
      database: 'mock',
      s3: 'mock',
    },
  });
});

// GET /api/songs - Get all songs
app.get('/api/songs', (req, res) => {
  const { page = 1, limit = 20, search, genre, sortBy = 'createdAt', sortOrder = 'desc' } = req.query;

  let filteredSongs = [...mockSongs];

  // Apply filters
  if (search) {
    filteredSongs = filteredSongs.filter(song =>
      song.title.toLowerCase().includes(search.toLowerCase()) ||
      song.artist.toLowerCase().includes(search.toLowerCase()) ||
      song.genre.toLowerCase().includes(search.toLowerCase())
    );
  }

  if (genre) {
    filteredSongs = filteredSongs.filter(song =>
      song.genre.toLowerCase().includes(genre.toLowerCase())
    );
  }

  // Apply sorting
  filteredSongs.sort((a, b) => {
    let aValue = a[sortBy];
    let bValue = b[sortBy];

    if (sortBy === 'createdAt') {
      aValue = new Date(aValue).getTime();
      bValue = new Date(bValue).getTime();
    }

    if (sortOrder === 'asc') {
      return aValue > bValue ? 1 : -1;
    } else {
      return aValue < bValue ? 1 : -1;
    }
  });

  const startIndex = (page - 1) * limit;
  const endIndex = startIndex + parseInt(limit);
  const paginatedSongs = filteredSongs.slice(startIndex, endIndex);

  res.json({
    success: true,
    data: paginatedSongs,
    pagination: {
      page: parseInt(page),
      limit: parseInt(limit),
      total: filteredSongs.length,
      totalPages: Math.ceil(filteredSongs.length / limit),
      hasNext: endIndex < filteredSongs.length,
      hasPrev: page > 1,
    },
  });
});

// GET /api/songs/popular - Get popular songs (must come before :id route)
app.get('/api/songs/popular', (req, res) => {
  const { limit = 10 } = req.query;

  // Return hitlist songs as "popular"
  const popularSongs = mockSongs.filter(song => song.isHitlist).slice(0, parseInt(limit));

  res.json({
    success: true,
    data: popularSongs,
  });
});

// GET /api/songs/genre/:genre - Get songs by genre (must come before :id route)
app.get('/api/songs/genre/:genre', (req, res) => {
  const { limit = 20 } = req.query;
  const genre = req.params.genre;

  const genreSongs = mockSongs
    .filter(song => song.genre.toLowerCase() === genre.toLowerCase())
    .slice(0, parseInt(limit));

  res.json({
    success: true,
    data: genreSongs,
  });
});

// GET /api/songs/:id - Get song by ID
app.get('/api/songs/:id', (req, res) => {
  const song = mockSongs.find(s => s.id === req.params.id);

  if (!song) {
    return res.status(404).json({
      success: false,
      error: 'Song not found',
    });
  }

  res.json({
    success: true,
    data: song,
  });
});

// GET /api/songs/:id/preview - Get preview URL
app.get('/api/songs/:id/preview', (req, res) => {
  const song = mockSongs.find(s => s.id === req.params.id);
  const { format = 'mp3' } = req.query;

  if (!song) {
    return res.status(404).json({
      success: false,
      error: 'Song not found',
    });
  }

  // Mock preview URL (in real app, this would be a signed S3 URL)
  const previewUrl = `http://localhost:5001/mock-previews/${song.id}.${format}`;

  res.json({
    success: true,
    data: {
      previewUrl,
      format,
      expiresAt: new Date(Date.now() + 3600 * 1000).toISOString(),
    },
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    error: 'Not Found',
    message: `Cannot ${req.method} ${req.originalUrl}`,
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    error: 'Internal Server Error',
    message: err.message,
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Mock API server running on port ${PORT}`);
  console.log(`📊 Health: http://localhost:${PORT}/health`);
  console.log(`🔗 API: http://localhost:${PORT}/api`);
});

module.exports = app;