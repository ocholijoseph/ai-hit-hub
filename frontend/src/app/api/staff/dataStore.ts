// Shared data store for demonstration (in production, this would be a database)
export interface Song {
  id: string;
  title: string;
  artist: string;
  album?: string;
  genre?: string;
  release_year?: number;
  duration?: number;
  audio_file?: string;
  created_at: string;
  updated_at: string;
}

// Initial mock data
let songs: Song[] = [
  {
    id: '1',
    title: 'Electric Dreams',
    artist: 'Neon Nights',
    album: 'Future Sounds',
    genre: 'Electronic',
    release_year: 2024,
    duration: 245,
    audio_file: 'https://example.com/audio/electric-dreams.mp3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '2',
    title: 'Midnight Blues',
    artist: 'Crystal Waves',
    album: 'Deep Waters',
    genre: 'Jazz',
    release_year: 2023,
    duration: 312,
    audio_file: 'https://example.com/audio/midnight-blues.mp3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '3',
    title: 'Summer Vibes',
    artist: 'Sunset Collective',
    album: 'Beach Days',
    genre: 'Pop',
    release_year: 2024,
    duration: 198,
    audio_file: 'https://example.com/audio/summer-vibes.mp3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '4',
    title: 'Urban Rhythm',
    artist: 'Street Poets',
    album: 'City Lights',
    genre: 'Hip Hop',
    release_year: 2024,
    duration: 267,
    audio_file: 'https://example.com/audio/urban-rhythm.mp3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
  {
    id: '5',
    title: 'Classical Morning',
    artist: 'Symphony Orchestra',
    album: 'Timeless Pieces',
    genre: 'Classical',
    release_year: 2022,
    duration: 420,
    audio_file: 'https://example.com/audio/classical-morning.mp3',
    created_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
  },
];

// Validation function
export const validateSong = (data: any, isUpdate = false) => {
  const errors: string[] = [];

  // For updates, fields are optional but if provided must be valid
  if (data.title !== undefined) {
    if (!data.title || typeof data.title !== 'string' || data.title.trim().length === 0) {
      errors.push('Title must be a non-empty string');
    }
  }

  if (data.artist !== undefined) {
    if (!data.artist || typeof data.artist !== 'string' || data.artist.trim().length === 0) {
      errors.push('Artist must be a non-empty string');
    }
  }

  if (data.album !== undefined && data.album !== null && data.album !== '') {
    if (typeof data.album !== 'string') {
      errors.push('Album must be a string');
    }
  }

  if (data.genre !== undefined && data.genre !== null && data.genre !== '') {
    if (typeof data.genre !== 'string') {
      errors.push('Genre must be a string');
    }
  }

  if (data.release_year !== undefined && data.release_year !== null && data.release_year !== '') {
    const year = parseInt(data.release_year);
    if (isNaN(year) || year < 1900 || year > new Date().getFullYear() + 1) {
      errors.push('Release year must be a valid year between 1900 and next year');
    }
  }

  if (data.duration !== undefined && data.duration !== null && data.duration !== '') {
    const duration = parseInt(data.duration);
    if (isNaN(duration) || duration < 1 || duration > 3600) {
      errors.push('Duration must be a number between 1 and 3600 seconds');
    }
  }

  if (data.audio_file !== undefined && data.audio_file !== null && data.audio_file !== '') {
    if (typeof data.audio_file !== 'string') {
      errors.push('Audio file must be a valid URL string');
    }
  }

  return errors;
};

// CRUD operations
export const songStore = {
  // Get all songs
  getAll: () => [...songs],

  // Get song by ID
  getById: (id: string) => songs.find(song => song.id === id),

  // Add new song
  add: (songData: Partial<Song>) => {
    const newSong: Song = {
      id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
      title: songData.title!,
      artist: songData.artist!,
      album: songData.album?.trim() || null,
      genre: songData.genre?.trim() || null,
      release_year: songData.release_year ? parseInt(songData.release_year.toString()) : null,
      duration: songData.duration ? parseInt(songData.duration.toString()) : null,
      audio_file: songData.audio_file?.trim() || null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    songs.push(newSong);
    return newSong;
  },

  // Update song
  update: (id: string, updateData: Partial<Song>) => {
    const index = songs.findIndex(song => song.id === id);
    if (index === -1) return null;

    songs[index] = {
      ...songs[index],
      ...updateData,
      title: updateData.title?.trim() || songs[index].title,
      artist: updateData.artist?.trim() || songs[index].artist,
      album: updateData.album?.trim() || songs[index].album,
      genre: updateData.genre?.trim() || songs[index].genre,
      release_year: updateData.release_year ? parseInt(updateData.release_year.toString()) : songs[index].release_year,
      duration: updateData.duration ? parseInt(updateData.duration.toString()) : songs[index].duration,
      audio_file: updateData.audio_file?.trim() || songs[index].audio_file,
      updated_at: new Date().toISOString(),
    };

    return songs[index];
  },

  // Delete song
  delete: (id: string) => {
    const index = songs.findIndex(song => song.id === id);
    if (index === -1) return null;

    const deletedSong = songs[index];
    songs.splice(index, 1);
    return deletedSong;
  },

  // Add multiple songs (for CSV import)
  addMultiple: (newSongs: Partial<Song>[]) => {
    const addedSongs = newSongs.map(songData => {
      const newSong: Song = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        title: songData.title!,
        artist: songData.artist!,
        album: songData.album?.trim() || null,
        genre: songData.genre?.trim() || null,
        release_year: songData.release_year ? parseInt(songData.release_year.toString()) : null,
        duration: songData.duration ? parseInt(songData.duration.toString()) : null,
        audio_file: songData.audio_file?.trim() || null,
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };

      songs.push(newSong);
      return newSong;
    });

    return addedSongs;
  },

  // Filter songs
  filter: (filters: {
    search?: string;
    genre?: string;
    artist?: string;
  }) => {
    return songs.filter(song => {
      const searchLower = filters.search?.toLowerCase() || '';
      const genreMatch = !filters.genre || song.genre === filters.genre;
      const artistMatch = !filters.artist || song.artist.toLowerCase().includes(filters.artist.toLowerCase());
      const searchMatch = !searchLower ||
        song.title.toLowerCase().includes(searchLower) ||
        song.artist.toLowerCase().includes(searchLower) ||
        (song.album && song.album.toLowerCase().includes(searchLower)) ||
        (song.genre && song.genre.toLowerCase().includes(searchLower));

      return genreMatch && artistMatch && searchMatch;
    });
  },

  // Sort songs
  sort: (songs: Song[], sortBy: keyof Song, direction: 'asc' | 'desc') => {
    return [...songs].sort((a, b) => {
      let aValue = a[sortBy];
      let bValue = b[sortBy];

      if (aValue === undefined && bValue === undefined) return 0;
      if (aValue === undefined) return 1;
      if (bValue === undefined) return -1;

      if (typeof aValue === 'string') aValue = aValue.toLowerCase();
      if (typeof bValue === 'string') bValue = bValue.toLowerCase();

      const comparison = aValue < bValue ? -1 : aValue > bValue ? 1 : 0;
      return direction === 'asc' ? comparison : -comparison;
    });
  },
};