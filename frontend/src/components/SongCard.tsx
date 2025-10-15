'use client';

import React, { useState, useRef, useEffect, useCallback } from 'react';
import { motion } from 'framer-motion';
import Image from 'next/image';
import { useRouter } from 'next/navigation';
import LikeButton from './LikeButton';
import BuyButton from './BuyButton';
import ReviewsSnippet from './ReviewsSnippet';

// Interfaces
export interface SongCardProps {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  previewUrl: string;
  price: number;
  likes: number;
  reviews: number;
  genre: string;
  rating?: number;
  userId?: string;
  purchased?: boolean;
  isSold?: boolean;
  onBuy?: (songId: string) => Promise<void>;
  onLike?: (songId: string, isLiked: boolean) => Promise<void>;
  onPurchaseStart?: () => void;
  onPurchaseComplete?: (purchaseData: any) => void;
  onError?: (error: Error) => void;
  className?: string;
}

interface GenreColorMap {
  [key: string]: {
    bg: string;
    text: string;
    hover: string;
  };
}

// Genre color mappings
const genreColors: GenreColorMap = {
  'Pop': { bg: 'bg-pink-100', text: 'text-pink-700', hover: 'hover:bg-pink-200' },
  'Electronic': { bg: 'bg-purple-100', text: 'text-purple-700', hover: 'hover:bg-purple-200' },
  'Hip-Hop': { bg: 'bg-orange-100', text: 'text-orange-700', hover: 'hover:bg-orange-200' },
  'Rock': { bg: 'bg-red-100', text: 'text-red-700', hover: 'hover:bg-red-200' },
  'Jazz': { bg: 'bg-blue-100', text: 'text-blue-700', hover: 'hover:bg-blue-200' },
  'Classical': { bg: 'bg-indigo-100', text: 'text-indigo-700', hover: 'hover:bg-indigo-200' },
  'Country': { bg: 'bg-green-100', text: 'text-green-700', hover: 'hover:bg-green-200' },
  'R&B': { bg: 'bg-yellow-100', text: 'text-yellow-700', hover: 'hover:bg-yellow-200' },
  'Default': { bg: 'bg-gray-100', text: 'text-gray-700', hover: 'hover:bg-gray-200' },
};

