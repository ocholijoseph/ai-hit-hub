'use client';

import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import { toast } from 'react-hot-toast';
import ReviewsSnippet from '@/components/ReviewsSnippet';
import { useSongReviews, useReviewStats } from '@/hooks/useReviews';

// Types
interface Song {
  id: string;
  title: string;
  artist: string;
  genre: string;
  description?: string;
  thumbnailUrl?: string;
  price: number;
}

// Animation variants
const containerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.1,
    },
  },
};

const reviewVariants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.5,
    },
  },
};

export default function ReviewsPage() {
  const params = useParams();
  const router = useRouter();
  const songId = params?.songId as string;

  const [song, setSong] = useState<Song | null>(null);
  const [loading, setLoading] = useState(true);
  const [showCreateReview, setShowCreateReview] = useState(false);
  const [sortBy, setSortBy] = useState<'createdAt' | 'rating' | 'helpful'>('createdAt');
  const [sortOrder, setSortOrder] = useState<'asc' | 'desc'>('desc');

  // Custom hooks for review data
  useReviewStats(songId);
  const {
    reviews,
    pagination,
    loading: reviewsLoading,
    page,
    nextPage,
    prevPage,
    goToPage,
    updateSort,
    refresh,
  } = useSongReviews(songId);

  // Fetch song details
  const fetchSongDetails = useCallback(async () => {
    if (!songId) return;

    try {
      // Mock song data - in real app, fetch from API
      const mockSong: Song = {
        id: songId,
        title: 'Midnight Dreams',
        artist: 'AI Generator',
        genre: 'Electronic',
        description: 'A captivating electronic composition with dreamy synths and pulsating beats.',
        thumbnailUrl: `https://picsum.photos/seed/${songId}/400/400.jpg`,
        price: 49.99,
      };
      setSong(mockSong);
    } catch (error) {
      console.error('Error fetching song details:', error);
    }
  }, [songId]);

  // Initialize
  useEffect(() => {
    const initialize = async () => {
      setLoading(true);
      await fetchSongDetails();
      setLoading(false);
    };

    if (songId) {
      initialize();
    }
  }, [songId, fetchSongDetails]);

  // Handle sort change
  const handleSortChange = (newSortBy: typeof sortBy, newSortOrder: typeof sortOrder) => {
    setSortBy(newSortBy);
    setSortOrder(newSortOrder);
    updateSort(newSortBy, newSortOrder);
  };

  // Handle create review
  const handleCreateReview = async (_reviewData: {
    rating: number;
    title?: string;
    content?: string;
  }) => {
    try {
      // Mock API call - in real app, use reviewService
      await new Promise(resolve => setTimeout(resolve, 1000));

      toast.success('Review created successfully!');
      setShowCreateReview(false);
      refresh(); // Refresh reviews list
    } catch (error) {
      toast.error('Failed to create review');
    }
  };

  // Handle mark helpful
  const handleMarkHelpful = async (_reviewId: string) => {
    try {
      // Mock API call - in real app, use reviewService
      await new Promise(resolve => setTimeout(resolve, 500));

      toast.success('Marked as helpful!');
      refresh(); // Refresh reviews list
    } catch (error) {
      toast.error('Failed to mark as helpful');
    }
  };

  // Loading state
  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
        <div className="container mx-auto px-4 py-8">
          <div className="animate-pulse">
            <div className="h-8 bg-white/20 rounded w-1/3 mb-8"></div>
            <div className="bg-white/10 backdrop-blur-lg rounded-2xl p-6">
              <div className="h-6 bg-white/20 rounded w-1/2 mb-4"></div>
              <div className="space-y-4">
                {[...Array(3)].map((_, i) => (
                  <div key={i} className="bg-white/10 rounded-xl p-4">
                    <div className="h-4 bg-white/20 rounded w-1/4 mb-2"></div>
                    <div className="h-3 bg-white/20 rounded w-full mb-1"></div>
                    <div className="h-3 bg-white/20 rounded w-3/4"></div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (!songId || !song) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900 flex items-center justify-center">
        <div className="text-center">
          <div className="text-6xl mb-4">🎵</div>
          <h1 className="text-2xl font-bold text-white mb-2">Song Not Found</h1>
          <p className="text-gray-300 mb-6">The song you're looking for doesn't exist.</p>
          <button
            onClick={() => router.push('/songs')}
            className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300"
          >
            Back to Songs
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-900 via-purple-900 to-pink-900">
      {/* Background Effects */}
      <div className="fixed inset-0 overflow-hidden pointer-events-none">
        <div className="absolute -top-40 -right-40 w-80 h-80 bg-purple-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse"></div>
        <div className="absolute -bottom-40 -left-40 w-80 h-80 bg-pink-500 rounded-full mix-blend-multiply filter blur-3xl opacity-30 animate-pulse animation-delay-2000"></div>
      </div>

      <div className="relative z-10 container mx-auto px-4 py-8">
        {/* Header */}
        <motion.div
          className="mb-8"
          initial={{ opacity: 0, y: -20 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-white/70 hover:text-white transition-colors duration-200 mb-4"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
            </svg>
            Back
          </button>

          <div className="flex flex-col lg:flex-row gap-6">
            {/* Song Cover */}
            <div className="w-full lg:w-64 h-64 lg:h-auto relative">
              <img
                src={song.thumbnailUrl}
                alt={song.title}
                className="w-full h-full object-cover rounded-2xl shadow-2xl"
                onError={(e) => {
                  const target = e.target as HTMLImageElement;
                  target.src = '/images/default-song.jpg';
                }}
              />
            </div>

            {/* Song Info */}
            <div className="flex-1">
              <h1 className="text-4xl font-bold text-white mb-2">{song.title}</h1>
              <p className="text-xl text-white/80 mb-4">by {song.artist}</p>
              <div className="flex items-center gap-4 mb-6">
                <span className="px-3 py-1 bg-white/20 backdrop-blur-md rounded-full text-white text-sm">
                  {song.genre}
                </span>
                <span className="text-white/80">${song.price.toFixed(2)}</span>
              </div>
              <p className="text-white/70 leading-relaxed mb-6">{song.description}</p>

              {/* Review Stats */}
              <div className="bg-white/10 backdrop-blur-md rounded-2xl p-6">
                <ReviewsSnippet
                  songId={songId}
                  showDetailedStats={true}
                  onClick={() => setShowCreateReview(true)}
                  className="w-full"
                />
              </div>
            </div>
          </div>
        </motion.div>

        {/* Controls */}
        <motion.div
          className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-8"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 0.2 }}
        >
          <div className="flex items-center gap-4">
            <h2 className="text-2xl font-bold text-white">
              Reviews ({pagination?.total || 0})
            </h2>
            <button
              onClick={() => setShowCreateReview(true)}
              className="px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300"
            >
              Write a Review
            </button>
          </div>

          <div className="flex items-center gap-2">
            <span className="text-white/70 text-sm">Sort by:</span>
            <select
              value={`${sortBy}-${sortOrder}`}
              onChange={(e) => {
                const [newSortBy, newSortOrder] = e.target.value.split('-') as [typeof sortBy, typeof sortOrder];
                handleSortChange(newSortBy, newSortOrder);
              }}
              className="px-3 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white text-sm focus:outline-none focus:ring-2 focus:ring-purple-500"
            >
              <option value="createdAt-desc">Most Recent</option>
              <option value="createdAt-asc">Oldest First</option>
              <option value="rating-desc">Highest Rating</option>
              <option value="rating-asc">Lowest Rating</option>
              <option value="helpful-desc">Most Helpful</option>
            </select>
          </div>
        </motion.div>

        {/* Reviews List */}
        <motion.div
          className="space-y-4"
          variants={containerVariants}
          initial="hidden"
          animate="visible"
        >
          <AnimatePresence mode="wait">
            {reviews.length === 0 && !reviewsLoading ? (
              <motion.div
                className="text-center py-12 bg-white/10 backdrop-blur-md rounded-2xl"
                variants={reviewVariants}
                initial="hidden"
                animate="visible"
              >
                <div className="text-6xl mb-4">💬</div>
                <h3 className="text-xl font-bold text-white mb-2">No Reviews Yet</h3>
                <p className="text-white/70 mb-6">Be the first to review this song!</p>
                <button
                  onClick={() => setShowCreateReview(true)}
                  className="px-6 py-3 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-xl hover:from-purple-600 hover:to-pink-600 transition-all duration-300"
                >
                  Write the First Review
                </button>
              </motion.div>
            ) : (
              reviews.map((review) => (
                <motion.div
                  key={review.id}
                  className="bg-white/10 backdrop-blur-md border border-white/20 rounded-2xl p-6"
                  variants={reviewVariants}
                  exit={{ opacity: 0, y: -20 }}
                  layout
                >
                  <div className="flex items-start gap-4">
                    {/* User Avatar */}
                    <div className="w-12 h-12 bg-gradient-to-br from-purple-400 to-pink-400 rounded-full flex items-center justify-center text-white font-bold">
                      {review.user.name.charAt(0).toUpperCase()}
                    </div>

                    <div className="flex-1">
                      {/* User Info */}
                      <div className="flex items-center gap-2 mb-2">
                        <h4 className="font-semibold text-white">{review.user.name}</h4>
                        {review.isVerified && (
                          <div className="flex items-center gap-1 px-2 py-1 bg-green-500/20 border border-green-500/30 rounded-full">
                            <svg className="w-3 h-3 text-green-400" fill="currentColor" viewBox="0 0 20 20">
                              <path fillRule="evenodd" d="M10 18a8 8 0 100-16 8 8 0 000 16zm3.707-9.293a1 1 0 00-1.414-1.414L9 10.586 7.707 9.293a1 1 0 00-1.414 1.414l2 2a1 1 0 001.414 0l4-4z" clipRule="evenodd" />
                            </svg>
                            <span className="text-xs text-green-400">Verified</span>
                          </div>
                        )}
                      </div>

                      {/* Rating */}
                      <div className="flex items-center gap-1 mb-2">
                        {[...Array(5)].map((_, i) => (
                          <svg
                            key={i}
                            className={`w-4 h-4 ${i < review.rating ? 'text-yellow-400' : 'text-gray-600'} fill-current`}
                            viewBox="0 0 20 20"
                          >
                            <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                          </svg>
                        ))}
                        <span className="text-sm text-white/70 ml-2">
                          {new Date(review.createdAt).toLocaleDateString()}
                        </span>
                      </div>

                      {/* Review Title */}
                      {review.title && (
                        <h5 className="font-semibold text-white mb-2">{review.title}</h5>
                      )}

                      {/* Review Content */}
                      {review.content && (
                        <p className="text-white/80 leading-relaxed mb-4">{review.content}</p>
                      )}

                      {/* Actions */}
                      <div className="flex items-center gap-4">
                        <button
                          onClick={() => handleMarkHelpful(review.id)}
                          className="flex items-center gap-1 text-white/60 hover:text-white transition-colors duration-200"
                        >
                          <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M14 10h4.764a2 2 0 011.789 2.894l-3.5 7A2 2 0 0115.263 21h-4.017c-.163 0-.326-.02-.485-.06L7 20m7-10V5a2 2 0 00-2-2h-.095c-.5 0-.905.405-.905.905 0 .714-.211 1.412-.608 2.006L7 11v9m7-10h-2M7 20H5a2 2 0 01-2-2v-6a2 2 0 012-2h2.5" />
                          </svg>
                          <span className="text-sm">Helpful ({review.helpful})</span>
                        </button>
                      </div>
                    </div>
                  </div>
                </motion.div>
              ))
            )}
          </AnimatePresence>

          {/* Loading State */}
          {reviewsLoading && (
            <div className="space-y-4">
              {[...Array(3)].map((_, i) => (
                <div key={i} className="bg-white/10 backdrop-blur-md rounded-2xl p-6 animate-pulse">
                  <div className="flex items-start gap-4">
                    <div className="w-12 h-12 bg-white/20 rounded-full"></div>
                    <div className="flex-1 space-y-3">
                      <div className="h-4 bg-white/20 rounded w-1/3"></div>
                      <div className="h-3 bg-white/20 rounded w-1/2"></div>
                      <div className="h-3 bg-white/20 rounded w-full"></div>
                      <div className="h-3 bg-white/20 rounded w-3/4"></div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </motion.div>

        {/* Pagination */}
        {pagination && pagination.totalPages > 1 && (
          <motion.div
            className="flex items-center justify-center gap-4 mt-8"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.4 }}
          >
            <button
              onClick={prevPage}
              disabled={!pagination.hasPrev}
              className="px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20 transition-all duration-300"
            >
              Previous
            </button>

            <div className="flex items-center gap-2">
              {[...Array(Math.min(5, pagination.totalPages))].map((_, i) => {
                const pageNum = i + 1;
                return (
                  <button
                    key={pageNum}
                    onClick={() => goToPage(pageNum)}
                    className={`w-10 h-10 rounded-lg font-medium transition-all duration-300 ${
                      pageNum === page
                        ? 'bg-gradient-to-r from-purple-500 to-pink-500 text-white'
                        : 'bg-white/10 backdrop-blur-md text-white/70 hover:bg-white/20 hover:text-white'
                    }`}
                  >
                    {pageNum}
                  </button>
                );
              })}
            </div>

            <button
              onClick={nextPage}
              disabled={!pagination.hasNext}
              className="px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white disabled:opacity-50 disabled:cursor-not-allowed hover:bg-white/20 transition-all duration-300"
            >
              Next
            </button>
          </motion.div>
        )}
      </div>

      {/* Create Review Modal */}
      <AnimatePresence>
        {showCreateReview && (
          <CreateReviewModal
            songId={songId}
            songTitle={song.title}
            onClose={() => setShowCreateReview(false)}
            onSubmit={handleCreateReview}
          />
        )}
      </AnimatePresence>

      <style jsx>{`
        .animation-delay-2000 {
          animation-delay: 2s;
        }
      `}</style>
    </div>
  );
}

// Create Review Modal Component
function CreateReviewModal({
  songId: _songId,
  songTitle,
  onClose,
  onSubmit,
}: {
  songId: string;
  songTitle: string;
  onClose: () => void;
  onSubmit: (data: { rating: number; title?: string; content?: string }) => Promise<void>;
}) {
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);

    try {
      const reviewData: { rating: number; title?: string; content?: string } = { rating };
      const trimmedTitle = title.trim();
      const trimmedContent = content.trim();
      if (trimmedTitle) reviewData.title = trimmedTitle;
      if (trimmedContent) reviewData.content = trimmedContent;
      await onSubmit(reviewData);
      onClose();
    } catch (error) {
      // Error handled by parent
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <motion.div
      className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-50 p-4"
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      onClick={onClose}
    >
      <motion.div
        className="bg-white/10 backdrop-blur-lg border border-white/20 rounded-2xl p-6 max-w-md w-full max-h-[80vh] overflow-y-auto"
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        onClick={(e: React.MouseEvent) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-white">Write a Review</h3>
          <button
            onClick={onClose}
            className="p-2 text-white/60 hover:text-white transition-colors duration-200"
          >
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Song: {songTitle}
            </label>
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Rating *
            </label>
            <div className="flex gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  className="p-1 transition-transform duration-200 hover:scale-110"
                >
                  <svg
                    className={`w-8 h-8 ${star <= rating ? 'text-yellow-400' : 'text-gray-600'} fill-current`}
                    viewBox="0 0 20 20"
                  >
                    <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
                  </svg>
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Title
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Summarize your review..."
              className="w-full px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500"
              maxLength={200}
            />
          </div>

          <div>
            <label className="block text-white text-sm font-medium mb-2">
              Review
            </label>
            <textarea
              value={content}
              onChange={(e) => setContent(e.target.value)}
              placeholder="Share your thoughts about this song..."
              className="w-full px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-purple-500 resize-none"
              rows={4}
              maxLength={2000}
            />
          </div>

          <div className="flex gap-3 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 bg-white/10 backdrop-blur-md border border-white/20 rounded-lg text-white hover:bg-white/20 transition-all duration-300"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 px-4 py-2 bg-gradient-to-r from-purple-500 to-pink-500 text-white rounded-lg hover:from-purple-600 hover:to-pink-600 disabled:opacity-50 disabled:cursor-not-allowed transition-all duration-300"
            >
              {submitting ? 'Submitting...' : 'Submit Review'}
            </button>
          </div>
        </form>
      </motion.div>
    </motion.div>
  );
}