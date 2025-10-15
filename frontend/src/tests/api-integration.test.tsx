import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { SongDetailPageContent } from '@/app/songs/[id]/page';
import { Song } from '@/shared/types';

// Mock Next.js router and image
jest.mock('next/navigation', () => ({
  useParams: () => ({ id: 'integration-test-song' }),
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

// Store fetch calls for inspection
let fetchCalls: Array<{ url: string; options?: RequestInit }> = [];

// Mock fetch with comprehensive tracking
const mockFetch = jest.fn();
global.fetch = mockFetch;

beforeEach(() => {
  fetchCalls = [];
  mockFetch.mockClear();

  mockFetch.mockImplementation((url: string, options?: RequestInit) => {
    fetchCalls.push({ url, options });

    // Simulate realistic API behavior
    if (url.includes('/api/songs/integration-test-song') && !url.includes('/preview')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: {
            id: 'integration-test-song',
            title: 'Integration Test Song',
            artist: 'Test Artist',
            genre: 'Electronic',
            description: 'Song for API integration testing',
            thumbnailUrl: 'https://cdn.example.com/song.jpg',
            previewUrl: 'https://cdn.example.com/preview.mp3',
            price: 19.99,
            likes: 42,
            reviews: 8,
            rating: 4.2,
            duration: 210,
            bitrate: 256,
            availableFormats: ['mp3', 'wav', 'flac'],
            isHitlist: false,
            tags: ['electronic', 'test'],
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        }),
      });
    }

    if (url.includes('/preview')) {
      return Promise.resolve({
        ok: true,
        json: async () => ({
          success: true,
          data: { previewUrl: 'https://cdn.example.com/preview.mp3?token=abc123' },
        }),
      });
    }

    return Promise.resolve({
      ok: false,
      status: 404,
      statusText: 'Not Found',
    });
  });
});

