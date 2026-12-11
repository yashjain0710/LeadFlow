# LeadFlow MCP Setup (Claude Connector)

This document explains how to run the LeadFlow MCP server and connect it to Claude.

## What the MCP server does

The MCP server exposes LeadFlow CRM operations as MCP tools over **Streamable HTTP**. Claude calls these tools; the server validates input, performs real database operations (Supabase), and returns structured JSON.

**No AI/LLM APIs are used inside LeadFlow or the MCP server.**

## Tools exposed

| Tool | Description | Destructive |
|---|---|---|
| `create_lead` | Create a new lead (optionally creates/links a company by name) | No |
| `get_leads` | List leads with optional status/search/limit filters | No |
| `get_lead` | Get one lead by ID | No |
| `update_lead` | Update lead fields (status, value, notes, etc.) | No |
| `delete_lead` | Delete a lead and its follow-ups (**requires `confirm: true`**) | Yes |
| `create_followup` | Create a follow-up for a lead | No |
| `get_followups` | List follow-ups (filter by lead/completed/overdue) | No |
| `complete_followup` | Mark a follow-up complete (or reopen) | No |
| `get_dashboard_stats` | Aggregated CRM stats | No |
| `get_sales_pipeline` | Pipeline grouped by stage with counts/values/leads | No |

## 1. Configure environment

```bash
cd mcp-server
cp .env.example .env
```

Edit `mcp-server/.env`:

```env
SUPABASE_URL=https://YOUR_PROJECT.supabase.co
SUPABASE_SERVICE_ROLE_KEY=YOUR_SERVICE_ROLE_KEY
MCP_API_KEY=use-a-long-random-secret
PORT=3333
# ALLOWED_ORIGINS=https://claude.ai
# MCP_ALLOW_INSECURE_LOCAL=true   # local dev only
# LOCAL_DATA_PATH=../.data/leadflow.json
```

> **Security:** Never commit `.env`. Never expose `SUPABASE_SERVICE_ROLE_KEY` to the browser. Use a long random `MCP_API_KEY`.

## 2. Run the MCP server

```bash
cd mcp-server
npm install
npm run dev
```

- MCP endpoint: `http://localhost:3333/mcp`
- Health check: `http://localhost:3333/health`

## 3. Test with curl

The server uses Streamable HTTP (stateless JSON responses). Include `Accept: application/json, text/event-stream`.

### Initialize
```bash
curl -s http://localhost:3333/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Authorization: Bearer YOUR_MCP_API_KEY" \
  -d '{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":"2024-11-05","capabilities":{},"clientInfo":{"name":"curl-test","version":"1.0.0"}}}'
```

### List tools
```bash
curl -s http://localhost:3333/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Authorization: Bearer YOUR_MCP_API_KEY" \
  -d '{"jsonrpc":"2.0","id":2,"method":"tools/list","params":{}}'
```

### Call `create_lead`
```bash
curl -s http://localhost:3333/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Authorization: Bearer YOUR_MCP_API_KEY" \
  -d '{"jsonrpc":"2.0","id":3,"method":"tools/call","params":{"name":"create_lead","arguments":{"name":"Rahul Sharma","email":"rahul@example.com","company_name":"ABC Technologies","deal_value":25000,"status":"new","source":"Claude"}}}'
```

### Call `create_followup` (use returned lead id)
```bash
curl -s http://localhost:3333/mcp \
  -H "Content-Type: application/json" \
  -H "Accept: application/json, text/event-stream" \
  -H "Authorization: Bearer YOUR_MCP_API_KEY" \
  -d '{"jsonrpc":"2.0","id":4,"method":"tools/call","params":{"name":"create_followup","arguments":{"lead_id":"<LEAD_ID>","title":"Follow up with Rahul Sharma","notes":"Discuss ABC Technologies requirements","due_date":"2026-12-14T10:00:00+05:30"}}}'
```

## 4. Deploy the MCP server (HTTPS required for Claude)

Deploy `mcp-server/` to a Node HTTPS host (Render, Railway, Fly.io, Cloud Run, VM + Caddy/Nginx).

- **Root directory:** `mcp-server`
- **Build:** `npm install && npm run build`
- **Start:** `npm run start`
- **Env vars:** `SUPABASE_URL`, `SUPABASE_SERVICE_ROLE_KEY`, `MCP_API_KEY`, `PORT`, `ALLOWED_ORIGINS` (optional)

Verify: `curl https://YOUR-MCP-HOST/health`

**MCP endpoint (deployed):** `https://YOUR-MCP-HOST/mcp`

## 5. Connect Claude

1. Open Claude > **Settings** > **Connectors / Integrations** (custom MCP connector).
2. Add a new connector:
   - **Name:** `LeadFlow`
   - **MCP server URL:** `https://YOUR-MCP-HOST/mcp`
   - **Auth:** Bearer token / API key = `YOUR_MCP_API_KEY`
3. Save and enable the connector in the chat.

If using a header field instead of a token field, set: `Authorization: Bearer YOUR_MCP_API_KEY`.

## 6. End-to-end test prompt

> Create a new lead named Rahul Sharma from ABC Technologies. His email is rahul@example.com. The deal value is 25000 rupees. Set the status to New and schedule a follow-up for Monday.

Expected: Claude calls `create_lead`, then `create_followup`, confirms success, and the lead appears in LeadFlow. Updating status in the UI persists and updates dashboard stats.

## Security notes

- API key auth required (Bearer or `x-api-key`).
- `delete_lead` requires `confirm: true`.
- Zod input validation on all tools.
- Supabase service role key is server-side only.
- Configure `ALLOWED_ORIGINS` for browser-based clients in production.
