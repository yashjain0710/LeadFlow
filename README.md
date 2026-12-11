# LeadFlow

**Your sales operations. Powered by Claude.**

LeadFlow is a modern CRM platform for managing customers, leads, deals, and follow-ups. Claude acts as the natural-language interface through the Model Context Protocol (MCP), while LeadFlow handles persistent storage, business workflows, and the live dashboard.

> **No AI API integrations inside LeadFlow.** The app contains no OpenAI/Anthropic/Gemini/LLM inference calls. Claude connects to LeadFlow via an MCP server you host.

## What’s included

- **Web app (Next.js + TypeScript + Tailwind):** Dashboard, Leads, Pipeline, Companies, Follow-ups, Reports, Settings
- **MCP server (Node.js + TypeScript + official MCP SDK):** Streamable HTTP endpoint exposing 10 CRM tools
- **Database:** Supabase PostgreSQL schema + seed data (with a clearly labeled local JSON fallback for development when Supabase is not configured)

## Tech stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript (strict), Tailwind CSS, Recharts, Lucide
- **Backend/data:** Next.js route handlers + Supabase JS client
- **Database:** Supabase PostgreSQL (`supabase/migrations/001_init.sql`)
- **MCP:** `@modelcontextprotocol/sdk` (Streamable HTTP transport), Express, Zod

## Project structure

```text
.
├── src/
│   ├── app/
│   │   ├── (app)/                 # App shell + pages
│   │   │   ├── dashboard/
│   │   │   ├── leads/
│   │   │   ├── pipeline/
│   │   │   ├── companies/
│   │   │   ├── follow-ups/
│   │   │   ├── reports/
│   │   │   ├── settings/
│   │   │   └── layout.tsx
│   │   ├── api/                   # Route handlers (CRUD + dashboard/pipeline/health)
│   │   ├── globals.css
│   │   ├── layout.tsx
│   │   └── page.tsx
│   ├── components/
│   │   ├── layout/app-shell.tsx    # Sidebar + top nav
│   │   ├── ui/ui.tsx              # UI primitives
│   │   ├── ui/toast.tsx           # Toast system
│   │   └── providers.tsx
│   ├── lib/
│   │   ├── store.ts               # Data layer (Supabase or local fallback)
│   │   └── utils.ts
│   └── types/index.ts
├── mcp-server/                    # Separate MCP server (deploy independently)
│   ├── src/
│   │   ├── index.ts               # MCP tools + Streamable HTTP server + auth
│   │   └── db.ts                  # Supabase/local data access for MCP tools
│   ├── package.json
│   ├── tsconfig.json
│   └── .env.example
├── supabase/
│   ├── migrations/001_init.sql    # Schema, indexes, trigger, RLS policies
│   └── seed.sql                   # Demo/seed data
├── docs/
│   └── MCP_SETUP.md
├── .env.example
└── README.md
```

## Features

### CRM (Web app)
- **Dashboard:** real stats (total leads, new leads, won deals, pipeline value), sales performance chart, pipeline breakdown, recent leads, upcoming follow-ups, recent activity
- **Leads:** searchable/filterable/sortable/paginated table, add/edit modal, delete confirmation, lead detail view
- **Pipeline:** Kanban board (New → Contacted → Qualified → Proposal → Won/Lost), drag-and-drop + stage selector, persists to DB
- **Companies:** company list with associated lead count and total deal value, add company
- **Follow-ups:** upcoming/overdue/completed tabs, create follow-up, mark complete/reopen, delete
- **Reports:** lead acquisition chart, pipeline value by stage, won vs lost, lead sources, pipeline composition (Recharts)
- **Settings:** profile, business preferences, notification toggles (local persistence), data-source/MCP status

### MCP server tools (real DB operations)
1. `create_lead`
2. `get_leads`
3. `get_lead`
4. `update_lead`
5. `delete_lead` (destructive; requires `confirm: true`)
6. `create_followup`
7. `get_followups`
8. `complete_followup`
9. `get_dashboard_stats`
10. `get_sales_pipeline`

All tools validate inputs (Zod), execute real database operations, and return structured JSON results.

## Local development

### Prerequisites
- Node.js 18+ (Node 20+ recommended)
- npm

### 1) Install web app dependencies
```bash
npm install
```

### 2) Configure environment
Copy `.env.example` to `.env.local` and fill in values:

```bash
cp .env.example .env.local
```

**Without Supabase configured:** the app runs using a **local JSON fallback** at `.data/leadflow.json` (auto-seeded on first run). This is for local development only and is clearly indicated in Settings. Remote persistence is NOT active in this mode.

