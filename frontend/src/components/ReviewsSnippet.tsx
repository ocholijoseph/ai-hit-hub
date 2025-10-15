'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';

// Types
interface ReviewStats {
  averageRating: number;
  totalReviews: number;
  ratingDistribution: {
    1: number;
    2: number;
    3: number;
    4: number;
    5: number;
  };
  verifiedReviews: number;
  recentReviews?: any[];
}

interface ReviewsSnippetProps {
  songId: string;
  className?: string;
  showDetailedStats?: boolean;
  compact?: boolean;
  onClick?: () => void;
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0, y: 10 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.4,
      staggerChildren: 0.1,
    },
  },
};

const starVariants = {
  hidden: { scale: 0, rotate: -180 },
  visible: {
    scale: 1,
    rotate: 0,
    transition: {
      type: "spring",
      stiffness: 200,
      damping: 15,
    },
  },
};

const tooltipVariants = {
  hidden: { opacity: 0, scale: 0.8, y: -5 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      type: "spring",
      stiffness: 300,
      damping: 20,
    },
  },
  exit: {
    opacity: 0,
    scale: 0.8,
    y: -5,
    transition: { duration: 0.2 },
  },
};

const ReviewsSnippet: React.FC<ReviewsSnippetProps> = ({
  songId,
  className = '',
  showDetailedStats = false,
  compact = false,
  onClick,
}) => {
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [showTooltip, setShowTooltip] = useState(false);
  const [showDetailedModal, setShowDetailedModal] = useState(false);

  // API configuration
  const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '';
  const STATS_ENDPOINT = `${API_BASE_URL}/api/v1/reviews/stats/${songId}`;

  // Fetch review statistics
  const fetchReviewStats = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(STATS_ENDPOINT, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const data = await response.json();

      if (data.success) {
        setStats(data.data);
      } else {
        throw new Error(data.error || 'Failed to fetch review statistics');
      }
    } catch (error) {
      console.error('Error fetching review stats:', error);
      setError('Failed to load reviews');

      // Set default stats for graceful fallback
      setStats({
        averageRating: 0,
        totalReviews: 0,
        ratingDistribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        verifiedReviews: 0,
      });
    } finally {
      setLoading(false);
    }
  }, [songId, STATS_ENDPOINT]);

  // Load stats on mount
  useEffect(() => {
    if (songId) {
      fetchReviewStats();
    }
  }, [songId, fetchReviewStats]);

  // Render star rating
  const renderStars = useCallback((rating: number, size: 'sm' | 'md' | 'lg' = 'md', interactive = false) => {
    const sizeClasses = {
      sm: 'w-3 h-3',
      md: 'w-4 h-4',
      lg: 'w-5 h-5',
    };

    const stars = [];
    const fullStars = Math.floor(rating);
    const hasHalfStar = rating % 1 >= 0.5;

    for (let i = 0; i < 5; i++) {
      let starContent;

      if (i < fullStars) {
        // Full star
        starContent = (
          <svg
            className={`${sizeClasses[i]} text-yellow-400 fill-current`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        );
      } else if (i === fullStars && hasHalfStar) {
        // Half star
        starContent = (
          <svg
            className={`${sizeClasses[i]} text-yellow-400 fill-current`}
            viewBox="0 0 20 20"
          >
            <defs>
              <linearGradient id={`half-star-${songId}-${size}-${i}`}>
                <stop offset="50%" stopColor="currentColor" />
                <stop offset="50%" stopColor="#D1D5DB" />
              </linearGradient>
            </defs>
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" fill={`url(#half-star-${songId}-${size}-${i})`} />
          </svg>
        );
      } else {
        // Empty star
        starContent = (
          <svg
            className={`${sizeClasses[i]} text-gray-300 fill-current`}
            viewBox="0 0 20 20"
            fill="currentColor"
          >
            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
          </svg>
        );
      }

      stars.push(
        <motion.div
          key={i}
          variants={starVariants}
          whileHover={interactive ? { scale: 1.2 } : {}}
          whileTap={interactive ? { scale: 0.9 } : {}}
        >
          {starContent}
        </motion.div>
      );
    }

    return stars;
  }, [songId]);

  // Calculate rating percentages for detailed view
  const ratingPercentages = useMemo(() => {
    if (!stats) return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    const total = stats.totalReviews;
    if (total === 0) return { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };

    return {
      5: Math.round((stats.ratingDistribution[5] / total) * 100),
      4: Math.round((stats.ratingDistribution[4] / total) * 100),
      3: Math.round((stats.ratingDistribution[3] / total) * 100),
      2: Math.round((stats.ratingDistribution[2] / total) * 100),
      1: Math.round((stats.ratingDistribution[1] / total) * 100),
    };
  }, [stats]);

  // Loading skeleton
  if (loading) {
    return (
      <motion.div
        className={`bg-white/10 backdrop-blur-sm rounded-xl p-4 ${className}`}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="flex items-center gap-3">
          <div className="flex gap-1">
            {[...Array(5)].map((_, i) => (
              <div
                key={i}
                className="w-4 h-4 bg-gray-600 rounded animate-pulse"
              />
            ))}
          </div>
          <div className="h-4 w-16 bg-gray-600 rounded animate-pulse" />
          <div className="h-4 w-20 bg-gray-600 rounded animate-pulse" />
        </div>
      </motion.div>
    );
  }

  // Error state
  if (error && !stats) {
    return (
      <motion.div
        className={`bg-red-500/10 backdrop-blur-sm border border-red-500/20 rounded-xl p-4 ${className}`}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        <div className="flex items-center gap-2 text-red-400 text-sm">
          <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
            <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zM8.707 7.293a1 1 0 00-1.414-1.414L8.586 5.586a1 1 0 00-1.414 1.414l.293.293a1 1 0 101.414 1.414l-.293-.293a1 1 0 00-1.414 0z" clipRule="evenodd" />
          </svg>
          <span>Reviews unavailable</span>
        </div>
      </motion.div>
    );
  }

  if (!stats) return null;

  return (
    <>
      <motion.div
        className={`group ${className}`}
        variants={containerVariants}
        initial="hidden"
        animate="visible"
      >
        {/* Compact view */}
        {compact ? (
          <motion.button
            className="flex items-center gap-2 text-white/80 hover:text-white transition-colors duration-200"
            onClick={onClick}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            onFocus={() => setShowTooltip(true)}
            onBlur={() => setShowTooltip(false)}
            whileHover={{ x: 2 }}
            whileTap={{ scale: 0.95 }}
          >
            <div className="flex gap-0.5">
              {renderStars(stats.averageRating, 'sm')}
            </div>
            <span className="text-xs font-medium">
              {stats.averageRating.toFixed(1)}
            </span>
            <span className="text-xs text-white/60">
              ({stats.totalReviews})
            </span>
          </motion.button>
        ) : (
          /* Full view */
          <motion.div
            className="flex items-center gap-3 cursor-pointer"
            onClick={onClick}
            onMouseEnter={() => setShowTooltip(true)}
            onMouseLeave={() => setShowTooltip(false)}
            onFocus={() => setShowTooltip(true)}
            onBlur={() => setShowTooltip(false)}
            whileHover={{ x: 4 }}
            whileTap={{ scale: 0.98 }}
          >
            {/* Stars */}
            <div className="flex gap-1">
              {renderStars(stats.averageRating, 'md')}
            </div>

            {/* Rating and count */}
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">
                {stats.averageRating.toFixed(1)}
              </span>
              <span className="text-sm text-white/70">
                ({stats.totalReviews.toLocaleString()} {stats.totalReviews === 1 ? 'review' : 'reviews'})
              </span>
            </div>

            {/* Verified indicator */}
            {stats.verifiedReviews > 0 && (
              <motion.div
                className="flex items-center gap-1 px-2 py-1 bg-green-500/20 backdrop-blur-sm border border-green-500/30 rounded-full"
                initial={{ opacity: 0, scale: 0 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ delay: 0.3 }}
              >
                <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                  <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                </svg>
                <span className="text-xs text-green-400 font-medium">
                  {stats.verifiedReviews} verified
                </span>
              </motion.div>
            )}
          </motion.div>
        )}

        {/* Tooltip */}
        <AnimatePresence>
          {showTooltip && !compact && (
            <motion.div
              className="absolute z-50 px-3 py-2 bg-gray-900/95 backdrop-blur-md text-white text-xs rounded-lg shadow-xl border border-white/10"
              variants={tooltipVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              style={{
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                marginTop: '8px',
              }}
            >
              <div className="font-bold mb-1">
                {stats.averageRating.toFixed(1)} out of 5 stars
              </div>
              <div className="text-gray-300">
                {stats.verifiedReviews > 0 && (
                  <div>{stats.verifiedReviews} verified purchase{stats.verifiedReviews > 1 ? 's' : ''}</div>
                )}
                <div>Click to see all reviews</div>
              </div>
              {/* Tooltip arrow */}
              <div
                className="absolute w-2 h-2 bg-gray-900/95 rotate-45 border-l border-t border-white/10"
                style={{
                  top: '-4px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                }}
              />
            </motion.div>
          )}
        </AnimatePresence>
      </motion.div>

      {/* Detailed Stats Modal */}
      <AnimatePresence>
        {showDetailedStats && showDetailedModal && (
          <motion.div
            className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setShowDetailedModal(false)}
          >
            <motion.div
              className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto"
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-6">
                <h3 className="text-xl font-bold text-white">Review Statistics</h3>
                <button
                  onClick={() => setShowDetailedModal(false)}
                  className="p-2 text-white/60 hover:text-white transition-colors duration-200"
                >
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                  </svg>
                </button>
              </div>

              {/* Overall rating */}
              <div className="text-center mb-6">
                <div className="text-4xl font-bold text-white mb-2">
                  {stats.averageRating.toFixed(1)}
                </div>
                <div className="flex justify-center gap-1 mb-2">
                  {renderStars(stats.averageRating, 'lg')}
                </div>
                <div className="text-white/70">
                  {stats.totalReviews} {stats.totalReviews === 1 ? 'review' : 'reviews'}
                </div>
              </div>

              {/* Rating breakdown */}
              <div className="space-y-3 mb-6">
                {[5, 4, 3, 2, 1].map((rating) => (
                  <div key={rating} className="flex items-center gap-3">
                    <span className="text-sm text-white/70 w-8">{rating}</span>
                    <div className="flex gap-1">
                      {renderStars(rating, 'sm')}
                    </div>
                    <div className="flex-1 bg-white/10 rounded-full h-2 overflow-hidden">
                      <motion.div
                        className="h-full bg-gradient-to-r from-yellow-400 to-yellow-500 rounded-full"
                        initial={{ width: 0 }}
                        animate={{ width: `${ratingPercentages[rating]}%` }}
                        transition={{ duration: 0.8, delay: 0.2 }}
                      />
                    </div>
                    <span className="text-sm text-white/70 w-12 text-right">
                      {ratingPercentages[rating]}%
                    </span>
                  </div>
                ))}
              </div>

              {/* Verified reviews */}
              {stats.verifiedReviews > 0 && (
                <div className="flex items-center gap-2 p-3 bg-green-500/20 backdrop-blur-sm border border-green-500/30 rounded-xl">
                  <svg className="w-5 h-5 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                    <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                  </svg>
                  <div>
                    <div className="text-green-400 font-medium">
                      {stats.verifiedReviews} Verified Reviews
                    </div>
                    <div className="text-green-300/70 text-sm">
                      From verified purchases
                    </div>
                  </div>
                </div>
              )}
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};

export default ReviewsSnippet;