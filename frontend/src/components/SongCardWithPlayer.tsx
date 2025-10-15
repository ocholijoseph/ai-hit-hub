'use client';

import React, { useState, useRef, useEffect } from 'react';
import Image from 'next/image';
import {
  PlayIcon,
  PauseIcon,
  ClockIcon,
  TagIcon,
  MusicalNoteIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
} from '@heroicons/react/24/outline';
import { Song } from '@/shared/types';

interface SongCardWithPlayerProps {
  song: Song;
  onPreview?: (songId: string) => void;
  onPurchase?: (songId: string) => void;
  showPurchaseButton?: boolean;
  className?: string;
}

export default function SongCardWithPlayer({
  song,
  onPreview,
  onPurchase,
  showPurchaseButton = true,
  className = '',
}: SongCardWithPlayerProps) {
  const { id, title, artist, genre, price, duration, coverImageUrl, tags, isHitlist } = song;
  const [isPlaying, setIsPlaying] = useState(false);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration_time, setDuration] = useState(30); // 30 seconds preview
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);

  const audioRef = useRef<HTMLAudioElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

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

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  // Handle audio events
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    const handleLoadedMetadata = () => {
      // Ensure we only play 30 seconds
      if (audio.duration > 30) {
        audio.currentTime = 0;
        setDuration(30);
      } else {
        setDuration(audio.duration);
      }
      setIsLoading(false);
    };

    const handleTimeUpdate = () => {
      setCurrentTime(audio.currentTime);

      // Stop at 30 seconds
      if (audio.currentTime >= 30) {
        audio.pause();
        setIsPlaying(false);
        setCurrentTime(30);
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
    };

    const handleError = () => {
      setError('Failed to load audio preview');
      setIsLoading(false);
      setIsPlaying(false);
    };

    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
    };
  }, [previewUrl]);

  // Handle volume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !progressRef.current) return;

    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickPercentage = clickX / rect.width;
    const newTime = Math.min(clickPercentage * duration_time, 30); // Cap at 30 seconds

    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const handlePlayPause = async () => {
    if (!audioRef.current) return;

    if (isPlaying) {
      // Stop playing
      audioRef.current.pause();
      setIsPlaying(false);
      if (onPreview) {
        onPreview(id);
      }
      return;
    }

    // Start playing
    if (!previewUrl) {
      setIsLoading(true);
      setError(null);

      try {
        const response = await fetch(`/api/songs/${id}/preview?format=mp3`);
        if (!response.ok) {
          throw new Error('Failed to get preview URL');
        }

        const data = await response.json();
        setPreviewUrl(data.data.previewUrl);
      } catch (error) {
        console.error('Error playing preview:', error);
        setError('Failed to load preview');
        setIsLoading(false);
        return;
      }
    } else {
      setIsLoading(true);
    }

    // Play the audio
    try {
      await audioRef.current.play();
      setIsPlaying(true);
      setIsLoading(false);

      if (onPreview) {
        onPreview(id);
      }
    } catch (err) {
      setError('Failed to play audio');
      setIsPlaying(false);
      setIsLoading(false);
    }
  };

  const handlePurchase = () => {
    if (onPurchase) {
      onPurchase(id);
    }
  };

  return (
    <div className={`bg-white rounded-lg shadow-md overflow-hidden card-hover border border-gray-200 hover:shadow-xl transition-all duration-300 ${className}`}>
      {/* Cover Image */}
      <div className="relative h-48 bg-gray-200">
        {coverImageUrl ? (
          <Image
            src={coverImageUrl}
            alt={`${title} by ${artist}`}
            fill
            className="object-cover"
            sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
            priority
          />
        ) : (
          <div className="flex items-center justify-center h-full">
            <MusicalNoteIcon className="h-12 w-12 text-gray-400" />
          </div>
        )}

        {/* Hitlist Badge */}
        {isHitlist && (
          <div className="absolute top-2 right-2 bg-gradient-to-r from-yellow-400 to-orange-500 text-white text-xs font-bold px-2 py-1 rounded-full">
            HITLIST
          </div>
        )}

        {/* Duration Badge */}
        <div className="absolute bottom-2 left-2 bg-black/70 backdrop-blur-sm text-white text-xs px-2 py-1 rounded-md">
          <ClockIcon className="inline-block h-3 w-3 mr-1" />
          {formatDuration(duration)}
        </div>
      </div>

      {/* Song Information */}
      <div className="p-4">
        {/* Title and Artist */}
        <div className="mb-2">
          <h3 className="text-lg font-semibold text-gray-900 truncate">{title}</h3>
          <p className="text-sm text-gray-600 truncate">{artist}</p>
        </div>

        {/* Genre and Price */}
        <div className="flex items-center justify-between mb-3">
          <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium bg-blue-100 text-blue-800">
            {genre}
          </span>
          <span className="text-lg font-bold text-primary">
            {formatPrice(price)}
          </span>
        </div>

        {/* Tags */}
        {tags.length > 0 && (
          <div className="flex flex-wrap gap-1 mb-3">
            {tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800"
              >
                <TagIcon className="inline-block h-3 w-3 mr-1" />
                {tag}
              </span>
            ))}
            {tags.length > 3 && (
              <span className="inline-flex items-center px-2 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-800">
                +{tags.length - 3} more
              </span>
            )}
          </div>
        )}

        {/* Description */}
        {song.description && (
          <p className="text-sm text-gray-600 line-clamp-2 mb-4">
            {song.description}
          </p>
        )}

        {/* Action Buttons */}
        <div className="flex gap-2 mb-0">
          <button
            onClick={handlePlayPause}
            disabled={isLoading}
            className="flex-1 btn-primary px-4 py-2 text-sm font-medium rounded-md hover:bg-primary-600 transition-colors duration-200 flex items-center justify-center"
          >
            {isLoading ? (
              <div className="animate-spin h-5 w-5 border-2 border-white border-t-transparent rounded-full" />
            ) : isPlaying ? (
              <PauseIcon className="h-4 w-4 mr-2" />
            ) : (
              <PlayIcon className="h-4 w-4 mr-2" />
            )}
            {isPlaying ? 'Pause' : 'Preview'}
          </button>

          {showPurchaseButton && (
            <button
              onClick={handlePurchase}
              className="flex-1 btn-secondary px-4 py-2 text-sm font-medium rounded-md hover:bg-secondary-600 transition-colors duration-200 flex items-center justify-center"
            >
              Purchase
            </button>
          )}
        </div>

        {/* Integrated Audio Player Section - Hidden initially, expands when playing */}
        <div
          className={`overflow-hidden transition-all duration-500 ease-in-out bg-white ${
            isPlaying && previewUrl ? 'max-h-52 pt-4' : 'max-h-0'
          }`}
        >
          {/* Now Playing Header */}
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center space-x-2">
              <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-purple-600 rounded-full flex items-center justify-center">
                <MusicalNoteIcon className="h-4 w-4 text-white" />
              </div>
              <span className="text-sm font-medium text-gray-900">
                Now Playing
              </span>
            </div>
            <button
              onClick={() => setIsPlaying(false)}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <svg
                className="h-4 w-4"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M6 18L18 6M6 6l12 12"
                />
              </svg>
            </button>
          </div>

          {/* Custom Integrated Audio Player */}
          <div className="space-y-3">
            {/* Progress Bar */}
            <div>
              <div
                ref={progressRef}
                className="relative w-full h-2 bg-gray-200 rounded-full cursor-pointer overflow-hidden"
                onClick={handleProgressClick}
              >
                <div
                  className="absolute left-0 top-0 h-full bg-blue-500 rounded-full transition-all duration-100"
                  style={{
                    width: `${
                      duration_time > 0
                        ? (currentTime / duration_time) * 100
                        : 0
                    }%`,
                  }}
                />
              </div>
              <div className="flex justify-between mt-1">
                <span className="text-xs text-gray-500">
                  {formatTime(currentTime)}
                </span>
                <span className="text-xs text-gray-500">
                  {formatTime(duration_time)}
                </span>
              </div>
            </div>

            {/* Controls */}
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-2">
                {/* Play/Pause Button */}
                <button
                  onClick={handlePlayPause}
                  disabled={isLoading}
                  className="w-8 h-8 rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                >
                  {isLoading ? (
                    <div className="animate-spin h-4 w-4 border-2 border-white border-t-transparent rounded-full" />
                  ) : isPlaying ? (
                    <PauseIcon className="h-4 w-4" />
                  ) : (
                    <PlayIcon className="h-4 w-4" />
                  )}
                </button>

                <span className="text-xs text-gray-600">
                  {isPlaying ? 'Previewing...' : '30-second preview'}
                </span>
              </div>

              {/* Volume Control */}
              <div className="flex items-center space-x-2">
                <button
                  onClick={toggleMute}
                  className="text-gray-600 hover:text-gray-800 transition-colors"
                >
                  {isMuted || volume === 0 ? (
                    <SpeakerXMarkIcon className="h-4 w-4" />
                  ) : (
                    <SpeakerWaveIcon className="h-4 w-4" />
                  )}
                </button>
                <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.1"
                  value={isMuted ? 0 : volume}
                  onChange={(e) => {
                    const newVolume = parseFloat(e.target.value);
                    setVolume(newVolume);
                    if (newVolume > 0 && isMuted) {
                      setIsMuted(false);
                    }
                  }}
                  className="w-16 h-1 bg-gray-200 rounded-full appearance-none cursor-pointer"
                />
              </div>
            </div>
          </div>

          {/* Hidden audio element */}
          <audio
            ref={audioRef}
            src={previewUrl || undefined}
            preload="none"
            onPlay={() => setIsPlaying(true)}
            onPause={() => setIsPlaying(false)}
          />
        </div>

        {/* Error Display */}
        {error && (
          <div className="mt-2 p-2 bg-red-50 border border-red-200 rounded-md">
            <p className="text-sm text-red-600">{error}</p>
          </div>
        )}

        {/* Audio Formats */}
        <div className="flex items-center justify-center mt-3 text-xs text-gray-500">
          <span>Formats: </span>
          {song.availableFormats.map((format, index) => (
            <span key={format} className="ml-1">
              {format}
              {index < song.availableFormats.length - 1 && ', '}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}