import "dotenv/config";
import express from "express";
import cors from "cors";
import { z } from "zod";
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp.js";
import {
  createLead,
  listLeads,
  getLead,
  updateLead,
  deleteLead,
  createFollowUp,
  listFollowUps,
  completeFollowUp,
  getDashboardStats,
  getSalesPipeline,
  dataSource,
} from "./db.js";

const PORT = Number(process.env.PORT || 3333);
const MCP_API_KEY = process.env.MCP_API_KEY || "";
const ALLOWED_ORIGINS = (process.env.ALLOWED_ORIGINS || "")
  .split(",")
  .map((s) => s.trim())
  .filter(Boolean);

const leadStatusEnum = z.enum(["new", "contacted", "qualified", "proposal", "won", "lost"]);

function ok(payload: unknown) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify(payload, null, 2) }],
  };
}
function err(message: string) {
  return {
    content: [{ type: "text" as const, text: JSON.stringify({ error: message }) }],
    isError: true,
  };
}

function buildServer() {
  const server = new McpServer({
    name: "leadflow-mcp-server",
    version: "1.0.0",
  });

  server.tool(
    "create_lead",
    "Create a new sales lead in LeadFlow. Use this when the user wants to add a lead/customer opportunity. If a company name is provided, the company is created or reused automatically.",
    {
      name: z.string().min(1).describe("Full name of the lead/contact"),
      email: z.string().email().optional().nullable().describe("Email address"),
      phone: z.string().optional().nullable().describe("Phone number"),
      company_name: z.string().optional().nullable().describe("Company name; will be linked or created"),
      company_id: z.string().optional().nullable().describe("Existing company UUID (optional)"),
      deal_value: z.number().nonnegative().optional().describe("Deal value in INR"),
      status: leadStatusEnum.optional().describe("Pipeline status"),
      source: z.string().optional().nullable().describe("Lead source, e.g. Website, Referral"),
      assigned_to: z.string().optional().nullable().describe("Owner name"),
      notes: z.string().optional().nullable().describe("Notes about the lead"),
      last_contacted: z.string().optional().nullable().describe("Last contacted date (ISO 8601)"),
    },
    async (args) => {
      try {
        const lead = await createLead(args as any);
        return ok({ success: true, message: `Lead "${lead.name}" created successfully.`, lead });
      } catch (e: any) {
        return err(e.message || "Failed to create lead");
      }
    }
  );

  server.tool(
    "get_leads",
    "List leads from LeadFlow. Supports optional filtering by status and text search (name/email/company).",
    {
      status: leadStatusEnum.optional().describe("Filter by pipeline status"),
      search: z.string().optional().describe("Search term matched against name, email, or company"),
      limit: z.number().int().min(1).max(200).optional().describe("Maximum number of leads to return"),
    },
    async (args) => {
      try {
        const leads = await listLeads(args as any);
        return ok({ success: true, count: leads.length, leads });
      } catch (e: any) {
        return err(e.message || "Failed to fetch leads");
      }
    }
  );

  server.tool(
    "get_lead",
    "Fetch a single lead by its ID, including company details.",
    {
      id: z.string().min(1).describe("Lead UUID"),
    },
    async ({ id }) => {
      try {
        const lead = await getLead(id);
        if (!lead) return err("Lead not found");
        return ok({ success: true, lead });
      } catch (e: any) {
        return err(e.message || "Failed to fetch lead");
      }
    }
  );

  server.tool(
    "update_lead",
    "Update fields on an existing lead. Use this to change status, deal value, notes, assignment, contact details, etc.",
    {
      id: z.string().min(1).describe("Lead UUID to update"),
      name: z.string().min(1).optional().describe("Full name"),
      email: z.string().email().optional().nullable().describe("Email address"),
      phone: z.string().optional().nullable().describe("Phone number"),
      company_name: z.string().optional().nullable().describe("Company name (linked or created)"),
      company_id: z.string().optional().nullable().describe("Company UUID"),
      deal_value: z.number().nonnegative().optional().describe("Deal value in INR"),
      status: leadStatusEnum.optional().describe("Pipeline status"),
      source: z.string().optional().nullable().describe("Lead source"),
      assigned_to: z.string().optional().nullable().describe("Owner name"),
      notes: z.string().optional().nullable().describe("Notes"),
      last_contacted: z.string().optional().nullable().describe("Last contacted date (ISO 8601)"),
    },
    async ({ id, ...patch }) => {
      try {
        const lead = await updateLead(id, patch as any);
        return ok({ success: true, message: `Lead "${lead.name}" updated.`, lead });
      } catch (e: any) {
        return err(e.message || "Failed to update lead");
      }
    }
  );

  server.tool(
    "delete_lead",
    "Permanently delete a lead and its follow-ups. This is destructive. Only call when the user has clearly confirmed deletion. Requires confirm=true.",
    {
      id: z.string().min(1).describe("Lead UUID to delete"),
      confirm: z.literal(true).describe("Must be true to confirm destructive deletion"),
      reason: z.string().optional().describe("Optional reason for deletion (for audit context)"),
    },
    async ({ id, confirm }) => {
      try {
        if (confirm !== true) return err("Deletion not confirmed. Set confirm=true after explicit user confirmation.");
        const result = await deleteLead(id);
        return ok({ success: true, message: `Lead "${result.name}" deleted.`, ...result });
      } catch (e: any) {
        return err(e.message || "Failed to delete lead");
      }
    }
  );

  server.tool(
    "create_followup",
    "Create a follow-up task for a lead (e.g., call, meeting, email reminder). Use when the user asks to schedule a follow-up.",
    {
      lead_id: z.string().min(1).describe("Lead UUID the follow-up belongs to"),
      title: z.string().min(1).describe("Follow-up title"),
      notes: z.string().optional().nullable().describe("Additional notes"),
      due_date: z.string().min(1).describe("Due date/time in ISO 8601 format (e.g. 2026-05-15 or 2026-05-15T10:00:00+05:30)"),
      completed: z.boolean().optional().describe("Whether already completed (default false)"),
    },
    async (args) => {
      try {
        const followup = await createFollowUp(args as any);
        return ok({ success: true, message: "Follow-up created.", followup });
      } catch (e: any) {
        return err(e.message || "Failed to create follow-up");
      }
    }
  );

  server.tool(
    "get_followups",
    "List follow-ups, optionally filtered by lead, completion status, or overdue-only.",
    {
      lead_id: z.string().optional().describe("Filter by lead UUID"),
      completed: z.boolean().optional().describe("Filter by completion status"),
      overdue_only: z.boolean().optional().describe("Return only overdue, incomplete follow-ups"),
    },
    async (args) => {
      try {
        const followups = await listFollowUps(args as any);
        return ok({ success: true, count: followups.length, followups });
      } catch (e: any) {
        return err(e.message || "Failed to fetch follow-ups");
      }
    }
  );

  server.tool(
    "complete_followup",
    "Mark a follow-up as completed (or reopen it by setting completed=false).",
    {
      id: z.string().min(1).describe("Follow-up UUID"),
      completed: z.boolean().optional().default(true).describe("Set true to complete, false to reopen"),
    },
    async ({ id, completed }) => {
      try {
        const followup = await completeFollowUp(id, completed ?? true);
        return ok({ success: true, message: completed === false ? "Follow-up reopened." : "Follow-up marked complete.", followup });
      } catch (e: any) {
        return err(e.message || "Failed to update follow-up");
      }
    }
  );

  server.tool(
    "get_dashboard_stats",
    "Return aggregated CRM stats for the LeadFlow dashboard: totals, pipeline value, conversion rate, status counts, and follow-up counts.",
    {},
    async () => {
      try {
        const stats = await getDashboardStats();
        return ok({ success: true, stats });
      } catch (e: any) {
        return err(e.message || "Failed to fetch dashboard stats");
      }
    }
  );

  server.tool(
    "get_sales_pipeline",
    "Return the sales pipeline grouped by stage, including counts, total value, and leads in each stage.",
    {},
    async () => {
      try {
        const pipeline = await getSalesPipeline();
        return ok({ success: true, pipeline });
      } catch (e: any) {
        return err(e.message || "Failed to fetch sales pipeline");
      }
    }
  );

  return server;
}

