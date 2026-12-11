"use client";

import { Suspense, useEffect, useMemo, useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import {
  Plus,
  Search,
  Filter,
  MoreHorizontal,
  Pencil,
  Trash2,
  Mail,
  Phone,
  Building2,
  Calendar,
  IndianRupee,
  User,
  ChevronLeft,
  ChevronRight,
  ArrowUpDown,
} from "lucide-react";
import { Badge, Modal, EmptyState, Skeleton } from "@/components/ui/ui";
import { useToast } from "@/components/ui/toast";
import { formatCurrency, formatDate, getInitials } from "@/lib/utils";
import type { Company, Lead, LeadStatus } from "@/types";
import { LEAD_STATUSES } from "@/types";

type LeadForm = {
  name: string;
  email: string;
  phone: string;
  company_name: string;
  deal_value: string;
  status: LeadStatus;
  source: string;
  assigned_to: string;
  notes: string;
  last_contacted: string;
};

const emptyForm: LeadForm = {
  name: "",
  email: "",
  phone: "",
  company_name: "",
  deal_value: "",
  status: "new",
  source: "",
  assigned_to: "",
  notes: "",
  last_contacted: "",
};

function formFromLead(lead: Lead): LeadForm {
  return {
    name: lead.name || "",
    email: lead.email || "",
    phone: lead.phone || "",
    company_name: lead.company?.company_name || "",
    deal_value: lead.deal_value ? String(lead.deal_value) : "",
    status: lead.status,
    source: lead.source || "",
    assigned_to: lead.assigned_to || "",
    notes: lead.notes || "",
    last_contacted: lead.last_contacted ? lead.last_contacted.slice(0, 10) : "",
  };
}

function LeadsPageInner() {
  const { toast } = useToast();
  const searchParams = useSearchParams();
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [sourceFilter, setSourceFilter] = useState<string>("all");
  const [sortBy, setSortBy] = useState<"created_at" | "name" | "deal_value">("created_at");
  const [sortDir, setSortDir] = useState<"asc" | "desc">("desc");
  const [page, setPage] = useState(1);
  const pageSize = 8;

  const [modalOpen, setModalOpen] = useState(false);
  const [editing, setEditing] = useState<Lead | null>(null);
  const [form, setForm] = useState<LeadForm>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [detail, setDetail] = useState<Lead | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Lead | null>(null);
  const [menuOpenId, setMenuOpenId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const [leadsRes, companiesRes] = await Promise.all([
        fetch("/api/leads", { cache: "no-store" }),
        fetch("/api/companies", { cache: "no-store" }),
      ]);
      const leadsData = await leadsRes.json();
      const companiesData = await companiesRes.json();
      if (!leadsRes.ok) throw new Error(leadsData.error || "Failed to load leads");
      setLeads(leadsData.leads || []);
      setCompanies(companiesData.companies || []);
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to load leads"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  useEffect(() => {
    if (searchParams.get("new") === "1") {
      openCreate();
      router.replace("/leads");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const sources = useMemo(() => Array.from(new Set(leads.map((l) => l.source).filter(Boolean))) as string[], [leads]);

  const filtered = useMemo(() => {
    let list = [...leads];
    const q = query.trim().toLowerCase();
    if (q) {
      list = list.filter((l) =>
        [l.name, l.email, l.phone, l.company?.company_name, l.source, l.assigned_to]
          .filter(Boolean)
          .some((v) => String(v).toLowerCase().includes(q))
      );
    }
    if (statusFilter !== "all") list = list.filter((l) => l.status === statusFilter);
    if (sourceFilter !== "all") list = list.filter((l) => l.source === sourceFilter);
    list.sort((a, b) => {
      let av: string | number = 0; let bv: string | number = 0;
      if (sortBy === "name") { av = a.name.toLowerCase(); bv = b.name.toLowerCase(); }
      else if (sortBy === "deal_value") { av = Number(a.deal_value || 0); bv = Number(b.deal_value || 0); }
      else { av = +new Date(a.created_at); bv = +new Date(b.created_at); }
      if (av < bv) return sortDir === "asc" ? -1 : 1;
      if (av > bv) return sortDir === "asc" ? 1 : -1;
      return 0;
    });
    return list;
  }, [leads, query, statusFilter, sourceFilter, sortBy, sortDir]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / pageSize));
  const paged = filtered.slice((page - 1) * pageSize, page * pageSize);
  useEffect(() => { setPage(1); }, [query, statusFilter, sourceFilter, sortBy, sortDir]);

  const openCreate = () => { setEditing(null); setForm(emptyForm); setModalOpen(true); };
  const openEdit = (lead: Lead) => { setEditing(lead); setForm(formFromLead(lead)); setModalOpen(true); setMenuOpenId(null); };

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) { toast("Name is required", "error"); return; }
    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        email: form.email.trim() || null,
        phone: form.phone.trim() || null,
        company_name: form.company_name.trim() || null,
        deal_value: form.deal_value === "" ? 0 : Number(form.deal_value),
        status: form.status,
        source: form.source.trim() || null,
        assigned_to: form.assigned_to.trim() || null,
        notes: form.notes.trim() || null,
        last_contacted: form.last_contacted || null,
      };
      const url = editing ? `/api/leads/${editing.id}` : "/api/leads";
      const method = editing ? "PATCH" : "POST";
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Save failed");
      toast(editing ? "Lead updated" : "Lead created");
      setModalOpen(false);
      setEditing(null);
      await load();
    } catch (err: unknown) {
      toast((err instanceof Error ? err.message : "Something went wrong"), "error");
    } finally {
      setSaving(false);
    }
  };

  const confirmDelete = async () => {
    if (!deleteTarget) return;
    try {
      const res = await fetch(`/api/leads/${deleteTarget.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Delete failed");
      toast("Lead deleted");
      setDeleteTarget(null);
      if (detail?.id === deleteTarget.id) setDetail(null);
      await load();
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to delete lead"), "error");
    }
  };

  const toggleSort = (key: "created_at" | "name" | "deal_value") => {
    if (sortBy === key) setSortDir((d) => (d === "asc" ? "desc" : "asc"));
    else { setSortBy(key); setSortDir(key === "name" ? "asc" : "desc"); }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Sales workspace</p>
          <h1 className="page-title mt-1">Leads</h1>
          <p className="page-subtitle">Track and manage every opportunity in one place.</p>
        </div>
        <button onClick={openCreate} className="btn-primary self-start">
          <Plus size={16} />
          Add lead
        </button>
      </div>

      <div className="card">
        <div className="flex flex-col gap-3 border-b border-surface-border p-4 lg:flex-row lg:items-center lg:justify-between">
          <div className="relative w-full lg:max-w-sm">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#9AA0AF]" />
            <input
              className="input pl-9"
              placeholder="Search by name, company, email..."
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center gap-2 text-sm text-ink-muted">
              <Filter size={15} />
              <span className="hidden sm:inline">Filter</span>
            </div>
            <select className="input w-auto min-w-[140px]" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="all">All statuses</option>
              {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
            </select>
            <select className="input w-auto min-w-[140px]" value={sourceFilter} onChange={(e) => setSourceFilter(e.target.value)}>
              <option value="all">All sources</option>
              {sources.map((s) => <option key={s} value={s}>{s}</option>)}
            </select>
          </div>
        </div>

        {loading ? (
          <div className="p-6 space-y-3">
            {[...Array(6)].map((_, i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : filtered.length === 0 ? (
          <EmptyState
            icon={User}
            title={leads.length === 0 ? "No leads yet" : "No matching leads"}
            description={leads.length === 0 ? "Create your first lead to start building your pipeline." : "Try adjusting your search or filters."}
            action={leads.length === 0 ? <button onClick={openCreate} className="btn-primary"><Plus size={16} />Add lead</button> : undefined}
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[980px]">
                <thead>
                  <tr className="border-b border-surface-border bg-[#FAFAFC]">
                    <th className="th">
                      <button onClick={() => toggleSort("name")} className="inline-flex items-center gap-1 hover:text-ink">
                        Customer <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="th">Company</th>
                    <th className="th">Email</th>
                    <th className="th">Phone</th>
                    <th className="th">
                      <button onClick={() => toggleSort("deal_value")} className="inline-flex items-center gap-1 hover:text-ink">
                        Deal value <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="th">Source</th>
                    <th className="th">Status</th>
                    <th className="th">Owner</th>
                    <th className="th">
                      <button onClick={() => toggleSort("created_at")} className="inline-flex items-center gap-1 hover:text-ink">
                        Added <ArrowUpDown size={13} />
                      </button>
                    </th>
                    <th className="th w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {paged.map((lead) => (
                    <tr key={lead.id} className="border-b border-surface-border last:border-0 hover:bg-[#FAFAFC]">
                      <td className="td">
                        <button onClick={() => setDetail(lead)} className="flex items-center gap-3 text-left">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F1F7] text-[11px] font-semibold text-ink-muted">
                            {getInitials(lead.name)}
                          </div>
                          <span className="font-medium text-ink hover:text-brand">{lead.name}</span>
                        </button>
                      </td>
                      <td className="td text-ink-muted">{lead.company?.company_name || "â€”"}</td>
                      <td className="td text-ink-muted">{lead.email || "â€”"}</td>
                      <td className="td text-ink-muted">{lead.phone || "â€”"}</td>
                      <td className="td font-medium">{formatCurrency(Number(lead.deal_value || 0))}</td>
                      <td className="td text-ink-muted">{lead.source || "â€”"}</td>
                      <td className="td"><Badge status={lead.status} /></td>
                      <td className="td text-ink-muted">{lead.assigned_to || "â€”"}</td>
                      <td className="td text-ink-muted">{formatDate(lead.created_at)}</td>
                      <td className="td">
                        <div className="relative">
                          <button
                            onClick={() => setMenuOpenId(menuOpenId === lead.id ? null : lead.id)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-[#F0F1F5] hover:text-ink"
                            aria-label="Actions"
                          >
                            <MoreHorizontal size={16} />
                          </button>
                          {menuOpenId === lead.id && (
                            <>
                              <div className="fixed inset-0 z-10" onClick={() => setMenuOpenId(null)} />
                              <div className="absolute right-0 top-9 z-20 w-36 rounded-lg border border-surface-border bg-white p-1 shadow-popover">
                                <button onClick={() => { openEdit(lead); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-ink hover:bg-[#F7F8FC]">
                                  <Pencil size={14} /> Edit
                                </button>
                                <button onClick={() => { setDeleteTarget(lead); setMenuOpenId(null); }} className="flex w-full items-center gap-2 rounded-md px-3 py-2 text-sm text-danger hover:bg-[#FDECEC]">
                                  <Trash2 size={14} /> Delete
                                </button>
                              </div>
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex flex-col gap-3 border-t border-surface-border px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
              <p className="text-sm text-ink-muted">
                Showing <span className="font-medium text-ink">{(page - 1) * pageSize + 1}</span> to{" "}
                <span className="font-medium text-ink">{Math.min(page * pageSize, filtered.length)}</span> of{" "}
                <span className="font-medium text-ink">{filtered.length}</span> leads
              </p>
              <div className="flex items-center gap-2">
                <button className="btn-secondary h-9 px-3" onClick={() => setPage((p) => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft size={15} /> Prev
                </button>
                <span className="text-sm text-ink-muted px-2">Page {page} of {totalPages}</span>
                <button className="btn-secondary h-9 px-3" onClick={() => setPage((p) => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  Next <ChevronRight size={15} />
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* Create/Edit Modal */}
      <Modal
        open={modalOpen}
        onClose={() => { setModalOpen(false); setEditing(null); }}
        title={editing ? "Edit lead" : "Add new lead"}
        description={editing ? "Update the lead details below." : "Create a new lead and track it through your pipeline."}
        wide
      >
        <form onSubmit={onSubmit} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="label">Full name <span className="text-danger">*</span></label>
              <input className="input" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="e.g. Rahul Sharma" required />
            </div>
            <div>
              <label className="label">Company</label>
              <input className="input" list="company-options" value={form.company_name} onChange={(e) => setForm({ ...form, company_name: e.target.value })} placeholder="e.g. Acme Technologies" />
              <datalist id="company-options">
                {companies.map((c) => <option key={c.id} value={c.company_name} />)}
              </datalist>
            </div>
            <div>
              <label className="label">Email</label>
              <input className="input" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} placeholder="name@company.com" />
            </div>
            <div>
              <label className="label">Phone</label>
              <input className="input" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} placeholder="+91 98765 43210" />
            </div>
            <div>
              <label className="label">Deal value (INR)</label>
              <input className="input" type="number" min="0" value={form.deal_value} onChange={(e) => setForm({ ...form, deal_value: e.target.value })} placeholder="25000" />
            </div>
            <div>
              <label className="label">Status</label>
              <select className="input" value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as LeadStatus })}>
                {LEAD_STATUSES.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label">Source</label>
              <input className="input" value={form.source} onChange={(e) => setForm({ ...form, source: e.target.value })} placeholder="Website, Referral, LinkedIn..." />
            </div>
            <div>
              <label className="label">Assigned owner</label>
              <input className="input" value={form.assigned_to} onChange={(e) => setForm({ ...form, assigned_to: e.target.value })} placeholder="e.g. Anita Rao" />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Last contacted</label>
              <input className="input" type="date" value={form.last_contacted} onChange={(e) => setForm({ ...form, last_contacted: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className="label">Notes</label>
              <textarea className="input min-h-[96px] py-2.5" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Add context about this lead..." />
            </div>
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => { setModalOpen(false); setEditing(null); }}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : editing ? "Save changes" : "Create lead"}</button>
          </div>
        </form>
      </Modal>

      {/* Detail Modal */}
      <Modal
        open={!!detail}
        onClose={() => setDetail(null)}
        title={detail?.name || "Lead details"}
        description={detail?.company?.company_name || "Lead details"}
      >
        {detail && (
          <div className="space-y-5">
            <div className="flex items-center gap-3">
              <Badge status={detail.status} />
              <span className="text-sm text-ink-muted">Created {formatDate(detail.created_at)}</span>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <InfoRow icon={Mail} label="Email" value={detail.email || "â€”"} />
              <InfoRow icon={Phone} label="Phone" value={detail.phone || "â€”"} />
              <InfoRow icon={Building2} label="Company" value={detail.company?.company_name || "â€”"} />
              <InfoRow icon={IndianRupee} label="Deal value" value={formatCurrency(Number(detail.deal_value || 0))} />
              <InfoRow icon={User} label="Owner" value={detail.assigned_to || "â€”"} />
              <InfoRow icon={Calendar} label="Last contacted" value={formatDate(detail.last_contacted)} />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-ink-muted">Notes</p>
              <p className="mt-2 text-sm text-ink whitespace-pre-wrap">{detail.notes || "No notes added yet."}</p>
            </div>
            <div className="flex items-center justify-end gap-3 pt-2 border-t border-surface-border">
              <button className="btn-secondary" onClick={() => { setDetail(null); openEdit(detail); }}><Pencil size={15} /> Edit lead</button>
              <button className="btn-danger" onClick={() => { setDeleteTarget(detail); }}><Trash2 size={15} /> Delete</button>
            </div>
          </div>
        )}
      </Modal>

      {/* Delete confirm */}
      <Modal
        open={!!deleteTarget}
        onClose={() => setDeleteTarget(null)}
        title="Delete lead"
        description="This action cannot be undone."
      >
        <div className="space-y-5">
          <p className="text-sm text-ink-muted">
            Are you sure you want to delete <span className="font-medium text-ink">{deleteTarget?.name}</span>? This will also remove their follow-ups.
          </p>
          <div className="flex items-center justify-end gap-3">
            <button className="btn-secondary" onClick={() => setDeleteTarget(null)}>Cancel</button>
            <button className="btn-danger" onClick={confirmDelete}>Delete lead</button>
          </div>
        </div>
      </Modal>
    </div>
  );
}

function InfoRow({ icon: Icon, label, value }: { icon: React.ElementType; label: string; value: string }) {
  return (
    <div className="flex items-start gap-3">
      <div className="mt-0.5 text-ink-muted"><Icon size={16} /></div>
      <div>
        <p className="text-xs text-ink-muted">{label}</p>
        <p className="text-sm text-ink">{value}</p>
      </div>
    </div>
  );
}

export default function LeadsPage() {
  return (
    <Suspense fallback={<div className="p-6 text-sm text-ink-muted">Loading leads...</div>}>
      <LeadsPageInner />
    </Suspense>
  );
}



