import { createClient, SupabaseClient } from "@supabase/supabase-js";
import fs from "fs";
import path from "path";
import { randomUUID } from "crypto";
import type { Activity, Company, DashboardStats, FollowUp, FollowUpInput, Lead, LeadInput, LeadStatus } from "@/types";

type DbShape = {
  companies: Company[];
  leads: Lead[];
  followups: FollowUp[];
  activities: Activity[];
};

const DATA_PATH = process.env.LOCAL_DATA_PATH
  ? path.resolve(process.env.LOCAL_DATA_PATH)
  : path.join(process.cwd(), ".data", "leadflow.json");

let writeQueue: Promise<void> = Promise.resolve();

function nowIso() {
  return new Date().toISOString();
}

function daysFromNow(n: number) {
  const d = new Date();
  d.setDate(d.getDate() + n);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

function daysAgo(n: number) {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(10, 0, 0, 0);
  return d.toISOString();
}

function seedData(): DbShape {
  const companies: Company[] = [
    { id: "c1", company_name: "Acme Technologies", website: "https://acme.tech", industry: "SaaS", location: "Bengaluru, India", created_at: daysAgo(40) },
    { id: "c2", company_name: "Nimbus Labs", website: "https://nimbuslabs.io", industry: "Fintech", location: "Mumbai, India", created_at: daysAgo(32) },
    { id: "c3", company_name: "Vertex Systems", website: "https://vertexsys.com", industry: "Enterprise Software", location: "Delhi, India", created_at: daysAgo(25) },
    { id: "c4", company_name: "Bluewave Retail", website: "https://bluewaveretail.com", industry: "Retail", location: "Pune, India", created_at: daysAgo(20) },
    { id: "c5", company_name: "Summit Health", website: "https://summithealth.in", industry: "Healthcare", location: "Hyderabad, India", created_at: daysAgo(14) },
  ];

  const leads: Lead[] = [
    { id: "l1", name: "Priya Nair", email: "priya.nair@acme.tech", phone: "+91 98765 43210", company_id: "c1", deal_value: 180000, status: "qualified", source: "Website", assigned_to: "Anita Rao", notes: "Interested in annual plan. Asked for security docs.", last_contacted: daysAgo(2), created_at: daysAgo(18), updated_at: daysAgo(2) },
    { id: "l2", name: "Rohan Mehta", email: "rohan@nimbuslabs.io", phone: "+91 91234 56780", company_id: "c2", deal_value: 320000, status: "proposal", source: "Referral", assigned_to: "Karan Singh", notes: "Proposal sent on Tuesday. Waiting for procurement.", last_contacted: daysAgo(1), created_at: daysAgo(15), updated_at: daysAgo(1) },
    { id: "l3", name: "Sarah Collins", email: "sarah.collins@vertexsys.com", phone: "+1 415 555 0192", company_id: "c3", deal_value: 450000, status: "won", source: "LinkedIn", assigned_to: "Anita Rao", notes: "Closed annual contract.", last_contacted: daysAgo(5), created_at: daysAgo(30), updated_at: daysAgo(5) },
    { id: "l4", name: "Arjun Patel", email: "arjun@bluewaveretail.com", phone: "+91 99887 76655", company_id: "c4", deal_value: 95000, status: "new", source: "Inbound", assigned_to: "Maya Iyer", notes: "Requested demo next week.", last_contacted: null, created_at: daysAgo(1), updated_at: daysAgo(1) },
    { id: "l5", name: "Neha Kapoor", email: "neha.kapoor@summithealth.in", phone: "+91 98111 22334", company_id: "c5", deal_value: 210000, status: "contacted", source: "Event", assigned_to: "Karan Singh", notes: "Had intro call. Needs team pricing.", last_contacted: daysAgo(3), created_at: daysAgo(7), updated_at: daysAgo(3) },
    { id: "l6", name: "Vikram Shah", email: "vikram@acme.tech", phone: "+91 90000 11223", company_id: "c1", deal_value: 75000, status: "lost", source: "Cold outreach", assigned_to: "Maya Iyer", notes: "Went with competitor due to timing.", last_contacted: daysAgo(10), created_at: daysAgo(22), updated_at: daysAgo(10) },
    { id: "l7", name: "Ananya Gupta", email: "ananya.gupta@nimbuslabs.io", phone: "+91 93456 78123", company_id: "c2", deal_value: 160000, status: "qualified", source: "Website", assigned_to: "Anita Rao", notes: "Evaluating integration options.", last_contacted: daysAgo(4), created_at: daysAgo(12), updated_at: daysAgo(4) },
    { id: "l8", name: "Daniel Kim", email: "daniel.kim@vertexsys.com", phone: "+1 628 555 0148", company_id: "c3", deal_value: 280000, status: "contacted", source: "Referral", assigned_to: "Karan Singh", notes: "Follow up after product demo.", last_contacted: daysAgo(6), created_at: daysAgo(9), updated_at: daysAgo(6) },
  ];

  const followups: FollowUp[] = [
    { id: "f1", lead_id: "l1", title: "Share security documentation", notes: "Send SOC2 summary and DPA.", due_date: daysFromNow(1), completed: false, created_at: daysAgo(2) },
    { id: "f2", lead_id: "l2", title: "Check on proposal status", notes: "Procurement review expected this week.", due_date: daysFromNow(0), completed: false, created_at: daysAgo(1) },
    { id: "f3", lead_id: "l4", title: "Schedule product demo", notes: "Customer asked for next-week demo.", due_date: daysFromNow(3), completed: false, created_at: daysAgo(1) },
    { id: "f4", lead_id: "l5", title: "Send team pricing", notes: "Include 25-seat tier.", due_date: daysAgo(1), completed: false, created_at: daysAgo(3) },
    { id: "f5", lead_id: "l8", title: "Post-demo follow-up call", notes: "Confirm technical fit.", due_date: daysFromNow(2), completed: false, created_at: daysAgo(6) },
    { id: "f6", lead_id: "l3", title: "Onboarding kickoff", notes: "Kickoff completed.", due_date: daysAgo(4), completed: true, created_at: daysAgo(6) },
  ];

  const activities: Activity[] = [
    { id: "a1", lead_id: "l4", activity_type: "lead_created", description: "New lead Arjun Patel was created", created_at: daysAgo(1) },
    { id: "a2", lead_id: "l2", activity_type: "status_changed", description: "Rohan Mehta moved to Proposal", created_at: daysAgo(1) },
    { id: "a3", lead_id: "l1", activity_type: "note_added", description: "Note added for Priya Nair", created_at: daysAgo(2) },
    { id: "a4", lead_id: "l5", activity_type: "followup_created", description: "Follow-up scheduled for Neha Kapoor", created_at: daysAgo(3) },
    { id: "a5", lead_id: "l3", activity_type: "deal_won", description: "Deal won with Sarah Collins (â‚¹4,50,000)", created_at: daysAgo(5) },
    { id: "a6", lead_id: "l8", activity_type: "lead_contacted", description: "Intro call completed with Daniel Kim", created_at: daysAgo(6) },
  ];

  return { companies, leads, followups, activities };
}

function ensureDataFile(): void {
  const dir = path.dirname(DATA_PATH);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  if (!fs.existsSync(DATA_PATH)) {
    fs.writeFileSync(DATA_PATH, JSON.stringify(seedData(), null, 2), "utf-8");
  }
}

function readDb(): DbShape {
  ensureDataFile();
  const raw = fs.readFileSync(DATA_PATH, "utf-8");
  return JSON.parse(raw) as DbShape;
}

async function writeDb(mutator: (db: DbShape) => DbShape | void): Promise<DbShape> {
  // serialize writes
  const run = async () => {
    const db = readDb();
    const result = mutator(db) || db;
    fs.writeFileSync(DATA_PATH, JSON.stringify(result, null, 2), "utf-8");
    return result;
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
  return {
    ...f,
    lead: lead ? { id: lead.id, name: lead.name, company_id: lead.company_id, company: company ? { company_name: company.company_name } : null } : null,
  };
}

function hasSupabase(): boolean {
  return !!(process.env.NEXT_PUBLIC_SUPABASE_URL && (process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY));
}

function getSupabase(): SupabaseClient {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY || process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!;
  return createClient(url, key, { auth: { persistSession: false, autoRefreshToken: false } });
}

export function getDataSource(): "supabase" | "local" {
  return hasSupabase() ? "supabase" : "local";
}

// ---------- Companies ----------
export async function listCompanies(): Promise<(Company & { lead_count: number; total_value: number })[]> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data: companies, error } = await sb.from("companies").select("*").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    const { data: leads } = await sb.from("leads").select("id, company_id, deal_value");
    return (companies || []).map((c: Company) => {
      const cl = (leads || []).filter((l: { company_id?: string | null }) => l.company_id === c.id);
      return { ...c, lead_count: cl.length, total_value: cl.reduce((s: number, l: { deal_value?: number }) => s + Number(l.deal_value || 0), 0) };
    });
  }
  const db = readDb();
  return db.companies
    .map((c) => {
      const cl = db.leads.filter((l) => l.company_id === c.id);
      return { ...c, lead_count: cl.length, total_value: cl.reduce((s, l) => s + Number(l.deal_value || 0), 0) };
    })
    .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}

