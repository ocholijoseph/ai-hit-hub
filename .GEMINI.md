Prompt: “AI Song Marketplace Full Stack App”

SYSTEM / DEV INSTRUCTION:
You are an expert full-stack developer. Build a production-ready web application called “AI HitHub”, an online marketplace for enterprise-grade AI-generated songs. The goal is to allow visitors to preview songs, and purchase exclusive access to download full songs, stems, and lyrics. Use modern frameworks, best security practices, and scalable architecture.

🏗️ 1. Tech Stack Requirements

Frontend: React (Next.js preferred) with TailwindCSS

Backend: Node.js (Express or NestJS)

Database: PostgreSQL (via Prisma ORM)

Auth: JWT-based authentication + OAuth (Google & Email)

Payments: Stripe integration

File Storage: AWS S3 (for audio, stems, and lyrics files)

Deployment: Docker + Nginx + CI/CD-ready configuration

Optional AI Integration: Placeholder for AI song generator API (to be implemented later)

🎵 2. Core Features
Public Pages (Unauthenticated)

Home page showcasing available songs (each with genre, title, artist name, price, and 30-second audio preview).

Preview player that streams only 30 seconds of the song.

"Buy Now" button triggers payment modal.

Search and filter songs by genre, price, or popularity.

About and Contact pages.

Auth & User System

Sign up / Log in (Email/Password + Google OAuth)

Password reset flow.

JWT-based session management.

Role-based access: Admin, User, Visitor.

User Dashboard

Purchased songs page:

Download full song (.mp3 or .wav)

Download stems (.zip)

Download lyrics (.txt or .pdf)

Payment history

Profile settings (name, email, password)

Admin Dashboard

Upload new AI songs (title, genre, preview file, full song file, stems, lyrics, price)

Manage songs (edit, delete)

Manage users and sales records

Dashboard analytics (total revenue, top songs, top users)

💳 3. Payment Processing Logic

Use Stripe Checkout for handling secure payments.

When a user completes payment:

Update database to mark the song as “purchased” by that user.

Remove the song from the “public songs” list (if exclusive).

Grant full access to the user (song, stems, lyrics).

Send confirmation email with download links.

🎧 4. Song Access Control

Unauthenticated visitors: only see songs available and can play 30-second preview.

Authenticated (but unpaid): same preview experience.

Paid users: full access in their dashboard; files downloadable from S3.

Purchased songs no longer visible on public homepage.

🧱 5. Database Schema (Example using Prisma)
model User {
  id        String   @id @default(uuid())
  name      String
  email     String   @unique
  password  String
  role      Role     @default(USER)
  purchases Purchase[]
  createdAt DateTime @default(now())
}

model Song {
  id          String   @id @default(uuid())
  title       String
  genre       String
  price       Float
  previewUrl  String
  fullUrl     String
  stemsUrl    String
  lyricsUrl   String
  isAvailable Boolean  @default(true)
  createdAt   DateTime @default(now())
  purchases   Purchase[]
}

model Purchase {
  id        String   @id @default(uuid())
  userId    String
  songId    String
  createdAt DateTime @default(now())
  user      User     @relation(fields: [userId], references: [id])
  song      Song     @relation(fields: [songId], references: [id])
}

enum Role {
  ADMIN
  USER
}

⚙️ 6. API Endpoints
Auth

POST /auth/register

POST /auth/login

POST /auth/google

POST /auth/forgot-password

POST /auth/reset-password

Songs

GET /songs → list all available songs (only previews)

GET /songs/:id → song details

POST /songs (admin only)

PATCH /songs/:id (admin only)

DELETE /songs/:id (admin only)

Purchases

POST /purchase/:songId → start Stripe payment

POST /webhook/stripe → handle Stripe confirmation

GET /user/purchases → get purchased songs

🧰 7. Security & Middleware

Rate limiting (express-rate-limit)

Helmet for security headers

CSRF protection

Validation with Zod or Joi

HTTPS redirect (via Nginx or Next.js config)

🪄 8. UI/UX

Clean, dark-modern theme (Spotify/Audiomack inspired)

Responsive player and layout

Skeleton loaders for fetching songs

Toast notifications for actions (success/failure)

Admin panel built with Shadcn UI or Ant Design

🚀 9. Deployment

Dockerfile and docker-compose.yml

Nginx reverse proxy config (with SSL)

Environment variables managed via .env:

DATABASE_URL

STRIPE_SECRET_KEY

AWS_ACCESS_KEY_ID, AWS_SECRET_ACCESS_KEY, S3_BUCKET

JWT_SECRET

NODE_ENV

Deployable on services like Render, Vercel (frontend), or AWS ECS (backend)

🧪 10. Bonus (Optional Enhancements)

Implement AI recommendation system (“You might also like…”)

Allow admins to mark songs as “Exclusive” or “License Available”

Add user ratings/reviews

Support for royalty tracking (future)

Integration with AI generator (e.g., Suno or custom API)

✅ Final Output Expectation

Generate a complete full-stack project structure with:

Frontend and backend code

Database migrations

REST or GraphQL API

Fully functional authentication

Stripe payment integration

Admin and user dashboards

Proper environment setup for deployment (Docker)
