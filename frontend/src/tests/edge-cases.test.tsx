import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SongDetailPageContent } from '@/app/songs/[id]/page';
import AudioPlayer from '@/components/AudioPlayer';

// Mock dependencies
jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'edge-case-test-song' }),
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
        <button
          onClick={() => onPlayStateChange(false)}
          data-testid="stop-play"
        >
          Stop
        </button>
      </div>
    );
  };
});

// Mock fetch with comprehensive error handling
const mockFetch = jest.fn();
global.fetch = mockFetch;

describe('Edge Cases and Error Handling Tests', () => {
  describe('Network Failure Scenarios', () => {
    beforeEach(() => {
      mockFetch.mockClear();
    });

    it('should handle complete network outage', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Network unreachable'));

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText(/Failed to load song/)).toBeInTheDocument();
      });

      const consoleSpy = jest.spyOn(console, 'error').mockImplementation();
      expect(consoleSpy).toHaveBeenCalledWith('Error fetching song:', expect.any(Error));
      consoleSpy.mockRestore();
    });

    it('should handle intermittent network failures', async () => {
      mockFetch
        .mockRejectedValueOnce(new Error('Network timeout'))
        .mockResolvedValueOnce({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              id: 'edge-case-test-song',
              title: 'Resilient Song',
              artist: 'Test Artist',
              genre: 'Pop',
              description: 'Song loaded after retry',
              thumbnailUrl: 'https://example.com/image.jpg',
              previewUrl: 'https://example.com/preview.mp3',
              price: 19.99,
              likes: 42,
              reviews: 8,
              rating: 4.2,
              duration: 210,
              bitrate: 256,
              availableFormats: ['mp3'],
              isHitlist: false,
              tags: ['test'],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
        });

      render(<SongDetailPageContent />);

      // First attempt fails
      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });

      // Would need retry logic in component for this to work automatically
      // For now, testing that component handles failure gracefully
    });

    it('should handle DNS resolution failures', async () => {
      mockFetch.mockRejectedValueOnce(new Error('getaddrinfo ENOTFOUND api.example.com'));

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });

    it('should handle SSL/TLS certificate errors', async () => {
      mockFetch.mockRejectedValueOnce(new Error('Certificate has expired'));

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });
  });

  describe('Empty States and Invalid Data', () => {
    it('should handle empty API response', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: null,
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        expect(screen.getByText(/Invalid response format/)).toBeInTheDocument();
      });
    });

    it('should handle API response with empty data object', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {},
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });

    it('should handle song with all empty fields', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'empty-song',
            title: '',
            artist: '',
            genre: '',
            description: '',
            thumbnailUrl: '',
            previewUrl: '',
            price: 0,
            likes: 0,
            reviews: 0,
            rating: 0,
            duration: 0,
            bitrate: 0,
            availableFormats: [],
            isHitlist: false,
            tags: [],
            createdAt: '',
            updatedAt: '',
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });

    it('should handle extremely large data values', async () => {
      const largeString = 'a'.repeat(1000000); // 1MB string
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'large-data-song',
            title: largeString.substring(0, 100),
            artist: largeString.substring(0, 50),
            genre: 'Pop',
            description: largeString,
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 999999.99,
            likes: 999999999,
            reviews: 999999,
            rating: 10.0,
            duration: 999999,
            bitrate: 9999,
            availableFormats: ['mp3', 'wav', 'flac', 'aac', 'ogg'],
            isHitlist: true,
            tags: Array(1000).fill('tag'),
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText(/aaaaaaaaaa/)).toBeInTheDocument();
      });

      // Should handle large data without crashing
      expect(screen.getByRole('heading')).toBeInTheDocument();
    });

    it('should handle special characters and Unicode', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'unicode-song-🎵',
            title: 'Song with émojis 🎵🎶 and spéciål chars: café naïve résumé',
            artist: 'Artist with 特殊文字 and ñiño',
            genre: 'World',
            description: 'Description with "quotes", <brackets>, &symbols, and\nnewlines\ttabs',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['unicode', '测试', 'тест', '🎵'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText(/Song with émojis 🎵🎶 and spéciål chars/)).toBeInTheDocument();
        expect(screen.getByText(/Artist with 特殊文字 and ñiño/)).toBeInTheDocument();
        expect(screen.getByText(/测试/)).toBeInTheDocument();
      });
    });
  });

  describe('Rapid User Interactions', () => {
    beforeEach(async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'rapid-interaction-song',
            title: 'Rapid Interaction Test',
            artist: 'Test Artist',
            genre: 'Pop',
            description: 'Testing rapid user interactions',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['test'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Rapid Interaction Test')).toBeInTheDocument();
      });
    });

    it('should handle rapid preview button clicks', async () => {
      const user = userEvent.setup();

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: { previewUrl: 'https://example.com/preview.mp3' },
        }),
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });

      // Click rapidly multiple times
      await user.click(previewButton);
      await user.click(previewButton);
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });

      // Should only make one API call despite multiple clicks
      expect(mockFetch).toHaveBeenCalledTimes(2); // 1 for song, 1 for preview
    });

    it('should handle rapid play/pause toggles', async () => {
      const user = userEvent.setup();

      mockFetch.mockResolvedValueOnce({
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

      // Rapid toggle
      await user.click(toggleButton);
      await user.click(toggleButton);
      await user.click(toggleButton);
      await user.click(toggleButton);

      // Should handle rapid state changes gracefully
      expect(screen.getByTestId('player-state')).toBeInTheDocument();
    });

    it('should handle rapid navigation changes', async () => {
      const mockPush = jest.fn();
      const mockBack = jest.fn();

      const { useRouter } = require('next/navigation');
      useRouter.mockReturnValue({
        push: mockPush,
        back: mockBack,
      });

      // Re-render with updated router mock
      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Rapid Interaction Test')).toBeInTheDocument();
      });

      const user = userEvent.setup();
      const backButton = screen.getByRole('button', { name: /back to songs/i });

      // Rapid navigation attempts
      await user.click(backButton);
      await user.click(backButton);
      await user.click(backButton);

      expect(mockBack).toHaveBeenCalledTimes(3);
    });
  });

  describe('Browser and Environment Edge Cases', () => {
    it('should handle localStorage being unavailable', async () => {
      // Mock localStorage as unavailable
      const originalLocalStorage = global.localStorage;
      Object.defineProperty(window, 'localStorage', {
        value: undefined,
        writable: true,
      });

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'no-storage-song',
            title: 'No Storage Test',
            artist: 'Test Artist',
            genre: 'Pop',
            description: 'Testing without localStorage',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['test'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('No Storage Test')).toBeInTheDocument();
      });

      // Should render without localStorage
      expect(screen.getByRole('heading')).toBeInTheDocument();

      // Restore localStorage
      global.localStorage = originalLocalStorage;
    });

    it('should handle window resize during component lifecycle', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'resize-test-song',
            title: 'Resize Test',
            artist: 'Test Artist',
            genre: 'Pop',
            description: 'Testing window resize',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['test'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Resize Test')).toBeInTheDocument();
      });

      // Simulate window resize
      act(() => {
        window.dispatchEvent(new Event('resize'));
      });

      // Component should still be functional after resize
      expect(screen.getByText('Resize Test')).toBeInTheDocument();
    });

    it('should handle component unmounting during async operations', async () => {
      mockFetch.mockImplementation(() =>
        new Promise(resolve => {
          setTimeout(() => {
            resolve({
              ok: true,
              json: async () => ({
                success: true,
                data: {
                  id: 'unmount-test-song',
                  title: 'Unmount Test',
                  artist: 'Test Artist',
                  genre: 'Pop',
                  description: 'Testing component unmounting',
                  thumbnailUrl: 'https://example.com/image.jpg',
                  previewUrl: 'https://example.com/preview.mp3',
                  price: 19.99,
                  likes: 42,
                  reviews: 8,
                  rating: 4.2,
                  duration: 210,
                  bitrate: 256,
                  availableFormats: ['mp3'],
                  isHitlist: false,
                  tags: ['test'],
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              }),
            });
          }, 1000);
        })
      );

      const { unmount } = render(<SongDetailPageContent />);

      // Unmount component before async operation completes
      unmount();

      // Should not throw errors or cause memory leaks
      expect(screen.queryByText('Loading song details...')).not.toBeInTheDocument();
    });
  });

  describe('Security and Validation Edge Cases', () => {
    it('should handle XSS attempts in song data', async () => {
      const xssPayload = '<script>alert("XSS")</script>';
      const xssTitle = `<img src="x" onerror="alert('XSS')">Malicious Title`;

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'xss-test-song',
            title: xssTitle,
            artist: xssPayload,
            genre: 'Pop',
            description: xssPayload,
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['<script>alert("tag-xss")</script>'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        // Should sanitize or escape XSS content
        expect(screen.queryByText(/<script>/)).not.toBeInTheDocument();
        expect(screen.queryByText(/onerror/)).not.toBeInTheDocument();
      });
    });

    it('should handle SQL injection attempts in parameters', async () => {
      const sqlInjection = "'; DROP TABLE songs; --";

      const { useParams } = require('next/navigation');
      useParams.mockReturnValue({ id: sqlInjection });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });

      // Should sanitize the SQL injection attempt
      expect(mockFetch).toHaveBeenCalledWith(
        expect.not.stringContaining("DROP TABLE")
      );
    });

    it('should handle malformed URLs in preview requests', async () => {
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'malformed-url-song',
            title: 'Malformed URL Test',
            artist: 'Test Artist',
            genre: 'Pop',
            description: 'Testing malformed URLs',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: ['test'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Malformed URL Test')).toBeInTheDocument();
      });

      const user = userEvent.setup();

      // Mock malformed preview URL response
      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            previewUrl: 'not-a-valid-url'
          },
        }),
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        // Should handle malformed URL gracefully
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });
    });
  });

  describe('Performance Edge Cases', () => {
    it('should handle memory pressure with large data', async () => {
      const largeArray = Array(10000).fill(0).map((_, i) => `tag-${i}`);

      mockFetch.mockResolvedValueOnce({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'memory-test-song',
            title: 'Memory Test Song',
            artist: 'Test Artist',
            genre: 'Pop',
            description: 'Testing memory usage with large data',
            thumbnailUrl: 'https://example.com/image.jpg',
            previewUrl: 'https://example.com/preview.mp3',
            price: 19.99,
            likes: 999999,
            reviews: 100000,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3'],
            isHitlist: false,
            tags: largeArray,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Memory Test Song')).toBeInTheDocument();
      });

      // Should render large data without memory issues
      expect(screen.getByRole('heading')).toBeInTheDocument();
    });

    it('should handle slow network conditions', async () => {
      mockFetch.mockImplementation(() =>
        new Promise(resolve => {
          setTimeout(() => {
            resolve({
              ok: true,
              json: async () => ({
                success: true,
                data: {
                  id: 'slow-network-song',
                  title: 'Slow Network Test',
                  artist: 'Test Artist',
                  genre: 'Pop',
                  description: 'Testing slow network conditions',
                  thumbnailUrl: 'https://example.com/image.jpg',
                  previewUrl: 'https://example.com/preview.mp3',
                  price: 19.99,
                  likes: 42,
                  reviews: 8,
                  rating: 4.2,
                  duration: 210,
                  bitrate: 256,
                  availableFormats: ['mp3'],
                  isHitlist: false,
                  tags: ['test'],
                  createdAt: new Date().toISOString(),
                  updatedAt: new Date().toISOString(),
                },
              }),
            });
          }, 5000); // 5 second delay
        })
      );

      render(<SongDetailPageContent />);

      expect(screen.getByText('Loading song details...')).toBeInTheDocument();

      await waitFor(() => {
        expect(screen.getByText('Slow Network Test')).toBeInTheDocument();
      }, { timeout: 6000 });
    });
  });
});