import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SongDetailPageContent } from '@/app/songs/[id]/page';
import AudioPlayer from '@/components/AudioPlayer';
import { Song } from '@/shared/types';

// Mock dependencies
jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'test-song-id' }),
  useRouter: () => ({
    push: jest.fn(),
    back: jest.fn(),
  }),
}));

jest.mock('next/image', () => {
  return function MockImage({ src, alt, ...props }: any) {
    return <img src={src} alt={alt} {...props} />;
  };
});

jest.mock('@/components/AudioPlayer', () => {
  return function MockAudioPlayer({
    previewUrl,
    title,
    artist,
    isPlaying,
    onPlayStateChange
  }: any) {
    return (
      <div data-testid="audio-player">
        <div data-testid="preview-url">{previewUrl}</div>
        <div data-testid="player-state">{isPlaying ? 'playing' : 'paused'}</div>
        <button
          onClick={() => onPlayStateChange(!isPlaying)}
          data-testid="toggle-play"
        >
          Toggle Play
        </button>
      </div>
    );
  };
});

// Mock fetch
global.fetch = jest.fn();

describe('Core Functionality Tests', () => {
  const mockSong: Song = {
    id: 'test-song-id',
    title: 'Test Song',
    artist: 'Test Artist',
    genre: 'Pop',
    description: 'A test song for functionality testing',
    thumbnailUrl: 'https://example.com/image.jpg',
    previewUrl: 'https://example.com/preview.mp3',
    price: 29.99,
    likes: 150,
    reviews: 25,
    rating: 4.5,
    duration: 180,
    bitrate: 320,
    availableFormats: ['mp3', 'wav'],
    isHitlist: true,
    tags: ['upbeat', 'catchy', 'radio-friendly'],
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    (fetch as jest.Mock).mockClear();
  });

  describe('Song Fetching', () => {
    it('should fetch song data successfully', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
        expect(screen.getByText('Test Artist')).toBeInTheDocument();
        expect(screen.getByText('Pop')).toBeInTheDocument();
      });

      expect(fetch).toHaveBeenCalledWith('/api/songs/test-song-id');
    });

    it('should handle 404 error when song not found', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 404,
        statusText: 'Not Found',
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText(/This song could not be found/)).toBeInTheDocument();
      });
    });

    it('should handle network errors gracefully', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText(/Failed to load song/)).toBeInTheDocument();
      });
    });

    it('should handle malformed API response', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: false,
          data: null,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText(/Invalid response format/)).toBeInTheDocument();
      });
    });

    it('should show loading state while fetching', () => {
      (fetch as jest.Mock).mockImplementationOnce(() => new Promise(() => {}));

      render(<SongDetailPageContent />);

      expect(screen.getByText('Loading song details...')).toBeInTheDocument();
      expect(screen.getByRole('status')).toBeInTheDocument();
    });
  });

  describe('Preview Playback', () => {
    beforeEach(async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });
    });

    it('should fetch preview URL when preview button is clicked', async () => {
      const user = userEvent.setup();

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { previewUrl: 'https://example.com/preview.mp3' },
        }),
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      expect(fetch).toHaveBeenCalledWith('/api/songs/test-song-id/preview?format=mp3');
    });

    it('should handle preview fetch error', async () => {
      const user = userEvent.setup();

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        statusText: 'Preview not available',
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByText('Failed to load preview')).toBeInTheDocument();
      });
    });

    it('should toggle play state when audio player controls are used', async () => {
      const user = userEvent.setup();

      // First get preview URL
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { previewUrl: 'https://example.com/preview.mp3' },
        }),
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });

      const toggleButton = screen.getByTestId('toggle-play');
      await user.click(toggleButton);

      expect(screen.getByTestId('player-state')).toHaveTextContent('playing');
    });

    it('should show audio player only when preview URL is available', async () => {
      const user = userEvent.setup();

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { previewUrl: 'https://example.com/preview.mp3' },
        }),
      });

      expect(screen.queryByTestId('audio-player')).not.toBeInTheDocument();

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });
    });
  });

  describe('Purchase Flow', () => {
    beforeEach(async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });
    });

    it('should redirect to purchase page when purchase button is clicked', async () => {
      const user = userEvent.setup();
      const mockPush = jest.fn();

      const { useRouter } = require('next/navigation');
      useRouter.mockReturnValue({
        push: mockPush,
        back: jest.fn(),
      });

      // Re-render with updated mock
      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });

      const purchaseButton = screen.getByRole('button', { name: /purchase/i });
      await user.click(purchaseButton);

      expect(mockPush).toHaveBeenCalledWith('/purchase/test-song-id');
    });

    it('should display price correctly', async () => {
      await waitFor(() => {
        expect(screen.getByText(/\$29\.99/)).toBeInTheDocument();
      });
    });

    it('should show formatted price in purchase button', async () => {
      await waitFor(() => {
        expect(screen.getByRole('button', { name: /purchase \$29\.99/i })).toBeInTheDocument();
      });
    });
  });

  describe('Song Information Display', () => {
    beforeEach(async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });
    });

    it('should display all song metadata correctly', async () => {
      expect(screen.getByText('Test Song')).toBeInTheDocument();
      expect(screen.getByText('Test Artist')).toBeInTheDocument();
      expect(screen.getByText('Pop')).toBeInTheDocument();
      expect(screen.getByText('3:00')).toBeInTheDocument();
      expect(screen.getByText('320kbps')).toBeInTheDocument();
      expect(screen.getByText('upbeat')).toBeInTheDocument();
      expect(screen.getByText('catchy')).toBeInTheDocument();
      expect(screen.getByText('radio-friendly')).toBeInTheDocument();
      expect(screen.getByText('A test song for functionality testing')).toBeInTheDocument();
    });

    it('should show hitlist badge for hitlist songs', async () => {
      expect(screen.getByText('HITLIST')).toBeInTheDocument();
    });

    it('should display available formats', async () => {
      expect(screen.getByText('Full song in MP3 format')).toBeInTheDocument();
      expect(screen.getByText('Full song in WAV format')).toBeInTheDocument();
      expect(screen.getByText('Individual stems (.zip)')).toBeInTheDocument();
      expect(screen.getByText('Lyrics file (.txt)')).toBeInTheDocument();
    });

    it('should show license information', async () => {
      expect(screen.getByText('License Information')).toBeInTheDocument();
      expect(screen.getByText(/Purchase includes exclusive rights/)).toBeInTheDocument();
      expect(screen.getByText(/removed from the public catalog/)).toBeInTheDocument();
    });
  });

  describe('Navigation', () => {
    it('should navigate back when back button is clicked', async () => {
      const user = userEvent.setup();
      const mockBack = jest.fn();

      const { useRouter } = require('next/navigation');
      useRouter.mockReturnValue({
        push: jest.fn(),
        back: mockBack,
      });

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });

      const backButton = screen.getByRole('button', { name: /back to songs/i });
      await user.click(backButton);

      expect(mockBack).toHaveBeenCalled();
    });

    it('should have accessible navigation controls', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: mockSong,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });

      const backButton = screen.getByRole('button', { name: /back to songs/i });
      expect(backButton).toBeInTheDocument();
      expect(backButton).toHaveAccessibleName();
    });
  });

  describe('Error Handling Edge Cases', () => {
    it('should handle missing song ID in params', async () => {
      const { useParams } = require('next/navigation');
      useParams.mockReturnValue({ id: undefined });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText('Song ID is required')).toBeInTheDocument();
      });
    });

    it('should handle malformed song data', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            ...mockSong,
            title: null,
            artist: undefined,
            price: 'invalid',
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });
    });

    it('should handle slow network requests', async () => {
      (fetch as jest.Mock).mockImplementationOnce(() =>
        new Promise(resolve =>
          setTimeout(() =>
            resolve({
              ok: true,
              json: async () => ({
                success: true,
                data: mockSong,
              }),
            }), 1000
          )
        )
      );

      render(<SongDetailPageContent />);

      expect(screen.getByText('Loading song details...')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      }, { timeout: 2000 });
    });
  });
});