export async function createCompany(input: { company_name: string; website?: string | null; industry?: string | null; location?: string | null }): Promise<Company> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("companies").insert({ ...input }).select().single();
    if (error) throw new Error(error.message);
    return data as Company;
  }
  let created!: Company;
  await writeDb((db) => {
    created = { id: randomUUID(), company_name: input.company_name, website: input.website || null, industry: input.industry || null, location: input.location || null, created_at: nowIso() };
    db.companies.push(created);
  });
  return created;
}

// ---------- Leads ----------
export async function listLeads(): Promise<Lead[]> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("leads").select("*, company:companies(*)").order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return (data || []) as Lead[];
  }
  const db = readDb();
  return db.leads.map((l) => hydrateLead(l, db.companies)).sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at));
}

export async function getLead(id: string): Promise<Lead | null> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("leads").select("*, company:companies(*)").eq("id", id).maybeSingle();
    if (error) throw new Error(error.message);
    return (data as Lead) || null;
  }
  const db = readDb();
  const lead = db.leads.find((l) => l.id === id);
  return lead ? hydrateLead(lead, db.companies) : null;
}

async function resolveCompanyId(input: { company_id?: string | null; company_name?: string | null }, db?: DbShape): Promise<string | null> {
  if (input.company_id) return input.company_id;
  if (!input.company_name) return null;
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data: existing } = await sb.from("companies").select("id").ilike("company_name", input.company_name).maybeSingle();
    if (existing?.id) return existing.id as string;
    const { data: created, error } = await sb.from("companies").insert({ company_name: input.company_name }).select("id").single();
    if (error) throw new Error(error.message);
    return created.id as string;
  }
  // local
  const local = db!;
  const existing = local.companies.find((c) => c.company_name.toLowerCase() === input.company_name!.toLowerCase());
  if (existing) return existing.id;
  const company: Company = { id: randomUUID(), company_name: input.company_name, website: null, industry: null, location: null, created_at: nowIso() };
  local.companies.push(company);
  return company.id;
}

