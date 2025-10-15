'use client';

import React, { useState, useEffect, Suspense } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Image from 'next/image';
import {
  ArrowLeftIcon,
  PlayIcon,
  ShoppingCartIcon,
  ClockIcon,
  TagIcon,
  MusicalNoteIcon,
} from '@heroicons/react/24/outline';
import AudioPlayer from '@/components/AudioPlayer';
import { Song } from '@/types/index';

interface SongResponse {
  success: boolean;
  data: Song;
}

function SongDetailPageContent() {
  const params = useParams();
  const router = useRouter();
  const [song, setSong] = useState<Song | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isPlaying, setIsPlaying] = useState(false);

  const songId = params.id as string;

  useEffect(() => {
    if (!songId) {
      setError('Song ID is required');
      setLoading(false);
      return;
    }

    fetchSong();
  }, [songId]);

  const fetchSong = async () => {
    try {
      setLoading(true);
      setError(null);

      const response = await fetch(`/api/songs/${songId}`);

      if (!response.ok) {
        if (response.status === 404) {
          throw new Error('Song not found');
        }
        throw new Error(`Failed to fetch song: ${response.statusText}`);
      }

      const data: SongResponse = await response.json();

      if (data.success && data.data) {
        setSong(data.data);
      } else {
        throw new Error('Invalid response format');
      }
    } catch (err) {
      console.error('Error fetching song:', err);
      setError(err instanceof Error ? err.message : 'Failed to load song');
      setSong(null);
    } finally {
      setLoading(false);
    }
  };

  const handlePreview = async () => {
    if (!song) return;

    try {
      const response = await fetch(`/api/songs/${song.id}/preview?format=mp3`);

      if (!response.ok) {
        throw new Error('Failed to get preview URL');
      }

      const data = await response.json();
      setPreviewUrl(data.data.previewUrl);
      setIsPlaying(true);
    } catch (err) {
      console.error('Error getting preview:', err);
      setError('Failed to load preview');
    }
  };

  const handlePlayerStateChange = (playing: boolean) => {
    setIsPlaying(playing);
  };

  const handlePurchase = () => {
    if (!song) return;

    // Redirect to purchase flow
    router.push(`/purchase/${song.id}`);
  };

  const formatDuration = (seconds: number) => {
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = seconds % 60;
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const formatPrice = (price: number) => {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency: 'USD',
    }).format(price);
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-gray-600">Loading song details...</p>
        </div>
      </div>
    );
  }

  if (error || !song) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center max-w-md mx-auto">
          <div className="text-red-500 mb-4">
            <MusicalNoteIcon className="h-16 w-16 mx-auto" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Song Not Found</h2>
          <p className="text-gray-600 mb-6">{error || 'This song could not be found or has been removed.'}</p>
          <button
            onClick={() => router.back()}
            className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
          >
            <ArrowLeftIcon className="h-4 w-4 mr-2" />
            Go Back
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <button
            onClick={() => router.back()}
            className="inline-flex items-center text-gray-600 hover:text-gray-900 transition-colors"
          >
            <ArrowLeftIcon className="h-5 w-5 mr-2" />
            Back to Songs
          </button>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Left Column - Cover Image and Player */}
          <div className="space-y-6">
            {/* Cover Image */}
            <div className="relative aspect-square bg-gray-200 rounded-lg overflow-hidden">
              {song.thumbnailUrl ? (
                <Image
                  src={song.thumbnailUrl}
                  alt={`${song.title} by ${song.artist}`}
                  fill
                  className="object-cover"
                  sizes="(max-width: 768px) 100vw, 50vw"
                  priority
                />
              ) : (
                <div className="flex items-center justify-center h-full">
                  <MusicalNoteIcon className="h-24 w-24 text-gray-400" />
                </div>
              )}

              {/* Hitlist Badge */}
              {song.isHitlist && (
                <div className="absolute top-4 right-4 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-sm font-bold px-3 py-2 rounded-full">
                  HITLIST
                </div>
              )}
            </div>

            {/* Audio Player */}
            {previewUrl && (
              <AudioPlayer
                previewUrl={previewUrl}
                title={song.title}
                artist={song.artist}
                isPlaying={isPlaying}
                onPlayStateChange={handlePlayerStateChange}
              />
            )}

            {/* Action Buttons */}
            <div className="flex space-x-4">
              {!previewUrl ? (
                <button
                  onClick={handlePreview}
                  className="flex-1 btn-primary px-6 py-3 text-base font-medium rounded-lg hover:bg-primary-600 transition-colors duration-200 flex items-center justify-center"
                >
                  <PlayIcon className="h-5 w-5 mr-2" />
                  Preview Song
                </button>
              ) : (
                <button
                  onClick={() => setIsPlaying(!isPlaying)}
                  className="flex-1 bg-gray-600 text-white px-6 py-3 text-base font-medium rounded-lg hover:bg-gray-700 transition-colors duration-200 flex items-center justify-center"
                >
                  {isPlaying ? (
                    'Pause Preview'
                  ) : (
                    <>
                      <PlayIcon className="h-5 w-5 mr-2" />
                      Play Preview
                    </>
                  )}
                </button>
              )}

              <button
                onClick={handlePurchase}
                className="flex-1 btn-secondary px-6 py-3 text-base font-medium rounded-lg hover:bg-secondary-600 transition-colors duration-200 flex items-center justify-center"
              >
                <ShoppingCartIcon className="h-5 w-5 mr-2" />
                Purchase {formatPrice(song.price)}
              </button>
            </div>
          </div>

          {/* Right Column - Song Details */}
          <div className="space-y-6">
            {/* Title and Artist */}
            <div>
              <h1 className="text-3xl font-bold text-gray-900 mb-2">{song.title}</h1>
              <p className="text-xl text-gray-600">{song.artist}</p>
            </div>

            {/* Genre and Price */}
            <div className="flex items-center space-x-4">
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm font-medium bg-blue-100 text-blue-800">
                {song.genre}
              </span>
              <span className="text-2xl font-bold text-primary">
                {formatPrice(song.price)}
              </span>
            </div>

            {/* Duration and Quality */}
            <div className="flex items-center space-x-6 text-sm text-gray-600">
              <div className="flex items-center">
                <ClockIcon className="h-5 w-5 mr-2" />
                Duration: {formatDuration(song.duration || 0)}
              </div>
              <div>
                Quality: {song.bitrate || 0}kbps
              </div>
            </div>

            {/* Tags */}
            {song.tags && song.tags.length > 0 && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">Tags</h3>
                <div className="flex flex-wrap gap-2">
                  {song.tags.map((tag: string) => (
                    <span
                      key={tag}
                      className="inline-flex items-center px-3 py-1 rounded-md text-sm font-medium bg-gray-100 text-gray-800"
                    >
                      <TagIcon className="inline-block h-4 w-4 mr-1" />
                      {tag}
                    </span>
                  ))}
                </div>
              </div>
            )}

            {/* Description */}
            {song.description && (
              <div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">About this song</h3>
                <p className="text-gray-600 leading-relaxed">{song.description}</p>
              </div>
            )}

            {/* Available Formats */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Available Formats</h3>
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-2">After purchase, you'll receive:</p>
                <div className="grid grid-cols-2 gap-2">
                  {(song.availableFormats || []).map((format: any) => (
                    <div key={format} className="flex items-center text-sm">
                      <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                      Full song in {format.toUpperCase()} format
                    </div>
                  ))}
                  <div className="flex items-center text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                    Individual stems (.zip)
                  </div>
                  <div className="flex items-center text-sm">
                    <div className="w-2 h-2 bg-green-500 rounded-full mr-2" />
                    Lyrics file (.txt)
                  </div>
                </div>
              </div>
            </div>

            {/* License Info */}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h3 className="text-lg font-semibold text-blue-900 mb-2">License Information</h3>
              <p className="text-sm text-blue-800">
                Purchase includes exclusive rights to use this song in your projects.
                This song will be removed from the public catalog after purchase to maintain exclusivity.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function SongDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="animate-spin h-8 w-8 border-4 border-blue-500 border-t-transparent rounded-full" />
      </div>
    }>
      <SongDetailPageContent />
    </Suspense>
  );
}