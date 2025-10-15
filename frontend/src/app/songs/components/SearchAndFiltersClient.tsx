'use client';

import React, { useState, useCallback } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { debounce } from 'lodash';

interface SearchParams {
  search?: string | undefined;
  genre?: string | undefined;
  minPrice?: string | undefined;
  maxPrice?: string | undefined;
  sortBy?: string | undefined;
  sortOrder?: 'asc' | 'desc' | undefined;
  page?: string | undefined;
  limit?: string | undefined;
}

interface SearchAndFiltersClientProps {
  initialParams: SearchParams;
}

const GENRES = [
  'All Genres',
  'Pop',
  'Electronic',
  'Hip-Hop',
  'Rock',
  'Jazz',
  'Classical',
  'Country',
  'R&B',
  'Indie',
  'Metal',
  'Folk',
  'Blues',
  'Reggae',
];

const SORT_OPTIONS = [
  { value: 'createdAt', label: 'Newest First' },
  { value: 'createdAt', label: 'Oldest First', order: 'asc' as const },
  { value: 'price', label: 'Price: Low to High', order: 'asc' as const },
  { value: 'price', label: 'Price: High to Low' },
  { value: 'likes', label: 'Most Liked' },
  { value: 'reviews', label: 'Most Reviewed' },
  { value: 'title', label: 'Title: A-Z', order: 'asc' as const },
  { value: 'title', label: 'Title: Z-A' },
];

