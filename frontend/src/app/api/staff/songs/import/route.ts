import { NextRequest, NextResponse } from 'next/server';
import { songStore, validateSong } from '../../dataStore';

// Validation function for individual song data
const validateSongRow = (row: any, rowNum: number) => {
  const errors: string[] = [];
  const cleaned: any = {};

  // Required fields validation
  if (!row.title || typeof row.title !== 'string' || row.title.trim().length === 0) {
    errors.push('Title is required and must be a non-empty string');
  } else {
    cleaned.title = row.title.trim();
  }

  if (!row.artist || typeof row.artist !== 'string' || row.artist.trim().length === 0) {
    errors.push('Artist is required and must be a non-empty string');
  } else {
    cleaned.artist = row.artist.trim();
  }

  // Optional fields validation
  if (row.album !== undefined && row.album !== null && row.album !== '') {
    if (typeof row.album !== 'string') {
      errors.push('Album must be a string');
    } else {
      cleaned.album = row.album.trim();
    }
  }

  if (row.genre !== undefined && row.genre !== null && row.genre !== '') {
    if (typeof row.genre !== 'string') {
      errors.push('Genre must be a string');
    } else {
      cleaned.genre = row.genre.trim();
    }
  }

  if (row.release_year !== undefined && row.release_year !== null && row.release_year !== '') {
    const year = parseInt(row.release_year);
    if (isNaN(year) || year < 1900 || year > new Date().getFullYear() + 1) {
      errors.push('Release year must be a valid year between 1900 and next year');
    } else {
      cleaned.release_year = year;
    }
  }

  if (row.duration !== undefined && row.duration !== null && row.duration !== '') {
    const duration = parseInt(row.duration);
    if (isNaN(duration) || duration < 1 || duration > 3600) {
      errors.push('Duration must be a number between 1 and 3600 seconds');
    } else {
      cleaned.duration = duration;
    }
  }

  if (row.audio_file !== undefined && row.audio_file !== null && row.audio_file !== '') {
    if (typeof row.audio_file !== 'string') {
      errors.push('Audio file must be a valid URL string');
    } else {
      cleaned.audio_file = row.audio_file.trim();
    }
  }

  return {
    isValid: errors.length === 0,
    errors,
    cleaned
  };
};

// Parse CSV data
const parseCSV = (csvText: string) => {
  const lines = csvText.split('\n').filter(line => line.trim().length > 0);
  if (lines.length < 2) {
    throw new Error('CSV file must contain at least a header row and one data row');
  }

  // Parse header
  const headers = lines[0].split(',').map(h => h.trim().replace(/"/g, ''));
  const expectedHeaders = ['title', 'artist', 'album', 'genre', 'release_year', 'duration', 'audio_file'];

  // Check if required headers are present
  const requiredHeaders = ['title', 'artist'];
  const missingHeaders = requiredHeaders.filter(h => !headers.includes(h));
  if (missingHeaders.length > 0) {
    throw new Error(`Missing required headers: ${missingHeaders.join(', ')}`);
  }

  // Parse data rows
  const data = [];
  for (let i = 1; i < lines.length; i++) {
    const values = lines[i].split(',').map(v => v.trim().replace(/"/g, ''));
    const row: any = {};

    headers.forEach((header, index) => {
      row[header] = values[index] || '';
    });

    data.push(row);
  }

  return data;
};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get('csv') as File;

    if (!file) {
      return NextResponse.json(
        { success: false, error: 'No CSV file provided' },
        { status: 400 }
      );
    }

    if (!file.name.endsWith('.csv')) {
      return NextResponse.json(
        { success: false, error: 'File must be a CSV file' },
        { status: 400 }
      );
    }

    // Read file content
    const csvText = await file.text();

    if (csvText.trim().length === 0) {
      return NextResponse.json(
        { success: false, error: 'CSV file is empty' },
        { status: 400 }
      );
    }

    // Parse CSV
    let csvData;
    try {
      csvData = parseCSV(csvText);
    } catch (parseError) {
      return NextResponse.json(
        { success: false, error: `CSV parsing error: ${parseError.message}` },
        { status: 400 }
      );
    }

    // Validate and process each row
    const results = {
      success: 0,
      failed: 0,
      errors: [] as Array<{ row: number; error: string; data: any }>
    };

    const validSongs = [];

    for (let i = 0; i < csvData.length; i++) {
      const rowNum = i + 2; // +2 because CSV rows are 1-indexed and we skip header
      const validation = validateSongRow(csvData[i], rowNum);

      if (validation.isValid) {
        // Create song object
        const newSong = {
          id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
          ...validation.cleaned,
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        };

        validSongs.push(newSong);
        results.success++;
      } else {
        results.failed++;
        results.errors.push({
          row: rowNum,
          error: validation.errors.join('; '),
          data: csvData[i]
        });
      }
    }

    // Add valid songs to the collection
    songStore.addMultiple(validSongs);

    return NextResponse.json({
      success: true,
      data: results,
      message: `Import completed: ${results.success} songs added, ${results.failed} failed`
    });

  } catch (error) {
    console.error('Error importing songs:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type',
    },
  });
}