**With Supabase configured:** set:
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` (or use service role on server only)
- `SUPABASE_SERVICE_ROLE_KEY` (server-side only, recommended for server routes/MCP)

### 3) Set up Supabase (for real persistence)
1. Create a Supabase project.
2. Run `supabase/migrations/001_init.sql` in the Supabase SQL editor.
3. (Optional) Run `supabase/seed.sql` to load demo data.
4. Add the env vars to `.env.local` (web) and `mcp-server/.env` (MCP server).

### 4) Run the web app
```bash
npm run dev
```
Open http://localhost:3000.

### 5) Run the MCP server
```bash
cd mcp-server
npm install
cp .env.example .env
# set MCP_API_KEY and SUPABASE_* (or LOCAL_DATA_PATH for local fallback)
npm run dev
```

MCP endpoint: `http://localhost:3333/mcp`  
Health check: `http://localhost:3333/health`

## MCP server & Claude connector

See **[docs/MCP_SETUP.md](docs/MCP_SETUP.md)** for the full setup, including the exact endpoint, auth header, and Claude connector steps.

### Quick summary
- MCP endpoint (local): `http://localhost:3333/mcp`
- MCP endpoint (deployed): `https://<your-mcp-host>/mcp` (HTTPS required for Claude)
- Auth: `Authorization: Bearer <MCP_API_KEY>` (or `x-api-key` header)
- Transport: Streamable HTTP (stateless JSON response mode)

## Environment variables

### Web app (`.env.local`)
| Variable | Required | Description |
|---|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | for Supabase mode | Supabase project URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | for Supabase mode | Supabase anon key (public) |
| `SUPABASE_SERVICE_ROLE_KEY` | recommended | Server-side Supabase key (never expose to client) |
| `LOCAL_DATA_PATH` | optional | Local fallback JSON path (default `.data/leadflow.json`) |

### MCP server (`mcp-server/.env`)
| Variable | Required | Description |
|---|---|---|
| `SUPABASE_URL` | for Supabase mode | Supabase project URL |
| `SUPABASE_SERVICE_ROLE_KEY` | for Supabase mode | Supabase service role key (server-side only) |
| `MCP_API_KEY` | yes (production) | Secret API key for MCP endpoint auth |
| `PORT` | optional | Port (default 3333) |
| `ALLOWED_ORIGINS` | optional | Comma-separated allowed CORS origins |
| `MCP_ALLOW_INSECURE_LOCAL` | optional | `true` to allow unauthenticated localhost requests (dev only) |
| `LOCAL_DATA_PATH` | optional | Local fallback JSON path |

## Scripts

### Web app
```bash
npm run dev        # start dev server
npm run build      # production build
npm run start      # start production server
npm run lint       # lint
npm run typecheck  # TypeScript check
```

### MCP server
```bash
cd mcp-server
npm run dev        # dev with tsx watch
npm run build      # compile TypeScript
npm run start      # run compiled server
npm run typecheck  # TypeScript check
```

## Deployment

### Web app (Vercel)
1. Push the repo to GitHub.
2. Import the project in Vercel.
3. Set env vars: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
4. Deploy.

### MCP server (HTTPS host)
Deploy `mcp-server/` to any Node-compatible HTTPS host (Render, Railway, Fly.io, a VM with reverse proxy, etc.).

Example (Render/Railway-style):
- **Root directory:** `mcp-server`
- **Build command:** `npm install && npm run build`
- **Start command:** `npm run start`
- **Env vars:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MCP_API_KEY`, `PORT` (if required), `ALLOWED_ORIGINS`

The MCP endpoint must be publicly reachable over **HTTPS** for Claude connectors.

### Supabase
- Run `supabase/migrations/001_init.sql`
- Run `supabase/seed.sql` (optional)
- Use service role key only on servers (web route handlers / MCP server). Never in browser code.

## Testing

Run from the repo root:
```bash
npm run lint
npm run typecheck
npm run build
```

MCP server:
```bash
cd mcp-server
npm run typecheck
npm run build
```

Manual end-to-end checks:
- Create/edit/delete a lead in the UI and confirm dashboard/pipeline/follow-ups update.
- Move a lead in Pipeline and refresh to confirm persistence.
- Start MCP server and call tools (see `docs/MCP_SETUP.md` for curl examples).
- Connect Claude to the MCP endpoint and run the sample prompt from the assignment.

## Notes / honesty

- If Supabase env vars are not set, the app uses a **local JSON fallback** (`.data/leadflow.json`) so the full workflow can be tested locally. This is not remote persistence.
- No LLM/AI inference APIs are used anywhere in this codebase.
- The MCP server authenticates requests via API key and validates inputs with Zod.
