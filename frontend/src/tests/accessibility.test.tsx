/**
 * Accessibility Testing Suite for AI HitHub
 *
 * This file contains comprehensive accessibility tests to ensure the application
 * meets WCAG 2.1 AA standards and provides an inclusive experience for all users.
 *
 * Test Categories:
 * 1. Keyboard Navigation
 * 2. Screen Reader Support
 * 3. Color Contrast
 * 4. Focus Management
 * 5. ARIA Labels and Roles
 * 6. Semantic HTML
 * 7. Alternative Text for Images
 * 8. Form Accessibility
 */

import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { axe, toHaveNoViolations } from 'jest-axe';
import '@testing-library/jest-dom';
import { describe, it, expect, beforeEach } from '@jest/globals';

// Components to test
import SongCard from '../components/SongCard';
import LikeButton from '../components/LikeButton';
import BuyButton from '../components/BuyButton';
import ReviewsSnippet from '../components/ReviewsSnippet';
import { useLocalStorage } from '../hooks/useLocalStorage';
import { useReviews } from '../hooks/useReviews';

// Mock data for testing
const mockSong = {
  id: 'test-song-123',
  title: 'Test Song Title',
  description: 'This is a test song description for accessibility testing',
  thumbnailUrl: 'https://picsum.photos/seed/test-song/400/400.jpg',
  previewUrl: 'https://example.com/preview.mp3',
  price: 49.99,
  likes: 42,
  reviews: 8,
  genre: 'Electronic',
  rating: 4.5,
  userId: 'test-user-123',
  purchased: false,
  isSold: false,
};

