import React, { useState, useEffect, useCallback, useRef } from 'react';
import LandingSongCard, { LandingSongCardSkeleton } from './LandingSongCard';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';

// Song interface matching the API response
interface Song {
  id: string;
  title: string;
  artist: string;
  albumArtUrl: string;
  duration: number;
  audioUrl: string;
  price?: number;
}

interface SongGridProps {
  initialSongs?: Song[];
  pageSize?: number;
  className?: string;
}

interface SongsResponse {
  songs: Song[];
  hasMore: boolean;
  page: number;
  totalPages: number;
}

export default function SongGrid({
  initialSongs = [],
  pageSize = 12,
  className = ''
}: SongGridProps) {
  const [songs, setSongs] = useState<Song[]>(initialSongs);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [hasMore, setHasMore] = useState(true);
  const [page, setPage] = useState(1);
  const [currentlyPlayingId, setCurrentlyPlayingId] = useState<string | null>(null);
  const [audioElement, setAudioElement] = useState<HTMLAudioElement | null>(null);

  const { addItem } = useCart();
  const { showToast } = useToast();

  const observerRef = useRef<IntersectionObserver | null>(null);
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // Audio player state management
  const handlePlay = useCallback(async (songId: string, audioUrl: string) => {
    try {
      // Stop currently playing song if different
      if (audioElement && currentlyPlayingId !== songId) {
        audioElement.pause();
        audioElement.src = '';
      }

      // Get preview URL from API
      const previewResponse = await fetch(`/api/songs/${songId}/preview`);
      if (!previewResponse.ok) {
        throw new Error('Failed to get preview URL');
      }

      const previewData = await previewResponse.json();
      const previewUrl = previewData.data?.previewUrl || audioUrl;

      // Create new audio element if needed
      if (!audioElement || currentlyPlayingId !== songId) {
        const newAudio = new Audio(previewUrl);
        newAudio.preload = 'auto';

        // Set up audio to only play 30 seconds
        newAudio.addEventListener('timeupdate', () => {
          if (newAudio.currentTime >= 30) {
            newAudio.pause();
            setCurrentlyPlayingId(null);
            setAudioElement(null);
          }
        });

        newAudio.addEventListener('ended', () => {
          setCurrentlyPlayingId(null);
          setAudioElement(null);
        });

        newAudio.addEventListener('error', (e) => {
          console.error('Audio playback error:', e);
          setCurrentlyPlayingId(null);
          setAudioElement(null);
          setError('Failed to play audio preview. Please try again.');
        });

        await newAudio.play();
        setAudioElement(newAudio);
        setCurrentlyPlayingId(songId);
        setError(null);
      } else {
        // Resume playing if same song
        await audioElement.play();
      }
    } catch (err) {
      console.error('Error playing song:', err);
      setCurrentlyPlayingId(null);
      setAudioElement(null);
      setError('Failed to play audio preview. Please try again.');
    }
  }, [audioElement, currentlyPlayingId]);

  const handlePause = useCallback(() => {
    if (audioElement) {
      audioElement.pause();
      setCurrentlyPlayingId(null);
    }
  }, [audioElement]);

  // Handle buy button click
  const handleBuy = useCallback((song: { id: string; title: string; artist: string; price?: number }) => {
    const cartItem = {
      id: song.id,
      title: song.title,
      artist: song.artist,
      price: song.price || 9.99,
      albumArtUrl: `https://picsum.photos/seed/${song.id}/400/400.jpg`,
      duration: 180, // Default 3 minutes
      audioUrl: `https://example.com/audio/${song.id}.mp3`,
    };

    addItem(cartItem);
    showToast(`${song.title} added to cart!`, 'success', 3000);
  }, [addItem, showToast]);

  // Fetch songs from API
  const fetchSongs = useCallback(async (pageNum: number, append: boolean = false) => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/songs?page=${pageNum}&limit=${pageSize}`);

      if (!response.ok) {
        throw new Error(`Failed to fetch songs: ${response.statusText}`);
      }

      const data: SongsResponse = await response.json();

      if (append) {
        setSongs(prev => [...prev, ...data.songs]);
      } else {
        setSongs(data.songs);
      }

      setHasMore(data.hasMore);
      setPage(pageNum);
    } catch (err) {
      console.error('Error fetching songs:', err);
      setError(err instanceof Error ? err.message : 'Failed to load songs');
    } finally {
      setLoading(false);
    }
  }, [pageSize]);

  // Initial load
  useEffect(() => {
    if (songs.length === 0) {
      fetchSongs(1);
    }
  }, [fetchSongs, songs.length]);

  // Setup infinite scroll
  useEffect(() => {
    if (!loadMoreRef.current) return;

    observerRef.current = new IntersectionObserver(
      (entries) => {
        const target = entries[0];
        if (target.isIntersecting && hasMore && !loading) {
          fetchSongs(page + 1, true);
        }
      },
      {
        threshold: 0.1,
        rootMargin: '100px',
      }
    );

    observerRef.current.observe(loadMoreRef.current);

    return () => {
      if (observerRef.current && loadMoreRef.current) {
        observerRef.current.unobserve(loadMoreRef.current);
      }
    };
  }, [hasMore, loading, page, fetchSongs]);

  // Cleanup audio on unmount
  useEffect(() => {
    return () => {
      if (audioElement) {
        audioElement.pause();
        audioElement.src = '';
      }
    };
  }, [audioElement]);

  // Retry function
  const handleRetry = useCallback(() => {
    setPage(1);
    setSongs([]);
    setHasMore(true);
    fetchSongs(1);
  }, [fetchSongs]);

  // Render loading skeletons
  const renderSkeletons = (count: number) => {
    return Array.from({ length: count }, (_, i) => (
      <LandingSongCardSkeleton key={`skeleton-${i}`} />
    ));
  };

  if (error && songs.length === 0) {
    return (
      <div className={`flex flex-col items-center justify-center py-16 ${className}`}>
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 mx-auto mb-4 bg-red-100 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">Failed to load songs</h3>
          <p className="text-gray-600 mb-6">{error}</p>
          <button
            onClick={handleRetry}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
          >
            <svg className="w-4 h-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 4v5h.582m15.356 2A8.001 8.001 0 004.582 9m0 0H9m11 11v-5h-.581m0 0a8.003 8.003 0 01-15.357-2m15.357 2H15" />
            </svg>
            Retry
          </button>
        </div>
      </div>
    );
  }

  if (songs.length === 0 && !loading) {
    return (
      <div className={`flex flex-col items-center justify-center py-16 ${className}`}>
        <div className="text-center max-w-md mx-auto">
          <div className="w-20 h-20 mx-auto mb-4 bg-gray-100 rounded-full flex items-center justify-center">
            <svg className="w-10 h-10 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
            </svg>
          </div>
          <h3 className="text-lg font-medium text-gray-900 mb-2">No songs available</h3>
          <p className="text-gray-600">Check back later for new music releases.</p>
        </div>
      </div>
    );
  }

  return (
    <div className={className}>
      {/* Song Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 md:gap-6">
        {songs.map((song) => (
          <LandingSongCard
            key={song.id}
            id={song.id}
            title={song.title}
            artist={song.artist}
            albumArtUrl={song.albumArtUrl}
            duration={song.duration}
            audioUrl={song.audioUrl}
            price={song.price}
            isCurrentlyPlaying={currentlyPlayingId === song.id}
            onPlay={handlePlay}
            onPause={handlePause}
            onBuy={handleBuy}
          />
        ))}

        {/* Loading skeletons for pagination */}
        {loading && renderSkeletons(pageSize)}
      </div>

      {/* Infinite scroll trigger */}
      <div ref={loadMoreRef} className="py-4">
        {hasMore && !loading && (
          <div className="text-center">
            <div className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 transition-colors">
              <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-gray-500" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
              </svg>
              Loading more songs...
            </div>
          </div>
        )}

        {!hasMore && songs.length > 0 && (
          <div className="text-center text-gray-500 text-sm py-4">
            You've reached the end of the catalog
          </div>
        )}
      </div>

      {/* Error toast for audio issues */}
      {error && songs.length > 0 && (
        <div className="fixed bottom-4 right-4 max-w-sm bg-red-50 border border-red-200 rounded-md p-4 shadow-lg">
          <div className="flex">
            <div className="flex-shrink-0">
              <svg className="h-5 w-5 text-red-400" viewBox="0 0 20 20" fill="currentColor">
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414 1.414L8.586 10l-1.293 1.293a1 1 0 101.414 1.414L10 11.414l1.293 1.293a1 1 0 001.414-1.414L11.414 10l1.293-1.293a1 1 0 00-1.414-1.414L10 8.586 8.707 7.293z" clipRule="evenodd" />
              </svg>
            </div>
            <div className="ml-3">
              <p className="text-sm text-red-800">{error}</p>
            </div>
            <div className="ml-auto pl-3">
              <button
                onClick={() => setError(null)}
                className="inline-flex text-red-400 hover:text-red-600 focus:outline-none"
              >
                <svg className="h-5 w-5" viewBox="0 0 20 20" fill="currentColor">
                  <path fillRule="evenodd" d="M4.293 4.293a1 1 0 011.414 0L10 8.586l4.293-4.293a1 1 0 111.414 1.414L11.414 10l4.293 4.293a1 1 0 01-1.414 1.414L10 11.414l-4.293 4.293a1 1 0 01-1.414-1.414L8.586 10 4.293 5.707a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// Export the Song type for use in other components
export type { Song };