# Data Model: AI Song Marketplace

This document defines the data entities, relationships, and validation rules for the AI Song Marketplace system.

## Core Entities

### User

Represents platform users with authentication, profile information, and purchase history.

```typescript
interface User {
  id: string                    // UUID primary key
  email: string                 // Unique email address
  name: string                  // Display name
  password?: string             // Hashed password (null for OAuth users)
  role: UserRole                // User role (ADMIN, USER)
  avatar?: string               // Profile image URL
  emailVerified: boolean        // Email verification status
  oauthProvider?: OAuthProvider // OAuth provider (google, etc.)
  oauthId?: string              // OAuth provider ID
  createdAt: DateTime           // Account creation timestamp
  updatedAt: DateTime           // Last update timestamp
}

enum UserRole {
  ADMIN = 'ADMIN'
  USER = 'USER'
}

enum OAuthProvider {
  GOOGLE = 'google'
}
```

### Song

AI-generated content with metadata, pricing, and availability status.

```typescript
interface Song {
  id: string                    // UUID primary key
  title: string                 // Song title
  artist: string                // Artist name (AI-generated or human)
  genre: string                 // Music genre
  description?: string          // Song description
  price: number                 // Price in USD (decimal)
  isHitlist: boolean            // Whether song is in Hitlist auction category
  isAvailable: boolean          // Whether song is available for purchase
  purchasedBy?: string          // ID of user who purchased (null if available)
  purchasedAt?: DateTime        // Purchase timestamp
  duration: number              // Song duration in seconds
  bitrate: number               // Audio bitrate (bps)
  coverImageUrl?: string        // Cover art URL
  tags: string[]                // Searchable tags
  uploadedBy: string            // Admin user ID who uploaded
  createdAt: DateTime           // Upload timestamp
  updatedAt: DateTime           // Last update timestamp

  // File storage references
  previewUrl: string            // S3 key for 30-second preview
  fullUrl: string               // S3 key for full audio file
  stemsUrl?: string             // S3 key for stems archive
  lyricsUrl?: string            // S3 key for lyrics file

  // File format availability
  availableFormats: AudioFormat[] // Supported audio formats
}

enum AudioFormat {
  MP3 = 'mp3'
  WAV = 'wav'
  FLAC = 'flac'
  AAC = 'aac'
}
```

### Purchase

Records transaction details linking users to purchased songs.

```typescript
interface Purchase {
  id: string                    // UUID primary key
  userId: string                // Foreign key to User
  songId: string                // Foreign key to Song
  stripePaymentIntentId: string // Stripe payment intent ID
  stripeCheckoutSessionId: string // Stripe checkout session ID
  amount: number                // Purchase amount in USD
  currency: string              // Currency code (USD)
  status: PurchaseStatus        // Purchase status
  downloadAccessExpires: DateTime // Download link expiration
  createdAt: DateTime           // Purchase timestamp
  updatedAt: DateTime           // Last update timestamp

  // Relationships
  user: User                    // Purchasing user
  song: Song                    // Purchased song
}

enum PurchaseStatus {
  PENDING = 'pending'           // Payment initiated
  COMPLETED = 'completed'       // Payment successful
  FAILED = 'failed'            // Payment failed
  REFUNDED = 'refunded'         // Payment refunded
}
```

### SongReservation

Temporary reservations to prevent race conditions during checkout.

```typescript
interface SongReservation {
  id: string                    // UUID primary key
  songId: string                // Foreign key to Song
  userId: string                // Foreign key to User
  expiresAt: DateTime           // Reservation expiration
  createdAt: DateTime           // Creation timestamp

  // Relationships
  song: Song                    // Reserved song
  user: User                    // Reserving user
}
```

### Bid

Auction bids for Hitlist category songs.

```typescript
interface Bid {
  id: string                    // UUID primary key
  songId: string                // Foreign key to Song
  userId: string                // Foreign key to User
  amount: number                // Bid amount in USD
  status: BidStatus             // Bid status
  expiresAt: DateTime           // Bid expiration (24 hours)
  createdAt: DateTime           // Bid timestamp
  updatedAt: DateTime           // Last update timestamp

  // Relationships
  song: Song                    // Auction song
  user: User                    // Bidding user
}

enum BidStatus {
  ACTIVE = 'active'             // Currently active bid
  ACCEPTED = 'accepted'         // Winning bid accepted
  EXPIRED = 'expired'           // Bid expired
  OUTBID = 'outbid'             // User was outbid
}
```

### AudioFile

Represents different versions and formats of audio content.

```typescript
interface AudioFile {
  id: string                    // UUID primary key
  songId: string                // Foreign key to Song
  format: AudioFormat           // Audio format
  type: AudioType               // Audio type (preview, full, stem)
  s3Key: string                 // S3 storage key
  fileSize: number              // File size in bytes
  duration: number              // Duration in seconds
  bitrate: number               // Audio bitrate
  sampleRate: number            // Sample rate in Hz
  channels: number              // Number of audio channels
  createdAt: DateTime           // Creation timestamp

  // Relationships
  song: Song                    // Associated song
}

enum AudioType {
  PREVIEW = 'preview'           // 30-second preview
  FULL = 'full'                 // Full audio file
  STEM = 'stem'                 // Individual stem track
}
```