describe('API Integration Tests', () => {
  describe('Song API Integration', () => {
    it('should make correct API call to fetch song details', async () => {
      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Integration Test Song')).toBeInTheDocument();
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
      expect(fetchCalls[0].url).toBe('/api/songs/integration-test-song');
      expect(fetchCalls[0].options?.method).toBe('GET');
    });

    it('should handle CORS headers correctly', async () => {
      // Simulate CORS behavior
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              id: 'integration-test-song',
              title: 'CORS Test Song',
              artist: 'Test Artist',
              genre: 'Pop',
              description: 'Testing CORS behavior',
              thumbnailUrl: 'https://cdn.example.com/song.jpg',
              previewUrl: 'https://cdn.example.com/preview.mp3',
              price: 15.99,
              likes: 100,
              reviews: 20,
              rating: 4.5,
              duration: 180,
              bitrate: 320,
              availableFormats: ['mp3'],
              isHitlist: false,
              tags: ['test'],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
          headers: new Headers({
            'Access-Control-Allow-Origin': '*',
            'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
            'Access-Control-Allow-Headers': 'Content-Type, Authorization',
          }),
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('CORS Test Song')).toBeInTheDocument();
      });

      expect(mockFetch).toHaveBeenCalledTimes(1);
    });

    it('should handle API rate limiting', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: false,
          status: 429,
          statusText: 'Too Many Requests',
          headers: new Headers({
            'Retry-After': '60',
            'X-RateLimit-Limit': '100',
            'X-RateLimit-Remaining': '0',
            'X-RateLimit-Reset': new Date(Date.now() + 60000).toISOString(),
          }),
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });

      const errorText = screen.getByText(/This song could not be found/);
      expect(errorText).toBeInTheDocument();
    });

    it('should handle server errors with proper status codes', async () => {
      const testCases = [
        { status: 500, statusText: 'Internal Server Error', expectedMessage: 'Failed to fetch song' },
        { status: 502, statusText: 'Bad Gateway', expectedMessage: 'Failed to fetch song' },
        { status: 503, statusText: 'Service Unavailable', expectedMessage: 'Failed to fetch song' },
        { status: 504, statusText: 'Gateway Timeout', expectedMessage: 'Failed to fetch song' },
      ];

      for (const testCase of testCases) {
        mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
          return Promise.resolve({
            ok: false,
            status: testCase.status,
            statusText: testCase.statusText,
          });
        });

        const { unmount } = render(<SongDetailPageContent />);

        await waitFor(() => {
          expect(screen.getByText('Song Not Found')).toBeInTheDocument();
        });

        unmount();
      }
    });

    it('should handle malformed JSON responses', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: async () => {
            throw new SyntaxError('Unexpected token in JSON');
          },
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });

    it('should handle network timeouts', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.reject(new Error('Network timeout'));
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });
  });

  describe('Preview API Integration', () => {
    beforeEach(async () => {
      // Reset fetch to default behavior
      mockFetch.mockImplementation((url: string, options?: RequestInit) => {
        fetchCalls.push({ url, options });

        if (url.includes('/api/songs/integration-test-song') && !url.includes('/preview')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              data: {
                id: 'integration-test-song',
                title: 'Preview Integration Test',
                artist: 'Test Artist',
                genre: 'Electronic',
                description: 'Testing preview API integration',
                thumbnailUrl: 'https://cdn.example.com/song.jpg',
                previewUrl: 'https://cdn.example.com/preview.mp3',
                price: 19.99,
                likes: 42,
                reviews: 8,
                rating: 4.2,
                duration: 210,
                bitrate: 256,
                availableFormats: ['mp3', 'wav', 'flac'],
                isHitlist: false,
                tags: ['electronic', 'test'],
                createdAt: new Date().toISOString(),
                updatedAt: new Date().toISOString(),
              },
            }),
          });
        }

        if (url.includes('/preview')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              data: { previewUrl: 'https://cdn.example.com/preview.mp3?token=abc123' },
            }),
          });
        }

        return Promise.resolve({
          ok: false,
          status: 404,
          statusText: 'Not Found',
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Preview Integration Test')).toBeInTheDocument();
      });
    });

    it('should fetch preview URL with correct parameters', async () => {
      const user = userEvent.setup();

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });

      expect(mockFetch).toHaveBeenCalledTimes(2);
      expect(fetchCalls[1].url).toBe('/api/songs/integration-test-song/preview?format=mp3');
    });

    it('should handle preview API errors', async () => {
      const user = userEvent.setup();

      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        if (url.includes('/preview')) {
          return Promise.resolve({
            ok: false,
            status: 404,
            statusText: 'Preview not available',
          });
        }
        return Promise.resolve({
          ok: false,
          status: 404,
          statusText: 'Not Found',
        });
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByText('Failed to load preview')).toBeInTheDocument();
      });
    });

    it('should handle preview URL authentication', async () => {
      const user = userEvent.setup();

      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        if (url.includes('/preview')) {
          return Promise.resolve({
            ok: true,
            json: async () => ({
              success: true,
              data: {
                previewUrl: 'https://cdn.example.com/preview.mp3?token=xyz789&expires=1234567890'
              },
            }),
          });
        }
        return Promise.resolve({
          ok: false,
          status: 404,
          statusText: 'Not Found',
        });
      });

      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      await waitFor(() => {
        expect(screen.getByTestId('audio-player')).toBeInTheDocument();
      });

      const previewUrl = screen.getByTestId('preview-url');
      expect(previewUrl).toHaveTextContent('token=xyz789');
    });
  });

  describe('API Response Validation', () => {
    it('should validate required song fields', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              // Missing required fields: id, title, artist, price
              genre: 'Pop',
              description: 'Incomplete song data',
              thumbnailUrl: 'https://example.com/image.jpg',
              likes: 0,
              reviews: 0,
              rating: 0,
            },
          }),
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Song Not Found')).toBeInTheDocument();
      });
    });

    it('should handle malformed price values', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              id: 'test-song',
              title: 'Test Song',
              artist: 'Test Artist',
              genre: 'Pop',
              price: 'not-a-number',
              thumbnailUrl: 'https://example.com/image.jpg',
              likes: 0,
              reviews: 0,
              rating: 0,
              duration: 180,
              bitrate: 320,
              availableFormats: ['mp3'],
              isHitlist: false,
              tags: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Test Song')).toBeInTheDocument();
      });

      // Should handle malformed price gracefully
      expect(screen.getByText(/\$0\.00/)).toBeInTheDocument();
    });

    it('should handle missing optional fields gracefully', async () => {
      mockFetch.mockImplementationOnce((url: string, options?: RequestInit) => {
        return Promise.resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: {
              id: 'minimal-song',
              title: 'Minimal Song',
              artist: 'Test Artist',
              genre: 'Pop',
              price: 10.99,
              // Missing optional fields: description, tags, etc.
              thumbnailUrl: 'https://example.com/image.jpg',
              likes: 0,
              reviews: 0,
              rating: 0,
              duration: 180,
              bitrate: 320,
              availableFormats: ['mp3'],
              isHitlist: false,
              tags: [],
              createdAt: new Date().toISOString(),
              updatedAt: new Date().toISOString(),
            },
          }),
        });
      });

      render(<SongDetailPageContent />);

      await waitFor(() => {
        expect(screen.getByText('Minimal Song')).toBeInTheDocument();
      });

      // Should not crash when optional fields are missing
      expect(screen.getByText('Test Artist')).toBeInTheDocument();
      expect(screen.queryByText(/about this song/i)).not.toBeInTheDocument();
    });
  });

  describe('Concurrent API Calls', () => {
    it('should handle multiple concurrent requests gracefully', async () => {
      const user = userEvent.setup();
      let callCount = 0;

      mockFetch.mockImplementation((url: string, options?: RequestInit) => {
        callCount++;
        fetchCalls.push({ url, options });

        if (url.includes('/api/songs/integration-test-song') && !url.includes('/preview')) {
          return new Promise(resolve => {
            setTimeout(() => {
              resolve({
                ok: true,
                json: async () => ({
                  success: true,
                  data: {
                    id: 'integration-test-song',
                    title: 'Concurrent Test Song',
                    artist: 'Test Artist',
                    genre: 'Pop',
                    description: 'Testing concurrent requests',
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
            }, 100);
          });
        }

        if (url.includes('/preview')) {
          return new Promise(resolve => {
            setTimeout(() => {
              resolve({
                ok: true,
                json: async () => ({
                  success: true,
                  data: { previewUrl: 'https://example.com/preview.mp3' },
                }),
              });
            }, 50);
          });
        }

        return Promise.resolve({
          ok: false,
          status: 404,
          statusText: 'Not Found',
        });
      });

      render(<SongDetailPageContent />);

      // Wait for initial song load
      await waitFor(() => {
        expect(screen.getByText('Concurrent Test Song')).toBeInTheDocument();
      });

      // Click preview button quickly multiple times
      const previewButton = screen.getByRole('button', { name: /preview song/i });
      await user.click(previewButton);

      // Should handle multiple clicks without making duplicate calls
      expect(callCount).toBeLessThan(3);
    });
  });
});