export async function createLead(input: LeadInput): Promise<Lead> {
  const name = input.name?.trim();
  if (!name) throw new Error("Name is required");
  const deal = Number(input.deal_value || 0);
  if (Number.isNaN(deal) || deal < 0) throw new Error("Deal value must be a non-negative number");
  const status = (input.status || "new") as LeadStatus;
  const allowed: LeadStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];
  if (!allowed.includes(status)) throw new Error("Invalid status");

  if (hasSupabase()) {
    const sb = getSupabase();
    const company_id = await resolveCompanyId(input);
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
    const { data, error } = await sb.from("leads").insert(payload).select("*, company:companies(*)").single();
    if (error) throw new Error(error.message);
    await sb.from("activities").insert({ lead_id: (data as { id: string }).id, activity_type: "lead_created", description: `New lead ${name} was created` });
    return data as Lead;
  }

  let created!: Lead;
  await writeDb((db) => {
    // resolve company synchronously inside mutation
    let cid: string | null = input.company_id || null;
    if (!cid && input.company_name) {
      const existing = db.companies.find((c) => c.company_name.toLowerCase() === input.company_name!.toLowerCase());
      if (existing) cid = existing.id;
      else {
        const company: Company = { id: randomUUID(), company_name: input.company_name, website: null, industry: null, location: null, created_at: nowIso() };
        db.companies.push(company);
        cid = company.id;
      }
    }
    created = {
      id: randomUUID(),
      name,
      email: input.email || null,
      phone: input.phone || null,
      company_id: cid,
      deal_value: deal,
      status,
      source: input.source || null,
      assigned_to: input.assigned_to || null,
      notes: input.notes || null,
      last_contacted: input.last_contacted || null,
      created_at: nowIso(),
      updated_at: nowIso(),
    };
    db.leads.push(created);
    db.activities.unshift({ id: randomUUID(), lead_id: created.id, activity_type: "lead_created", description: `New lead ${name} was created`, created_at: nowIso() });
  });
  const db = readDb();
  return hydrateLead(created, db.companies);
}

