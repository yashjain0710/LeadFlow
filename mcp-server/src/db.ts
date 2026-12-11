import { createClient, SupabaseClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";

export type LeadStatus = "new" | "contacted" | "qualified" | "proposal" | "won" | "lost";

export interface Company {
  id: string;
  company_name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  created_at: string;
}
export interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company_id: string | null;
  company?: Company | null;
  deal_value: number;
  status: LeadStatus;
  source: string | null;
  assigned_to: string | null;
  notes: string | null;
  last_contacted: string | null;
  created_at: string;
  updated_at: string;
}
export interface FollowUp {
  id: string;
  lead_id: string;
  title: string;
  notes: string | null;
  due_date: string;
  completed: boolean;
  created_at: string;
  lead?: any;
}
export interface Activity {
  id: string;
  lead_id: string | null;
  activity_type: string;
  description: string;
  created_at: string;
}

type DbShape = { companies: Company[]; leads: Lead[]; followups: FollowUp[]; activities: Activity[] };

const DATA_PATH = process.env.LOCAL_DATA_PATH
  ? path.resolve(process.env.LOCAL_DATA_PATH)
  : path.resolve(process.cwd(), "../.data/leadflow.json");

let writeQueue: Promise<void> = Promise.resolve();
const nowIso = () => new Date().toISOString();
const uid = () => randomUUID();

function useSupabase() {
  return !!(process.env.SUPABASE_URL && process.env.SUPABASE_SERVICE_ROLE_KEY);
}
function sb(): SupabaseClient {
  return createClient(process.env.SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
export function dataSource() {
  return useSupabase() ? "supabase" : "local";
}

function ensureFile() {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_PATH)) {
    const empty: DbShape = { companies: [], leads: [], followups: [], activities: [] };
    fs.writeFileSync(DATA_PATH, JSON.stringify(empty, null, 2), "utf-8");
  }
}
function readDb(): DbShape {
  ensureFile();
  return JSON.parse(fs.readFileSync(DATA_PATH, "utf-8")) as DbShape;
}
async function writeDb(mutator: (db: DbShape) => void | Promise<void>): Promise<DbShape> {
  const run = async () => {
    const db = readDb();
    await mutator(db);
    fs.writeFileSync(DATA_PATH, JSON.stringify(db, null, 2), "utf-8");
    return db;
  };
  const next = writeQueue.then(run, run);
  writeQueue = next.then(() => undefined, () => undefined);
  return next;
}

function hydrateLead(lead: Lead, companies: Company[]): Lead {
  return { ...lead, company: companies.find((c) => c.id === lead.company_id) || null };
}
function hydrateFollowUp(f: FollowUp, leads: Lead[], companies: Company[]): FollowUp {
  const lead = leads.find((l) => l.id === f.lead_id) || null;
  const company = lead ? companies.find((c) => c.id === lead.company_id) || null : null;
  return { ...f, lead: lead ? { id: lead.id, name: lead.name, company_id: lead.company_id, company: company ? { company_name: company.company_name } : null } : null };
}

async function resolveCompanyId(name: string | null | undefined, explicitId?: string | null): Promise<string | null> {
  if (explicitId) return explicitId;
  if (!name?.trim()) return null;
  if (useSupabase()) {
    const client = sb();
    const { data: existing } = await client.from("companies").select("id").ilike("company_name", name.trim()).maybeSingle();
    if (existing?.id) return existing.id as string;
    const { data, error } = await client.from("companies").insert({ company_name: name.trim() }).select("id").single();
    if (error) throw new Error(error.message);
    return (data as any).id;
  }
  return null; // local handled inline
}

