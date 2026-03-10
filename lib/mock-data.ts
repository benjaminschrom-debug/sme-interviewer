import type { Module, Spec, Message, SME, ClarificationQuestion, ClarificationAnswer } from './types'

export const mockModules: Module[] = [
  {
    id: 'frontend',
    name: 'Frontend',
    children: [
      { id: 'auth', name: 'Authentication' },
      { id: 'dashboard', name: 'User Dashboard' },
      { id: 'reports', name: 'Reports Module' },
    ],
  },
  {
    id: 'backend',
    name: 'Backend',
    children: [
      { id: 'api', name: 'API Layer' },
      { id: 'database', name: 'Database' },
      { id: 'jobs', name: 'Background Jobs' },
    ],
  },
  {
    id: 'infra',
    name: 'Infrastructure',
    children: [
      { id: 'deployment', name: 'Deployment' },
      { id: 'monitoring', name: 'Monitoring' },
    ],
  },
]

export const mockLegacySpecs: Spec[] = [
  {
    id: 'auth-product',
    moduleId: 'auth',
    type: 'product',
    content: `# Authentication Module - Product Specification

## Overview
The authentication system provides user login, registration, and session management for the application. Built using legacy PHP sessions with MySQL storage.

## User Stories
- As a user, I can register with email and password
- As a user, I can log in and maintain my session
- As a user, I can reset my password via email
- As an admin, I can view all registered users

## Current Behavior
- Sessions stored in MySQL database
- Password hashing using MD5 (legacy)
- Session timeout after 30 minutes of inactivity
- No OAuth/SSO support
- Manual CSRF protection implementation

## Pain Points
- Frequent session timeouts reported by users
- No "remember me" functionality
- Password reset emails often land in spam
- No multi-factor authentication support`,
    gaps: [
      'What are the peak concurrent user counts?',
      'Are there any compliance requirements (GDPR, HIPAA)?',
      'Which OAuth providers should be supported in the rewrite?',
      'The legacy auth service uses a custom session token format — does the new implementation need to maintain backwards compatibility with existing tokens, or is a migration cutover acceptable?',
      'Which GDPR data subject request types (erasure, portability, access) are currently supported, and what is the expected response SLA for each?',
      'What is the approved list of open-source licenses for third-party dependencies, and is there a process for exceptions when a preferred library uses an unapproved license?',
      'The onboarding flow spec shows a verification email step but does not specify a token expiry window. What is the current expiry policy and should it be configurable per customer?',
    ],
  },
  {
    id: 'auth-technical',
    moduleId: 'auth',
    type: 'technical',
    gaps: [
      'What is the expected SLA for the payment processing service during peak traffic, and are there existing circuit breaker thresholds we need to preserve?',
      'What is the branching strategy and environment promotion process for infrastructure changes? Are Terraform plans reviewed before apply in production?',
      'Does the notification service need to support idempotent delivery guarantees, and how should duplicate webhook deliveries be handled on the consumer side?',
      'Are there multi-tenancy isolation requirements at the database layer, or is row-level security sufficient? Are there any enterprise customers with contractual data isolation guarantees?',
    ],
    content: `# Authentication Module - Technical Specification

## Technology Stack
- **Language**: PHP 5.6
- **Framework**: Custom MVC framework
- **Database**: MySQL 5.7
- **Session Storage**: MySQL sessions table

## Architecture
\`\`\`
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ HTTP + Cookie
       ▼
┌─────────────────┐
│  Apache + PHP   │
│  - auth.php     │
│  - session.php  │
└────────┬────────┘
         │ SQL
         ▼
┌─────────────────┐
│     MySQL       │
│  - users table  │
│  - sessions tbl │
└─────────────────┘
\`\`\`

## Database Schema
\`\`\`sql
CREATE TABLE users (
  id INT PRIMARY KEY AUTO_INCREMENT,
  email VARCHAR(255) UNIQUE,
  password_hash VARCHAR(32), -- MD5
  created_at TIMESTAMP,
  last_login TIMESTAMP
);

CREATE TABLE sessions (
  session_id VARCHAR(128) PRIMARY KEY,
  user_id INT,
  data TEXT,
  expires_at TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users(id)
);
\`\`\`

## Key Files
- \`/includes/auth.php\` - Authentication functions
- \`/includes/session.php\` - Session management
- \`/pages/login.php\` - Login page
- \`/pages/register.php\` - Registration page

## Dependencies
- PHPMailer 5.2 for email
- Custom CSRF token generation
- jQuery 1.11 for frontend validation`,
  },
  {
    id: 'dashboard-product',
    moduleId: 'dashboard',
    type: 'product',
    content: `# User Dashboard - Product Specification

## Overview
Main interface where users view their data, analytics, and perform key actions.

## Features
- User profile management
- Activity timeline
- Quick statistics cards
- Recent notifications
- Navigation to other modules

## Current Layout
- Fixed sidebar navigation
- Top header with search
- 3-column card layout for stats
- Table view for recent activity

## User Feedback
- Dashboard loads slowly (3-5 seconds)
- No customization options
- Mobile experience is poor
- Want more data visualization`,
    gaps: [
      'What metrics are most important to users?',
      'Should widgets be customizable?',
      'The product spec mentions a freemium tier but does not define the feature gate boundaries. Which features should be locked behind the paid plan?',
      'The spec references a nightly ETL job for reconciliation — what is the exact data source, transformation logic, and failure recovery behavior for this job?',
      'Are there any undocumented rate limits on the third-party shipping provider API that the new order fulfillment service needs to account for?',
      'What indexing strategy is currently in use on the user_events table, and are there known query patterns we must support without full table scans?',
    ],
  },
]