export async function updateLead(id: string, input: Partial<LeadInput>): Promise<Lead> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const existing = await getLead(id);
    if (!existing) throw new Error("Lead not found");
    const patch: Record<string, unknown> = { updated_at: nowIso() };
    if (input.name !== undefined) patch.name = input.name;
    if (input.email !== undefined) patch.email = input.email || null;
    if (input.phone !== undefined) patch.phone = input.phone || null;
    if (input.deal_value !== undefined) patch.deal_value = Number(input.deal_value);
    if (input.status !== undefined) patch.status = input.status;
    if (input.source !== undefined) patch.source = input.source || null;
    if (input.assigned_to !== undefined) patch.assigned_to = input.assigned_to || null;
    if (input.notes !== undefined) patch.notes = input.notes || null;
    if (input.last_contacted !== undefined) patch.last_contacted = input.last_contacted || null;
    if (input.company_id !== undefined) patch.company_id = input.company_id || null;
    if (input.company_name && !input.company_id) patch.company_id = await resolveCompanyId(input);
    const { data, error } = await sb.from("leads").update(patch).eq("id", id).select("*, company:companies(*)").single();
    if (error) throw new Error(error.message);
    if (input.status && input.status !== existing.status) {
      await sb.from("activities").insert({ lead_id: id, activity_type: "status_changed", description: `${(data as { name: string }).name} moved to ${statusLabelLocal(input.status)}` });
    }
    return data as Lead;
  }

  let updated!: Lead;
  await writeDb((db) => {
    const idx = db.leads.findIndex((l) => l.id === id);
    if (idx === -1) throw new Error("Lead not found");
    const existing = db.leads[idx];
    let cid = existing.company_id;
    if (input.company_id !== undefined) cid = input.company_id || null;
    else if (input.company_name) {
      const found = db.companies.find((c) => c.company_name.toLowerCase() === input.company_name!.toLowerCase());
      if (found) cid = found.id;
      else {
        const company: Company = { id: randomUUID(), company_name: input.company_name, website: null, industry: null, location: null, created_at: nowIso() };
        db.companies.push(company);
        cid = company.id;
      }
    }
    const next: Lead = {
      ...existing,
      name: input.name ?? existing.name,
      email: input.email !== undefined ? (input.email || null) : existing.email,
      phone: input.phone !== undefined ? (input.phone || null) : existing.phone,
      company_id: cid,
      deal_value: input.deal_value !== undefined ? Number(input.deal_value) : existing.deal_value,
      status: (input.status as LeadStatus) ?? existing.status,
      source: input.source !== undefined ? (input.source || null) : existing.source,
      assigned_to: input.assigned_to !== undefined ? (input.assigned_to || null) : existing.assigned_to,
      notes: input.notes !== undefined ? (input.notes || null) : existing.notes,
      last_contacted: input.last_contacted !== undefined ? (input.last_contacted || null) : existing.last_contacted,
      updated_at: nowIso(),
    };
    db.leads[idx] = next;
    if (input.status && input.status !== existing.status) {
      db.activities.unshift({ id: randomUUID(), lead_id: id, activity_type: "status_changed", description: `${next.name} moved to ${statusLabelLocal(input.status)}`, created_at: nowIso() });
    }
    updated = next;
  });
  const db = readDb();
  return hydrateLead(updated, db.companies);
}

