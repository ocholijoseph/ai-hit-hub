'use client';

import React, { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useLikeAnalytics } from '../hooks/useLikeAnalytics';
import { toast } from 'react-hot-toast';

// Types
export interface LikeButtonProps {
  songId: string;
  initialLikeCount?: number;
  isInitiallyLiked?: boolean;
  userId?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
  showCount?: boolean;
  variant?: 'default' | 'minimal' | 'prominent';
  disabled?: boolean;
  onLikeChange?: (liked: boolean, likeCount: number) => void;
  onError?: (error: Error) => void;
}

interface LikeState {
  liked: boolean;
  likeCount: number;
  isLoading: boolean;
  error: string | null;
}

// LocalStorage key for persisting likes
const LIKES_STORAGE_KEY = 'user_liked_songs';

// API configuration
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';
const LIKE_ENDPOINT = `${API_BASE_URL}/api/like`;

// Animation variants
const heartAnimationVariants = {
  idle: { scale: 1, rotate: 0 },
  liked: { scale: 1.2, rotate: 15 },
  unliking: { scale: 0.8, rotate: -15 },
  loading: { scale: 1, rotate: 0 },
};

const particleVariants = {
  initial: {
    scale: 0,
    opacity: 1,
    y: 0,
    x: 0,
    rotate: 0
  },
  animate: {
    scale: [0, 1, 0.5, 0],
    opacity: [1, 1, 0.5, 0],
    y: [0, -20, -40, -60],
    x: [0, Math.random() * 40 - 20, Math.random() * 60 - 30, Math.random() * 80 - 40],
    rotate: [0, Math.random() * 360 - 180, Math.random() * 720 - 360, Math.random() * 1080 - 540],
    transition: {
      duration: 1.5,
      ease: "easeOut"
    }
  },
  exit: {
    opacity: 0,
    scale: 0,
    transition: { duration: 0.2 }
  }
};

