# Quickstart Guide: AI Song Marketplace

This guide provides step-by-step instructions for setting up and running the AI Song Marketplace development environment.

## Prerequisites

### Required Software
- **Node.js** 18.0+ with npm
- **PostgreSQL** 14+
- **Redis** 6+ (for session storage and caching)
- **Docker** & Docker Compose (for containerized deployment)
- **Git** for version control

### Required Accounts
- **AWS Account** (S3, CloudFront)
- **Stripe Account** (payment processing)
- **Google Cloud Console** (OAuth credentials)
- **Domain name** (for production deployment)

## Environment Setup

### 1. Clone Repository
```bash
git clone https://github.com/your-org/ai-hit-hub.git
cd ai-hit-hub
```

### 2. Install Dependencies

**Backend:**
```bash
cd backend
npm install
```

**Frontend:**
```bash
cd ../frontend
npm install
```

### 3. Environment Configuration

Create environment files with the following templates:

**Backend (.env):**
```env
# Database
DATABASE_URL="postgresql://username:password@localhost:5432/ai_hithub"
REDIS_URL="redis://localhost:6379"

# Authentication
JWT_SECRET="your-super-secret-jwt-key-min-32-chars"
NEXTAUTH_SECRET="your-nextauth-secret-key"
NEXTAUTH_URL="http://localhost:3000"

# Payment Processing
STRIPE_PUBLISHABLE_KEY="pk_test_..."
STRIPE_SECRET_KEY="sk_test_..."
STRIPE_WEBHOOK_SECRET="whsec_..."

# AWS S3
AWS_ACCESS_KEY_ID="your-aws-access-key"
AWS_SECRET_ACCESS_KEY="your-aws-secret-key"
AWS_REGION="us-east-1"
AWS_S3_BUCKET="ai-hithub-audio-dev"

# Google OAuth
GOOGLE_CLIENT_ID="your-google-client-id"
GOOGLE_CLIENT_SECRET="your-google-client-secret"

# Email (Optional)
SMTP_HOST="smtp.gmail.com"
SMTP_PORT=587
SMTP_USER="your-email@gmail.com"
SMTP_PASS="your-app-password"

# Application
NODE_ENV="development"
PORT=3001
CORS_ORIGIN="http://localhost:3000"
```

**Frontend (.env.local):**
```env
NEXT_PUBLIC_API_URL="http://localhost:3001"
NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY="pk_test_..."
NEXT_PUBLIC_APP_URL="http://localhost:3000"
```

### 4. Database Setup

**Create Database:**
```sql
CREATE DATABASE ai_hithub;
CREATE USER aihithub_user WITH PASSWORD 'secure_password';
GRANT ALL PRIVILEGES ON DATABASE ai_hithub TO aihithub_user;
```

**Run Migrations:**
```bash
cd backend
npm run db:migrate
npm run db:seed  # Optional: seed with sample data
```

### 5. AWS S3 Setup

**Create S3 Buckets:**
```bash
# Development bucket
aws s3 mb s3://ai-hithub-audio-dev

# Production bucket (when ready)
aws s3 mb s3://ai-hithub-audio-prod
```

**Configure Bucket Policy:**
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
    }
  ]
}
```

### 6. Stripe Setup

**Create Products and Prices:**
1. Log into Stripe Dashboard
2. Create products for different song categories
3. Note the price IDs for configuration

**Configure Webhooks:**
1. In Stripe Dashboard → Webhooks → Add endpoint
2. URL: `https://your-domain.com/api/webhooks/stripe`
3. Select events: `checkout.session.completed`, `payment_intent.succeeded`, `payment_intent.payment_failed`

## Development Workflow

### 1. Start Development Servers

**Start Redis:**
```bash
redis-server
```

**Start Backend:**
```bash
cd backend
npm run dev
```
Backend will run on `http://localhost:3001`

**Start Frontend:**
```bash
cd frontend
npm run dev
```
Frontend will run on `http://localhost:3000`

### 2. Database Management

**Create New Migration:**
```bash
cd backend
npm run db:migration:generate --name add_new_table
```

**Run Migrations:**
```bash
npm run db:migrate
```

**Reset Database:**
```bash
npm run db:reset
```

**View Database:**
```bash
npm run db:studio  # Opens Prisma Studio
```

### 3. Testing

**Run Backend Tests:**
```bash
cd backend
npm run test              # Unit tests
npm run test:integration  # Integration tests
npm run test:e2e         # End-to-end tests
npm run test:coverage    # Test coverage report
```

**Run Frontend Tests:**
```bash
cd frontend
npm run test              # Unit tests
npm run test:e2e         # Playwright E2E tests
npm run test:coverage    # Coverage report
```

## Key Development Commands

