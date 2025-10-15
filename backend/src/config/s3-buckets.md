# S3 Bucket Configuration

## Development Bucket
- **Name**: ai-hithub-audio-dev
- **Region**: us-east-1 (default)
- **Purpose**: Development and testing

## Production Bucket (when ready)
- **Name**: ai-hithub-audio-prod
- **Region**: us-east-1 (recommended)
- **Purpose**: Production deployment

## Bucket Policy (Development)

```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Sid": "PublicReadPreviews",
      "Effect": "Allow",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": "arn:aws:s3:::ai-hithub-audio-dev/previews/*"
    },
    {
      "Sid": "PrivateFullAccess",
      "Effect": "Deny",
      "Principal": "*",
      "Action": "s3:GetObject",
      "Resource": [
        "arn:aws:s3:::ai-hithub-audio-dev/full/*",
        "arn:aws:s3:::ai-hithub-audio-dev/stems/*",
        "arn:aws:s3:::ai-hithub-audio-dev/lyrics/*"
      ]
    }
  ]
}
```

## CORS Configuration

```xml
<CORSConfiguration>
  <CORSRules>
    <CORSRule>
      <AllowedOrigin>http://localhost:3000</AllowedOrigin>
      <AllowedOrigin>https://yourdomain.com</AllowedOrigin>
      <AllowedMethod>GET</AllowedMethod>
      <AllowedMethod>HEAD</AllowedMethod>
      <MaxAgeSeconds>3000</MaxAgeSeconds>
      <AllowedHeader>*</AllowedHeader>
    </CORSRule>
  </CORSRules>
</CORSConfiguration>
```

## Directory Structure

```
ai-hithub-audio-dev/
├── previews/
│   ├── song-123-preview.mp3
│   └── song-456-preview.mp3
├── full/
│   ├── song-123-full.mp3
│   └── song-456-full.wav
├── stems/
│   ├── song-123-stems.zip
│   └── song-456-stems.zip
└── lyrics/
    ├── song-123-lyrics.txt
    └── song-456-lyrics.pdf
```