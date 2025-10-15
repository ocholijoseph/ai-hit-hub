'use client';

import React, { useState, useRef, useEffect } from 'react';
import {
  PlayIcon,
  PauseIcon,
  SpeakerWaveIcon,
  SpeakerXMarkIcon,
} from '@heroicons/react/24/outline';

interface AudioPlayerProps {
  previewUrl: string | null;
  title: string;
  artist: string;
  isPlaying?: boolean;
  onPlayStateChange?: (isPlaying: boolean) => void;
  className?: string;
  compact?: boolean;
}

export default function AudioPlayer({
  previewUrl,
  title,
  artist,
  isPlaying: externalIsPlaying = false,
  onPlayStateChange,
  className = '',
  compact = false,
}: AudioPlayerProps) {
  const [isPlaying, setIsPlaying] = useState(externalIsPlaying);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(30); // 30 seconds preview
  const [volume, setVolume] = useState(0.7);
  const [isMuted, setIsMuted] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement>(null);
  const progressRef = useRef<HTMLDivElement>(null);

  // Sync external play state
  useEffect(() => {
    setIsPlaying(externalIsPlaying);
  }, [externalIsPlaying]);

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
        if (onPlayStateChange) {
          onPlayStateChange(false);
        }
      }
    };

    const handleEnded = () => {
      setIsPlaying(false);
      setCurrentTime(0);
      if (onPlayStateChange) {
        onPlayStateChange(false);
      }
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
  }, [onPlayStateChange]);

  // Handle volume changes
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.volume = isMuted ? 0 : volume;
    }
  }, [volume, isMuted]);

  const togglePlayPause = async () => {
    if (!audioRef.current || !previewUrl) return;

    setIsLoading(true);
    setError(null);

    try {
      if (isPlaying) {
        audioRef.current.pause();
        setIsPlaying(false);
      } else {
        await audioRef.current.play();
        setIsPlaying(true);
      }
      if (onPlayStateChange) {
        onPlayStateChange(!isPlaying);
      }
    } catch (err) {
      setError('Failed to play audio');
      setIsPlaying(false);
      setIsLoading(false);
    }
  };

  const handleProgressClick = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!audioRef.current || !progressRef.current) return;

    const rect = progressRef.current.getBoundingClientRect();
    const clickX = e.clientX - rect.left;
    const clickPercentage = clickX / rect.width;
    const newTime = Math.min(clickPercentage * duration, 30); // Cap at 30 seconds

    audioRef.current.currentTime = newTime;
    setCurrentTime(newTime);
  };

  const toggleMute = () => {
    setIsMuted(!isMuted);
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = Math.floor(seconds % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const progressPercentage = duration > 0 ? (currentTime / duration) * 100 : 0;

  if (!previewUrl) {
    return (
      <div className={`bg-gray-100 rounded-lg p-4 text-center ${className}`}>
        <p className="text-sm text-gray-500">No preview available</p>
      </div>
    );
  }

  const playerClasses = compact
    ? `bg-white rounded-lg border border-gray-200 p-3 ${className}`
    : `bg-white rounded-lg border border-gray-200 p-4 ${className}`;

  return (
    <div className={playerClasses}>
      <audio
        ref={audioRef}
        src={previewUrl}
        preload="none"
        onPlay={() => setIsPlaying(true)}
        onPause={() => setIsPlaying(false)}
      />

      {/* Song Info - smaller in compact mode */}
      <div className={compact ? "mb-2" : "mb-3"}>
        <h4 className={`font-medium text-gray-900 truncate ${compact ? "text-sm" : "text-base"}`}>
          {compact ? `${title} - ${artist}` : title}
        </h4>
        {!compact && (
          <p className="text-sm text-gray-600 truncate">{artist}</p>
        )}
      </div>

      {/* Error Display */}
      {error && (
        <div className={`mb-3 p-2 bg-red-50 border border-red-200 rounded-md`}>
          <p className="text-sm text-red-600">{error}</p>
        </div>
      )}

      {/* Progress Bar */}
      <div className={compact ? "mb-2" : "mb-3"}>
        <div
          ref={progressRef}
          className={`relative bg-gray-200 rounded-full cursor-pointer overflow-hidden ${
            compact ? "h-1.5" : "h-2"
          }`}
          onClick={handleProgressClick}
        >
          <div
            className="absolute left-0 top-0 h-full bg-blue-500 rounded-full transition-all duration-100"
            style={{ width: `${progressPercentage}%` }}
          />
        </div>
        <div className="flex justify-between mt-1">
          <span className={`text-gray-500 ${compact ? "text-xs" : "text-xs"}`}>
            {formatTime(currentTime)}
          </span>
          <span className={`text-gray-500 ${compact ? "text-xs" : "text-xs"}`}>
            {formatTime(duration)}
          </span>
        </div>
      </div>

      {/* Controls */}
      <div className="flex items-center justify-between">
        <div className="flex items-center space-x-2">
          {/* Play/Pause Button */}
          <button
            onClick={togglePlayPause}
            disabled={isLoading}
            className={`rounded-full bg-blue-500 text-white flex items-center justify-center hover:bg-blue-600 disabled:opacity-50 disabled:cursor-not-allowed transition-colors ${
              compact ? "w-8 h-8" : "w-10 h-10"
            }`}
          >
            {isLoading ? (
              <div className={`animate-spin border-2 border-white border-t-transparent rounded-full ${
                compact ? "h-4 w-4" : "h-5 w-5"
              }`} />
            ) : isPlaying ? (
              <PauseIcon className={compact ? "h-4 w-4" : "h-5 w-5"} />
            ) : (
              <PlayIcon className={compact ? "h-4 w-4" : "h-5 w-5"} />
            )}
          </button>

          <span className={`text-gray-600 ${compact ? "text-xs" : "text-sm"}`}>
            {isPlaying ? 'Previewing...' : '30-second preview'}
          </span>
        </div>

        {/* Volume Control - simplified in compact mode */}
        <div className="flex items-center space-x-2">
          {compact ? (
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
          ) : (
            <>
              <button
                onClick={toggleMute}
                className="text-gray-600 hover:text-gray-800 transition-colors"
              >
                {isMuted || volume === 0 ? (
                  <SpeakerXMarkIcon className="h-5 w-5" />
                ) : (
                  <SpeakerWaveIcon className="h-5 w-5" />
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
                className="w-20 h-1 bg-gray-200 rounded-full appearance-none cursor-pointer"
              />
            </>
          )}
        </div>
      </div>
    </div>
  );
}