function isAuthorized(req: express.Request): boolean {
  if (!MCP_API_KEY) {
    const allowInsecureLocal = process.env.MCP_ALLOW_INSECURE_LOCAL === "true";
    const ip = req.ip || "";
    const isLocal = ip === "127.0.0.1" || ip === "::1" || ip === "::ffff:127.0.0.1" || req.hostname === "localhost";
    return allowInsecureLocal && isLocal;
  }
  const header = req.headers["authorization"];
  if (typeof header === "string" && header.startsWith("Bearer ")) {
    return header.slice("Bearer ".length).trim() === MCP_API_KEY;
  }
  const xKey = req.headers["x-api-key"];
  if (typeof xKey === "string") return xKey.trim() === MCP_API_KEY;
  return false;
}

async function main() {
  const app = express();
  app.use(express.json({ limit: "1mb" }));

  app.use(
    cors({
      origin: (origin, cb) => {
        if (!origin) return cb(null, true);
        if (ALLOWED_ORIGINS.length === 0) return cb(null, true);
        if (ALLOWED_ORIGINS.includes(origin)) return cb(null, true);
        return cb(new Error("Origin not allowed by CORS"));
      },
      exposedHeaders: ["Mcp-Session-Id"],
      allowedHeaders: ["Content-Type", "Authorization", "x-api-key", "Mcp-Session-Id"],
    })
  );

  app.get("/health", (_req, res) => {
    res.json({ ok: true, service: "leadflow-mcp-server", dataSource: dataSource(), time: new Date().toISOString() });
  });

  // Stateless Streamable HTTP MCP endpoint.
  app.post("/mcp", async (req, res) => {
    if (!isAuthorized(req)) {
      res.status(401).json({ error: "Unauthorized. Provide a valid Bearer token in the Authorization header." });
      return;
    }

    const server = buildServer();
    const transport = new StreamableHTTPServerTransport({
      sessionIdGenerator: undefined,
      enableJsonResponse: true,
    });

    res.on("close", () => {
      transport.close();
      server.close();
    });

    try {
      await server.connect(transport);
      await transport.handleRequest(req, res, req.body);
    } catch (error) {
      console.error("MCP request error:", error);
      if (!res.headersSent) {
        res.status(500).json({ error: "Internal MCP server error" });
      }
    }
  });

  app.get("/mcp", (_req, res) => {
    res.status(405).json({ error: "Method not allowed. Use POST for stateless MCP requests." });
  });
  app.delete("/mcp", (_req, res) => {
    res.status(405).json({ error: "Method not allowed. This server runs in stateless mode." });
  });

  app.listen(PORT, () => {
    console.log(`LeadFlow MCP server listening on http://localhost:${PORT}`);
    console.log(`MCP endpoint: http://localhost:${PORT}/mcp`);
    console.log(`Health check:  http://localhost:${PORT}/health`);
    console.log(`Data source:  ${dataSource()}`);
    if (!MCP_API_KEY) {
      console.warn("WARNING: MCP_API_KEY is not set. Requests will be rejected unless MCP_ALLOW_INSECURE_LOCAL=true and called from localhost.");
    }
  });
}

main().catch((err) => {
  console.error("Failed to start MCP server:", err);
  process.exit(1);
});
