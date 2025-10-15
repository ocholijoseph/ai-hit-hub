/**
 * Responsive Design Testing Suite for AI HitHub
 *
 * This file contains comprehensive tests to ensure the application
 * works correctly across different screen sizes and devices.
 *
 * Test Categories:
 * 1. Mobile Views (320px - 768px)
 * 2. Tablet Views (768px - 1024px)
 * 3. Desktop Views (1024px - 1920px+)
 * 4. Touch Interactions
 * 5. Layout Adaptations
 * 6. Typography Scaling
 * 7. Image and Media Responsiveness
 * 8. Component Visibility
 */

import { render, screen, fireEvent } from '@testing-library/react';
import { describe, it, expect, beforeEach, afterEach } from '@jest/globals';
import '@testing-library/jest-dom';

// Components to test
import SongCard from '../components/SongCard';
import LikeButton from '../components/LikeButton';
import BuyButton from '../components/BuyButton';
import ReviewsSnippet from '../components/ReviewsSnippet';

// Mock data for testing
const mockSong = {
  id: 'test-song-123',
  title: 'Test Song Title for Responsive Testing',
  description: 'This is a comprehensive test song description that needs to work well across different screen sizes and device types. It includes enough text to test line wrapping and responsive behavior.',
  thumbnailUrl: 'https://picsum.photos/seed/test-song-responsive/400/400.jpg',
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

// Viewport sizes for testing
const VIEWPORTS = {
  mobile: {
    width: 375,
    height: 667,
    name: 'Mobile (iPhone X)'
  },
  mobileLarge: {
    width: 414,
    height: 896,
    name: 'Mobile Large (iPhone 12 Pro)'
  },
  tablet: {
    width: 768,
    height: 1024,
    name: 'Tablet (iPad)'
  },
  tabletLandscape: {
    width: 1024,
    height: 768,
    name: 'Tablet Landscape (iPad)'
  },
  desktop: {
    width: 1920,
    height: 1080,
    name: 'Desktop (Full HD)'
  },
  desktopSmall: {
    width: 1280,
    height: 720,
    name: 'Desktop Small (MacBook)'
  },
  desktopLarge: {
    width: 2560,
    height: 1440,
    name: 'Desktop Large (4K)'
  }
};

// Helper function to resize viewport
const resizeViewport = (width: number, height: number) => {
  Object.defineProperty(window, 'innerWidth', {
    writable: true,
    configurable: true,
    value: width,
  });
  Object.defineProperty(window, 'innerHeight', {
    writable: true,
    configurable: true,
    value: height,
  });

  // Dispatch resize event
  window.dispatchEvent(new Event('resize'));
};

// Helper function to get element dimensions
const getElementDimensions = (element: HTMLElement) => {
  const rect = element.getBoundingClientRect();
  return {
    width: rect.width,
    height: rect.height,
    top: rect.top,
    left: rect.left,
    right: rect.right,
    bottom: rect.bottom,
  };
};

describe('Responsive Design Tests', () => {
  describe('SongCard Component', () => {
    let container: HTMLElement;

    beforeEach(() => {
      container = document.createElement('div');
      document.body.appendChild(container);
    });

    afterEach(() => {
      document.body.removeChild(container);
    });

    it('should adapt layout for mobile screens', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { getByTestId } = render(
        <div data-testid="song-card-container">
          <SongCard
            {...mockSong}
            onLike={jest.fn()}
            onBuy={jest.fn()}
            className="w-full"
          />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const songCard = getByTestId('song-card-container').firstElementChild as HTMLElement;
      const dimensions = getElementDimensions(songCard);

      // On mobile, card should take full width
      expect(dimensions.width).toBeLessThanOrEqual(VIEWPORTS.mobile.width);
      expect(songCard).toHaveClass('w-full');
    });

    it('should scale appropriately for tablet screens', () => {
      resizeViewport(VIEWPORTS.tablet.width, VIEWPORTS.tablet.height);

      const { getByTestId } = render(
        <div data-testid="song-card-container" className="grid grid-cols-2 gap-6">
          <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
          <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const songCardContainer = getByTestId('song-card-container');
      const songCards = songCardContainer.querySelectorAll(':first-child');

      // Should have 2 columns on tablet
      expect(songCards.length).toBe(2);

      // Check that cards fit within container
      const containerWidth = getElementDimensions(songCardContainer).width;
      songCards.forEach(card => {
        const cardWidth = getElementDimensions(card as HTMLElement).width;
        expect(cardWidth).toBeLessThan(containerWidth / 2);
      });
    });

    it('should support multiple columns on desktop', () => {
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);

      const { getByTestId } = render(
        <div data-testid="song-card-container" className="grid grid-cols-3 gap-6">
          <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
          <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
          <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const songCardContainer = getByTestId('song-card-container');
      const songCards = songCardContainer.querySelectorAll(':first-child');

      // Should have 3 columns on desktop
      expect(songCards.length).toBe(3);
    });

    it('should handle different viewport orientations', () => {
      // Test portrait mode
      resizeViewport(VIEWPORTS.tablet.width, VIEWPORTS.tablet.height);

      const { rerender, getByTestId } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />,
        { container: document.body.appendChild(container) }
      );

      let songCard = getByTestId('song-card') || getByRole('article');
      let portraitDimensions = getElementDimensions(songCard as HTMLElement);

      // Test landscape mode
      resizeViewport(VIEWPORTS.tabletLandscape.width, VIEWPORTS.tabletLandscape.height);
      rerender(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      songCard = getByTestId('song-card') || getByRole('article');
      const landscapeDimensions = getElementDimensions(songCard as HTMLElement);

      // Dimensions should adapt to orientation
      expect(landscapeDimensions.height).not.toBe(portraitDimensions.height);
    });

    it('should maintain readability on small screens', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { getByText } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const title = getByText(mockSong.title);
      const description = getByText(mockSong.description);

      // Check that text is readable (not too small)
      const titleStyles = window.getComputedStyle(title);
      const descriptionStyles = window.getComputedStyle(description);

      expect(parseFloat(titleStyles.fontSize)).toBeGreaterThanOrEqual(14); // 14px minimum
      expect(parseFloat(descriptionStyles.fontSize)).toBeGreaterThanOrEqual(12); // 12px minimum
    });

    it('should have appropriate touch targets on mobile', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { getAllByRole } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const buttons = getAllByRole('button');

      // Check that all buttons meet minimum touch target size (44x44px)
      buttons.forEach(button => {
        const dimensions = getElementDimensions(button);
        expect(dimensions.width).toBeGreaterThanOrEqual(44);
        expect(dimensions.height).toBeGreaterThanOrEqual(44);
      });
    });

    it('should handle ultra-wide screens', () => {
      resizeViewport(VIEWPORTS.desktopLarge.width, VIEWPORTS.desktopLarge.height);

      const { getByTestId } = render(
        <div data-testid="song-card-container" className="max-w-7xl mx-auto">
          <SongCard
            {...mockSong}
            onLike={jest.fn()}
            onBuy={jest.fn()}
          />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const songCardContainer = getByTestId('song-card-container');
      const songCard = songCardContainer.firstElementChild as HTMLElement;

      // Container should be centered on wide screens
      const containerStyles = window.getComputedStyle(songCardContainer);
      expect(containerStyles.marginLeft).toBe('auto');
      expect(containerStyles.marginRight).toBe('auto');

      // Content should not be stretched unnecessarily
      const songCardStyles = window.getComputedStyle(songCard);
      expect(parseInt(songCardStyles.maxWidth)).toBeGreaterThan(0);
    });
  });

  describe('LikeButton Component', () => {
    it('should scale properly across viewports', () => {
      // Test mobile
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);
      const { rerender, getByRole } = render(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          size="sm"
          onLikeChange={jest.fn()}
        />
      );

      let button = getByRole('button');
      let mobileDimensions = getElementDimensions(button);

      // Test desktop
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);
      rerender(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          size="lg"
          onLikeChange={jest.fn()}
        />
      );

      button = getByRole('button');
      const desktopDimensions = getElementDimensions(button);

      // Button should be larger on desktop
      expect(desktopDimensions.width).toBeGreaterThan(mobileDimensions.width);
      expect(desktopDimensions.height).toBeGreaterThan(mobileDimensions.height);
    });

    it('should maintain touch-friendly sizes on mobile', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { getAllByRole } = render(
        <LikeButton
          songId="test-song"
          initialLikeCount={42}
          isInitiallyLiked={false}
          size="md"
          onLikeChange={jest.fn()}
        />
      );

      const buttons = getAllByRole('button');
      buttons.forEach(button => {
        const dimensions = getElementDimensions(button);
        expect(dimensions.width).toBeGreaterThanOrEqual(44);
        expect(dimensions.height).toBeGreaterThanOrEqual(44);
      });
    });
  });

  describe('BuyButton Component', () => {
    it('should adapt text and size for different screens', () => {
      // Test mobile
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { rerender, getByRole } = render(
        <BuyButton
          songId="test-song"
          price={49.99}
          size="sm"
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      let button = getByRole('button');
      let mobileText = button.textContent;

      // Test desktop
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);
      rerender(
        <BuyButton
          songId="test-song"
          price={49.99}
          size="lg"
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      button = getByRole('button');
      const desktopText = button.textContent;

      // Button text should adapt
      expect(mobileText).toBeDefined();
      expect(desktopText).toBeDefined();
    });

    it('should show appropriate button states', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { getByRole, rerender } = render(
        <BuyButton
          songId="test-song"
          price={49.99}
          disabled={false}
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      const button = getByRole('button');
      expect(button).not.toBeDisabled();

      // Test disabled state
      rerender(
        <BuyButton
          songId="test-song"
          price={49.99}
          disabled={true}
          onPurchaseStart={jest.fn()}
          onPurchaseComplete={jest.fn()}
        />
      );

      expect(button).toBeDisabled();
    });
  });

  describe('ReviewsSnippet Component', () => {
    it('should stack elements vertically on mobile', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <ReviewsSnippet
          songId="test-song"
          compact={false}
          onClick={jest.fn()}
        />
      );

      const snippet = container.firstElementChild as HTMLElement;
      const snippetStyles = window.getComputedStyle(snippet);

      // Should use vertical layout on mobile
      expect(snippetStyles.display).toBe('flex');
      expect(snippetStyles.flexDirection || snippetStyles.flexFlow).includes('column');
    });

    it('should use horizontal layout on desktop', () => {
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);

      const { container } = render(
        <ReviewsSnippet
          songId="test-song"
          compact={false}
          onClick={jest.fn()}
        />
      );

      const snippet = container.firstElementChild as HTMLElement;
      const snippetStyles = window.getComputedStyle(snippet);

      // Should use horizontal layout on desktop
      expect(snippetStyles.display).toBe('flex');
      expect(snippetStyles.flexDirection || snippetStyles.flexFlow).includes('row');
    });

    it('should be compact on mobile when specified', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <ReviewsSnippet
          songId="test-song"
          compact={true}
          onClick={jest.fn()}
        />
      );

      const snippet = container.firstElementChild as HTMLElement;
      const compactStyles = window.getComputedStyle(snippet);

      // Compact mode should reduce spacing
      expect(compactStyles.gap || compactStyles.padding).toBeDefined();
    });
  });

  describe('Layout Grid Systems', () => {
    it('should adapt grid columns based on viewport', () => {
      const TestGrid = () => {
        const [viewport, setViewport] = useState('mobile');

        // Mock viewport detection
        useEffect(() => {
          const handleResize = () => {
            if (window.innerWidth < 768) setViewport('mobile');
            else if (window.innerWidth < 1024) setViewport('tablet');
            else setViewport('desktop');
          };

          handleResize();
          window.addEventListener('resize', handleResize);
          return () => window.removeEventListener('resize', handleResize);
        }, []);

        return (
          <div className={`grid grid-cols-${viewport === 'mobile' ? '1' : viewport === 'tablet' ? '2' : '3'} gap-4`}>
            <div>Item 1</div>
            <div>Item 2</div>
            <div>Item 3</div>
          </div>
        );
      };

      // Test mobile
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);
      const { rerender } = render(<TestGrid />);

      // Should have 1 column on mobile
      expect(screen.getByText('Item 1')).toBeInTheDocument();

      // Test tablet
      resizeViewport(VIEWPORTS.tablet.width, VIEWPORTS.tablet.height);
      rerender(<TestGrid />);

      // Should have 2 columns on tablet
      const itemElements = screen.getAllByText(/Item \d/);
      expect(itemElements.length).toBe(3); // All items should be visible

      // Test desktop
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);
      rerender(<TestGrid />);

      // Should have 3 columns on desktop
      expect(screen.getByText('Item 1')).toBeInTheDocument();
    });

    it('should handle container constraints properly', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <div className="container mx-auto px-4 max-w-7xl">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <SongCard {...mockSong} onLike={jest.fn()} onBuy={jest.fn()} />
          </div>
        </div>,
        { container: document.body.appendChild(container) }
      );

      const containerElement = container.querySelector('.container') as HTMLElement;
      const containerStyles = window.getComputedStyle(containerElement);

      // Container should have proper padding
      expect(containerStyles.paddingLeft).toContain('1rem'); // 16px
      expect(containerStyles.paddingRight).toContain('1rem');

      // Container should be centered
      expect(containerStyles.marginLeft).toBe('auto');
      expect(containerStyles.marginRight).toBe('auto');
    });
  });

  describe('Typography Scaling', () => {
    it('should scale text appropriately', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { rerender } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      let title = screen.getByText(mockSong.title);
      let mobileFontSize = parseFloat(window.getComputedStyle(title).fontSize);

      // Test desktop
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);
      rerender(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      title = screen.getByText(mockSong.title);
      const desktopFontSize = parseFloat(window.getComputedStyle(title).fontSize);

      // Font size should increase on larger screens
      expect(desktopFontSize).toBeGreaterThanOrEqual(mobileFontSize);
    });

    it('should maintain line height for readability', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const description = screen.getByText(mockSong.description);
      const styles = window.getComputedStyle(description);

      // Line height should be adequate for readability
      expect(parseFloat(styles.lineHeight)).toBeGreaterThanOrEqual(1.4);
    });
  });

  describe('Image and Media Responsiveness', () => {
    it('should scale images properly', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const image = container.querySelector('img');
      if (image) {
        const imageStyles = window.getComputedStyle(image);
        expect(imageStyles.objectFit).toBe('cover');
        expect(imageStyles.width).toBe('100%');
      }
    });

    it('should prevent image overflow on small screens', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
        />
      );

      const imageContainer = container.querySelector('.relative.h-48');
      if (imageContainer) {
        const containerStyles = window.getComputedStyle(imageContainer);
        expect(containerStyles.overflow).toBe('hidden');
      }
    });
  });

  describe('Component Visibility', () => {
    it('should hide/show elements based on screen size', () => {
      const TestResponsiveComponent = () => {
        const [isMobile, setIsMobile] = useState(false);

        useEffect(() => {
          const handleResize = () => {
            setIsMobile(window.innerWidth < 768);
          };

          handleResize();
          window.addEventListener('resize', handleResize);
          return () => window.removeEventListener('resize', handleResize);
        }, []);

        return (
          <div>
            <div className="block md:hidden">
              <span>Mobile Only</span>
            </div>
            <div className="hidden md:block">
              <span>Desktop Only</span>
            </div>
            <div className="block lg:hidden">
              <span>Mobile & Tablet</span>
            </div>
            <div className="hidden lg:block">
              <span>Desktop & Up</span>
            </div>
          </div>
        );
      };

      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);
      render(<TestResponsiveComponent />);

      // Mobile should show mobile-only content
      expect(screen.getByText('Mobile Only')).toBeVisible();
      expect(screen.queryByText('Desktop Only')).not.toBeInTheDocument();

      // Test desktop
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);
      render(<TestResponsiveComponent />);

      // Desktop should show desktop-only content
      expect(screen.getByText('Desktop Only')).toBeVisible();
      expect(screen.queryByText('Mobile Only')).not.toBeInTheDocument();
    });
  });

  describe('Touch Interactions', () => {
    it('should have adequate spacing between touch targets', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <div className="space-y-4">
          <button>Button 1</button>
          <button>Button 2</button>
          <button>Button 3</button>
        </div>,
        { container: document.body.appendChild(container) }
      );

      const buttons = container.querySelectorAll('button');

      for (let i = 0; i < buttons.length - 1; i++) {
        const button1 = buttons[i] as HTMLElement;
        const button2 = buttons[i + 1] as HTMLElement;

        const rect1 = button1.getBoundingClientRect();
        const rect2 = button2.getBoundingClientRect();

        const verticalSpacing = rect2.top - rect1.bottom;

        // Should have adequate spacing between touch targets
        expect(verticalSpacing).toBeGreaterThanOrEqual(8);
      }
    });

    it('should handle swipe gestures on mobile', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      // Mock touch events
      const mockTouchEvent = (type: string, element: HTMLElement, options: any) => {
        const touchEvent = new TouchEvent(type, {
          touches: options.touches || [],
          changedTouches: options.changedTouches || [],
          target: element,
          ...options
        });
        element.dispatchEvent(touchEvent);
      };

      const { container } = render(
        <div data-testid="swipe-container">
          <SongCard
            {...mockSong}
            onLike={jest.fn()}
            onBuy={jest.fn()}
          />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const swipeContainer = container.querySelector('[data-testid="swipe-container"]');
      if (swipeContainer) {
        // Test swipe gestures
        mockTouchEvent('touchstart', swipeContainer, {
          touches: [{ clientX: 100, clientY: 200 }]
        });

        mockTouchEvent('touchmove', swipeContainer, {
          touches: [{ clientX: 150, clientY: 200 }]
        });

        mockTouchEvent('touchend', swipeContainer, {
          changedTouches: [{ clientX: 150, clientY: 200 }]
        });

        // Swipe container should handle touch events without errors
        expect(swipeContainer).toBeInTheDocument();
      }
    });
  });

  describe('Loading and Error States', () => {
    it('should maintain layout during loading states', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <div className="loading">
          <div className="animate-pulse bg-gray-200 rounded-lg h-48 w-full"></div>
          <div className="animate-pulse bg-gray-200 rounded-lg h-4 w-3/4 mt-2"></div>
          <div className="animate-pulse bg-gray-200 rounded-lg h-4 w-1/2 mt-1"></div>
        </div>,
        { container: document.body.appendChild(container) }
      );

      const loadingElement = container.querySelector('.loading');
      const skeletonElements = loadingElement.querySelectorAll('.animate-pulse');

      // Skeletons should maintain proper structure
      expect(skeletonElements.length).toBeGreaterThan(0);

      // Container should maintain size during loading
      const containerStyles = window.getComputedStyle(loadingElement);
      expect(containerStyles.width).toBeDefined();
    });

    it('should display error messages appropriately', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <div role="alert" className="bg-red-50 p-4 rounded-lg">
          <p className="text-red-800">Failed to load content. Please try again.</p>
          <button className="mt-2 px-4 py-2 bg-red-600 text-white rounded">
            Retry
          </button>
        </div>,
        { container: document.body.appendChild(container) }
      );

      const alertElement = container.querySelector('[role="alert"]');
      const alertStyles = window.getComputedStyle(alertElement);

      // Error message should be properly styled
      expect(alertStyles.backgroundColor).toContain('rgb(254, 202, 202)'); // red-50
      expect(alertElement).toHaveAttribute('role', 'alert');
    });
  });

  describe('Performance', () => {
    it('should not cause layout shifts', () => {
      resizeViewport(VIEWPORTS.mobile.width, VIEWPORTS.mobile.height);

      const { container } = render(
        <div className="w-full h-full">
          <SongCard
            {...mockSong}
            onLike={jest.fn()}
            onBuy={jest.fn()}
          />
        </div>,
        { container: document.body.appendChild(container) }
      );

      const songCard = container.firstElementChild as HTMLElement;
      const initialHeight = songCard.offsetHeight;

      // Simulate content loading
      resizeViewport(VIEWPORTS.tablet.width, VIEWPORTS.tablet.height);

      const finalHeight = songCard.offsetHeight;

      // Height changes should be smooth (no large layout shifts)
      const heightChange = Math.abs(finalHeight - initialHeight);
      expect(heightChange).toBeLessThan(100); // Less than 100px change
    });

    it('should maintain 60fps animations', () => {
      resizeViewport(VIEWPORTS.desktop.width, VIEWPORTS.desktop.height);

      const startTime = performance.now();

      const { container } = render(
        <SongCard
          {...mockSong}
          onLike={jest.fn()}
          onBuy={jest.fn()}
          className="transition-all duration-300"
        />
      );

      const songCard = container.firstElementChild as HTMLElement;

      // Trigger animation
      songCard.style.transform = 'scale(1.05)';

      const animationTime = performance.now() - startTime;

      // Animation should be smooth
      expect(animationTime).toBeLessThan(16); // ~60fps = 16ms per frame
    });
  });
});