function statusLabelLocal(s: string) { return s.charAt(0).toUpperCase() + s.slice(1); }

export async function deleteLead(id: string): Promise<void> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const existing = await getLead(id);
    const { error } = await sb.from("leads").delete().eq("id", id);
    if (error) throw new Error(error.message);
    await sb.from("activities").insert({ lead_id: null, activity_type: "lead_deleted", description: `Lead ${existing?.name || id} was deleted` });
    return;
  }
  await writeDb((db) => {
    const existing = db.leads.find((l) => l.id === id);
    db.leads = db.leads.filter((l) => l.id !== id);
    db.followups = db.followups.filter((f) => f.lead_id !== id);
    db.activities.unshift({ id: randomUUID(), lead_id: null, activity_type: "lead_deleted", description: `Lead ${existing?.name || id} was deleted`, created_at: nowIso() });
  });
}

// ---------- Follow-ups ----------
export async function listFollowUps(): Promise<FollowUp[]> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("followups").select("*, lead:leads(id,name,company_id,company:companies(company_name))").order("due_date", { ascending: true });
    if (error) throw new Error(error.message);
    return (data || []) as FollowUp[];
  }
  const db = readDb();
  return db.followups
    .map((f) => hydrateFollowUp(f, db.leads, db.companies))
    .sort((a, b) => +new Date(a.due_date) - +new Date(b.due_date));
}

export async function createFollowUp(input: FollowUpInput): Promise<FollowUp> {
  if (!input.lead_id) throw new Error("lead_id is required");
  if (!input.title?.trim()) throw new Error("title is required");
  if (!input.due_date) throw new Error("due_date is required");

  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("followups").insert({
      lead_id: input.lead_id,
      title: input.title.trim(),
      notes: input.notes || null,
      due_date: input.due_date,
      completed: !!input.completed,
    }).select("*, lead:leads(id,name,company_id,company:companies(company_name))").single();
    if (error) throw new Error(error.message);
    await sb.from("activities").insert({ lead_id: input.lead_id, activity_type: "followup_created", description: `Follow-up scheduled: ${input.title.trim()}` });
    return data as FollowUp;
  }

  let created!: FollowUp;
  await writeDb((db) => {
    const lead = db.leads.find((l) => l.id === input.lead_id);
    if (!lead) throw new Error("Lead not found");
    created = { id: randomUUID(), lead_id: input.lead_id, title: input.title.trim(), notes: input.notes || null, due_date: input.due_date, completed: !!input.completed, created_at: nowIso() };
    db.followups.push(created);
    db.activities.unshift({ id: randomUUID(), lead_id: input.lead_id, activity_type: "followup_created", description: `Follow-up scheduled: ${input.title.trim()}`, created_at: nowIso() });
  });
  const db = readDb();
  return hydrateFollowUp(created, db.leads, db.companies);
}

