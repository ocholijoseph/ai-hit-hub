-- Extended Database Schema for Digital Music Asset Delivery System

-- Users Table (Enhanced)
CREATE TABLE users (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    email VARCHAR(255) UNIQUE NOT NULL,
    password_hash VARCHAR(255) NOT NULL,
    name VARCHAR(255) NOT NULL,
    role VARCHAR(50) DEFAULT 'user' CHECK (role IN ('user', 'admin')),
    avatar_url VARCHAR(500),
    email_verified BOOLEAN DEFAULT false,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Profile information
    bio TEXT,
    website VARCHAR(500),
    social_links JSONB
);

-- Enhanced Songs Table with S3 Asset Management
CREATE TABLE songs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    artist VARCHAR(255) NOT NULL,
    album VARCHAR(255),
    genre VARCHAR(100),
    release_year INTEGER,
    duration INTEGER, -- in seconds

    -- S3 Asset Keys (never store actual files, only keys)
    preview_s3_key VARCHAR(500), -- 30-second preview audio
    full_s3_key VARCHAR(500),    -- Full quality audio
    stems_s3_key VARCHAR(500),    -- ZIP file with stems
    lyrics_s3_key VARCHAR(500),   -- Text or PDF lyrics

    -- Asset Metadata
    preview_format VARCHAR(10) DEFAULT 'mp3',
    full_format VARCHAR(10),
    stems_format VARCHAR(10) DEFAULT 'zip',
    lyrics_format VARCHAR(10) DEFAULT 'txt',

    -- Commercial Information
    price DECIMAL(10,2) NOT NULL DEFAULT 9.99,
    currency VARCHAR(3) DEFAULT 'USD',

    -- Status & Availability
    status VARCHAR(20) DEFAULT 'available' CHECK (status IN ('available', 'sold', 'draft', 'removed')),
    is_exclusive BOOLEAN DEFAULT false,

    -- SEO & Display
    description TEXT,
    tags TEXT[],
    cover_image_url VARCHAR(500),

    -- Analytics
    preview_count INTEGER DEFAULT 0,
    purchase_count INTEGER DEFAULT 0,
    view_count INTEGER DEFAULT 0,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    published_at TIMESTAMP WITH TIME ZONE,

    -- Constraints
    CONSTRAINT songs_title_artist_unique UNIQUE (title, artist)
);

-- Purchases Table (Transaction Records)
CREATE TABLE purchases (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    song_id UUID NOT NULL REFERENCES songs(id) ON DELETE CASCADE,

    -- Payment Information
    amount DECIMAL(10,2) NOT NULL,
    currency VARCHAR(3) DEFAULT 'USD',
    payment_method VARCHAR(50),
    payment_provider VARCHAR(50), -- stripe, paypal, etc.
    transaction_id VARCHAR(255), -- Provider transaction ID

    -- Status
    status VARCHAR(20) DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'refunded')),
    failure_reason TEXT,

    -- Access Management
    access_granted_at TIMESTAMP WITH TIME ZONE,
    access_expires_at TIMESTAMP WITH TIME ZONE, -- For download URLs

    -- Metadata
    ip_address INET,
    user_agent TEXT,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),

    -- Constraints
    CONSTRAINT purchases_user_song_unique UNIQUE (user_id, song_id)
);