### Backend Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run test         # Run tests
npm run lint         # Run ESLint
npm run lint:fix     # Fix linting issues
npm run db:migrate   # Run database migrations
npm run db:seed      # Seed database with sample data
npm run db:studio    # Open Prisma Studio
```

### Frontend Commands
```bash
npm run dev          # Start development server
npm run build        # Build for production
npm run start        # Start production server
npm run test         # Run tests
npm run lint         # Run ESLint
npm run type-check   # TypeScript type checking
npm run analyze      # Bundle analyzer
```

## Project Structure

```
ai-hit-hub/
├── backend/                 # Node.js/Express API
│   ├── src/
│   │   ├── controllers/     # Route handlers
│   │   ├── services/        # Business logic
│   │   ├── models/          # Data models
│   │   ├── middleware/      # Express middleware
│   │   ├── routes/          # API routes
│   │   ├── utils/           # Utility functions
│   │   └── config/          # Configuration
│   ├── prisma/
│   │   ├── schema.prisma    # Database schema
│   │   └── migrations/      # Database migrations
│   ├── tests/               # Test files
│   └── uploads/             # Temporary upload directory
├── frontend/                # Next.js application
│   ├── src/
│   │   ├── app/             # App router pages
│   │   ├── components/      # React components
│   │   ├── hooks/           # Custom hooks
│   │   ├── lib/             # Utility functions
│   │   ├── store/           # State management
│   │   └── styles/          # CSS/Tailwind
│   ├── public/              # Static assets
│   └── tests/               # Test files
├── docs/                    # Documentation
├── docker-compose.yml       # Development containers
├── Dockerfile               # Production container
└── README.md               # Project documentation
```

## Common Development Tasks

### 1. Adding New API Endpoint

**1. Create Service:**
```typescript
// backend/src/services/songService.ts
export class SongService {
  async createSong(data: CreateSongDto): Promise<Song> {
    // Implementation
  }
}
```

**2. Create Controller:**
```typescript
// backend/src/controllers/songController.ts
export class SongController {
  async create(req: Request, res: Response) {
    const song = await songService.createSong(req.body);
    res.status(201).json(song);
  }
}
```

**3. Add Route:**
```typescript
// backend/src/routes/songs.ts
router.post('/', authenticateToken, songController.create);
```

**4. Add Tests:**
```typescript
// backend/tests/integration/songs.test.ts
describe('POST /songs', () => {
  it('should create a new song', async () => {
    // Test implementation
  });
});
```

### 2. Adding New Frontend Page

**1. Create Page Component:**
```typescript
// frontend/src/app/songs/page.tsx
export default function SongsPage() {
  return <div>Songs Page</div>;
}
```

**2. Add Components:**
```typescript
// frontend/src/components/SongCard.tsx
interface SongCardProps {
  song: Song;
}

export function SongCard({ song }: SongCardProps) {
  return (
    <div className="song-card">
      {/* Song content */}
    </div>
  );
}
```

**3. Add API Integration:**
```typescript
// frontend/src/lib/api/songs.ts
export async function getSongs(): Promise<Song[]> {
  const response = await fetch('/api/songs');
  return response.json();
}
```

### 3. Database Schema Changes

**1. Update Prisma Schema:**
```prisma
// backend/prisma/schema.prisma
model NewEntity {
  id        String   @id @default(uuid())
  name      String
  createdAt DateTime @default(now())
  updatedAt DateTime @updatedAt
}
```

**2. Generate Migration:**
```bash
npm run db:migration:generate --name add_new_entity
```

**3. Run Migration:**
```bash
npm run db:migrate
```

**4. Update Types:**
```typescript
// Types will be generated automatically by Prisma
```

## Debugging Tips

### 1. Backend Debugging
```bash
# Enable debug logs
DEBUG=* npm run dev

# Database queries
DEBUG=prisma:query npm run dev
```

### 2. Frontend Debugging
- Use React DevTools for component inspection
- Use Redux DevTools for state management
- Check Network tab for API calls
- Use console.log for debugging (remove in production)

### 3. Database Debugging
```bash
# View database contents
npm run db:studio

# Check connection
npm run db:migrate:status
```

## Deployment

### 1. Docker Development
```bash
# Start all services
docker-compose up -d

# View logs
docker-compose logs -f

# Stop services
docker-compose down
```

### 2. Production Build
```bash
# Backend
cd backend
npm run build

# Frontend
cd frontend
npm run build
```

### 3. Environment-Specific Configuration
- Use separate `.env.production` files
- Configure production database
- Set up production AWS S3 buckets
- Configure production Stripe keys
- Set up SSL certificates

## Troubleshooting

### Common Issues

**1. Database Connection Errors**
```bash
# Check PostgreSQL is running
pg_isready -h localhost -p 5432

# Check connection string
psql "postgresql://username:password@localhost:5432/ai_hithub"
```

**2. Port Conflicts**
```bash
# Check what's using port 3001
lsof -i :3001

# Kill process
kill -9 <PID>
```

**3. Permission Issues (S3)**
- Check AWS credentials
- Verify bucket permissions
- Ensure IAM policies are correct

**4. Stripe Webhook Issues**
- Verify webhook URL is accessible
- Check webhook signing secret
- Test webhook endpoints with Stripe CLI

### Getting Help

1. **Check logs**: Always check application logs first
2. **Documentation**: Refer to API docs in `/contracts/api.yaml`
3. **Database schema**: Check `data-model.md` for entity relationships
4. **Constitution**: Refer to `.specify/memory/constitution.md` for architectural guidelines

## Next Steps

1. **Review the data model** in `data-model.md`
2. **Examine API contracts** in `contracts/api.yaml`
3. **Run the test suite** to verify setup
4. **Explore the codebase** to understand the architecture
5. **Start with User Story 1** (Browse and Preview) for initial development

This quickstart guide should get you up and running with the AI Song Marketplace development environment. For more detailed information, refer to the individual documentation files in the project.