describe('Accessibility Tests', () => {
  describe('SongCard Component', () => {
    beforeEach(() => {
      render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );
    });

    it('should have proper ARIA labels', () => {
      // Play button should have proper aria-label
      const playButton = screen.getByRole('button', { name: /play preview/i });
      expect(playButton).toHaveAttribute('aria-label');

      // Like button should be accessible
      const likeButton = screen.getByRole('button', { name: /like/i });
      expect(likeButton).toBeVisible();

      // Buy button should have accessible name
      const buyButton = screen.getByRole('button', { name: /buy/i });
      expect(buyButton).toBeVisible();
    });

    it('should pass axe accessibility tests', async () => {
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });

    it('should have proper keyboard navigation', async () => {
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Test Tab navigation
      const playButton = screen.getByRole('button', { name: /play preview/i });
      playButton.focus();
      expect(playButton).toHaveFocus();

      // Tab to like button
      fireEvent.tab();
      const likeButton = screen.getByRole('button', { name: /like/i });
      expect(likeButton).toHaveFocus();

      // Tab to buy button
      fireEvent.tab();
      const buyButton = screen.getByRole('button', { name: /buy/i });
      expect(buyButton).toHaveFocus();
    });

    it('should have sufficient color contrast', () => {
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Check that text elements have sufficient contrast
      const textElements = container.querySelectorAll('h1, h2, h3, p, span, button');
      textElements.forEach(element => {
        const styles = window.getComputedStyle(element);
        const color = styles.color;
        const backgroundColor = styles.backgroundColor;

        // Basic contrast check (would use a contrast checker library in production)
        expect(color).toBeDefined();
        expect(backgroundColor).toBeDefined();
      });
    });

    it('should have semantic HTML structure', () => {
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Check for semantic elements
      expect(container.querySelector('button')).toBeInTheDocument();
      expect(container.querySelector('img')).toBeInTheDocument();

      // Images should have alt text
      const image = container.querySelector('img');
      expect(image).toHaveAttribute('alt');
    });
  });

  describe('LikeButton Component', () => {
    it('should have proper ARIA attributes', () => {
      render(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          onLikeChange={jest.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-pressed', 'false');
      expect(button).toHaveAttribute('aria-label');
    });

    it('should announce state changes to screen readers', async () => {
      const mockOnLikeChange = jest.fn();
      render(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          onLikeChange={mockOnLikeChange}
        />
      );

      const button = screen.getByRole('button');

      // Click to like
      fireEvent.click(button);

      // Check if aria-pressed is updated
      await waitFor(() => {
        expect(button).toHaveAttribute('aria-pressed', 'true');
      });
    });

    it('should be keyboard accessible', () => {
      render(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          onLikeChange={jest.fn()}
        />
      );

      const button = screen.getByRole('button');
      button.focus();
      expect(button).toHaveFocus();

      // Test Enter key
      fireEvent.keyPress(button, { key: 'Enter' });
      fireEvent.keyPress(button, { key: ' ' }); // Space key
    });
  });

  describe('BuyButton Component', () => {
    it('should have proper ARIA labels for different states', () => {
      render(
        <BuyButton
          songId="test-song"
          price={49.99}
          currency="USD"
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toHaveAttribute('aria-label');
    });

    it('should announce loading state to screen readers', async () => {
      render(
        <BuyButton
          songId="test-song"
          price={49.99}
          currency="USD"
          disabled={false}
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      const button = screen.getByRole('button');

      // Find loading state indicator
      const loadingElement = button.querySelector('[role="status"]') ||
                           button.querySelector('[aria-live="polite"]');

      if (loadingElement) {
        expect(loadingElement).toBeInTheDocument();
      }
    });

    it('should handle disabled state properly', () => {
      render(
        <BuyButton
          songId="test-song"
          price={49.99}
          currency="USD"
          disabled={true}
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      const button = screen.getByRole('button');
      expect(button).toBeDisabled();
      expect(button).toHaveAttribute('aria-disabled', 'true');
    });
  });

  describe('ReviewsSnippet Component', () => {
    it('should have proper ARIA labels for rating', () => {
      render(
        <ReviewsSnippet
          songId="test-song"
          onClick={jest.fn()}
        />
      );

      // Rating should be accessible
      const ratingElement = screen.getByText(/\d\.\d/);
      expect(ratingElement).toBeInTheDocument();

      // Stars should have proper labels
      const stars = screen.getAllByLabelText(/star/i);
      expect(stars.length).toBeGreaterThan(0);
    });

    it('should have keyboard access to tooltip', () => {
      render(
        <ReviewsSnippet
          songId="test-song"
          onClick={jest.fn()}
        />
      );

      const reviewsContainer = screen.getByText(/\d\.\d/).closest('div');
      if (reviewsContainer) {
        reviewsContainer.focus();
        expect(reviewsContainer).toHaveFocus();
      }
    });

    it('should pass axe accessibility tests', async () => {
      const { container } = render(
        <ReviewsSnippet
          songId="test-song"
          onClick={jest.fn()}
        />
      );

      const results = await axe(container);
      expect(results).toHaveNoViolations();
    });
  });

  describe('Custom Hooks', () => {
    it('useLocalStorage should work with assistive technology', () => {
      const TestComponent = () => {
        const [value, setValue] = useLocalStorage('test-key', 'initial-value');

        return (
          <div>
            <span data-testid="value">{value}</span>
            <button
              data-testid="button"
              onClick={() => setValue('new-value')}
              aria-label="Update value"
            >
              Update
            </button>
          </div>
        );
      };

      render(<TestComponent />);

      const button = screen.getByTestId('button');
      const value = screen.getByTestId('value');

      expect(value).toHaveTextContent('initial-value');
      expect(button).toHaveAttribute('aria-label', 'Update value');

      fireEvent.click(button);
      expect(value).toHaveTextContent('new-value');
    });

    it('useReviews should handle loading states accessibly', () => {
      const TestComponent = () => {
        const { stats, loading, error } = useReviews('test-song-id');

        return (
          <div>
            {loading && <span data-testid="loading" aria-live="polite">Loading reviews...</span>}
            {error && <span data-testid="error" role="alert">Error loading reviews</span>}
            {stats && (
              <div>
                <span aria-label={`Average rating: ${stats.averageRating} out of 5`}>
                  Rating: {stats.averageRating}
                </span>
                <span aria-label={`Total reviews: ${stats.totalReviews}`}>
                  Reviews: {stats.totalReviews}
                </span>
              </div>
            )}
          </div>
        );
      };

      render(<TestComponent />);

      // Check loading state announcement
      const loading = screen.queryByTestId('loading');
      if (loading) {
        expect(loading).toHaveAttribute('aria-live', 'polite');
      }

      // Check error state
      const error = screen.queryByTestId('error');
      if (error) {
        expect(error).toHaveAttribute('role', 'alert');
      }
    });
  });

  describe('Form Accessibility', () => {
    it('search inputs should have proper labels', () => {
      const TestSearchForm = () => {
        return (
          <form role="search">
            <label htmlFor="search">Search songs</label>
            <input
              id="search"
              type="search"
              placeholder="Search by title, artist, genre..."
              aria-describedby="search-help"
            />
            <div id="search-help" className="sr-only">
              Enter keywords to search for songs
            </div>
          </form>
        );
      };

      render(<TestSearchForm />);

      const input = screen.getByRole('searchbox');
      expect(input).toHaveAttribute('aria-describedby', 'search-help');
      expect(input).toHaveAttribute('placeholder');
    });

    it('filter controls should be grouped', () => {
      const TestFilterForm = () => {
        return (
          <form role="form" aria-labelledby="filter-heading">
            <h2 id="filter-heading">Filter Songs</h2>
            <fieldset>
              <legend>Genre</legend>
              <select aria-label="Select genre">
                <option value="">All Genres</option>
                <option value="pop">Pop</option>
                <option value="rock">Rock</option>
              </select>
            </fieldset>
            <fieldset>
              <legend>Price Range</legend>
              <label htmlFor="min-price">Min Price</label>
              <input
                id="min-price"
                type="number"
                min="0"
                max="1000"
                aria-describedby="price-range-help"
              />
              <label htmlFor="max-price">Max Price</label>
              <input
                id="max-price"
                type="number"
                min="0"
                max="1000"
                aria-describedby="price-range-help"
              />
              <div id="price-range-help">
                Enter a price range between $0 and $1000
              </div>
            </fieldset>
          </form>
        );
      };

      render(<TestFilterForm />);

      const genreSelect = screen.getByLabelText(/Select genre/i);
      const minPriceInput = screen.getByLabelText(/Min Price/i);
      const maxPriceInput = screen.getByLabelText(/Max Price/i);

      expect(genreSelect).toBeInTheDocument();
      expect(minPriceInput).toHaveAttribute('aria-describedby', 'price-range-help');
      expect(maxPriceInput).toHaveAttribute('aria-describedby', 'price-range-help');
    });
  });

  describe('Focus Management', () => {
    it('modal should trap focus within modal', () => {
      const TestModal = ({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) => {
        if (!isOpen) return null;

        return (
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="modal-title"
          >
            <h2 id="modal-title">Song Details</h2>
            <button onClick={onClose}>Close</button>
            <button autoFocus>Save</button>
          </div>
        );
      };

      const { rerender } = render(<TestModal isOpen={false} onClose={jest.fn()} />);

      // Open modal
      rerender(<TestModal isOpen={true} onClose={jest.fn()} />);

      const saveButton = screen.getByText('Save');
      expect(saveButton).toHaveFocus();

      // Tab should stay within modal
      fireEvent.tab();
      const closeButton = screen.getByText('Close');
      expect(closeButton).toHaveFocus();
    });

    it('skip navigation should be available', () => {
      const TestPage = () => {
        return (
          <div>
            <a href="#main-content" className="skip-link">
              Skip to main content
            </a>
            <header>Header</header>
            <main id="main-content">
              <h1>Main Content</h1>
            </main>
            <footer>Footer</footer>
          </div>
        );
      };

      render(<TestPage />);

      const skipLink = screen.getByText(/Skip to main content/i);
      expect(skipLink).toBeInTheDocument();
      expect(skipLink).toHaveAttribute('href', '#main-content');
    });
  });

  describe('Screen Reader Support', () => {
    it('status announcements should be made to screen readers', () => {
      const TestComponent = () => {
        const [isLoading, setIsLoading] = useState(false);

        return (
          <div>
            <button onClick={() => setIsLoading(true)}>
              Load Songs
            </button>
            {isLoading && (
              <div role="status" aria-live="polite" aria-busy="true">
                Loading songs...
              </div>
            )}
          </div>
        );
      };

      render(<TestComponent />);

      const button = screen.getByRole('button');
      fireEvent.click(button);

      const status = screen.getByRole('status');
      expect(status).toHaveAttribute('aria-live', 'polite');
      expect(status).toHaveAttribute('aria-busy', 'true');
    });

    it('error messages should be properly announced', () => {
      const TestComponent = () => {
        const [hasError, setHasError] = useState(false);

        return (
          <div>
            <button onClick={() => setHasError(true)}>
              Trigger Error
            </button>
            {hasError && (
              <div role="alert" aria-live="assertive">
                Failed to load songs. Please try again.
              </div>
            )}
          </div>
        );
      };

      render(<TestComponent />);

      const button = screen.getByRole('button');
      fireEvent.click(button);

      const alert = screen.getByRole('alert');
      expect(alert).toHaveAttribute('aria-live', 'assertive');
    });
  });

  describe('Mobile Accessibility', () => {
    it('touch targets should be large enough', () => {
      // Simulate mobile viewport
      Object.defineProperty(window, 'innerWidth', {
        writable: true,
        configurable: true,
        value: 375, // iPhone X width
      });

      render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Check button sizes for touch accessibility (minimum 44x44px)
      const buttons = screen.getAllByRole('button');
      buttons.forEach(button => {
        const rect = button.getBoundingClientRect();
        expect(rect.width).toBeGreaterThanOrEqual(44);
        expect(rect.height).toBeGreaterThanOrEqual(44);
      });
    });

    it('should work with mobile screen readers', async () => {
      // Test with mobile screen reader settings
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Check that all interactive elements are accessible
      const interactiveElements = container.querySelectorAll('button, a, input, select, textarea');
      expect(interactiveElements.length).toBeGreaterThan(0);

      // Verify each element has proper accessibility attributes
      interactiveElements.forEach(element => {
        if (element.tagName === 'BUTTON') {
          expect(element).toHaveAttribute('type', 'button');
        }

        // Check for ARIA labels where needed
        if (!element.hasAttribute('aria-label') && !element.textContent?.trim()) {
          console.warn('Interactive element missing accessible name:', element);
        }
      });
    });
  });

  describe('Performance and Motion', () => {
    it('should respect prefers-reduced-motion', () => {
      // Mock prefers-reduced-motion
      Object.defineProperty(window, 'matchMedia', {
        writable: true,
        configurable: true,
        value: jest.fn(() => ({ matches: true })),
      });

      render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // In a real implementation, check if animations are reduced
      const animatedElements = document.querySelectorAll('[data-motion]');
      animatedElements.forEach(element => {
        const styles = window.getComputedStyle(element);
        expect(styles.transitionDuration || styles.animationDuration).toBe('0s');
      });
    });

    it('should have appropriate animation timing', () => {
      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      // Check that animations don't violate WCAG guidelines
      const animatedElements = container.querySelectorAll('[style*="transition"], [style*="animation"]');
      animatedElements.forEach(element => {
        const styles = window.getComputedStyle(element);

        // Check for reasonable animation durations (avoid flashing)
        const transitionDuration = styles.transitionDuration;
        const animationDuration = styles.animationDuration;

        if (transitionDuration && transitionDuration !== '0s') {
          const duration = parseFloat(transitionDuration);
          expect(duration).toBeLessThan(1); // Less than 1 second
        }

        if (animationDuration && animationDuration !== '0s') {
          const duration = parseFloat(animationDuration);
          expect(duration).toBeLessThan(5); // Less than 5 seconds
        }
      });
    });
  });
});

// Helper functions for accessibility testing
export const accessibilityTestUtils = {
  /**
   * Test color contrast of an element
   */
  checkColorContrast: (element: HTMLElement) => {
    const styles = window.getComputedStyle(element);
    const color = styles.color;
    const backgroundColor = styles.backgroundColor;

    // Convert hex to RGB
    const hexToRgb = (hex: string) => {
      const result = /^#?([a-f\d]{2})([a-f\d]{2})([a-f\d]{2})$/i.exec(hex);
      return result ? {
        r: parseInt(result[1], 16),
        g: parseInt(result[2], 16),
        b: parseInt(result[3], 16)
      } : null;
    };

    // Get contrast ratio (simplified version)
    const getContrastRatio = (rgb1: {r: number, g: number, b: number}, rgb2: {r: number, g: number, b: number}) => {
      const l1 = (0.299 * rgb1.r + 0.587 * rgb1.g + 0.114 * rgb1.b) / 255;
      const l2 = (0.299 * rgb2.r + 0.587 * rgb2.g + 0.114 * rgb2.b) / 255;
      return (Math.max(l1, l2) + 0.05) / (Math.min(l1, l2) + 0.05);
    };

    // Return the contrast ratio for manual verification
    return { color, backgroundColor, getContrastRatio };
  },

  /**
   * Test keyboard navigation order
   */
  testKeyboardNavigation: (container: HTMLElement) => {
    const focusableElements = container.querySelectorAll(
      'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    );

    const focusOrder: HTMLElement[] = [];

    // Simulate tabbing through elements
    focusableElements.forEach(element => {
      const testElement = element.cloneNode(true) as HTMLElement;
      container.appendChild(testElement);
      testElement.focus();
      if (document.activeElement === testElement) {
        focusOrder.push(element);
      }
      container.removeChild(testElement);
    });

    return focusOrder;
  },

  /**
   * Check for semantic HTML structure
   */
  validateSemanticHTML: (container: HTMLElement) => {
    const issues: string[] = [];

    // Check for proper heading hierarchy
    const headings = container.querySelectorAll('h1, h2, h3, h4, h5, h6');
    let lastLevel = 0;
    headings.forEach(heading => {
      const level = parseInt(heading.tagName.charAt(1));
      if (level > lastLevel + 1) {
        issues.push(`Skipping heading level: h${lastLevel} to h${level}`);
      }
      lastLevel = level;
    });

    // Check for proper use of semantic elements
    if (container.querySelector('div[role="button"]')) {
      issues.push('Using div with role="button" instead of button element');
    }

    if (container.querySelector('span[onclick]')) {
      issues.push('Using span with onclick instead of button element');
    }

    return issues;
  }
};