export async function createLead(input: {
  name: string; email?: string | null; phone?: string | null; company_name?: string | null; company_id?: string | null;
  deal_value?: number; status?: LeadStatus; source?: string | null; assigned_to?: string | null; notes?: string | null; last_contacted?: string | null;
}): Promise<Lead> {
  const name = input.name?.trim();
  if (!name) throw new Error("name is required");
  const deal = Number(input.deal_value ?? 0);
  if (Number.isNaN(deal) || deal < 0) throw new Error("deal_value must be a non-negative number");
  const allowed: LeadStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];
  const status = (input.status || "new") as LeadStatus;
  if (!allowed.includes(status)) throw new Error(`status must be one of: ${allowed.join(", ")}`);

  if (useSupabase()) {
    const client = sb();
    let company_id = input.company_id || null;
    if (!company_id && input.company_name) company_id = await resolveCompanyId(input.company_name, null);
    const payload = {
      name,
      email: input.email || null,
      phone: input.phone || null,
      company_id,
      deal_value: deal,
      status,
      source: input.source || null,
      assigned_to: input.assigned_to || null,
      notes: input.notes || null,
      last_contacted: input.last_contacted || null,
      updated_at: nowIso(),
    };
    const { data, error } = await client.from("leads").insert(payload).select("*, company:companies(*)").single();
    if (error) throw new Error(error.message);
    await client.from("activities").insert({ lead_id: (data as any).id, activity_type: "lead_created", description: `New lead ${name} was created via MCP` });
    return data as Lead;
  }

  let created!: Lead;
  await writeDb((db) => {
    let company_id = input.company_id || null;
    if (!company_id && input.company_name?.trim()) {
      const found = db.companies.find((c) => c.company_name.toLowerCase() === input.company_name!.trim().toLowerCase());
      if (found) company_id = found.id;
      else {
        const c: Company = { id: uid(), company_name: input.company_name!.trim(), website: null, industry: null, location: null, created_at: nowIso() };
        db.companies.push(c);
        company_id = c.id;
      }
    }
    created = {
      id: uid(), name, email: input.email || null, phone: input.phone || null, company_id,
      deal_value: deal, status, source: input.source || null, assigned_to: input.assigned_to || null,
      notes: input.notes || null, last_contacted: input.last_contacted || null, created_at: nowIso(), updated_at: nowIso(),
    };
    db.leads.push(created);
    db.activities.unshift({ id: uid(), lead_id: created.id, activity_type: "lead_created", description: `New lead ${name} was created via MCP`, created_at: nowIso() });
  });
  const db = readDb();
  return hydrateLead(created, db.companies);
}

export async function listLeads(filters?: { status?: LeadStatus; search?: string; limit?: number }) {
  if (useSupabase()) {
    const client = sb();
    let q = client.from("leads").select("*, company:companies(*)").order("created_at", { ascending: false });
    if (filters?.status) q = q.eq("status", filters.status);
    if (filters?.search) q = q.or(`name.ilike.%${filters.search}%,email.ilike.%${filters.search}%`);
    if (filters?.limit) q = q.limit(filters.limit);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return (data || []) as Lead[];
  }
  const db = readDb();
  let list = db.leads.map((l) => hydrateLead(l, db.companies)).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
  if (filters?.status) list = list.filter((l) => l.status === filters.status);
  if (filters?.search) {
    const s = filters.search.toLowerCase();
    list = list.filter((l) => [l.name, l.email, l.company?.company_name].some((v) => String(v || "").toLowerCase().includes(s)));
  }
  if (filters?.limit) list = list.slice(0, filters.limit);
  return list;
}

export async function getLead(id: string): Promise<Lead | null> {
  if (useSupabase()) {
    const client = sb();
    const { data, error } = await client.from("leads").select("*, company:companies(*)").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Lead) || null;
  }
  const db = readDb();
  const lead = db.leads.find((l) => l.id === id);
  return lead ? hydrateLead(lead, db.companies) : null;
}

