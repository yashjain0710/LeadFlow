-- LeadFlow initial schema
-- Run this in Supabase SQL editor (or via supabase db push)

create extension if not exists "pgcrypto";

-- Companies
create table if not exists public.companies (
  id uuid primary key default gen_random_uuid(),
  company_name text not null,
  website text,
  industry text,
  location text,
  created_at timestamptz not null default now()
);

-- Leads
create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  email text,
  phone text,
  company_id uuid references public.companies(id) on delete set null,
  deal_value numeric(12,2) not null default 0 check (deal_value >= 0),
  status text not null default 'new' check (status in ('new','contacted','qualified','proposal','won','lost')),
  source text,
  assigned_to text,
  notes text,
  last_contacted timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Follow-ups
create table if not exists public.followups (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid not null references public.leads(id) on delete cascade,
  title text not null,
  notes text,
  due_date timestamptz not null,
  completed boolean not null default false,
  created_at timestamptz not null default now()
);

-- Activities
create table if not exists public.activities (
  id uuid primary key default gen_random_uuid(),
  lead_id uuid references public.leads(id) on delete set null,
  activity_type text not null,
  description text not null,
  created_at timestamptz not null default now()
);

-- Indexes
create index if not exists idx_leads_status on public.leads(status);
create index if not exists idx_leads_company_id on public.leads(company_id);
create index if not exists idx_leads_created_at on public.leads(created_at desc);
create index if not exists idx_followups_lead_id on public.followups(lead_id);
create index if not exists idx_followups_due_date on public.followups(due_date);
create index if not exists idx_followups_completed on public.followups(completed);
create index if not exists idx_activities_created_at on public.activities(created_at desc);

-- updated_at trigger
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trg_leads_updated_at on public.leads;
create trigger trg_leads_updated_at
before update on public.leads
for each row execute function public.set_updated_at();

-- Row Level Security (RLS)
-- For this demo, we enable RLS and allow authenticated service role access.
-- The MCP server and server-side app use the service role key (server-side only).
-- If you add Supabase Auth, replace these policies with user-scoped policies.

alter table public.companies enable row level security;
alter table public.leads enable row level security;
alter table public.followups enable row level security;
alter table public.activities enable row level security;

-- Permissive policies for authenticated users (adjust for production)
create policy "Allow authenticated read companies" on public.companies for select to authenticated using (true);
create policy "Allow authenticated write companies" on public.companies for all to authenticated using (true) with check (true);

create policy "Allow authenticated read leads" on public.leads for select to authenticated using (true);
create policy "Allow authenticated write leads" on public.leads for all to authenticated using (true) with check (true);

create policy "Allow authenticated read followups" on public.followups for select to authenticated using (true);
create policy "Allow authenticated write followups" on public.followups for all to authenticated using (true) with check (true);

create policy "Allow authenticated read activities" on public.activities for select to authenticated using (true);
create policy "Allow authenticated write activities" on public.activities for all to authenticated using (true) with check (true);

-- Service role bypasses RLS by default in Supabase.