const SearchAndFiltersClient: React.FC<SearchAndFiltersClientProps> = ({ initialParams }) => {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [searchQuery, setSearchQuery] = useState(initialParams.search || '');
  const [selectedGenre, setSelectedGenre] = useState(initialParams.genre || 'All Genres');
  const [minPrice, setMinPrice] = useState(initialParams.minPrice || '');
  const [maxPrice, setMaxPrice] = useState(initialParams.maxPrice || '');
  const [sortBy, setSortBy] = useState<string>(initialParams.sortBy || 'createdAt');
  const [sortOrder, setSortOrder] = useState(initialParams.sortOrder || 'desc');
  const [isExpanded, setIsExpanded] = useState(false);

  // Debounced search function
  const debouncedSearch = useCallback(
    debounce((query: string) => {
      const params: Partial<SearchParams> = { page: '1' };
      if (query.trim()) {
        params.search = query.trim();
      }
      updateUrl(params);
    }, 500),
    []
  );

  // Update URL with new search parameters
  const updateUrl = useCallback((newParams: Partial<SearchParams>) => {
    const params = new URLSearchParams(searchParams.toString());

    // Update or remove parameters
    Object.entries(newParams).forEach(([key, value]) => {
      if (value && value !== 'All Genres') {
        params.set(key, value);
      } else {
        params.delete(key);
      }
    });

    // Reset to page 1 when filters change (except when explicitly changing page)
    if (!newParams.page) {
      params.delete('page');
    }

    router.push(`/songs?${params.toString()}`, { scroll: false });
  }, [searchParams, router]);

  // Handle search input change
  const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const value = e.target.value;
    setSearchQuery(value);
    debouncedSearch(value);
  };

  // Handle genre change
  const handleGenreChange = (genre: string) => {
    setSelectedGenre(genre);
    const params: Partial<SearchParams> = { page: '1' };
    if (genre !== 'All Genres') {
      params.genre = genre;
    }
    updateUrl(params);
  };

  // Handle price range change
  const handlePriceChange = () => {
    const params: Partial<SearchParams> = { page: '1' };
    if (minPrice) params.minPrice = minPrice;
    if (maxPrice) params.maxPrice = maxPrice;
    updateUrl(params);
  };

  // Handle sort change
  const handleSortChange = (option: typeof SORT_OPTIONS[0]) => {
    setSortBy(option.value);
    setSortOrder(option.order || 'desc');
    updateUrl({
      sortBy: option.value,
      sortOrder: option.order || 'desc',
      page: '1'
    });
  };

  // Clear all filters
  const clearFilters = () => {
    setSearchQuery('');
    setSelectedGenre('All Genres');
    setMinPrice('');
    setMaxPrice('');
    setSortBy('createdAt');
    setSortOrder('desc');
    router.push('/songs', { scroll: false });
  };

  // Get current sort option
  // const getCurrentSortOption = () => {
  //   return SORT_OPTIONS.find(option =>
  //     option.value === sortBy &&
  //     (option.order || 'desc') === sortOrder
  //   ) || SORT_OPTIONS[0];
  // };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
      <div className="flex flex-col lg:flex-row gap-4">
        {/* Search Input */}
        <div className="flex-1">
          <div className="relative">
            <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
              <svg className="h-5 w-5 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Search songs, artists, or genres..."
              className="block w-full pl-10 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              aria-label="Search songs"
            />
          </div>
        </div>

        {/* Sort Dropdown */}
        <div className="relative">
          <select
            value={`${sortBy}-${sortOrder}`}
            onChange={(e) => {
              const [value, order] = e.target.value.split('-');
              const option = SORT_OPTIONS.find(opt => opt.value === value && (opt.order || 'desc') === order);
              if (option) handleSortChange(option);
            }}
            className="appearance-none bg-white border border-gray-300 rounded-lg px-4 py-2 pr-8 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
            aria-label="Sort songs"
          >
            {SORT_OPTIONS.map((option) => (
              <option key={`${option.value}-${option.order || 'desc'}`} value={`${option.value}-${option.order || 'desc'}`}>
                {option.label}
              </option>
            ))}
          </select>
          <div className="absolute inset-y-0 right-0 flex items-center pr-2 pointer-events-none">
            <svg className="h-4 w-4 text-gray-400" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </div>
        </div>

        {/* Expand/Collapse Filters */}
        <button
          onClick={() => setIsExpanded(!isExpanded)}
          className="lg:hidden px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
          aria-expanded={isExpanded}
          aria-label="Toggle filters"
        >
          {isExpanded ? 'Hide Filters' : 'Show Filters'}
          <svg
            className={`inline-block ml-2 h-4 w-4 transform transition-transform ${isExpanded ? 'rotate-180' : ''}`}
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      </div>

      {/* Expanded Filters */}
      <div className={`mt-4 pt-4 border-t border-gray-200 ${isExpanded ? 'block' : 'hidden lg:block'}`}>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {/* Genre Filter */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Genre
            </label>
            <select
              value={selectedGenre}
              onChange={(e) => handleGenreChange(e.target.value)}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
              aria-label="Filter by genre"
            >
              {GENRES.map((genre) => (
                <option key={genre} value={genre}>
                  {genre}
                </option>
              ))}
            </select>
          </div>

          {/* Min Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Min Price
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                $
              </span>
              <input
                type="number"
                value={minPrice}
                onChange={(e) => {
                  setMinPrice(e.target.value);
                  // Debounce price changes
                  setTimeout(handlePriceChange, 500);
                }}
                placeholder="0.00"
                min="0"
                step="0.01"
                className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                aria-label="Minimum price"
              />
            </div>
          </div>

          {/* Max Price */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Max Price
            </label>
            <div className="relative">
              <span className="absolute inset-y-0 left-0 pl-3 flex items-center text-gray-500">
                $
              </span>
              <input
                type="number"
                value={maxPrice}
                onChange={(e) => {
                  setMaxPrice(e.target.value);
                  // Debounce price changes
                  setTimeout(handlePriceChange, 500);
                }}
                placeholder="999.99"
                min="0"
                step="0.01"
                className="block w-full pl-7 pr-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500 sm:text-sm"
                aria-label="Maximum price"
              />
            </div>
          </div>

          {/* Clear Filters */}
          <div className="flex items-end">
            <button
              onClick={clearFilters}
              className="w-full px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              Clear Filters
            </button>
          </div>
        </div>

        {/* Active Filters Display */}
        {(searchQuery || selectedGenre !== 'All Genres' || minPrice || maxPrice) && (
          <div className="mt-4 flex flex-wrap gap-2">
            {searchQuery && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-blue-100 text-blue-800">
                Search: {searchQuery}
                <button
                  onClick={() => {
                    setSearchQuery('');
                    updateUrl({ search: undefined, page: '1' });
                  }}
                  className="ml-2 hover:text-blue-600"
                  aria-label="Remove search filter"
                >
                  ×
                </button>
              </span>
            )}
            {selectedGenre !== 'All Genres' && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-green-100 text-green-800">
                Genre: {selectedGenre}
                <button
                  onClick={() => {
                    setSelectedGenre('All Genres');
                    updateUrl({ genre: undefined, page: '1' });
                  }}
                  className="ml-2 hover:text-green-600"
                  aria-label="Remove genre filter"
                >
                  ×
                </button>
              </span>
            )}
            {minPrice && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                Min: ${minPrice}
                <button
                  onClick={() => {
                    setMinPrice('');
                    updateUrl({ minPrice: undefined, page: '1' });
                  }}
                  className="ml-2 hover:text-yellow-600"
                  aria-label="Remove minimum price filter"
                >
                  ×
                </button>
              </span>
            )}
            {maxPrice && (
              <span className="inline-flex items-center px-3 py-1 rounded-full text-sm bg-yellow-100 text-yellow-800">
                Max: ${maxPrice}
                <button
                  onClick={() => {
                    setMaxPrice('');
                    updateUrl({ maxPrice: undefined, page: '1' });
                  }}
                  className="ml-2 hover:text-yellow-600"
                  aria-label="Remove maximum price filter"
                >
                  ×
                </button>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
};

export default SearchAndFiltersClient;