export async function updateLead(id: string, input: Partial<{
  name: string; email: string | null; phone: string | null; company_name: string | null; company_id: string | null;
  deal_value: number; status: LeadStatus; source: string | null; assigned_to: string | null; notes: string | null; last_contacted: string | null;
}>): Promise<Lead> {
  if (useSupabase()) {
    const client = sb();
    const existing = await getLead(id);
    if (!existing) throw new Error("Lead not found");
    const patch: any = { updated_at: nowIso() };
    for (const k of ["name","email","phone","source","assigned_to","notes","last_contacted","company_id"] as const) {
      if (input[k] !== undefined) patch[k] = (input[k] as any) || null;
    }
    if (input.deal_value !== undefined) patch.deal_value = Number(input.deal_value);
    if (input.status !== undefined) patch.status = input.status;
    if (input.company_name && !input.company_id) patch.company_id = await resolveCompanyId(input.company_name, null);
    const { data, error } = await client.from("leads").update(patch).eq("id", id).select("*, company:companies(*)").single();
    if (error) throw new Error(error.message);
    if (input.status && input.status !== existing.status) {
      await client.from("activities").insert({ lead_id: id, activity_type: "status_changed", description: `${(data as any).name} moved to ${input.status}` });
    }
    return data as Lead;
  }
  let updated!: Lead;
  await writeDb((db) => {
    const idx = db.leads.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error("Lead not found");
    const existing = db.leads[idx];
    let company_id = existing.company_id;
    if (input.company_id !== undefined) company_id = input.company_id || null;
    else if (input.company_name?.trim()) {
      const found = db.companies.find((c) => c.company_name.toLowerCase() === input.company_name!.trim().toLowerCase());
      if (found) company_id = found.id;
      else { const c: Company = { id: uid(), company_name: input.company_name!.trim(), website: null, industry: null, location: null, created_at: nowIso() }; db.companies.push(c); company_id = c.id; }
    }
    updated = {
      ...existing,
      name: input.name ?? existing.name,
      email: input.email !== undefined ? (input.email || null) : existing.email,
      phone: input.phone !== undefined ? (input.phone || null) : existing.phone,
      company_id,
      deal_value: input.deal_value !== undefined ? Number(input.deal_value) : existing.deal_value,
      status: (input.status as LeadStatus) ?? existing.status,
      source: input.source !== undefined ? (input.source || null) : existing.source,
      assigned_to: input.assigned_to !== undefined ? (input.assigned_to || null) : existing.assigned_to,
      notes: input.notes !== undefined ? (input.notes || null) : existing.notes,
      last_contacted: input.last_contacted !== undefined ? (input.last_contacted || null) : existing.last_contacted,
      updated_at: nowIso(),
    };
    db.leads[idx] = updated;
    if (input.status && input.status !== existing.status) {
      db.activities.unshift({ id: uid(), lead_id: id, activity_type: "status_changed", description: `${updated.name} moved to ${input.status}`, created_at: nowIso() });
    }
  });
  const db = readDb();
  return hydrateLead(updated, db.companies);
}

export async function deleteLead(id: string) {
  if (useSupabase()) {
    const client = sb();
    const existing = await getLead(id);
    if (!existing) throw new Error("Lead not found");
    const { error } = await client.from("leads").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await client.from("activities").insert({ lead_id: null, activity_type: "lead_deleted", description: `Lead ${existing.name} was deleted via MCP` });
    return { deleted: true, id, name: existing.name };
  }
  let name = id;
  await writeDb((db) => {
    const existing = db.leads.find((l) => l.id === id);
    if (!existing) throw new Error("Lead not found");
    name = existing.name;
    db.leads = db.leads.filter((l) => l.id !== id);
    db.followups = db.followups.filter((f) => f.lead_id !== id);
    db.activities.unshift({ id: uid(), lead_id: null, activity_type: "lead_deleted", description: `Lead ${name} was deleted via MCP`, created_at: nowIso() });
  });
  return { deleted: true, id, name };
}

export async function createFollowUp(input: { lead_id: string; title: string; notes?: string | null; due_date: string; completed?: boolean }) {
  if (!input.lead_id) throw new Error("lead_id is required");
  if (!input.title?.trim()) throw new Error("title is required");
  if (!input.due_date) throw new Error("due_date is required");
  // basic ISO/date validation
  const d = new Date(input.due_date);
  if (Number.isNaN(d.getTime())) throw new Error("due_date must be a valid date (ISO 8601 recommended)");

  if (useSupabase()) {
    const client = sb();
    const lead = await getLead(input.lead_id);
    if (!lead) throw new Error("Lead not found");
    const { data, error } = await client.from("followups").insert({
      lead_id: input.lead_id,
      title: input.title.trim(),
      notes: input.notes || null,
      due_date: d.toISOString(),
      completed: !!input.completed,
    }).select("*, lead:leads(id,name,company_id,company:companies(company_name))").single();
    if (error) throw new Error(error.message);
    await client.from("activities").insert({ lead_id: input.lead_id, activity_type: "followup_created", description: `Follow-up scheduled: ${input.title.trim()}` });
    return data;
  }
  let created!: FollowUp;
  await writeDb((db) => {
    const lead = db.leads.find((l) => l.id === input.lead_id);
    if (!lead) throw new Error("Lead not found");
    created = { id: uid(), lead_id: input.lead_id, title: input.title.trim(), notes: input.notes || null, due_date: d.toISOString(), completed: !!input.completed, created_at: nowIso() };
    db.followups.push(created);
    db.activities.unshift({ id: uid(), lead_id: input.lead_id, activity_type: "followup_created", description: `Follow-up scheduled: ${input.title.trim()}`, created_at: nowIso() });
  });
  const db = readDb();
  return hydrateFollowUp(created, db.leads, db.companies);
}