const LikeButton: React.FC<LikeButtonProps> = ({
  songId,
  initialLikeCount = 0,
  isInitiallyLiked = false,
  userId,
  className = '',
  size = 'md',
  showCount = true,
  variant = 'default',
  disabled = false,
  onLikeChange,
  onError,
}) => {
  // State management
  const [likeState, setLikeState] = useState<LikeState>({
    liked: isInitiallyLiked,
    likeCount: initialLikeCount,
    isLoading: false,
    error: null,
  });

  // Show particles animation
  const [showParticles, setShowParticles] = useState(false);

  // LocalStorage for persisting liked songs
  const [likedSongs, setLikedSongs] = useLocalStorage<Set<string>>(
    LIKES_STORAGE_KEY,
    new Set()
  );

  // Analytics tracking
  const { trackLike, trackUnlike, trackError } = useLikeAnalytics();

  // Refs for managing async operations
  const pendingRequestRef = useRef<AbortController | null>(null);

  // Size configurations
  const sizeConfig = {
    sm: {
      button: 'px-2 py-1 text-xs',
      icon: 'w-4 h-4',
      count: 'text-xs',
    },
    md: {
      button: 'px-3 py-1.5 text-sm',
      icon: 'w-5 h-5',
      count: 'text-sm',
    },
    lg: {
      button: 'px-4 py-2 text-base',
      icon: 'w-6 h-6',
      count: 'text-base',
    },
  };

  // Variant configurations
  const variantConfig = {
    default: {
      button: 'bg-gray-100 text-gray-600 hover:bg-gray-200 hover:text-red-500',
      buttonLiked: 'bg-red-100 text-red-600 hover:bg-red-200',
      border: 'border border-gray-300',
      borderLiked: 'border border-red-300',
    },
    minimal: {
      button: 'text-gray-400 hover:text-red-500',
      buttonLiked: 'text-red-500 hover:text-red-600',
      border: '',
      borderLiked: '',
    },
    prominent: {
      button: 'bg-gradient-to-r from-pink-500 to-red-500 text-white shadow-lg hover:shadow-xl',
      buttonLiked: 'bg-gradient-to-r from-red-500 to-pink-500 text-white shadow-xl',
      border: '',
      borderLiked: '',
    },
  };

  const currentSize = sizeConfig[size];
  const currentVariant = variantConfig[variant];

  // Optimistic update function
  const performOptimisticUpdate = useCallback((newLiked: boolean) => {
    setLikeState(prev => ({
      ...prev,
      liked: newLiked,
      likeCount: newLiked ? prev.likeCount + 1 : Math.max(0, prev.likeCount - 1),
    }));

    // Update localStorage
    if (newLiked) {
      setLikedSongs(prev => new Set([...prev, songId]));
    } else {
      setLikedSongs(prev => {
        const newSet = new Set(prev);
        newSet.delete(songId);
        return newSet;
      });
    }

    // Show particles for like action
    if (newLiked) {
      setShowParticles(true);
      setTimeout(() => setShowParticles(false), 1500);
    }
  }, [songId, setLikedSongs]);

  // API call function
  const toggleLikeApi = useCallback(async (currentLiked: boolean) => {
    // Cancel any pending request
    if (pendingRequestRef.current) {
      pendingRequestRef.current.abort();
    }

    // Create new abort controller
    const abortController = new AbortController();
    pendingRequestRef.current = abortController;

    try {
      setLikeState(prev => ({ ...prev, isLoading: true, error: null }));

      const response = await fetch(LIKE_ENDPOINT, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          songId,
          userId: userId || 'anonymous', // Fallback for anonymous users
        }),
        signal: abortController.signal,
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (!data.success) {
        throw new Error(data.error || 'Failed to toggle like');
      }

      // Update state with server response
      setLikeState(prev => ({
        ...prev,
        liked: data.data.liked,
        likeCount: data.data.likeCount,
        isLoading: false,
        error: null,
      }));

      // Track analytics
      if (data.data.liked) {
        trackLike(songId, userId);
        toast.success('Song liked! ❤️', {
          duration: 2000,
          position: 'bottom-center',
        });
      } else {
        trackUnlike(songId, userId);
        toast.success('Song unliked', {
          duration: 2000,
          position: 'bottom-center',
        });
      }

      // Notify parent component
      onLikeChange?.(data.data.liked, data.data.likeCount);

      return data.data;
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        console.log('Request was aborted');
        return null;
      }

      console.error('Error toggling like:', error);

      const errorMessage = error instanceof Error ? error.message : 'Failed to toggle like';

      // Revert optimistic update
      setLikeState(prev => ({
        ...prev,
        liked: currentLiked,
        likeCount: currentLiked ? prev.likeCount - 1 : prev.likeCount + 1,
        isLoading: false,
        error: errorMessage,
      }));

      // Track error analytics
      trackError(songId, errorMessage);

      // Show error toast
      toast.error(errorMessage, {
        duration: 3000,
        position: 'bottom-center',
      });

      // Notify parent component
      onError?.(error instanceof Error ? error : new Error(errorMessage));

      throw error;
    } finally {
      pendingRequestRef.current = null;
    }
  }, [songId, userId, trackLike, trackUnlike, trackError, onLikeChange, onError]);

  // Main toggle function
  const handleToggleLike = useCallback(async () => {
    if (disabled || likeState.isLoading) {
      return;
    }

    const currentLiked = likeState.liked;

    try {
      // Perform optimistic update
      performOptimisticUpdate(!currentLiked);

      // Make API call
      await toggleLikeApi(currentLiked);
    } catch (error) {
      console.error('Error in handleToggleLike:', error);
    }
  }, [disabled, likeState.liked, likeState.isLoading, performOptimisticUpdate, toggleLikeApi]);

  // Keyboard navigation
  const handleKeyDown = useCallback((event: React.KeyboardEvent) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      handleToggleLike();
    }
  }, [handleToggleLike]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (pendingRequestRef.current) {
        pendingRequestRef.current.abort();
      }
    };
  }, []);

  // Sync with localStorage on mount
  useEffect(() => {
    if (likedSongs.has(songId) && !likeState.liked) {
      setLikeState(prev => ({ ...prev, liked: true }));
    }
  }, [songId, likedSongs, likeState.liked]);

  // Render particles
  const renderParticles = () => {
    if (!showParticles || variant === 'minimal') return null;

    return (
      <div className="absolute inset-0 pointer-events-none overflow-hidden">
        {Array.from({ length: 6 }, (_, i) => (
          <motion.div
            key={i}
            className="absolute"
            style={{
              left: '50%',
              top: '50%',
              transform: 'translate(-50%, -50%)',
            }}
            variants={particleVariants}
            initial="initial"
            animate="animate"
            exit="exit"
          >
            <motion.div
              className="text-red-500"
              style={{
                fontSize: Math.random() * 8 + 4 + 'px',
              }}
            >
              ❤️
            </motion.div>
          </motion.div>
        ))}
      </div>
    );
  };

  // Button content
  const renderButtonContent = () => (
    <>
      {/* Heart Icon */}
      <motion.svg
        className={`${currentSize.icon} ${likeState.liked ? 'text-red-500 fill-current' : 'fill-current'} transition-colors duration-200`}
        fill={likeState.liked ? 'currentColor' : 'none'}
        stroke="currentColor"
        viewBox="0 0 24 24"
        variants={heartAnimationVariants}
        animate={likeState.isLoading ? 'loading' : likeState.liked ? 'liked' : 'idle'}
        transition={{ duration: 0.2 }}
      >
        <path
          strokeLinecap="round"
          strokeLinejoin="round"
          strokeWidth={2}
          d="M4.318 6.318a4.5 4.5 0 000 6.364L12 20.364l7.682-7.682a4.5 4.5 0 00-6.364-6.364L12 7.636l-1.318-1.318a4.5 4.5 0 00-6.364 0z"
        />
      </motion.svg>

      {/* Loading Spinner */}
      {likeState.isLoading && (
        <motion.div
          className="absolute inset-0 flex items-center justify-center"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
        >
          <svg
            className={`${currentSize.icon} animate-spin text-gray-400`}
            fill="none"
            viewBox="0 0 24 24"
          >
            <circle
              className="opacity-25"
              cx="12"
              cy="12"
              r="10"
              stroke="currentColor"
              strokeWidth="4"
            ></circle>
            <path
              className="opacity-75"
              fill="currentColor"
              d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
            ></path>
          </svg>
        </motion.div>
      )}

      {/* Like Count */}
      {showCount && variant !== 'minimal' && (
        <span
          className={`${currentSize.count} font-medium transition-colors duration-200 ${likeState.liked ? 'text-red-600' : 'text-gray-600'}`}
        >
          {likeState.likeCount.toLocaleString()}
        </span>
      )}
    </>
  );

  return (
    <div className={`relative ${className}`}>
      <AnimatePresence>
        {showParticles && renderParticles()}
      </AnimatePresence>

      <motion.button
        className={`
          inline-flex items-center gap-2 rounded-full transition-all duration-200
          focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500
          disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100
          ${currentSize.button}
          ${currentVariant.border}
          ${likeState.liked ? currentVariant.buttonLiked : currentVariant.button}
          ${likeState.liked && currentVariant.borderLiked}
          ${variant === 'prominent' ? 'transform hover:scale-105 active:scale-95' : 'hover:scale-105 active:scale-95'}
        `}
        onClick={handleToggleLike}
        onKeyDown={handleKeyDown}
        disabled={disabled || likeState.isLoading}
        whileHover={{ scale: disabled || likeState.isLoading ? 1 : 1.05 }}
        whileTap={{ scale: disabled || likeState.isLoading ? 1 : 0.95 }}
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={likeState.liked ? 'Unlike song' : 'Like song'}
        aria-pressed={likeState.liked}
        aria-describedby={likeState.error ? 'like-error' : undefined}
      >
        <AnimatePresence mode="wait">
          {renderButtonContent()}
        </AnimatePresence>
      </motion.button>

      {/* Error Message */}
      <AnimatePresence>
        {likeState.error && (
          <motion.div
            id="like-error"
            className="absolute top-full left-0 mt-1 text-xs text-red-600 whitespace-nowrap bg-red-50 px-2 py-1 rounded border border-red-200"
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -5 }}
            role="alert"
            aria-live="polite"
          >
            {likeState.error}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default LikeButton;