### DownloadLog

Tracks content download attempts for security and analytics.

```typescript
interface DownloadLog {
  id: string                    // UUID primary key
  userId: string                // Foreign key to User
  songId: string                // Foreign key to Song
  fileType: DownloadFileType    // Type of file downloaded
  ipAddress: string             // Request IP address
  userAgent: string             // Browser user agent
  success: boolean              // Download success status
  createdAt: DateTime           // Download timestamp

  // Relationships
  user: User                    // Downloading user
  song: Song                    // Downloaded song
}

enum DownloadFileType {
  FULL_AUDIO = 'full_audio'     // Full audio file
  STEMS = 'stems'               // Stems archive
  LYRICS = 'lyrics'             // Lyrics file
}
```

## Relationships

### Primary Relationships

1. **User → Purchases** (One-to-Many)
   - One user can have many purchases
   - Each purchase belongs to exactly one user

2. **User → SongReservations** (One-to-Many)
   - One user can have multiple active reservations
   - Each reservation belongs to exactly one user

3. **User → Bids** (One-to-Many)
   - One user can place multiple bids
   - Each bid belongs to exactly one user

4. **Song → Purchases** (One-to-One, exclusive)
   - Each song can be purchased by exactly one user
   - Once purchased, song is no longer available

5. **Song → SongReservations** (One-to-Many)
   - One song can have multiple reservation attempts
   - Only one active reservation per song at a time

6. **Song → Bids** (One-to-Many)
   - One song can receive multiple bids
   - Only for Hitlist category songs

7. **Song → AudioFiles** (One-to-Many)
   - One song has multiple audio files (different formats/types)
   - Each audio file belongs to exactly one song

8. **Song → DownloadLogs** (One-to-Many)
   - One song can have many download attempts
   - Each download log belongs to exactly one song

### Referential Integrity Constraints

```sql
-- Song can only be purchased by one user
ALTER TABLE Song ADD CONSTRAINT unique_purchase
  UNIQUE (purchasedBy) WHERE purchasedBy IS NOT NULL;

-- Only one active reservation per song
CREATE UNIQUE INDEX active_reservation ON SongReservation(songId)
  WHERE expiresAt > NOW();

-- Bid amounts must be higher than previous bids
CREATE CONSTRAINT check_bid_amount
  CHECK (amount > (SELECT COALESCE(MAX(amount), 0) FROM Bid
                   WHERE songId = NEW.songId AND status = 'active'));
```

## Validation Rules

### User Validation

```typescript
const userSchema = z.object({
  email: z.string().email('Invalid email address'),
  name: z.string().min(2, 'Name must be at least 2 characters').max(100),
  password: z.string().min(8, 'Password must be at least 8 characters')
    .regex(/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)/, 'Password must contain uppercase, lowercase, and number')
    .optional(),
  role: z.enum(['ADMIN', 'USER']).default('USER')
});
```

### Song Validation

```typescript
const songSchema = z.object({
  title: z.string().min(1, 'Title is required').max(200),
  artist: z.string().min(1, 'Artist is required').max(100),
  genre: z.string().min(1, 'Genre is required').max(50),
  description: z.string().max(1000).optional(),
  price: z.number().min(0.99, 'Minimum price is $0.99').max(999.99, 'Maximum price is $999.99'),
  duration: z.number().min(1, 'Duration must be positive'),
  bitrate: z.number().min(128000, 'Minimum bitrate is 128kbps'),
  tags: z.array(z.string().max(50)).max(10, 'Maximum 10 tags'),
  availableFormats: z.array(z.enum(['mp3', 'wav', 'flac', 'aac'])).min(1, 'At least one format required')
});
```

### Purchase Validation

```typescript
const purchaseSchema = z.object({
  amount: z.number().positive('Amount must be positive'),
  currency: z.string().length(3, 'Invalid currency code').default('USD'),
  stripePaymentIntentId: z.string().min(1, 'Payment intent ID required'),
  stripeCheckoutSessionId: z.string().min(1, 'Checkout session ID required')
});
```

### Bid Validation

```typescript
const bidSchema = z.object({
  amount: z.number().min(0.01, 'Minimum bid is $0.01'),
  songId: z.string().uuid('Invalid song ID'),
  userId: z.string().uuid('Invalid user ID')
});
```

## Database Indexes

### Performance Indexes

