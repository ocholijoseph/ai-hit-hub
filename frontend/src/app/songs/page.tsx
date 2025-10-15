import { Metadata } from 'next';
import SongCard from '@/components/SongCard';
import { Suspense } from 'react';
import SearchAndFiltersClient from './components/SearchAndFiltersClient';
import PaginationClient from './components/PaginationClient';
import ErrorBoundary from './components/ErrorBoundary';

// TypeScript interfaces for the catalog page
interface Song {
  id: string;
  title: string;
  description: string;
  thumbnailUrl: string;
  previewUrl: string;
  fullSongUrl: string;
  genre: string;
  price: number;
  likes: number;
  reviews: number;
  rating: number;
  sold: boolean;
  createdAt: string;
}

interface SongsResponse {
  success: boolean;
  data: Song[];
  pagination: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
    hasNext: boolean;
    hasPrev: boolean;
  };
}

interface SearchParams {
  search?: string;
  genre?: string;
  minPrice?: string;
  maxPrice?: string;
  sortBy?: 'title' | 'price' | 'createdAt' | 'likes' | 'reviews';
  sortOrder?: 'asc' | 'desc';
  page?: string;
  limit?: string;
}

// Fetch songs from API with error handling
async function fetchSongs(searchParams: SearchParams): Promise<SongsResponse> {
  try {
    const params = new URLSearchParams();

    // Add search parameters
    if (searchParams.search) params.set('search', searchParams.search);
    if (searchParams.genre) params.set('genre', searchParams.genre);
    if (searchParams.minPrice) params.set('minPrice', searchParams.minPrice);
    if (searchParams.maxPrice) params.set('maxPrice', searchParams.maxPrice);
    if (searchParams.sortBy) params.set('sortBy', searchParams.sortBy);
    if (searchParams.sortOrder) params.set('sortOrder', searchParams.sortOrder);
    if (searchParams.page) params.set('page', searchParams.page);
    if (searchParams.limit) params.set('limit', searchParams.limit);

    const baseUrl = process.env.NODE_ENV === 'development'
      ? 'http://localhost:5000'
      : process.env.NEXT_PUBLIC_API_URL || '';

    const response = await fetch(`${baseUrl}/api/songs?${params.toString()}`, {
      cache: 'no-store',
      headers: {
        'Content-Type': 'application/json',
      },
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch songs: ${response.status} ${response.statusText}`);
    }

    const data = await response.json();
    return data;
  } catch (error) {
    console.error('Error fetching songs:', error);
    throw error;
  }
}

// Enhanced loading skeleton with shimmer effect
function SongCardSkeleton() {
  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden">
      <div className="relative h-48 bg-gray-200">
        <div className="absolute inset-0 bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer"></div>
      </div>
      <div className="p-4 space-y-3">
        <div className="h-4 bg-gray-200 rounded w-1/4">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
        </div>
        <div className="h-6 bg-gray-200 rounded w-3/4">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
        </div>
        <div className="h-4 bg-gray-200 rounded w-full">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
        </div>
        <div className="h-4 bg-gray-200 rounded w-2/3">
          <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
        </div>
        <div className="space-y-2">
          <div className="h-2 bg-gray-200 rounded">
            <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
          </div>
          <div className="h-2 bg-gray-200 rounded w-5/6">
            <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded"></div>
          </div>
        </div>
        <div className="flex items-center justify-between">
          <div className="h-8 bg-gray-200 rounded-full w-20">
            <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded-full"></div>
          </div>
          <div className="h-10 bg-gray-200 rounded-lg w-24">
            <div className="h-full bg-gradient-to-r from-gray-200 via-gray-100 to-gray-200 animate-shimmer rounded-lg"></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function LoadingGrid() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {Array.from({ length: 6 }, (_, i) => (
        <SongCardSkeleton key={i} />
      ))}
    </div>
  );
}

// Empty state component
function EmptyState() {
  return (
    <div className="text-center py-12">
      <div className="mx-auto h-24 w-24 text-gray-400 mb-4">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9 19V6l12-3v13M9 19c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zm12-3c0 1.105-1.343 2-3 2s-3-.895-3-2 1.343-2 3-2 3 .895 3 2zM9 10l12-3" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">No songs found</h3>
      <p className="text-gray-600 mb-6">
        Try adjusting your filters or search terms to find what you're looking for.
      </p>
      <div className="space-x-4">
        <button
          onClick={() => window.location.reload()}
          className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Refresh
        </button>
        <button
          onClick={() => window.history.back()}
          className="inline-flex items-center px-4 py-2 border border-gray-300 text-sm font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500"
        >
          Go Back
        </button>
      </div>
    </div>
  );
}

// Error component
function ErrorComponent({ error, onRetry }: { error: Error; onRetry: () => void }) {
  return (
    <div className="text-center py-12">
      <div className="mx-auto h-24 w-24 text-red-400 mb-4">
        <svg fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
        </svg>
      </div>
      <h3 className="text-lg font-medium text-gray-900 mb-2">Something went wrong</h3>
      <p className="text-gray-600 mb-6">
        {error.message || 'Failed to load songs. Please try again.'}
      </p>
      <button
        onClick={onRetry}
        className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-red-600 hover:bg-red-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-red-500"
      >
        Try Again
      </button>
    </div>
  );
}

// Main catalog content component
async function CatalogContent({ searchParams }: { searchParams: SearchParams }) {
  try {
    const songsResponse = await fetchSongs(searchParams);
    const { data: songs, pagination } = songsResponse;

    if (songs.length === 0) {
      return (
        <div className="min-h-screen bg-gray-50">
          {/* Header */}
          <div className="bg-white shadow-sm border-b border-gray-200">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
              <div className="flex items-center justify-between">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900">AI Song Catalog</h1>
                  <p className="mt-2 text-gray-600">
                    Discover and preview exclusive AI-generated songs
                  </p>
                </div>
                <div className="text-sm text-gray-500">
                  <span>No songs match your criteria</span>
                </div>
              </div>
            </div>
          </div>

          {/* Main Content */}
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
            <SearchAndFiltersClient initialParams={searchParams} />
            <EmptyState />
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">AI Song Catalog</h1>
                <p className="mt-2 text-gray-600">
                  Discover and preview exclusive AI-generated songs
                </p>
              </div>
              <div className="text-sm text-gray-500">
                <span>{pagination.total.toLocaleString()} songs available</span>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          {/* Search and Filters */}
          <div className="mb-8">
            <SearchAndFiltersClient initialParams={searchParams} />
          </div>

          {/* Results Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
            {songs.map((song) => (
              <SongCard
                key={song.id}
                id={song.id}
                title={song.title}
                description={song.description || ''}
                thumbnailUrl={song.thumbnailUrl}
                previewUrl={song.previewUrl}
                price={song.price}
                likes={song.likes}
                reviews={song.reviews}
                genre={song.genre}
                rating={song.rating}
                onBuy={async (songId: string) => {
                  // Handle purchase logic
                  console.log('Purchase song:', songId);
                }}
                onLike={async (songId: string, isLiked: boolean) => {
                  // Handle like logic
                  console.log('Like song:', songId, isLiked);
                }}
              />
            ))}
          </div>

          {/* Pagination */}
          {pagination.totalPages > 1 && (
            <PaginationClient pagination={pagination} />
          )}
        </div>
      </div>
    );
  } catch (error) {
    console.error('Catalog error:', error);
    return (
      <div className="min-h-screen bg-gray-50">
        {/* Header */}
        <div className="bg-white shadow-sm border-b border-gray-200">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-3xl font-bold text-gray-900">AI Song Catalog</h1>
                <p className="mt-2 text-gray-600">
                  Discover and preview exclusive AI-generated songs
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* Main Content */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <ErrorBoundary>
            <ErrorComponent
              error={error as Error}
              onRetry={() => window.location.reload()}
            />
          </ErrorBoundary>
        </div>
      </div>
    );
  }
}

// Page component with Suspense boundary
export default function SongsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  return (
    <ErrorBoundary>
      <Suspense fallback={<LoadingGrid />}>
        <CatalogContent searchParams={searchParams} />
      </Suspense>
    </ErrorBoundary>
  );
}

// SEO Metadata
export async function generateMetadata({ searchParams }: { searchParams: SearchParams }): Promise<Metadata> {
  const { search, genre } = searchParams;

  const title = search || genre
    ? `AI Songs - ${search || genre} | AI HitHub`
    : 'AI Song Catalog | AI HitHub';

  const description = search || genre
    ? `Discover ${search || genre} AI-generated songs. Preview and purchase exclusive AI music tracks.`
    : 'Browse our catalog of exclusive AI-generated songs. Preview 30-second samples and purchase full tracks with stems and lyrics.';

  return {
    title,
    description,
    keywords: [
      'AI songs',
      'artificial intelligence music',
      'AI generated music',
      'music catalog',
      'song marketplace',
      ...(genre ? [genre] : []),
      ...(search ? [search] : []),
    ],
    openGraph: {
      title,
      description,
      type: 'website',
      url: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/songs`,
      images: [
        {
          url: '/images/og-songs-catalog.jpg',
          width: 1200,
          height: 630,
          alt: 'AI Song Catalog',
        },
      ],
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      images: ['/images/og-songs-catalog.jpg'],
    },
    alternates: {
      canonical: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/songs`,
    },
  };
}

// Structured data for SEO - can be added to page metadata in future
// export async function generateJsonLd({ searchParams }: { searchParams: SearchParams }) {
//   const { search, genre } = searchParams;
//   return {
//     '@context': 'https://schema.org',
//     '@type': 'CollectionPage',
//     name: search || genre
//       ? `AI Songs - ${search || genre}`
//       : 'AI Song Catalog',
//     description: search || genre
//       ? `Discover ${search || genre} AI-generated songs. Preview and purchase exclusive AI music tracks.`
//       : 'Browse our catalog of exclusive AI-generated songs.',
//     url: `${process.env.NEXT_PUBLIC_SITE_URL || ''}/songs`,
//     mainEntity: {
//       '@type': 'ItemList',
//       numberOfItems: 20, // Default page size
//       itemListElement: [],
//     },
//   };
// }