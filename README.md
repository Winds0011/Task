# PersonalCRM — Email Tracking & Lead Management

A production-ready Personal CRM with email tracking, GMass integration, campaign management, and analytics dashboard.

---

## 1. Product Overview

PersonalCRM helps sales professionals and freelancers track their outreach:
- Manage a full leads database with tags, search, and filtering
- Track which email account you sent from and monitor open/reply status via pixel tracking
- Verify email validity via the GMass API
- Organise leads and campaigns into Projects
- View real-time analytics with daily/weekly/monthly breakdowns

---

## 2. System Architecture

```
┌──────────────────────────────────────────────────────┐
│                   Frontend (React SPA)                │
│  Vite · TypeScript · Tailwind · TanStack Query        │
└─────────────────────────┬────────────────────────────┘
                          │ REST API (JSON)
┌─────────────────────────▼────────────────────────────┐
│                  Backend (Express API)                 │
│  Node.js · TypeScript · Prisma ORM · JWT Auth         │
│                                                        │
│  Routes: /auth  /leads  /projects  /campaigns          │
│          /email-accounts  /email-logs                  │
│          /analytics  /track (pixel)                    │
└──────────┬──────────────────────┬─────────────────────┘
           │                      │
   ┌───────▼──────┐      ┌────────▼──────┐
   │  PostgreSQL  │      │     Redis      │
   │  (Prisma)    │      │  (BullMQ jobs) │
   └──────────────┘      └───────────────┘
```

**Email Tracking Flow:**
```
Gmail sends email  →  tracking pixel embedded as <img src="http://your-api/track/pixel/{uuid}.gif">
Email client opens →  GET /track/pixel/{uuid}.gif fires
Backend receives   →  updates email_logs: openedAt, openCount, status=opened
```

---

## 3. Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS |
| State | TanStack Query (server state), Zustand (auth) |
| Charts | Recharts |
| Backend | Node.js, Express, TypeScript |
| ORM | Prisma |
| Database | PostgreSQL 16 |
| Auth | JWT + bcrypt |
| Queue | BullMQ + Redis |
| Email Verify | GMass Verify API |
| Deployment | Docker + Docker Compose |

---

## 4. Database Schema

### Users
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| email | String UNIQUE | |
| password | String | bcrypt hashed |
| name | String | |

### Projects
Organise leads and campaigns into separate workspaces.

### Leads
| Field | Type | Notes |
|-------|------|-------|
| id | UUID PK | |
| name, company, email, phone, notes | String | |
| tag | Enum | hot/cold/follow_up/prospect/customer/churned |
| emailValidity | Enum | unknown/valid/invalid/risky |

### ProjectLead (junction)
Leads can belong to multiple projects (many-to-many).

### EmailAccounts
Tracks which Gmail/Outlook accounts are used for sending.

### Campaigns
| Field | Type | Notes |
|-------|------|-------|
| subject, body | String | Supports {{name}}, {{company}} merge tags |
| status | Enum | draft/active/paused/completed/archived |

### EmailLogs
| Field | Type | Notes |
|-------|------|-------|
| trackingId | UUID UNIQUE | Used in pixel URL |
| status | Enum | sent/opened/no_response/replied/deal_closed/rejected |
| openedAt, repliedAt | DateTime? | Set by pixel/webhook |
| openCount | Int | Incremented every pixel hit |

---

## 5. API Endpoints

### Auth
```
POST /api/auth/register   Body: { name, email, password }
POST /api/auth/login      Body: { email, password }
GET  /api/auth/me         Headers: Authorization: Bearer <token>
```

### Leads
```
GET    /api/leads                       ?search=&tag=&page=&limit=&projectId=
POST   /api/leads                       Body: { name, email, company, phone, notes, tag, projectIds[] }
GET    /api/leads/:id
PUT    /api/leads/:id
DELETE /api/leads/:id
POST   /api/leads/bulk-import           Body: { leads[], projectId? }
POST   /api/leads/:id/verify-email      (GMass API call)
```