export const mockMessages: Message[] = [
  {
    id: '1',
    role: 'system',
    content:
      'I have analyzed your legacy codebase and generated specifications. I found 3 gaps that need clarification to create accurate rewrite specifications.',
    timestamp: new Date(Date.now() - 300000),
  },
  {
    id: '2',
    role: 'assistant',
    content:
      'What are the peak concurrent user counts for the authentication system? This will help determine the scaling requirements.',
    timestamp: new Date(Date.now() - 240000),
  },
]

export const mockSMERoster: SME[] = [
  {
    id: 'sme-1',
    name: 'Maria Chen',
    email: 'maria.chen@example.com',
    slackUsername: 'maria.chen',
    teamsUsername: 'maria.chen@example.com',
    phone: '+1-555-0101',
    role: 'Senior Backend Engineer',
    expertiseDescription:
      'Lead developer on the legacy PHP authentication and API systems for 8 years. Deep knowledge of the session management, database schema, and custom MVC framework. Responsible for the original auth module design.',
    expertiseDomains: ['backend', 'security', 'database'],
    preferredChannel: 'slack',
    createdAt: '2024-01-15T10:00:00.000Z',
    updatedAt: '2024-01-15T10:00:00.000Z',
  },
  {
    id: 'sme-2',
    name: 'James Williams',
    email: 'james.williams@example.com',
    slackUsername: 'jwilliams',
    role: 'Product Manager',
    expertiseDescription:
      'Product owner for the user-facing dashboard and reports modules. Understands business requirements, user personas, and compliance needs (GDPR, HIPAA). Has managed the product roadmap for 5 years.',
    expertiseDomains: ['product', 'business-logic', 'compliance'],
    preferredChannel: 'email',
    createdAt: '2024-01-15T10:05:00.000Z',
    updatedAt: '2024-01-15T10:05:00.000Z',
  },
  {
    id: 'sme-3',
    name: 'Priya Patel',
    email: 'priya.patel@example.com',
    teamsUsername: 'priya.patel@example.com',
    role: 'DevOps Lead',
    expertiseDescription:
      'Manages the deployment pipeline, monitoring, and infrastructure for the legacy application. Knows the server architecture, scaling bottlenecks, and has production metrics on concurrent users and performance.',
    expertiseDomains: ['infrastructure', 'devops', 'backend'],
    preferredChannel: 'teams',
    createdAt: '2024-01-15T10:10:00.000Z',
    updatedAt: '2024-01-15T10:10:00.000Z',
  },
  {
    id: 'sme-4',
    name: 'Alex Novak',
    email: 'alex.novak@example.com',
    slackUsername: 'alex.novak',
    phone: '+1-555-0104',
    role: 'Frontend Engineer',
    expertiseDescription:
      'Built the user dashboard and reports UI. Expert in the legacy jQuery frontend, understands user pain points with the current interface, and has knowledge of the custom chart rendering system.',
    expertiseDomains: ['frontend', 'product'],
    preferredChannel: 'voice',
    createdAt: '2024-01-15T10:15:00.000Z',
    updatedAt: '2024-01-15T10:15:00.000Z',
  },
]

