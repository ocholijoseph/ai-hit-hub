<!--
Sync Impact Report:
- Version change: 0.1.0 → 1.0.0 (MAJOR - Initial constitution creation)
- Modified principles: None (new constitution)
- Added sections: Core Principles (5 principles), Security Requirements, Performance Standards, Development Workflow
- Removed sections: None (template placeholders)
- Templates requiring updates: ✅ All templates reviewed and aligned
- Follow-up TODOs: None
-->

# AI HitHub Constitution

## Core Principles

### I. Security-First Architecture
Every feature MUST implement security-first design with defense-in-depth principles. Authentication MUST be role-based (Admin/User) using JWT with secure session management. All API endpoints MUST be protected with appropriate authorization checks. Payment processing MUST use Stripe Checkout with webhooks for verification. File access MUST be gated through purchase validation with S3 signed URLs. Input validation MUST use Zod schemas for all user inputs.

### II. Exclusive Content Access Control
Songs MUST transition from public availability to exclusive ownership upon purchase. Unauthenticated users MAY ONLY access 30-second previews and public metadata. Paid users MUST receive full access to purchased content (full audio, stems, lyrics) through their dashboard. Content access MUST be validated against purchase records before serving files. Purchased songs MUST be removed from public listings to maintain exclusivity.

### III. Modular Service Architecture
Frontend (Next.js) and backend (Node.js/Express) MUST be separate deployable units. Database access MUST use Prisma ORM with PostgreSQL for type-safe queries. File storage MUST use AWS S3 with proper bucket policies. Each service layer (auth, payments, content, users) MUST be independently testable and maintainable. API contracts MUST be versioned and documented.

### IV. Production-Ready Operations
Application MUST be containerized with Docker and include Nginx reverse proxy configuration. All configurations MUST use environment variables with proper .env management. Error handling MUST be comprehensive with structured logging. Monitoring endpoints MUST be exposed for health checks. Database migrations MUST be reversible and tested. CI/CD pipeline configurations MUST be included.

### V. Progressive Enhancement
Core marketplace functionality (browse, preview, purchase) MUST work without JavaScript for baseline accessibility. Enhanced features (audio player, filters, dashboard) MUST progressively improve the experience. Admin panel MUST provide complete content and user management capabilities. Mobile responsiveness MUST be maintained across all viewports. Performance MUST meet <2s initial load and <30s audio preview start times.

## Security Requirements

### Authentication & Authorization
JWT tokens MUST expire within 24 hours with refresh token rotation. Password storage MUST use bcrypt with minimum 12 rounds. Google OAuth MUST be implemented with proper state validation. Rate limiting MUST be enforced on all authentication endpoints (5 requests per minute per IP). CSRF protection MUST be enabled for all state-changing operations.

### Data Protection
All user data MUST be encrypted at rest and in transit. Payment processing MUST never handle raw card data (Stripe PCI compliance). Personal information (email, name) MUST be accessible only to account owners and admins. Audio files MUST be served with expiring signed URLs (1 hour expiry). Database connections MUST use SSL/TLS with certificate validation.

### API Security
All API endpoints MUST implement request validation using Zod schemas. Error responses MUST not leak internal system information. CORS policies MUST be configured to allow only authorized origins. SQL injection prevention MUST be ensured through Prisma ORM. File upload limits MUST be enforced (max 50MB per audio file).

## Performance Standards

### Response Time Requirements
API endpoints MUST respond within 200ms for database queries. Audio preview streaming MUST start within 5 seconds of request. Page load times MUST be under 2 seconds on 3G connections. Search and filter operations MUST complete within 500ms. Dashboard loading MUST be under 1 second for authenticated users.

### Scalability Requirements
Application MUST support 10,000 concurrent users with <5% CPU utilization. Database queries MUST use proper indexing for all frequently accessed fields. Static assets MUST be served through CDN with proper caching headers. Audio streaming MUST support bandwidth adaptation for different network conditions. Background jobs (email sending, analytics) MUST be queue-based.

### Resource Limits
Memory usage MUST stay under 512MB per container instance. Database connection pool MUST be limited to 20 connections per service. File storage MUST be optimized for audio compression without quality loss. API response payloads MUST not exceed 1MB for list endpoints. Client-side caching MUST be implemented for static content (24 hours).

## Development Workflow

### Code Quality Standards
All code MUST pass ESLint and Prettier formatting checks. TypeScript MUST be used with strict mode enabled. Unit test coverage MUST be maintained above 80% for business logic. Integration tests MUST cover all critical user journeys. Code reviews MUST be required for all changes before merging.

### Testing Strategy
Contract tests MUST validate API contracts between frontend and backend. Payment workflows MUST be tested with Stripe test environment. File upload/download flows MUST be tested end-to-end. Security tests MUST verify authentication and authorization flows. Performance tests MUST validate load handling requirements.

### Deployment Process
All changes MUST be tested in staging environment before production. Database migrations MUST be reviewed and tested on sample data. Rollback procedures MUST be documented and tested. Monitoring and alerting MUST be configured for all production services. Security scanning MUST be performed on all container images.

## Governance

This constitution supersedes all other development practices and guidelines for the AI HitHub project. Amendments require documentation of changes, team approval, and migration plan for existing code. All pull requests MUST verify compliance with relevant constitution sections. Complexity increases beyond standard practices MUST be explicitly justified in technical design documents. Use this constitution as the primary reference for all technical decisions and development practices.

**Version**: 1.0.0 | **Ratified**: 2025-01-13 | **Last Amended**: 2025-01-13