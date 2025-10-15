'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import {
  PlayIcon,
  MagnifyingGlassIcon,
  SparklesIcon,
  MusicalNoteIcon,
  CheckCircleIcon,
  ArrowRightIcon,
  AdjustmentsHorizontalIcon,
  FunnelIcon,
} from '@heroicons/react/24/outline';
import SongGridWrapper from '@/components/SongGridWrapper';

export default function HomePage() {
  const [showFilters, setShowFilters] = useState(false);

  const features = [
    {
      icon: SparklesIcon,
      title: 'AI-Generated Music',
      description: 'Exclusive songs created by advanced AI technology',
    },
    {
      icon: MusicalNoteIcon,
      title: '30-Second Previews',
      description: 'Try before you buy with high-quality audio previews',
    },
    {
      icon: CheckCircleIcon,
      title: 'Exclusive Access',
      description: 'Once purchased, songs are removed from public catalog',
    },
    {
      icon: ArrowRightIcon,
      title: 'Multiple Formats',
      description: 'Get MP3, WAV, FLAC, stems, and lyrics with every purchase',
    },
  ];

  const genres = [
    { name: 'Pop', color: 'bg-pink-100 text-pink-800' },
    { name: 'Rock', color: 'bg-gray-100 text-gray-800' },
    { name: 'Electronic', color: 'bg-purple-100 text-purple-800' },
    { name: 'Hip Hop', color: 'bg-blue-100 text-blue-800' },
    { name: 'R&B', color: 'bg-red-100 text-red-800' },
    { name: 'Country', color: 'bg-green-100 text-green-800' },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Hero Section */}
      <section className="relative bg-gradient-to-br from-blue-600 via-purple-600 to-pink-600 text-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20">
          <div className="text-center">
            <h1 className="text-4xl md:text-6xl font-bold mb-6">
              AI HitHub
            </h1>
            <p className="text-xl md:text-2xl mb-8 text-blue-100">
              Discover Exclusive AI-Generated Songs
            </p>
            <p className="text-lg mb-8 text-blue-200 max-w-2xl mx-auto">
              Browse our curated collection of AI-generated music, preview 30-second clips,
              and purchase exclusive rights to download full songs, stems, and lyrics.
            </p>
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <Link
                href="/songs"
                className="inline-flex items-center px-8 py-3 text-base font-medium rounded-lg text-white bg-blue-700 hover:bg-blue-800 transition-colors"
              >
                <MagnifyingGlassIcon className="h-5 w-5 mr-2" />
                Browse Catalog
              </Link>
              <Link
                href="/songs?featured=true"
                className="inline-flex items-center px-8 py-3 text-base font-medium rounded-lg border-2 border-white text-white hover:bg-white hover:text-blue-600 transition-colors"
              >
                <SparklesIcon className="h-5 w-5 mr-2" />
                Featured Songs
              </Link>
            </div>
          </div>
        </div>

        {/* Background Pattern */}
        <div className="absolute inset-0 opacity-10">
          <div className="absolute inset-0 bg-black" />
          <div className="absolute inset-0" style={{
            backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`,
          }} />
        </div>
      </section>

      {/* Features Section */}
      <section className="py-16 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Why Choose AI HitHub?
            </h2>
            <p className="text-lg text-gray-600 max-w-2xl mx-auto">
              Discover the future of music with our exclusive AI-generated catalog
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
            {features.map((feature, index) => (
              <div key={index} className="text-center">
                <div className="flex justify-center mb-4">
                  <div className="p-3 bg-blue-100 rounded-full">
                    <feature.icon className="h-8 w-8 text-blue-600" />
                  </div>
                </div>
                <h3 className="text-lg font-semibold text-gray-900 mb-2">
                  {feature.title}
                </h3>
                <p className="text-gray-600">
                  {feature.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Main Song Catalog Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          {/* Section Header */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between mb-8">
            <div className="mb-4 md:mb-0">
              <h2 className="text-3xl font-bold text-gray-900 mb-2">
                Discover AI-Generated Songs
              </h2>
              <p className="text-gray-600 max-w-2xl">
                Browse our complete catalog of exclusive AI-generated music. Preview 30-second clips and purchase full rights.
              </p>
            </div>

            <div className="flex items-center space-x-4">
              <button
                onClick={() => setShowFilters(!showFilters)}
                className="inline-flex items-center px-4 py-2 border border-gray-300 rounded-md shadow-sm text-sm font-medium text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <FunnelIcon className="h-4 w-4 mr-2" />
                Filters
              </button>
              <Link
                href="/songs"
                className="inline-flex items-center px-4 py-2 border border-transparent text-sm font-medium rounded-md shadow-sm text-white bg-blue-600 hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-blue-500 transition-colors"
              >
                <AdjustmentsHorizontalIcon className="h-4 w-4 mr-2" />
                Advanced Search
              </Link>
            </div>
          </div>

          {/* Quick Stats Bar */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-8">
            <div className="bg-white rounded-lg p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-blue-600">150+</div>
              <div className="text-sm text-gray-600">Total Songs</div>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-green-600">8</div>
              <div className="text-sm text-gray-600">Genres</div>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-purple-600">30s</div>
              <div className="text-sm text-gray-600">Preview Length</div>
            </div>
            <div className="bg-white rounded-lg p-4 text-center shadow-sm">
              <div className="text-2xl font-bold text-orange-600">24/7</div>
              <div className="text-sm text-gray-600">New Releases</div>
            </div>
          </div>

          {/* Filter Panel (Collapsible) */}
          {showFilters && (
            <div className="bg-white rounded-lg p-6 mb-8 shadow-sm border border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Quick Filters</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Genre</label>
                  <div className="flex flex-wrap gap-2">
                    {['All', 'Pop', 'Electronic', 'Rock', 'Hip-Hop', 'Jazz', 'Classical'].map((genre) => (
                      <button
                        key={genre}
                        className="px-3 py-1 text-sm border border-gray-300 rounded-full hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                      >
                        {genre}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Sort By</label>
                  <div className="flex flex-wrap gap-2">
                    {['Latest', 'Popular', 'Title', 'Duration'].map((sort) => (
                      <button
                        key={sort}
                        className="px-3 py-1 text-sm border border-gray-300 rounded-full hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                      >
                        {sort}
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Duration</label>
                  <div className="flex flex-wrap gap-2">
                    {['Any', 'Short (< 2min)', 'Medium (2-4min)', 'Long (> 4min)'].map((duration) => (
                      <button
                        key={duration}
                        className="px-3 py-1 text-sm border border-gray-300 rounded-full hover:bg-blue-50 hover:border-blue-300 hover:text-blue-700 transition-colors"
                      >
                        {duration}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Song Grid Component */}
          <SongGridWrapper />
        </div>
      </section>

      {/* Genres Section */}
      <section className="py-16 bg-gray-50">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-12">
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Browse by Genre
            </h2>
            <p className="text-lg text-gray-600">
              Find the perfect sound for your project
            </p>
          </div>

          <div className="flex flex-wrap justify-center gap-4">
            {genres.map((genre) => (
              <Link
                key={genre.name}
                href={`/songs?genre=${encodeURIComponent(genre.name)}`}
                className={`px-6 py-3 rounded-full font-medium transition-colors hover:scale-105 ${genre.color}`}
              >
                {genre.name}
              </Link>
            ))}
          </div>

          <div className="text-center mt-8">
            <Link
              href="/songs"
              className="inline-flex items-center text-blue-600 hover:text-blue-800 font-medium"
            >
              Browse all genres
              <ArrowRightIcon className="h-4 w-4 ml-1" />
            </Link>
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="py-20 bg-blue-600 text-white">
        <div className="max-w-4xl mx-auto text-center px-4 sm:px-6 lg:px-8">
          <h2 className="text-3xl font-bold mb-4">
            Ready to Discover Your Next Hit?
          </h2>
          <p className="text-xl mb-8 text-blue-100">
            Join thousands of creators using AI-generated music for their projects
          </p>
          <Link
            href="/songs"
            className="inline-flex items-center px-8 py-3 text-base font-medium rounded-lg text-white bg-blue-700 hover:bg-blue-800 transition-colors"
          >
            <PlayIcon className="h-5 w-5 mr-2" />
            Start Exploring
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-gray-900 text-white py-12">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center">
            <h3 className="text-2xl font-bold mb-4">AI HitHub</h3>
            <p className="text-gray-400 mb-4">
              Your premier destination for AI-generated music
            </p>
            <div className="flex justify-center space-x-6 text-sm text-gray-400">
              <Link href="/about" className="hover:text-white transition-colors">
                About
              </Link>
              <Link href="/contact" className="hover:text-white transition-colors">
                Contact
              </Link>
              <Link href="/terms" className="hover:text-white transition-colors">
                Terms
              </Link>
              <Link href="/privacy" className="hover:text-white transition-colors">
                Privacy
              </Link>
            </div>
            <div className="mt-8 text-sm text-gray-500">
              © 2024 AI HitHub. All rights reserved.
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}