export const mockClarificationQuestions: ClarificationQuestion[] = [
  {
    id: 'q-1',
    questionText: 'What are the peak concurrent user counts?',
    sourceSpecId: 'auth-product',
    sourceModuleId: 'auth',
    priority: 'high',
    status: 'answered',
    assignedSmeId: 'sme-3',
    channelUsed: 'teams',
    aiMatchReasoning: 'Priya manages infrastructure and has production metrics on concurrent users.',
    createdAt: '2024-01-16T09:00:00.000Z',
    sentAt: '2024-01-16T09:05:00.000Z',
    answeredAt: '2024-01-16T14:30:00.000Z',
  },
  {
    id: 'q-2',
    questionText: 'Are there any compliance requirements (GDPR, HIPAA)?',
    sourceSpecId: 'auth-product',
    sourceModuleId: 'auth',
    priority: 'high',
    status: 'sent',
    assignedSmeId: 'sme-2',
    channelUsed: 'email',
    aiMatchReasoning: 'James is the product manager with compliance domain expertise.',
    createdAt: '2024-01-16T09:00:00.000Z',
    sentAt: '2024-01-16T09:10:00.000Z',
  },
  {
    id: 'q-3',
    questionText: 'Which OAuth providers should be supported in the rewrite?',
    sourceSpecId: 'auth-product',
    sourceModuleId: 'auth',
    priority: 'medium',
    status: 'pending',
    assignedSmeId: null,
    channelUsed: null,
    createdAt: '2024-01-16T09:00:00.000Z',
  },
  {
    id: 'q-4',
    questionText: 'What metrics are most important to users?',
    sourceSpecId: 'dashboard-product',
    sourceModuleId: 'dashboard',
    priority: 'medium',
    status: 'pending',
    assignedSmeId: null,
    channelUsed: null,
    createdAt: '2024-01-16T09:00:00.000Z',
  },
  {
    id: 'q-5',
    questionText: 'Should widgets be customizable?',
    sourceSpecId: 'dashboard-product',
    sourceModuleId: 'dashboard',
    priority: 'low',
    status: 'pending',
    assignedSmeId: null,
    channelUsed: null,
    createdAt: '2024-01-16T09:00:00.000Z',
  },
]

export const mockClarificationAnswers: ClarificationAnswer[] = [
  {
    id: 'a-1',
    questionId: 'q-1',
    smeId: 'sme-3',
    answerText:
      'Peak concurrent users typically hit around 2,500 during business hours (9 AM - 11 AM EST). We have seen spikes up to 4,000 during end-of-quarter reporting periods. The current system starts showing performance degradation above 3,000 concurrent sessions due to MySQL session table locking.',
    confidence: 'certain',
    followUpNeeded: false,
    answeredAt: '2024-01-16T14:30:00.000Z',
    channelUsed: 'teams',
    source: 'direct-input',
    quality: 'very-detailed',
    qualityReasoning:
      'The answer provides specific numbers, time-based patterns, peak scenarios, and identifies the technical bottleneck. Comprehensive and actionable.',
  },
]

