import { NextRequest, NextResponse } from 'next/server';

const BACKEND_URL = process.env.BACKEND_URL || 'http://localhost:3001';

// Mock preview URL generator (fallback)
const generateMockPreviewUrl = (songId: string, format: string = 'mp3') => {
  // In a real implementation, this would generate a signed URL to a 30-second preview
  return `https://example.com/previews/${songId}-30sec.${format}`;
};

export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const songId = params.id;
    const { searchParams } = new URL(request.url);
    const format = searchParams.get('format') || 'mp3';

    // Validate format
    const validFormats = ['mp3', 'wav', 'flac', 'aac'];
    if (!validFormats.includes(format)) {
      return NextResponse.json(
        { error: 'Invalid audio format' },
        { status: 400 }
      );
    }

    try {
      // Try to fetch from backend first
      const backendUrl = `${BACKEND_URL}/api/songs/${songId}/preview?format=${format}`;

      const response = await fetch(backendUrl, {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
        },
      });

      if (response.ok) {
        const data = await response.json();

        if (data.success && data.data) {
          return NextResponse.json({
            success: true,
            data: data.data,
          }, {
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
              'Access-Control-Allow-Headers': 'Content-Type, Authorization',
            },
          });
        }
      }

      console.warn('Backend preview request failed, using mock data');
    } catch (backendError) {
      console.warn('Backend unavailable, using mock preview URL:', backendError);
    }

    // Fallback to mock preview URL
    const mockPreviewUrl = generateMockPreviewUrl(songId, format);
    const expiresAt = new Date(Date.now() + 3600 * 1000).toISOString(); // 1 hour

    return NextResponse.json({
      success: true,
      data: {
        previewUrl: mockPreviewUrl,
        format,
        expiresAt,
      },
    }, {
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      },
    });

  } catch (error) {
    console.error('Preview API Error:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Handle OPTIONS requests for CORS
export async function OPTIONS() {
  return new NextResponse(null, {
    status: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
    },
  });
}