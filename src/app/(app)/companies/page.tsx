"use client";

import { useEffect, useMemo, useState } from "react";
import { Building2, Plus, Search, Globe, MapPin, Users, IndianRupee } from "lucide-react";
import { Modal, EmptyState, Skeleton } from "@/components/ui/ui";
import { useToast } from "@/components/ui/toast";
import { formatCurrency } from "@/lib/utils";
import type { Company } from "@/types";

type CompanyRow = Company & { lead_count: number; total_value: number };

export default function CompaniesPage() {
  const { toast } = useToast();
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ company_name: "", website: "", industry: "", location: "" });

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/companies", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load companies");
      setCompanies(data.companies || []);
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to load companies"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return companies;
    return companies.filter((c) =>
      [c.company_name, c.industry, c.location, c.website].filter(Boolean).some((v) => String(v).toLowerCase().includes(q))
    );
  }, [companies, query]);

  const totals = useMemo(() => ({
    companies: companies.length,
    leads: companies.reduce((s, c) => s + c.lead_count, 0),
    value: companies.reduce((s, c) => s + c.total_value, 0),
  }), [companies]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.company_name.trim()) { toast("Company name is required", "error"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/companies", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          company_name: form.company_name.trim(),
          website: form.website.trim() || null,
          industry: form.industry.trim() || null,
          location: form.location.trim() || null,
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create company");
      toast("Company added");
      setOpen(false);
      setForm({ company_name: "", website: "", industry: "", location: "" });
      await load();
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to create company"), "error");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Sales workspace</p>
          <h1 className="page-title mt-1">Companies</h1>
          <p className="page-subtitle">Accounts associated with your leads and deals.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary self-start">
          <Plus size={16} />
          Add company
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Building2} label="Companies" value={String(totals.companies)} />
        <SummaryCard icon={Users} label="Associated leads" value={String(totals.leads)} />
        <SummaryCard icon={IndianRupee} label="Total deal value" value={formatCurrency(totals.value)} />
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-surface-border p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-base font-semibold text-ink">All companies</h2>
            <p className="text-sm text-ink-muted">A view of every account in your workspace.</p>
          </div>
          <div className="relative w-full sm:max-w-xs">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA0AF]" />
            <input className="input pl-9" placeholder="Search companies..." value={query} onChange={(e) => setQuery(e.target.value)} />
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}</div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={Building2}
            title={companies.length === 0 ? "No companies yet" : "No matching companies"}
            description={companies.length === 0 ? "Companies are created automatically when you add leads, or you can add one manually." : "Try a different search term."}
            action={companies.length === 0 ? <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Add company</button> : undefined}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[860px]">
              <thead>
                <tr className="border-b border-surface-border bg-[#FAFAFC]">
                  <th className="th">Company</th>
                  <th className="th">Industry</th>
                  <th className="th">Website</th>
                  <th className="th">Location</th>
                  <th className="th">Associated leads</th>
                  <th className="th">Total deal value</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((c) => (
                  <tr key={c.id} className="border-b border-surface-border last:border-0 hover:bg-[#FAFAFC]">
                    <td className="td">
                      <div className="flex items-center gap-3">
                        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand/10 text-brand">
                          <Building2 size={16} />
                        </div>
                        <div>
                          <p className="font-medium text-ink">{c.company_name}</p>
                          <p className="text-xs text-ink-muted">Added {new Date(c.created_at).toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" })}</p>
                        </div>
                      </div>
                    </td>
                    <td className="td text-ink-muted">{c.industry || "â€”"}</td>
                    <td className="td">
                      {c.website ? (
                        <a href={c.website.startsWith("http") ? c.website : `https://${c.website}`} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1.5 text-brand hover:underline">
                          <Globe size={14} />
                          <span className="truncate max-w-[180px]">{c.website.replace(/^https?:\/\//, "")}</span>
                        </a>
                      ) : <span className="text-ink-muted">â€”</span>}
                    </td>
                    <td className="td text-ink-muted">
                      {c.location ? <span className="inline-flex items-center gap-1.5"><MapPin size={14} className="text-[#9AA0AF]" />{c.location}</span> : "â€”"}
                    </td>
                    <td className="td">
                      <span className="inline-flex items-center rounded-full bg-[#F4F5F8] px-2.5 py-1 text-xs font-medium text-ink">{c.lead_count} {c.lead_count === 1 ? "lead" : "leads"}</span>
                    </td>
                    <td className="td font-medium">{formatCurrency(c.total_value)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add company" description="Create a company record for your workspace.">
        <form onSubmit={onSubmit} className="space-y-4">
          <div>
            <label className="label">Company name <span className="text-danger">*</span></label>
            <input className="input" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="e.g. Acme Technologies" required />
          </div>
          <div>
            <label className="label">Industry</label>
            <input className="input" value={form.industry} onChange={(e) => setForm({ ...form, industry: e.target.value })} placeholder="e.g. SaaS" />
          </div>
          <div>
            <label className="label">Website</label>
            <input className="input" value={form.website} onChange={(e) => setForm({ ...form, website: e.target.value })} placeholder="https://example.com" />
          </div>
          <div>
            <label className="label">Location</label>
            <input className="input" value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} placeholder="City, Country" />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Add company"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-brand/10 text-brand">
          <Icon size={18} />
        </div>
        <div>
          <p className="text-sm text-ink-muted">{label}</p>
          <p className="text-xl font-semibold tracking-tight text-ink">{value}</p>
        </div>
      </div>
    </div>
  );
}

