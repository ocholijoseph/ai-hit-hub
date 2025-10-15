import { NextRequest, NextResponse } from 'next/server';
import { songStore, validateSong } from '../dataStore';

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') || '';
    const genre = searchParams.get('genre') || '';
    const artist = searchParams.get('artist') || '';
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '50');
    const sortBy = searchParams.get('sortBy') || 'title';
    const sortOrder = searchParams.get('sortOrder') || 'asc';

    // Filter songs
    let filteredSongs = songStore.filter({ search, genre, artist });

    // Sort songs
    filteredSongs = songStore.sort(filteredSongs, sortBy as any, sortOrder as any);

    // Pagination
    const startIndex = (page - 1) * limit;
    const paginatedSongs = filteredSongs.slice(startIndex, startIndex + limit);

    return NextResponse.json({
      success: true,
      songs: paginatedSongs,
      pagination: {
        page,
        limit,
        total: filteredSongs.length,
        totalPages: Math.ceil(filteredSongs.length / limit),
        hasNext: startIndex + limit < filteredSongs.length,
        hasPrev: page > 1,
      },
    });
  } catch (error) {
    console.error('Error fetching songs:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate required fields
    const validationErrors = validateSong(body);
    if (validationErrors.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: 'Validation failed',
          details: validationErrors
        },
        { status: 400 }
      );
    }

    // Create new song
    const newSong = songStore.add(body);

    return NextResponse.json({
      success: true,
      data: newSong,
      message: 'Song created successfully',
    }, { status: 201 });
  } catch (error) {
    console.error('Error creating song:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}