export const mockRewriteSpecs: Spec[] = [
  {
    id: 'auth-product-new',
    moduleId: 'auth',
    type: 'product',
    content: `# Authentication Module - Modern Product Specification

## Overview
Modern authentication system with OAuth support, MFA, and secure session management.

## User Stories
- As a user, I can register with email/password or OAuth (Google, GitHub)
- As a user, I can enable two-factor authentication
- As a user, I can use "remember me" for extended sessions
- As a user, I can reset my password with secure token-based flow
- As an admin, I can manage users and view authentication logs

## Key Improvements
- Support for OAuth 2.0 providers (Google, GitHub, Microsoft)
- Two-factor authentication (TOTP)
- Secure password reset with expiring tokens
- Remember me with secure long-lived tokens
- JWT-based authentication for API access
- Session management with Redis for performance
- GDPR-compliant user data handling

## Security Features
- bcrypt password hashing (cost factor: 12)
- Rate limiting on login attempts
- Account lockout after failed attempts
- Email verification for new accounts
- Audit logging for security events`,
  },
  {
    id: 'auth-technical-new',
    moduleId: 'auth',
    type: 'technical',
    content: `# Authentication Module - Modern Technical Specification

## Technology Stack
- **Framework**: Next.js 16 (App Router)
- **Authentication**: NextAuth.js v5
- **Database**: PostgreSQL 15
- **Session Store**: Redis 7
- **Password Hashing**: bcrypt
- **Token Management**: JWT with RS256

## Architecture
\`\`\`
┌─────────────┐
│   Browser   │
└──────┬──────┘
       │ HTTPS + HttpOnly Cookie
       ▼
┌─────────────────────┐
│   Next.js Server    │
│  - API Routes       │
│  - Middleware       │
│  - NextAuth Config  │
└──────┬──────────┬───┘
       │          │
       │          └─────────┐
       ▼                    ▼
┌──────────────┐    ┌──────────────┐
│  PostgreSQL  │    │    Redis     │
│  - users     │    │  - sessions  │
│  - accounts  │    │  - rate limit│
└──────────────┘    └──────────────┘
\`\`\`

## Database Schema
\`\`\`sql
CREATE TABLE users (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  email VARCHAR(255) UNIQUE NOT NULL,
  email_verified TIMESTAMP,
  name VARCHAR(255),
  image TEXT,
  password_hash VARCHAR(255), -- bcrypt
  totp_secret VARCHAR(255),
  totp_enabled BOOLEAN DEFAULT FALSE,
  created_at TIMESTAMP DEFAULT NOW(),
  updated_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  provider VARCHAR(50) NOT NULL, -- 'google', 'github', etc.
  provider_account_id VARCHAR(255) NOT NULL,
  access_token TEXT,
  refresh_token TEXT,
  expires_at BIGINT,
  created_at TIMESTAMP DEFAULT NOW(),
  UNIQUE(provider, provider_account_id)
);

CREATE TABLE sessions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES users(id) ON DELETE CASCADE,
  session_token VARCHAR(255) UNIQUE NOT NULL,
  expires TIMESTAMP NOT NULL,
  created_at TIMESTAMP DEFAULT NOW()
);

CREATE TABLE verification_tokens (
  identifier VARCHAR(255) NOT NULL,
  token VARCHAR(255) NOT NULL,
  expires TIMESTAMP NOT NULL,
  PRIMARY KEY (identifier, token)
);
\`\`\`

## Key Implementation Files
- \`/app/api/auth/[...nextauth]/route.ts\` - NextAuth configuration
- \`/lib/auth.ts\` - Auth utilities and middleware
- \`/app/login/page.tsx\` - Login page
- \`/app/register/page.tsx\` - Registration page
- \`/components/auth/\` - Auth UI components

## Security Measures
- HTTPS only
- HttpOnly, Secure, SameSite cookies
- CSRF protection via NextAuth
- Rate limiting: 5 attempts per 15 minutes per IP
- Account lockout: 10 failed attempts = 1 hour lockout
- Password requirements: Min 12 chars, mixed case, numbers, symbols
- Session rotation on privilege escalation`,
  },
]
