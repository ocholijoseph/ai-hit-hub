import React from 'react';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { toast } from 'react-hot-toast';
import LikeButton from '../LikeButton';

// Mock dependencies
jest.mock('react-hot-toast', () => ({
  toast: {
    success: jest.fn(),
    error: jest.fn(),
  },
}));

jest.mock('../hooks/useLocalStorage', () => ({
  useLocalStorage: jest.fn(),
}));

jest.mock('../hooks/useLikeAnalytics', () => ({
  useLikeAnalytics: () => ({
    trackLike: jest.fn(),
    trackUnlike: jest.fn(),
    trackError: jest.fn(),
  }),
}));

// Mock fetch
global.fetch = jest.fn();

// Mock localStorage
const localStorageMock = (() => {
  let store: Record<string, string> = {};
  return {
    getItem: jest.fn((key) => store[key] || null),
    setItem: jest.fn((key, value) => {
      store[key] = value.toString();
    }),
    removeItem: jest.fn((key) => {
      delete store[key];
    }),
    clear: jest.fn(() => {
      store = {};
    }),
    key: jest.fn((index) => {
      const keys = Object.keys(store);
      return keys[index] || null;
    }),
    get length() {
      return Object.keys(store).length;
    },
  };
})();

Object.defineProperty(window, 'localStorage', {
  value: localStorageMock,
});