const SongCard: React.FC<SongCardProps> = ({
  id,
  title,
  description,
  thumbnailUrl,
  previewUrl,
  price,
  likes,
  reviews,
  genre,
  rating = 4.5,
  userId,
  purchased = false,
  isSold = false,
  onBuy,
  onLike,
  onPurchaseStart,
  onPurchaseComplete,
  onError,
  className = '',
}) => {
  const router = useRouter();
  const audioRef = useRef<HTMLAudioElement>(null);
  const [isLiked, setIsLiked] = useState(false);
  const [likeCount, setLikeCount] = useState(likes);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30); // 30 seconds preview
  const [volume, setVolume] = useState(0.7);
  const [isImageLoading, setIsImageLoading] = useState(true);
  const [isImageError, setIsImageError] = useState(false);
  const [playbackError, setPlaybackError] = useState<string | null>(null);

  // Get genre colors
  const getGenreColors = useCallback((genre: string) => {
    return genreColors[genre] || genreColors['Default'];
  }, []);

  // Handle audio playback
  const togglePlay = useCallback(() => {
    if (!audioRef.current) return;

    if (isPlaying) {
      audioRef.current.pause();
      setIsPlaying(false);
    } else {
      audioRef.current.play().catch(error => {
        setPlaybackError('Failed to play audio');
        setIsPlaying(false);
      });
      setIsPlaying(true);
    }
  }, [isPlaying]);

  // Handle audio time update
  const handleTimeUpdate = useCallback(() => {
    if (audioRef.current) {
      setCurrentTime(audioRef.current.currentTime);
    }
  }, []);

  // Handle audio loaded metadata
  const handleLoadedMetadata = useCallback(() => {
    if (audioRef.current) {
      setDuration(audioRef.current.duration);
    }
  }, []);

  // Handle audio ended
  const handleEnded = useCallback(() => {
    setIsPlaying(false);
    setCurrentTime(0);
  }, []);

  // Handle volume change
  const handleVolumeChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newVolume = parseFloat(e.target.value);
    setVolume(newVolume);
    if (audioRef.current) {
      audioRef.current.volume = newVolume;
    }
  }, []);

  // Handle seek
  const handleSeek = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const newTime = parseFloat(e.target.value);
    setCurrentTime(newTime);
    if (audioRef.current) {
      audioRef.current.currentTime = newTime;
    }
  }, []);

  // Handle like toggle
  const handleLike = useCallback(async () => {
    if (onLike) {
      try {
        await onLike(id, !isLiked);
        setIsLiked(!isLiked);
        setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
      } catch (error) {
        console.error('Failed to like song:', error);
      }
    } else {
      // Local fallback
      setIsLiked(!isLiked);
      setLikeCount(prev => isLiked ? prev - 1 : prev + 1);
    }
  }, [isLiked, onLike, id]);

  
  // Format time
  const formatTime = useCallback((seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }, []);

  
  const genreColor = getGenreColors(genre);

  return (
    <motion.div
      className={`bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl shadow-2xl hover:shadow-3xl transition-all duration-500 overflow-hidden group ${className}`}
      whileHover={{
        y: -8,
        scale: 1.03,
        rotateX: 2,
        rotateY: -2,
      }}
      whileTap={{ scale: 0.97 }}
      layout
      initial={{
        opacity: 0,
        y: 30,
        rotateX: 10,
      }}
      animate={{
        opacity: 1,
        y: 0,
        rotateX: 0,
      }}
      transition={{
        duration: 0.6,
        type: "spring",
        stiffness: 100,
        damping: 15,
      }}
      style={{
        perspective: "1000px",
        transformStyle: "preserve-3d",
      }}
    >
      {/* Thumbnail */}
      <div className="relative h-48 bg-gradient-to-br from-gray-800 to-gray-900 overflow-hidden">
        {/* Animated background gradient */}
        <div className="absolute inset-0 bg-gradient-to-br from-purple-600/20 via-pink-600/20 to-indigo-600/20 animate-pulse"></div>

        {isImageLoading && (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="w-full h-full bg-gradient-to-r from-gray-700 via-gray-600 to-gray-700 animate-shimmer"></div>
          </div>
        )}

        {isImageError ? (
          <div className="absolute inset-0 flex items-center justify-center">
            <div className="text-center">
              <svg className="w-16 h-16 text-gray-500 mx-auto mb-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
              </svg>
              <p className="text-gray-400 text-sm">Image unavailable</p>
            </div>
          </div>
        ) : (
          <Image
            src={thumbnailUrl}
            alt={title}
            fill
            className="object-cover transition-all duration-500 group-hover:scale-110 group-hover:rotate-1"
            onLoad={() => setIsImageLoading(false)}
            onError={() => {
              setIsImageError(true);
              setIsImageLoading(false);
            }}
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            loading="lazy"
          />
        )}

        {/* Glassmorphism overlay */}
        <div className="absolute inset-0 bg-gradient-to-t from-black/50 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500"></div>

        {/* Enhanced play button overlay */}
        <div className="absolute inset-0 flex items-center justify-center">
          <motion.button
            className={`w-16 h-16 rounded-full flex items-center justify-center transition-all duration-300 focus:outline-none focus:ring-4 focus:ring-white/30 ${
              isPlaying
                ? 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-2xl'
                : 'bg-white/90 backdrop-blur-md text-gray-800 shadow-xl hover:bg-white hover:shadow-2xl'
            }`}
            onClick={togglePlay}
            whileHover={{
              scale: 1.15,
              rotate: 5,
            }}
            whileTap={{
              scale: 0.9,
              rotate: -5,
            }}
            aria-label={isPlaying ? 'Pause preview' : 'Play preview'}
          >
            <motion.svg
              className="w-8 h-8"
              fill="currentColor"
              viewBox="0 0 20 20"
              animate={{
                rotate: isPlaying ? 360 : 0,
              }}
              transition={{
                duration: 2,
                repeat: isPlaying ? Infinity : 0,
                ease: "linear",
              }}
            >
              {isPlaying ? (
                <path fillRule="evenodd" d="M18 10a8 8 0 11-16 0 8 8 0 0116 0zM7 8a1 1 0 012 0v4a1 1 0 11-2 0V8zm5-1a1 1 0 00-1 1v4a1 1 0 102 0V8a1 1 0 00-1-1z" clipRule="evenodd" />
              ) : (
                <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM9.555 7.168A1 1 0 008 8v4a1 1 0 001.555.832l3-2a1 1 0 000-1.664l-3-2z" clipRule="evenodd" />
              )}
            </motion.svg>
          </motion.button>
        </div>

        {/* Floating genre badge */}
        <div className="absolute top-3 left-3">
          <motion.span
            className={`px-3 py-1 text-xs font-semibold rounded-full bg-white/90 backdrop-blur-md text-gray-800 border border-white/20`}
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.2 }}
          >
            {genre}
          </motion.span>
        </div>

        {/* Price badge */}
        <div className="absolute top-3 right-3">
          <motion.span
            className="px-3 py-1 text-xs font-bold rounded-full bg-gradient-to-r from-green-500 to-emerald-500 text-white shadow-lg"
            initial={{ opacity: 0, scale: 0 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: 0.3 }}
          >
            ${price.toFixed(2)}
          </motion.span>
        </div>
      </div>

      {/* Content */}
      <div className="p-6 bg-white/5 backdrop-blur-sm">
        {/* Title */}
        <motion.h3
          className="text-xl font-bold text-white mb-3 line-clamp-2 group-hover:text-transparent group-hover:bg-clip-text group-hover:bg-gradient-to-r group-hover:from-pink-400 group-hover:to-violet-400 transition-all duration-300 cursor-pointer"
          whileHover={{ x: 4 }}
        >
          {title}
        </motion.h3>

        {/* Description */}
        <p className="text-sm text-gray-300 mb-4 line-clamp-3 leading-relaxed">
          {description}
        </p>

        {/* Enhanced Audio Player */}
        <div className="mb-6 p-4 bg-white/10 backdrop-blur-md border-2 border-white/20 rounded-2xl shadow-lg">
          <audio
            ref={audioRef}
            src={previewUrl}
            onTimeUpdate={handleTimeUpdate}
            onLoadedMetadata={handleLoadedMetadata}
            onEnded={handleEnded}
            onError={() => setPlaybackError('Audio playback failed')}
            preload="none"
          />

          {playbackError && (
            <motion.div
              className="mb-3 p-3 bg-red-500/20 backdrop-blur-sm border border-red-500/30 rounded-xl text-red-300 text-sm"
              initial={{ opacity: 0, y: -10 }}
              animate={{ opacity: 1, y: 0 }}
            >
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414-1.414L8.586 5.586a1 1 0 00-1.414 1.414l.293.293a1 1 0 101.414 1.414l-.293-.293a1 1 0 00-1.414 0z" clipRule="evenodd" />
                </svg>
                {playbackError}
              </div>
            </motion.div>
          )}

          {/* Progress Bar */}
          <div className="mb-4">
            <input
              type="range"
              min="0"
              max={duration}
              value={currentTime}
              onChange={handleSeek}
              className="w-full h-2 bg-white/20 rounded-full appearance-none cursor-pointer slider-audio"
              aria-label="Audio progress"
              style={{
                background: `linear-gradient(to right, rgb(168, 85, 247) 0%, rgb(168, 85, 247) ${(currentTime / duration) * 100}%, rgba(255, 255, 255, 0.2) ${(currentTime / duration) * 100}%, rgba(255, 255, 255, 0.2) 100%)`,
              }}
            />
            <div className="flex justify-between text-xs text-gray-400 mt-2 font-mono">
              <span>{formatTime(currentTime)}</span>
              <span>{formatTime(duration)}</span>
            </div>
          </div>

          {/* Volume Control */}
          <div className="flex items-center gap-3">
            <motion.svg
              className="w-5 h-5 text-gray-400"
              fill="currentColor"
              viewBox="0 0 20 20"
              whileHover={{ scale: 1.1 }}
              whileTap={{ scale: 0.9 }}
            >
              <path fillRule="evenodd" d="M9.383 3.076A1 1 0 0110 4v12a1 1 0 01-1.707.707L4.586 13H2a1 1 0 01-1-1V8a1 1 0 011-1h2.586l3.707-3.707a1 1 0 011.09-.217zM14.657 2.929a1 1 0 011.414 0A9.972 9.972 0 0119 10a9.972 9.972 0 01-2.929 7.071 1 1 0 01-1.414-1.414A7.971 7.971 0 0017 10c0-2.21-.894-4.208-2.343-5.657a1 1 0 010-1.414zm-2.829 2.828a1 1 0 011.415 0A5.983 5.983 0 0115 10a5.984 5.984 0 01-1.757 4.243 1 1 0 01-1.415-1.415A3.984 3.984 0 0013 10a3.983 3.983 0 00-1.172-2.828 1 1 0 010-1.415z" clipRule="evenodd" />
            </motion.svg>
            <input
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={volume}
              onChange={handleVolumeChange}
              className="flex-1 h-1.5 bg-white/20 rounded-full appearance-none cursor-pointer slider-volume"
              aria-label="Volume control"
              style={{
                background: `linear-gradient(to right, rgb(168, 85, 247) 0%, rgb(168, 85, 247) ${volume * 100}%, rgba(255, 255, 255, 0.2) ${volume * 100}%, rgba(255, 255, 255, 0.2) 100%)`,
              }}
            />
            <span className="text-xs text-gray-400 font-mono w-8">
              {Math.round(volume * 100)}%
            </span>
          </div>
        </div>

        {/* Enhanced Rating and Reviews */}
        <div className="mb-6">
          <ReviewsSnippet
            songId={id}
            compact={false}
            onClick={() => {
              // Navigate to full reviews page or open modal
              console.log(`Navigate to reviews for song: ${id}`);
            }}
            className="w-full"
          />
        </div>

        {/* Actions */}
        <div className="flex items-center gap-4">
          {/* Like Button */}
          <div className="flex-1">
            <LikeButton
              songId={id}
              initialLikeCount={likeCount}
              isInitiallyLiked={isLiked}
              size="lg"
              variant="premium"
              showCount={true}
              onLikeChange={(liked, newCount) => {
                setIsLiked(liked);
                setLikeCount(newCount);
              }}
              onError={(error) => {
                console.error('Like button error:', error);
              }}
            />
          </div>

          {/* Buy Button */}
          <div className="flex-1">
            <BuyButton
              songId={id}
              price={price}
              currency="USD"
              isSold={isSold}
              userId={userId}
              size="lg"
              variant="premium"
              disabled={purchased}
              showPrice={true}
              onPurchaseStart={onPurchaseStart}
              onPurchaseComplete={onPurchaseComplete}
              onError={onError}
            />
          </div>
        </div>
      </div>

      <style jsx>{`
        .line-clamp-1 {
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 1;
          -webkit-box-orient: vertical;
        }
        .line-clamp-2 {
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 2;
          -webkit-box-orient: vertical;
        }
        .line-clamp-3 {
          overflow: hidden;
          display: -webkit-box;
          -webkit-line-clamp: 3;
          -webkit-box-orient: vertical;
        }

        /* Enhanced audio progress slider */
        .slider-audio::-webkit-slider-thumb {
          appearance: none;
          width: 20px;
          height: 20px;
          background: linear-gradient(135deg, #a855f7, #ec4899);
          cursor: pointer;
          border-radius: 50%;
          border: 3px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 0 10px rgba(168, 85, 247, 0.5);
          transition: all 0.3s ease;
        }
        .slider-audio::-webkit-slider-thumb:hover {
          transform: scale(1.2);
          box-shadow: 0 0 20px rgba(168, 85, 247, 0.8);
        }
        .slider-audio::-moz-range-thumb {
          width: 20px;
          height: 20px;
          background: linear-gradient(135deg, #a855f7, #ec4899);
          cursor: pointer;
          border-radius: 50%;
          border: 3px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 0 10px rgba(168, 85, 247, 0.5);
          transition: all 0.3s ease;
        }

        /* Enhanced volume slider */
        .slider-volume::-webkit-slider-thumb {
          appearance: none;
          width: 16px;
          height: 16px;
          background: linear-gradient(135deg, #a855f7, #ec4899);
          cursor: pointer;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 0 8px rgba(168, 85, 247, 0.5);
          transition: all 0.3s ease;
        }
        .slider-volume::-webkit-slider-thumb:hover {
          transform: scale(1.2);
          box-shadow: 0 0 15px rgba(168, 85, 247, 0.8);
        }
        .slider-volume::-moz-range-thumb {
          width: 16px;
          height: 16px;
          background: linear-gradient(135deg, #a855f7, #ec4899);
          cursor: pointer;
          border-radius: 50%;
          border: 2px solid rgba(255, 255, 255, 0.3);
          box-shadow: 0 0 8px rgba(168, 85, 247, 0.5);
          transition: all 0.3s ease;
        }

        /* Shimmer animation */
        @keyframes shimmer {
          0% {
            background-position: -468px 0;
          }
          100% {
            background-position: 468px 0;
          }
        }
        .animate-shimmer {
          animation: shimmer 2s linear infinite;
          background: linear-gradient(
            to right,
            rgba(255, 255, 255, 0.1) 0%,
            rgba(255, 255, 255, 0.2) 50%,
            rgba(255, 255, 255, 0.1) 100%
          );
          background-size: 468px 100%;
        }

        /* Glassmorphism glow effect */
        .glass-glow {
          position: relative;
        }
        .glass-glow::before {
          content: '';
          position: absolute;
          inset: -2px;
          background: linear-gradient(
            135deg,
            rgba(168, 85, 247, 0.5),
            rgba(236, 72, 153, 0.5),
            rgba(59, 130, 246, 0.5)
          );
          border-radius: inherit;
          filter: blur(10px);
          opacity: 0;
          transition: opacity 0.3s ease;
          z-index: -1;
        }
        .glass-glow:hover::before {
          opacity: 1;
        }

        /* Focus styles for accessibility */
        button:focus-visible,
        input:focus-visible {
          outline: 3px solid rgba(168, 85, 247, 0.8);
          outline-offset: 2px;
        }

        /* Smooth scrolling for overflow content */
        * {
          scroll-behavior: smooth;
        }
      `}</style>
    </motion.div>
  );
};

export default SongCard;