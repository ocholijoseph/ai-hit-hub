import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { useRouter, useSearchParams } from 'next/navigation';
import SearchAndFiltersClient from '../components/SearchAndFiltersClient';

// Mock Next.js router
jest.mock('next/navigation', () => ({
  useRouter: jest.fn(),
  useSearchParams: jest.fn(),
}));

// Mock lodash
jest.mock('lodash', () => ({
  debounce: (fn: Function) => fn,
}));

describe('SearchAndFiltersClient', () => {
  const mockPush = jest.fn();
  const mockSearchParams = new URLSearchParams();

  beforeEach(() => {
    jest.clearAllMocks();
    (useRouter as jest.Mock).mockReturnValue({
      push: mockPush,
    });
    (useSearchParams as jest.Mock).mockReturnValue(mockSearchParams);
  });

  it('renders search input and filters', () => {
    render(<SearchAndFiltersClient initialParams={{}} />);

    expect(screen.getByLabelText('Search songs')).toBeInTheDocument();
    expect(screen.getByLabelText('Filter by genre')).toBeInTheDocument();
    expect(screen.getByLabelText('Sort songs')).toBeInTheDocument();
    expect(screen.getByLabelText('Minimum price')).toBeInTheDocument();
    expect(screen.getByLabelText('Maximum price')).toBeInTheDocument();
  });

  it('handles search input change', async () => {
    render(<SearchAndFiltersClient initialParams={{}} />);

    const searchInput = screen.getByLabelText('Search songs');
    fireEvent.change(searchInput, { target: { value: 'test song' } });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('search=test+song'),
        { scroll: false }
      );
    });
  });

  it('handles genre filter change', async () => {
    render(<SearchAndFiltersClient initialParams={{}} />);

    const genreSelect = screen.getByLabelText('Filter by genre');
    fireEvent.change(genreSelect, { target: { value: 'Pop' } });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('genre=Pop'),
        { scroll: false }
      );
    });
  });

  it('handles price range changes', async () => {
    render(<SearchAndFiltersClient initialParams={{}} />);

    const minPriceInput = screen.getByLabelText('Minimum price');
    const maxPriceInput = screen.getByLabelText('Maximum price');

    fireEvent.change(minPriceInput, { target: { value: '10' } });
    fireEvent.change(maxPriceInput, { target: { value: '100' } });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('minPrice=10'),
        { scroll: false }
      );
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('maxPrice=100'),
        { scroll: false }
      );
    });
  });

  it('handles sort change', async () => {
    render(<SearchAndFiltersClient initialParams={{}} />);

    const sortSelect = screen.getByLabelText('Sort songs');
    fireEvent.change(sortSelect, { target: { value: 'price-asc' } });

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('sortBy=price'),
        { scroll: false }
      );
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('sortOrder=asc'),
        { scroll: false }
      );
    });
  });

  it('clears all filters', async () => {
    mockSearchParams.set('search', 'test');
    mockSearchParams.set('genre', 'Pop');

    render(
      <SearchAndFiltersClient
        initialParams={{ search: 'test', genre: 'Pop' }}
      />
    );

    const clearButton = screen.getByText('Clear Filters');
    fireEvent.click(clearButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith('/songs', { scroll: false });
    });
  });

  it('displays active filters', () => {
    render(
      <SearchAndFiltersClient
        initialParams={{ search: 'test', genre: 'Pop', minPrice: '10' }}
      />
    );

    expect(screen.getByText('Search: test')).toBeInTheDocument();
    expect(screen.getByText('Genre: Pop')).toBeInTheDocument();
    expect(screen.getByText('Min: $10')).toBeInTheDocument();
  });

  it('removes individual filters', async () => {
    render(
      <SearchAndFiltersClient
        initialParams={{ search: 'test', genre: 'Pop' }}
      />
    );

    const removeSearchButton = screen.getByLabelText('Remove search filter');
    fireEvent.click(removeSearchButton);

    await waitFor(() => {
      expect(mockPush).toHaveBeenCalledWith(
        expect.stringContaining('search='),
        { scroll: false }
      );
    });
  });

  it('expands and collapses filters on mobile', () => {
    // Mock mobile viewport
    global.innerWidth = 500;
    global.dispatchEvent(new Event('resize'));

    render(<SearchAndFiltersClient initialParams={{}} />);

    const toggleButton = screen.getByLabelText('Toggle filters');
    expect(toggleButton).toBeInTheDocument();

    fireEvent.click(toggleButton);
    expect(screen.getByText('Hide Filters')).toBeInTheDocument();

    fireEvent.click(toggleButton);
    expect(screen.getByText('Show Filters')).toBeInTheDocument();
  });
});

export {};