describe('LikeButton', () => {
  const mockSongId = 'test-song-id';
  const mockUserId = 'test-user-id';

  beforeEach(() => {
    jest.clearAllMocks();
    localStorageMock.clear();
    // Reset fetch mock
    (fetch as jest.Mock).mockClear();
  });

  describe('Basic Rendering', () => {
    it('renders with default props', () => {
      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button', { name: /like song/i });
      expect(button).toBeInTheDocument();
      expect(button).toHaveAttribute('aria-pressed', 'false');
    });

    it('renders with custom initial state', () => {
      render(
        <LikeButton
          songId={mockSongId}
          initialLikeCount={42}
          isInitiallyLiked={true}
        />
      );

      const button = screen.getByRole('button', { name: /unlike song/i });
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('42')).toBeInTheDocument();
    });

    it('renders with different sizes', () => {
      const { rerender } = render(<LikeButton songId={mockSongId} size="sm" />);
      expect(screen.getByRole('button')).toHaveClass('px-2 py-1 text-xs');

      rerender(<LikeButton songId={mockSongId} size="lg" />);
      expect(screen.getByRole('button')).toHaveClass('px-4 py-2 text-base');
    });

    it('renders with different variants', () => {
      const { rerender } = render(
        <LikeButton songId={mockSongId} variant="minimal" />
      );
      expect(screen.getByRole('button')).toHaveClass('text-gray-400');

      rerender(<LikeButton songId={mockSongId} variant="prominent" />);
      expect(screen.getByRole('button')).toHaveClass('bg-gradient-to-r');
    });

    it('does not show count when showCount is false', () => {
      render(
        <LikeButton songId={mockSongId} initialLikeCount={42} showCount={false} />
      );

      expect(screen.queryByText('42')).not.toBeInTheDocument();
    });

    it('is disabled when disabled prop is true', () => {
      render(<LikeButton songId={mockSongId} disabled />);

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveClass('disabled:opacity-50');
    });
  });

  describe('Like Functionality', () => {
    it('toggles like status when clicked', async () => {
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      expect(fetch).toHaveBeenCalledWith('/api/like', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          songId: mockSongId,
          userId: 'anonymous',
        }),
      });

      await waitFor(() => {
        expect(button).toHaveAttribute('aria-pressed', 'true');
        expect(toast.success).toHaveBeenCalledWith('Song liked! ❤️', expect.any(Object));
      });
    });

    it('performs optimistic update', async () => {
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: async () => mockResponse,
        }), 100))
      );

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      // Should update immediately (optimistic update)
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(screen.getByText('1')).toBeInTheDocument();
    });

    it('reverts optimistic update on error', async () => {
      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      // Should show optimistic update first
      expect(button).toHaveAttribute('aria-pressed', 'true');

      // Should revert on error
      await waitFor(() => {
        expect(button).toHaveAttribute('aria-pressed', 'false');
        expect(toast.error).toHaveBeenCalledWith('Network error', expect.any(Object));
      });
    });

    it('handles API errors gracefully', async () => {
      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: false,
        status: 400,
        json: async () => ({ error: 'Invalid song ID' }),
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(screen.getByText('Invalid song ID')).toBeInTheDocument();
        expect(button).toHaveAttribute('aria-describedby', 'like-error');
      });
    });
  });

  describe('Keyboard Navigation', () => {
    it('toggles like when Enter key is pressed', async () => {
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      button.focus();
      fireEvent.keyDown(button, { key: 'Enter' });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalled();
      });
    });

    it('toggles like when Space key is pressed', async () => {
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      button.focus();
      fireEvent.keyDown(button, { key: ' ' });

      await waitFor(() => {
        expect(fetch).toHaveBeenCalled();
      });
    });

    it('does not trigger on other keys', () => {
      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      button.focus();
      fireEvent.keyDown(button, { key: 'Tab' });

      expect(fetch).not.toHaveBeenCalled();
    });
  });

  describe('Accessibility', () => {
    it('has proper ARIA attributes', () => {
      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-pressed', 'false');
      expect(button).toHaveAttribute('aria-label', 'Like song');
      expect(button).toHaveAttribute('tabIndex', '0');
    });

    it('updates ARIA attributes when liked', () => {
      render(
        <LikeButton songId={mockSongId} isInitiallyLiked={true} />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-pressed', 'true');
      expect(button).toHaveAttribute('aria-label', 'Unlike song');
    });

    it('has tabIndex -1 when disabled', () => {
      render(<LikeButton songId={mockSongId} disabled />);

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('tabIndex', '-1');
    });

    it('associates error message with button', async () => {
      (fetch as jest.Mock).mockRejectedValueOnce(new Error('Network error'));

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(button).toHaveAttribute('aria-describedby', 'like-error');
        expect(screen.getByRole('alert')).toBeInTheDocument();
      });
    });
  });

  describe('Loading States', () => {
    it('shows loading spinner during API call', async () => {
      (fetch as jest.Mock).mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: { liked: true, likeCount: 1 },
            message: 'Song liked successfully',
          }),
        }), 100))
      );

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      // Check for loading spinner
      expect(screen.getByRole('button')).toContainElement(
        screen.getByText(/loading/i) // The spinner should be present
      );
    });

    it('disables button during loading', async () => {
      (fetch as jest.Mock).mockImplementation(() =>
        new Promise(resolve => setTimeout(() => resolve({
          ok: true,
          json: async () => ({
            success: true,
            data: { liked: true, likeCount: 1 },
            message: 'Song liked successfully',
          }),
        }), 100))
      );

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      // Button should be disabled during loading
      expect(button).toBeDisabled();
    });
  });

  describe('Callback Functions', () => {
    it('calls onLikeChange when like status changes', async () => {
      const mockOnLikeChange = jest.fn();
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(
        <LikeButton songId={mockSongId} onLikeChange={mockOnLikeChange} />
      );

      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(mockOnLikeChange).toHaveBeenCalledWith(true, 1);
      });
    });

    it('calls onError when error occurs', async () => {
      const mockOnError = jest.fn();
      const error = new Error('Network error');

      (fetch as jest.Mock).mockRejectedValueOnce(error);

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(
        <LikeButton songId={mockSongId} onError={mockOnError} />
      );

      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(mockOnError).toHaveBeenCalledWith(error);
      });
    });
  });

  describe('LocalStorage Integration', () => {
    it('persists liked songs in localStorage', async () => {
      const mockResponse = {
        success: true,
        data: { liked: true, likeCount: 1 },
        message: 'Song liked successfully',
      };

      (fetch as jest.Mock).mockResolvedValueOnce({
        ok: true,
        json: async () => mockResponse,
      });

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      await waitFor(() => {
        expect(mockSetLikedSongs).toHaveBeenCalledWith(
          expect.any(Set) // Should be called with updated Set containing songId
        );
      });
    });
  });

  describe('Component Lifecycle', () => {
    it('cleans up pending requests on unmount', async () => {
      const mockAbortController = {
        abort: jest.fn(),
      };

      // Mock AbortController
      global.AbortController = jest.fn(() => mockAbortController as any);

      (fetch as jest.Mock).mockImplementation(() =>
        new Promise(() => {}) // Never resolves
      );

      const { useLocalStorage } = require('../hooks/useLocalStorage');
      const mockSetLikedSongs = jest.fn();
      useLocalStorage.mockReturnValue([new Set(), mockSetLikedSongs, jest.fn()]);

      const { unmount } = render(<LikeButton songId={mockSongId} />);

      const button = screen.getByRole('button');
      await userEvent.click(button);

      // Unmount component
      unmount();

      // Should abort pending request
      expect(mockAbortController.abort).toHaveBeenCalled();
    });
  });
});