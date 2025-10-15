import AWS from 'aws-sdk';

// S3 Configuration
const s3Config = {
  accessKeyId: process.env.AWS_ACCESS_KEY_ID || '',
  secretAccessKey: process.env.AWS_SECRET_ACCESS_KEY || '',
  region: process.env.AWS_REGION || 'us-east-1',
  bucketName: process.env.AWS_S3_BUCKET_NAME || 'ai-hithub-music-assets',
};

// Initialize S3 client
const s3 = new AWS.S3({
  accessKeyId: s3Config.accessKeyId,
  secretAccessKey: s3Config.secretAccessKey,
  region: s3Config.region,
});

export interface UploadResult {
  s3Key: string;
  bucket: string;
  region: string;
  url?: string;
  etag?: string;
}

export interface AssetMetadata {
  originalName: string;
  mimeType: string;
  size: number;
  uploadedBy?: string;
  assetType: 'preview' | 'full' | 'stems' | 'lyrics';
  songId?: string;
}

export class S3Service {
  /**
   * Generate a unique S3 key for an asset
   */
  static generateS3Key(songId: string, assetType: string, originalName: string): string {
    const timestamp = Date.now();
    const cleanName = originalName.replace(/[^a-zA-Z0-9.]/g, '_');
    return `songs/${songId}/${assetType}/${timestamp}_${cleanName}`;
  }

  /**
   * Upload file to S3 with proper metadata
   */
  static async uploadFile(
    file: Buffer,
    s3Key: string,
    metadata: AssetMetadata
  ): Promise<UploadResult> {
    try {
      const params = {
        Bucket: s3Config.bucketName,
        Key: s3Key,
        Body: file,
        ContentType: metadata.mimeType,
        Metadata: {
          'original-name': metadata.originalName,
          'asset-type': metadata.assetType,
          'uploaded-by': metadata.uploadedBy || 'system',
          'song-id': metadata.songId || '',
        },
        ServerSideEncryption: 'AES256',
      };

      const result = await s3.upload(params).promise();

      return {
        s3Key: result.Key,
        bucket: result.Bucket,
        region: s3Config.region,
        etag: result.ETag,
      };
    } catch (error) {
      console.error('S3 upload error:', error);
      throw new Error(`Failed to upload file to S3: ${error.message}`);
    }
  }

  /**
   * Generate pre-signed URL for secure access
   */
  static generatePresignedUrl(
    s3Key: string,
    expiresIn: number = 300, // 5 minutes default
    contentType?: string
  ): string {
    try {
      const params = {
        Bucket: s3Config.bucketName,
        Key: s3Key,
        Expires: new Date(Date.now() + expiresIn * 1000),
      };

      if (contentType) {
        (params as any).ResponseContentType = contentType;
      }

      return s3.getSignedUrl('getObject', params);
    } catch (error) {
      console.error('Error generating presigned URL:', error);
      throw new Error(`Failed to generate presigned URL: ${error.message}`);
    }
  }

  /**
   * Check if file exists in S3
   */
  static async fileExists(s3Key: string): Promise<boolean> {
    try {
      await s3.headObject({
        Bucket: s3Config.bucketName,
        Key: s3Key,
      }).promise();
      return true;
    } catch (error) {
      return false;
    }
  }

  /**
   * Delete file from S3
   */
  static async deleteFile(s3Key: string): Promise<void> {
    try {
      await s3.deleteObject({
        Bucket: s3Config.bucketName,
        Key: s3Key,
      }).promise();
    } catch (error) {
      console.error('Error deleting file from S3:', error);
      throw new Error(`Failed to delete file from S3: ${error.message}`);
    }
  }

  /**
   * Get file metadata from S3
   */
  static async getFileMetadata(s3Key: string) {
    try {
      const result = await s3.headObject({
        Bucket: s3Config.bucketName,
        Key: s3Key,
      }).promise();

      return {
        size: result.ContentLength,
        lastModified: result.LastModified,
        etag: result.ETag,
        contentType: result.ContentType,
        metadata: result.Metadata,
      };
    } catch (error) {
      console.error('Error getting file metadata:', error);
      throw new Error(`Failed to get file metadata: ${error.message}`);
    }
  }

  /**
   * Validate file type for specific asset types
   */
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

  /**
   * Get file size limits for different asset types
   */
  static getMaxFileSize(assetType: string): number {
    const limits = {
      preview: 10 * 1024 * 1024, // 10MB for preview
      full: 100 * 1024 * 1024, // 100MB for full audio
      stems: 500 * 1024 * 1024, // 500MB for stems ZIP
      lyrics: 5 * 1024 * 1024,   // 5MB for lyrics
    };

    return limits[assetType as keyof typeof limits] || 50 * 1024 * 1024; // 50MB default
  }

  /**
   * Create folder structure in S3 (implicit - first upload creates folder)
   */
  static async ensureFolderStructure(songId: string): Promise<void> {
    // S3 automatically creates folders when files are uploaded
    // No explicit action needed, but we can validate permissions
    try {
      const testKey = `songs/${songId}/.keep`;
      await s3.putObject({
        Bucket: s3Config.bucketName,
        Key: testKey,
        Body: '',
        ContentType: 'text/plain',
      }).promise();

      // Immediately delete the placeholder file
      await s3.deleteObject({
        Bucket: s3Config.bucketName,
        Key: testKey,
      }).promise();
    } catch (error) {
      // If we can't create/delete the placeholder, we might not have permissions
      console.warn('S3 permissions check failed:', error.message);
    }
  }
}

export default S3Service;