### Projects
```
GET    /api/projects
POST   /api/projects                    Body: { name, description, color }
PUT    /api/projects/:id
DELETE /api/projects/:id
POST   /api/projects/:id/leads          Body: { leadIds[] }
DELETE /api/projects/:id/leads/:leadId
```

### Email Accounts
```
GET    /api/email-accounts
POST   /api/email-accounts
PUT    /api/email-accounts/:id
DELETE /api/email-accounts/:id
```

### Campaigns
```
GET    /api/campaigns
POST   /api/campaigns
PUT    /api/campaigns/:id
DELETE /api/campaigns/:id
POST   /api/campaigns/:id/log-email     Body: { leadId, subject }  → returns trackingPixelUrl
PATCH  /api/campaigns/:cId/logs/:lId/status
```

### Email Logs
```
GET    /api/email-logs                  ?status=&campaignId=&leadId=&page=
PATCH  /api/email-logs/:id/status       Body: { status }
```

### Analytics
```
GET /api/analytics/overview             ?period=day|week|month
GET /api/analytics/daily                ?days=30
GET /api/analytics/campaigns
GET /api/analytics/leads-by-tag
```

### Tracking (no auth)
```
GET  /track/pixel/:trackingId.gif       → 1x1 GIF, records open
POST /track/reply-webhook               Body: { trackingId }
GET  /track/stats/:trackingId
```

---

## 6. Email Tracking Logic

### Pixel Tracking
1. When you log an email (`POST /api/campaigns/:id/log-email`), the API returns a `trackingPixelUrl`
2. Manually embed this URL in your Gmail email as an invisible image:
   ```html
   <img src="https://your-domain.com/track/pixel/{uuid}.gif" width="1" height="1" />
   ```
3. When the recipient opens the email, their client loads the pixel
4. The backend instantly records `openedAt`, increments `openCount`, and updates `status → opened`

### Reply Tracking
- Configure your email provider webhook (GMass, Postmark, etc.) to POST to `/track/reply-webhook` with `{ trackingId }`
- Alternatively, manually update status in the Email Logs UI

### Anti-Spam Best Practices
- Rate-limit sending: respect the `dailyLimit` per email account
- Use verified domains with SPF/DKIM records
- Warm up new email accounts gradually
- Personalise with merge tags (`{{name}}`, `{{company}}`)

---

## 7. GMass Integration

Set `GMASS_API_KEY` in your `.env` file, then call:
```
POST /api/leads/:id/verify-email
```
Returns: `{ validity: 'valid' | 'invalid' | 'risky', raw: { ... } }`

---

## 8. Quick Start

### Prerequisites
- Node.js 20+
- PostgreSQL 16
- Redis 7

### Development
```bash
# 1. Clone & install
npm install

# 2. Configure environment
cp backend/.env.example backend/.env
# Edit DATABASE_URL, JWT_SECRET, etc.

# 3. Set up database
cd backend
npm run db:push
npm run db:seed          # creates demo@crm.io / password123

# 4. Start both servers
cd ..
npm run dev
# Backend → http://localhost:5000
# Frontend → http://localhost:5173
```

### Docker (Production)
```bash
cp backend/.env.example backend/.env
# Edit production values

docker-compose up -d
# App → http://localhost
# API → http://localhost:5000
```

---

## 9. Deployment Strategy

| Tier | Service | Notes |
|------|---------|-------|
| Frontend | Vercel / Netlify / Nginx | Static build |
| Backend | Railway / Render / EC2 | Node.js container |
| Database | Neon / Supabase / RDS | Managed PostgreSQL |
| Redis | Upstash / ElastiCache | Queue + cache |
| CDN | Cloudflare | Cache static assets |

---

## 10. Future Scalability

- **Gmail OAuth** — Real send + read via Gmail API (mark threads as replied automatically)
- **Webhooks** — Auto-detect replies, bounces, unsubscribes
- **AI Personalisation** — GPT-powered email body generator per lead
- **Sequences** — Multi-step follow-up automation with delays
- **Team Accounts** — Multi-user with role-based access
- **CSV Import/Export** — Bulk lead upload
- **Mobile App** — React Native sharing the same API

---

## Demo Credentials
```
Email:    demo@crm.io
Password: password123
```