export async function listFollowUps(filters?: { lead_id?: string; completed?: boolean; overdue_only?: boolean }) {
  if (useSupabase()) {
    const client = sb();
    let q = client.from("followups").select("*, lead:leads(id,name,company_id,company:companies(company_name))").order("due_date", { ascending: true });
    if (filters?.lead_id) q = q.eq("lead_id", filters.lead_id);
    if (filters?.completed !== undefined) q = q.eq("completed", filters.completed);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    let list = (data || []) as FollowUp[];
    if (filters?.overdue_only) {
      const today = new Date(); today.setHours(0,0,0,0);
      list = list.filter((f) => !f.completed && new Date(f.due_date) < today);
    }
    return list;
  }
  const db = readDb();
  let list = db.followups.map((f) => hydrateFollowUp(f, db.leads, db.companies)).sort((a, b) => +new Date(a.due_date) - +new Date(b.due_date));
  if (filters?.lead_id) list = list.filter((f) => f.lead_id === filters.lead_id);
  if (filters?.completed !== undefined) list = list.filter((f) => f.completed === filters.completed);
  if (filters?.overdue_only) {
    const today = new Date(); today.setHours(0,0,0,0);
    list = list.filter((f) => !f.completed && new Date(f.due_date) < today);
  }
  return list;
}

export async function completeFollowUp(id: string, completed = true) {
  if (useSupabase()) {
    const client = sb();
    const { data, error } = await client.from("followups").update({ completed }).eq("id", id).select("*, lead:leads(id,name,company_id,company:companies(company_name))").single();
    if (error) throw new Error(error.message);
    return data;
  }
  let updated!: FollowUp;
  await writeDb((db) => {
    const idx = db.followups.findIndex((f) => f.id === id);
    if (idx === -1) throw new Error("Follow-up not found");
    db.followups[idx] = { ...db.followups[idx], completed };
    updated = db.followups[idx];
  });
  const db = readDb();
  return hydrateFollowUp(updated, db.leads, db.companies);
}

export async function getDashboardStats() {
  const [leads, followups] = await Promise.all([listLeads(), listFollowUps()]);
  const totalLeads = leads.length;
  const newLeads = leads.filter((l) => l.status === "new").length;
  const wonLeads = leads.filter((l) => l.status === "won");
  const wonDeals = wonLeads.length;
  const wonValue = wonLeads.reduce((s, l) => s + Number(l.deal_value || 0), 0);
  const pipelineValue = leads.filter((l) => !["won", "lost"].includes(l.status)).reduce((s, l) => s + Number(l.deal_value || 0), 0);
  const closed = leads.filter((l) => ["won", "lost"].includes(l.status)).length;
  const conversionRate = closed > 0 ? Math.round((wonDeals / closed) * 100) : 0;
  const statusCounts: Record<string, number> = { new: 0, contacted: 0, qualified: 0, proposal: 0, won: 0, lost: 0 };
  for (const l of leads) statusCounts[l.status] = (statusCounts[l.status] || 0) + 1;
  const overdueCount = followups.filter((f) => !f.completed && new Date(f.due_date) < new Date(new Date().toDateString())).length;
  const upcomingCount = followups.filter((f) => !f.completed && new Date(f.due_date) >= new Date(new Date().toDateString())).length;
  return { totalLeads, newLeads, wonDeals, wonValue, pipelineValue, conversionRate, statusCounts, overdueFollowUps: overdueCount, upcomingFollowUps: upcomingCount, dataSource: dataSource() };
}

export async function getSalesPipeline() {
  const leads = await listLeads();
  const stages: LeadStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];
  return stages.map((stage) => {
    const stageLeads = leads.filter((l) => l.status === stage);
    return {
      stage,
      count: stageLeads.length,
      total_value: stageLeads.reduce((s, l) => s + Number(l.deal_value || 0), 0),
      leads: stageLeads.map((l) => ({ id: l.id, name: l.name, company: l.company?.company_name || null, deal_value: l.deal_value, source: l.source, assigned_to: l.assigned_to })),
    };
  });
}