-- Download Access Logs (For Security & Analytics)
CREATE TABLE download_logs (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID REFERENCES users(id) ON DELETE CASCADE,
    song_id UUID REFERENCES songs(id) ON DELETE CASCADE,
    purchase_id UUID REFERENCES purchases(id) ON DELETE CASCADE,

    -- Asset Information
    asset_type VARCHAR(20) NOT NULL CHECK (asset_type IN ('preview', 'full', 'stems', 'lyrics')),
    s3_key VARCHAR(500) NOT NULL,

    -- Security
    signed_url_expires_at TIMESTAMP WITH TIME ZONE,
    ip_address INET,
    user_agent TEXT,

    -- Timestamp
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Webhook Events Table (For Payment Provider Integration)
CREATE TABLE webhook_events (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    provider VARCHAR(50) NOT NULL,
    event_type VARCHAR(100) NOT NULL,
    event_id VARCHAR(255) NOT NULL, -- Provider event ID

    -- Payload
    payload JSONB NOT NULL,

    -- Processing Status
    processed BOOLEAN DEFAULT false,
    processing_attempts INTEGER DEFAULT 0,
    error_message TEXT,

    -- Timestamps
    received_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    processed_at TIMESTAMP WITH TIME ZONE,

    -- Constraints
    CONSTRAINT webhook_events_unique UNIQUE (provider, event_id)
);

-- S3 Upload Tracking (For Debugging & Analytics)
CREATE TABLE s3_uploads (
    id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    song_id UUID REFERENCES songs(id) ON DELETE CASCADE,
    asset_type VARCHAR(20) NOT NULL CHECK (asset_type IN ('preview', 'full', 'stems', 'lyrics')),

    -- File Information
    original_filename VARCHAR(255) NOT NULL,
    file_size BIGINT NOT NULL,
    file_type VARCHAR(100) NOT NULL,
    mime_type VARCHAR(100) NOT NULL,

    -- S3 Information
    s3_key VARCHAR(500) NOT NULL,
    s3_bucket VARCHAR(100) NOT NULL,
    s3_region VARCHAR(50) NOT NULL,
    s3_version_id VARCHAR(255),

    -- Upload Details
    uploaded_by UUID REFERENCES users(id) ON DELETE SET NULL,
    upload_ip INET,

    -- Timestamps
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Indexes for Performance
CREATE INDEX idx_songs_status ON songs(status);
CREATE INDEX idx_songs_genre ON songs(genre);
CREATE INDEX idx_songs_artist ON songs(artist);
CREATE INDEX idx_songs_created_at ON songs(created_at);
CREATE INDEX idx_songs_price ON songs(price);

CREATE INDEX idx_purchases_user_id ON purchases(user_id);
CREATE INDEX idx_purchases_song_id ON purchases(song_id);
CREATE INDEX idx_purchases_status ON purchases(status);
CREATE INDEX idx_purchases_created_at ON purchases(created_at);

CREATE INDEX idx_download_logs_user_id ON download_logs(user_id);
CREATE INDEX idx_download_logs_song_id ON download_logs(song_id);
CREATE INDEX idx_download_logs_created_at ON download_logs(created_at);

CREATE INDEX idx_webhook_events_processed ON webhook_events(processed);
CREATE INDEX idx_webhook_events_provider ON webhook_events(provider);

-- Triggers for Updated Timestamps
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_songs_updated_at BEFORE UPDATE ON songs
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

CREATE TRIGGER update_purchases_updated_at BEFORE UPDATE ON purchases
    FOR EACH ROW EXECUTE FUNCTION update_updated_at_column();

-- Views for Common Queries
CREATE VIEW available_songs AS
SELECT
    id, title, artist, album, genre, release_year, duration,
    price, currency, description, tags, cover_image_url,
    preview_count, purchase_count, view_count,
    created_at, published_at
FROM songs
WHERE status = 'available'
  AND published_at IS NOT NULL
  AND published_at <= NOW();

CREATE VIEW user_purchases AS
SELECT
    p.id, p.amount, p.currency, p.status, p.access_granted_at,
    s.id as song_id, s.title, s.artist, s.album, s.genre,
    s.preview_s3_key, s.full_s3_key, s.stems_s3_key, s.lyrics_s3_key,
    s.cover_image_url, s.price,
    p.created_at as purchase_date
FROM purchases p
JOIN songs s ON p.song_id = s.id
WHERE p.status = 'completed'
ORDER BY p.created_at DESC;