```sql
-- User lookups
CREATE INDEX idx_user_email ON User(email);
CREATE INDEX idx_user_role ON User(role);

-- Song catalog queries
CREATE INDEX idx_song_available ON Song(isAvailable) WHERE isAvailable = true;
CREATE INDEX idx_song_genre ON Song(genre);
CREATE INDEX idx_song_price ON Song(price);
CREATE INDEX idx_song_hitlist ON Song(isHitlist) WHERE isHitlist = true;
CREATE INDEX idx_song_tags ON Song USING GIN(tags);

-- Purchase queries
CREATE INDEX idx_purchase_user ON Purchase(userId);
CREATE INDEX idx_purchase_song ON Purchase(songId);
CREATE INDEX idx_purchase_status ON Purchase(status);
CREATE INDEX idx_purchase_created ON Purchase(createdAt);

-- Search and filtering
CREATE INDEX idx_song_search ON Song USING GIN(
  to_tsvector('english', title || ' ' || artist || ' ' || genre || ' ' || array_to_string(tags, ' '))
);

-- Reservation management
CREATE INDEX idx_reservation_expires ON SongReservation(expiresAt);
CREATE INDEX idx_reservation_song ON SongReservation(songId);

-- Bid management
CREATE INDEX idx_bid_song ON Bid(songId);
CREATE INDEX idx_bid_user ON Bid(userId);
CREATE INDEX idx_bid_amount ON Bid(amount) DESC;
CREATE INDEX idx_bid_status ON Bid(status);

-- Download tracking
CREATE INDEX idx_download_user ON DownloadLog(userId);
CREATE INDEX idx_download_song ON DownloadLog(songId);
CREATE INDEX idx_download_created ON DownloadLog(createdAt);
```

## Data Migration Strategy

### Initial Schema

```sql
-- Create extensions
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";
CREATE EXTENSION IF NOT EXISTS "pg_trgm";

-- Create enums
CREATE TYPE UserRole AS ENUM ('ADMIN', 'USER');
CREATE TYPE PurchaseStatus AS ENUM ('pending', 'completed', 'failed', 'refunded');
CREATE TYPE BidStatus AS ENUM ('active', 'accepted', 'expired', 'outbid');
CREATE TYPE AudioFormat AS ENUM ('mp3', 'wav', 'flac', 'aac');
CREATE TYPE AudioType AS ENUM ('preview', 'full', 'stem');

-- Create tables in dependency order
-- Users first (no dependencies)
CREATE TABLE User (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  email VARCHAR(255) UNIQUE NOT NULL,
  name VARCHAR(255) NOT NULL,
  password VARCHAR(255),
  role UserRole NOT NULL DEFAULT 'USER',
  avatar TEXT,
  emailVerified BOOLEAN NOT NULL DEFAULT false,
  oauthProvider VARCHAR(50),
  oauthId VARCHAR(255),
  createdAt TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Songs (depends on Users)
CREATE TABLE Song (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  title VARCHAR(255) NOT NULL,
  artist VARCHAR(255) NOT NULL,
  genre VARCHAR(100) NOT NULL,
  description TEXT,
  price DECIMAL(10,2) NOT NULL,
  isHitlist BOOLEAN NOT NULL DEFAULT false,
  isAvailable BOOLEAN NOT NULL DEFAULT true,
  purchasedBy UUID REFERENCES User(id),
  purchasedAt TIMESTAMP,
  duration INTEGER NOT NULL,
  bitrate INTEGER NOT NULL,
  coverImageUrl TEXT,
  tags TEXT[] DEFAULT '{}',
  uploadedBy UUID NOT NULL REFERENCES User(id),
  previewUrl TEXT NOT NULL,
  fullUrl TEXT NOT NULL,
  stemsUrl TEXT,
  lyricsUrl TEXT,
  availableFormats AudioFormat[] NOT NULL,
  createdAt TIMESTAMP NOT NULL DEFAULT NOW(),
  updatedAt TIMESTAMP NOT NULL DEFAULT NOW()
);

-- Additional tables created in dependency order...
```

### Migration Process

1. **Create backup** of existing data
2. **Run migrations** in transaction blocks
3. **Validate data integrity** post-migration
4. **Update application code** for new schema
5. **Rollback plan** documented for each migration

## Security Considerations

### Data Protection

- **Passwords**: Hashed using bcrypt with salt rounds
- **PII**: Limited user data collection, GDPR compliance
- **Payment data**: Handled exclusively by Stripe
- **File access**: Controlled via S3 signed URLs

### Audit Trail

```sql
-- Audit table for sensitive operations
CREATE TABLE AuditLog (
  id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
  userId UUID REFERENCES User(id),
  action VARCHAR(100) NOT NULL,
  entityType VARCHAR(50) NOT NULL,
  entityId UUID NOT NULL,
  oldValues JSONB,
  newValues JSONB,
  ipAddress INET,
  userAgent TEXT,
  createdAt TIMESTAMP NOT NULL DEFAULT NOW()
);
```

### Data Retention

- **User accounts**: Soft delete, retain for 7 years
- **Purchase records**: Permanent retention for legal compliance
- **Download logs**: Retain for 1 year for analytics
- **Audit logs**: Permanent retention for security investigations

This data model provides a solid foundation for the AI Song Marketplace with proper normalization, security, and performance considerations.