export async function completeFollowUp(id: string, completed = true): Promise<FollowUp> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data, error } = await sb.from("followups").update({ completed }).eq("id", id).select("*, lead:leads(id,name,company_id,company:companies(company_name))").single();
    if (error) throw new Error(error.message);
    return data as FollowUp;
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

export async function deleteFollowUp(id: string): Promise<void> {
  if (hasSupabase()) {
    const sb = getSupabase();
    const { error } = await sb.from("followups").delete().eq("id", id);
    if (error) throw new Error(error.message);
    return;
  }
  await writeDb((db) => { db.followups = db.followups.filter((f) => f.id !== id); });
}

// ---------- Dashboard / Stats ----------
export async function getDashboardStats(): Promise<DashboardStats> {
  const [leads, followups] = await Promise.all([listLeads(), listFollowUps()]);
  // activities
  let activities: Activity[] = [];
  if (hasSupabase()) {
    const sb = getSupabase();
    const { data } = await sb.from("activities").select("*, lead:leads(id,name)").order("created_at", { ascending: false }).limit(10);
    activities = (data || []) as Activity[];
  } else {
    const db = readDb();
    activities = db.activities
      .map((a) => ({ ...a, lead: a.lead_id ? db.leads.find((l) => l.id === a.lead_id) ? { id: a.lead_id, name: db.leads.find((l) => l.id === a.lead_id)!.name } : null : null }))
      .sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at))
      .slice(0, 10);
  }

  const totalLeads = leads.length;
  const newLeads = leads.filter((l) => l.status === "new").length;
  const wonLeads = leads.filter((l) => l.status === "won");
  const wonDeals = wonLeads.length;
  const wonValue = wonLeads.reduce((s, l) => s + Number(l.deal_value || 0), 0);
  const pipelineValue = leads.filter((l) => !["won", "lost"].includes(l.status)).reduce((s, l) => s + Number(l.deal_value || 0), 0);
  const closed = leads.filter((l) => ["won", "lost"].includes(l.status)).length;
  const conversionRate = closed > 0 ? Math.round((wonDeals / closed) * 100) : 0;

  const statusCounts: Record<LeadStatus, number> = { new: 0, contacted: 0, qualified: 0, proposal: 0, won: 0, lost: 0 };
  for (const l of leads) statusCounts[l.status] = (statusCounts[l.status] || 0) + 1;

  // monthly series (last 6 months)
  const monthNames = ["Jan","Feb","Mar","Apr","May","Jun","Jul","Aug","Sep","Oct","Nov","Dec"];
  const monthlyLeads: { month: string; leads: number; won: number }[] = [];
  const now = new Date();
  for (let i = 5; i >= 0; i--) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const m = d.getMonth();
    const y = d.getFullYear();
    const monthLabel = `${monthNames[m]} ${String(y).slice(2)}`;
    const inMonth = leads.filter((l) => { const cd = new Date(l.created_at); return cd.getMonth() === m && cd.getFullYear() === y; });
    const wonInMonth = inMonth.filter((l) => l.status === "won").length;
    monthlyLeads.push({ month: monthLabel, leads: inMonth.length, won: wonInMonth });
  }

  const upcomingFollowUps = followups
    .filter((f) => !f.completed)
    .sort((a, b) => +new Date(a.due_date) - +new Date(b.due_date))
    .slice(0, 5);

  const recentLeads = [...leads].sort((a, b) => +new Date(b.created_at) - +new Date(a.created_at)).slice(0, 5);

  return { totalLeads, newLeads, wonDeals, pipelineValue, wonValue, conversionRate, statusCounts, recentLeads, upcomingFollowUps, recentActivity: activities, monthlyLeads };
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
      leads: stageLeads,
    };
  });
}



