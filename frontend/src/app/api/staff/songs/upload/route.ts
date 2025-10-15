import { NextRequest, NextResponse } from 'next/server';
import SongService from '../../../services/songService';
import S3Service from '../../../services/s3Service';

// Environment variables
const AWS_ACCESS_KEY_ID = process.env.AWS_ACCESS_KEY_ID;
const AWS_SECRET_ACCESS_KEY = process.env.AWS_SECRET_ACCESS_KEY;
const AWS_REGION = process.env.AWS_REGION;
const AWS_S3_BUCKET_NAME = process.env.AWS_S3_BUCKET_NAME;

// Check if S3 is configured
function isS3Configured(): boolean {
  return !!(AWS_ACCESS_KEY_ID && AWS_SECRET_ACCESS_KEY && AWS_REGION && AWS_S3_BUCKET_NAME);
}

// Mock S3 service for development (when AWS credentials not available)
class MockS3Service {
  static generateS3Key(songId: string, assetType: string, originalName: string): string {
    const timestamp = Date.now();
    const cleanName = originalName.replace(/[^a-zA-Z0-9.]/g, '_');
    return `songs/${songId}/${assetType}/${timestamp}_${cleanName}`;
  }

  static async uploadFile(file: Buffer, s3Key: string, metadata: any) {
    // In development, return mock result
    return {
      s3Key,
      bucket: 'mock-bucket',
      region: 'us-east-1',
      url: `https://mock-s3-url.com/${s3Key}`,
    };
  }

  static generatePresignedUrl(s3Key: string, expiresIn: number = 300, contentType?: string): string {
    // In development, return mock URL
    return `https://mock-s3-url.com/${s3Key}?expires=${Date.now() + expiresIn * 1000}`;
  }

  static validateFileType(assetType: string, mimeType: string, originalName: string): boolean {
    const validTypes = {
      preview: ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/x-wav'],
      full: ['audio/wav', 'audio/x-wav', 'audio/flac', 'audio/x-flac', 'audio/mpeg', 'audio/mp3', 'audio/aac'],
      stems: ['application/zip', 'application/x-zip-compressed'],
      lyrics: ['text/plain', 'application/pdf', 'text/pdf'],
    };

    const allowedTypes = validTypes[assetType as keyof typeof validTypes] || [];
    return allowedTypes.includes(mimeType);
  }

  static getMaxFileSize(assetType: string): number {
    const limits = {
      preview: 10 * 1024 * 1024, // 10MB
      full: 100 * 1024 * 1024, // 100MB
      stems: 500 * 1024 * 1024, // 500MB
      lyrics: 5 * 1024 * 1024,   // 5MB
    };
    return limits[assetType as keyof typeof limits] || 50 * 1024 * 1024;
  }
}

const getS3Service = () => {
  return isS3Configured() ? S3Service : MockS3Service;
};

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const songId = formData.get('songId') as string;
    if (!songId) {
      return NextResponse.json(
        { success: false, error: 'Song ID is required' },
        { status: 400 }
      );
    }

    const uploadedAssets = {};
    const errors: Array<{ field: string; error: string }> = [];
    const s3Service = getS3Service();

    // Process each asset type
    const assetTypes = [
      { field: 'preview', type: 'preview', maxSize: 10 * 1024 * 1024 },
      { field: 'full', type: 'full', maxSize: 100 * 1024 * 1024 },
      { field: 'stems', type: 'stems', maxSize: 500 * 1024 * 1024 },
      { field: 'lyrics', type: 'lyrics', maxSize: 5 * 1024 * 1024 },
    ];

    for (const asset of assetTypes) {
      const file = formData.get(asset.field) as File;

      if (!file) {
        continue; // Asset is optional
      }

      try {
        // Validate file size
        if (file.size > asset.maxSize) {
          errors.push({
            field: asset.field,
            error: `${asset.type} file too large. Maximum size: ${Math.round(asset.maxSize / 1024 / 1024)}MB`,
          });
          continue;
        }

        // Validate file type
        if (!s3Service.validateFileType(asset.type, file.type, file.name)) {
          errors.push({
            field: asset.field,
            error: `Invalid file type for ${asset.type}. Accepted: ${getAcceptedTypes(asset.type)}`,
          });
          continue;
        }

        // Convert file to buffer
        const buffer = Buffer.from(await file.arrayBuffer());

        // Generate S3 key
        const s3Key = s3Service.generateS3Key(songId, asset.type, file.name);

        // Upload to S3
        const result = await s3Service.uploadFile(buffer, s3Key, {
          originalName: file.name,
          mimeType: file.type,
          size: file.size,
          assetType: asset.type,
          songId,
        });

        uploadedAssets[asset.field] = {
          s3Key: result.s3Key,
          originalName: file.name,
          mimeType: file.type,
          size: file.size,
        };

        console.log(`Successfully uploaded ${asset.type} asset:`, result);

      } catch (uploadError) {
        console.error(`Error uploading ${asset.field}:`, uploadError);
        errors.push({
          field: asset.field,
          error: `Failed to upload ${asset.type}: ${uploadError.message}`,
        });
      }
    }

    // Update song with S3 keys
    try {
      const updatedSong = await SongService.updateSong(songId, uploadedAssets);

      return NextResponse.json({
        success: true,
        data: {
          song: updatedSong,
          uploadedAssets,
          errors: errors.length > 0 ? errors : undefined,
        },
        message: 'Assets uploaded successfully',
      });

    } catch (updateError) {
      console.error('Error updating song with S3 keys:', updateError);
      return NextResponse.json(
        {
          success: false,
          error: 'Failed to update song with asset information',
          uploadedAssets,
          errors: [...errors, { field: 'general', error: updateError.message }]
        },
        { status: 500 }
      );
    }

  } catch (error) {
    console.error('Upload error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal server error' },
      { status: 500 }
    );
  }
}

// Helper function to get accepted file types
function getAcceptedTypes(assetType: string): string {
  const types = {
    preview: 'MP3, WAV, OGG',
    full: 'WAV, FLAC, MP3, AAC',
    stems: 'ZIP, RAR, 7Z',
    lyrics: 'TXT, PDF, DOC, DOCX',
  };
  return types[assetType as keyof typeof types] || 'Unknown';
}

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const songId = searchParams.get('songId');

    if (!songId) {
      return NextResponse.json(
        { success: false, error: 'Song ID is required' },
        { status: 400 }
      );
    }

    const song = await SongService.getSongById(songId);
    if (!song) {
      return NextResponse.json(
        { success: false, error: 'Song not found' },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data: song,
    });

  } catch (error) {
    console.error('Error fetching song:', error);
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