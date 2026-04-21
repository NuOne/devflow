# DevFlow — Localhost MVP

Project management for dev teams. Board + Gantt + Calendar + Chat + CI/CD release tracking.

## Prerequisites

**Node.js 18.17+ is required.** You currently have v16 — please upgrade first:
- Windows: https://nodejs.org/ (install LTS)
- or use `nvm-windows`: https://github.com/coreybutler/nvm-windows

Verify: `node --version` → should show `v18.x.x` or higher.

## Setup (one time)

```bash
cd d:/claude-app
npm install
npm run setup    # creates SQLite DB + seeds demo data
```

## Run

```bash
npm run dev
```

Open http://localhost:3000

## 🔐 Authentication

NextAuth.js v5 (Auth.js) with credentials provider (email + password, bcrypt-hashed).

**Demo account (after seed):**
- Email: `alice@devflow.app`
- Password: `password123`

Or register a new account at `/register`.

All routes except `/login`, `/register`, `/api/auth/*`, and `/api/webhooks/*` require authentication (enforced by middleware).

### GitHub OAuth Setup (optional)

1. Go to https://github.com/settings/developers → **New OAuth App**
2. Fill:
   - Application name: `DevFlow (local)`
   - Homepage URL: `http://localhost:3000`
   - Authorization callback URL: `http://localhost:3000/api/auth/callback/github`
3. Click **Generate a new client secret**, copy both values
4. Paste into `.env`:
   ```
   GITHUB_CLIENT_ID="..."
   GITHUB_CLIENT_SECRET="..."
   ```
5. Restart `npm run dev` → "Continue with GitHub" button now works

Account linking by email is enabled — if your GitHub email matches an existing seeded user, they're merged.

## Pages

| URL | Feature |
|-----|---------|
| `/` | Kanban Board (drag & drop) |
| `/gantt` | Gantt timeline |
| `/calendar` | Month calendar (events + deadlines) |
| `/chat` | Team chat (polling, multi-channel) |
| `/releases` | Release tracker with CI/CD status |
| `/settings` | Integrations setup |

## Webhook endpoints (for CI/CD + email)

- `POST /api/webhooks/bitbucket` — PR / push / tag events
- `POST /api/webhooks/aws` — CodePipeline → SNS → Lambda → here
- `POST /api/webhooks/azure` — Azure DevOps Service Hook
- `POST /api/webhooks/email` — inbound email (SendGrid / Mailgun / Postmark) → creates ticket

## Customer Support Portal

Public portal at **http://localhost:3000/portal** — customers can:
- Sign in via email (demo mode; production should use magic links)
- View their tickets and status
- Reply to conversations
- Submit new tickets

Internal team manages tickets at **/tickets**. When an engineer updates a linked task's status, the customer's ticket status auto-syncs (internal states like `in_review` never leak to customers).

### Simulate an email-to-ticket

```bash
curl -X POST http://localhost:3000/api/webhooks/email \
  -H "Content-Type: application/json" \
  -d '{"from":"new@customer.com","fromName":"New Customer","subject":"Bug report","body":"Description of issue"}'
```

### Demo portal accounts

- `jane@acme.com` — has 2 tickets
- `tom@globex.io` — has 2 tickets

Test locally with curl:
```bash
curl -X POST http://localhost:3000/api/webhooks/bitbucket \
  -H "Content-Type: application/json" \
  -d '{"repository":{"name":"demo"}}'
```

## Database

- SQLite file at `prisma/dev.db`
- Inspect with `npm run db:studio` → http://localhost:5555

## Stack

Next.js 14 · React · Tailwind · Prisma · SQLite · Socket.io-ready · TypeScript

## Next steps

- [ ] Add authentication (NextAuth.js)
- [ ] Swap polling → Socket.io for real-time chat
- [ ] Wire Bitbucket OAuth flow
- [ ] Implement AWS/Azure webhook → Release status updates
- [ ] Migrate SQLite → PostgreSQL for production
