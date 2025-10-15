import React, { useState } from 'react';
import Image from 'next/image';
import { PlayIcon, PauseIcon } from '@heroicons/react/24/solid';

interface LandingSongCardProps {
  id: string;
  title: string;
  artist: string;
  albumArtUrl: string;
  duration: number;
  audioUrl: string;
  price?: number;
  isCurrentlyPlaying?: boolean;
  onPlay?: (songId: string, audioUrl: string) => void;
  onPause?: () => void;
  onBuy?: (song: { id: string; title: string; artist: string; price?: number }) => void;
  className?: string;
}

export default function LandingSongCard({
  id,
  title,
  artist,
  albumArtUrl,
  duration,
  audioUrl,
  price,
  isCurrentlyPlaying = false,
  onPlay,
  onPause,
  onBuy,
  className = '',
}: LandingSongCardProps) {
  const [isLoading, setIsLoading] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [isBuying, setIsBuying] = useState(false);

  // Format duration from seconds to MM:SS
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle play/pause click
  const handlePlayPauseClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isCurrentlyPlaying) {
      onPause?.();
    } else {
      setIsLoading(true);
      try {
        await onPlay?.(id, audioUrl);
      } catch (error) {
        console.error('Error playing song:', error);
      } finally {
        setIsLoading(false);
      }
    }
  };

  // Handle image load error
  const handleImageError = () => {
    setImageError(true);
  };

  // Handle buy button click
  const handleBuyClick = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setIsBuying(true);
    try {
      await onBuy?.({ id, title, artist, price });
    } catch (error) {
      console.error('Error adding to cart:', error);
    } finally {
      setIsBuying(false);
    }
  };

  // Format price
  const formatPrice = (price?: number): string => {
    if (!price) return '$9.99'; // Default price
    return `$${price.toFixed(2)}`;
  };

  return (
    <div
      className={`group relative bg-white rounded-lg shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden cursor-pointer ${className}`}
      onClick={() => {
        // Optional: Handle card click for navigation or details
        console.log('Song card clicked:', id);
      }}
    >
      {/* Album Artwork */}
      <div className="relative aspect-square w-full">
        {!imageError && albumArtUrl ? (
          <Image
            src={albumArtUrl}
            alt={`${title} by ${artist}`}
            fill
            className="object-cover group-hover:scale-105 transition-transform duration-300"
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            onError={handleImageError}
            priority={false}
          />
        ) : (
          <div className="w-full h-full bg-gradient-to-br from-gray-100 to-gray-200 flex items-center justify-center">
            <div className="text-center">
              <div className="w-16 h-16 mx-auto mb-2 bg-gray-300 rounded-full flex items-center justify-center">
                <svg className="w-8 h-8 text-gray-500" fill="currentColor" viewBox="0 0 20 20">
                  <path d="M18 3a1 1 0 00-1.196-.98l-10 2A1 1 0 006 5v9.114A4.369 4.369 0 005 14c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V7.82l8-1.6v5.894A4.37 4.37 0 0015 12c-1.657 0-3 .895-3 2s1.343 2 3 2 3-.895 3-2V3z" />
                </svg>
              </div>
              <p className="text-xs text-gray-500 px-2">Album Art</p>
            </div>
          </div>
        )}

        {/* Play/Pause Button Overlay */}
        <div className="absolute inset-0 bg-black bg-opacity-0 group-hover:bg-opacity-30 transition-all duration-300 flex items-center justify-center">
          <button
            onClick={handlePlayPauseClick}
            disabled={isLoading}
            className="w-14 h-14 bg-white rounded-full shadow-lg flex items-center justify-center transform scale-0 group-hover:scale-100 transition-all duration-300 hover:scale-110 disabled:opacity-50 disabled:cursor-not-allowed"
            aria-label={isCurrentlyPlaying ? 'Pause' : 'Play'}
          >
            {isLoading ? (
              <div className="w-6 h-6 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
            ) : isCurrentlyPlaying ? (
              <PauseIcon className="w-6 h-6 text-gray-800" />
            ) : (
              <PlayIcon className="w-6 h-6 text-gray-800 ml-0.5" />
            )}
          </button>
        </div>

        {/* Now Playing Indicator */}
        {isCurrentlyPlaying && (
          <div className="absolute top-2 right-2 bg-green-500 text-white px-2 py-1 rounded-full text-xs font-medium flex items-center space-x-1">
            <div className="w-2 h-2 bg-white rounded-full animate-pulse" />
            <span>Preview</span>
          </div>
        )}

        {/* Preview Badge */}
        {!isCurrentlyPlaying && (
          <div className="absolute top-2 left-2 bg-blue-500 text-white px-2 py-1 rounded-full text-xs font-medium">
            30s
          </div>
        )}
      </div>

      {/* Song Information */}
      <div className="p-4">
        <h3 className="font-semibold text-gray-900 text-sm mb-1 truncate group-hover:text-blue-600 transition-colors">
          {title}
        </h3>
        <p className="text-xs text-gray-600 truncate mb-2">{artist}</p>
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs text-gray-500">{formatDuration(duration)}</span>
          <span className="text-sm font-bold text-green-600">{formatPrice(price)}</span>
        </div>

        {/* Buy Button */}
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            {/* Like button */}
            <button
              className="text-gray-400 hover:text-red-500 transition-colors p-1"
              onClick={(e) => {
                e.stopPropagation();
                // Handle like functionality
                console.log('Like song:', id);
              }}
              aria-label="Like song"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z" />
              </svg>
            </button>
            {/* Add to playlist button */}
            <button
              className="text-gray-400 hover:text-blue-500 transition-colors p-1"
              onClick={(e) => {
                e.stopPropagation();
                // Handle add to playlist functionality
                console.log('Add to playlist:', id);
              }}
              aria-label="Add to playlist"
            >
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" />
              </svg>
            </button>
          </div>

          {/* Buy Button */}
          <button
            onClick={handleBuyClick}
            disabled={isBuying}
            className="flex-1 ml-2 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-bold py-2 px-3 rounded-lg transition-all duration-200 hover:shadow-lg hover:scale-105 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:ring-offset-1 focus:ring-offset-white disabled:cursor-not-allowed disabled:scale-100 text-xs sm:text-sm"
            aria-label={`Buy ${title} by ${artist} for ${formatPrice(price)}`}
            aria-busy={isBuying}
          >
            {isBuying ? (
              <div className="flex items-center justify-center">
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin mr-2" />
                Adding...
              </div>
            ) : (
              'Buy Now'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}

// Song Card Skeleton Loader
export function LandingSongCardSkeleton() {
  return (
    <div className="bg-white rounded-lg shadow-md overflow-hidden">
      {/* Album Artwork Skeleton */}
      <div className="relative aspect-square w-full bg-gray-200">
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer" />
      </div>

      {/* Song Information Skeleton */}
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-3/4">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded" />
        </div>
        <div className="h-3 bg-gray-200 rounded w-1/2">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded" />
        </div>
        <div className="flex items-center justify-between">
          <div className="h-3 bg-gray-200 rounded w-12">
            <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded" />
          </div>
          <div className="flex space-x-2">
            <div className="w-4 h-4 bg-gray-200 rounded">
              <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded" />
            </div>
            <div className="w-4 h-4 bg-gray-200 rounded">
              <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

// Add shimmer animation styles
if (typeof window !== 'undefined') {
  if (!document.getElementById('shimmer-styles')) {
    const style = document.createElement('style');
    style.id = 'shimmer-styles';
    style.textContent = `
      @keyframes shimmer {
        0% {
          background-position: -200px 0;
        }
        100% {
          background-position: calc(200px + 100%) 0;
        }
      }
      .animate-shimmer {
        animation: shimmer 1.5s ease-in-out infinite;
        background-size: 200px 100%;
        background-repeat: no-repeat;
      }
    `;
    document.head.appendChild(style);
  }
}