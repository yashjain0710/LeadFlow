"use client";

import { useEffect, useMemo, useState } from "react";
import { Plus, CalendarClock, CheckCircle2, AlertCircle, Clock, Trash2, Check } from "lucide-react";
import { Modal, EmptyState, Skeleton } from "@/components/ui/ui";
import { useToast } from "@/components/ui/toast";
import { formatDate, isOverdue } from "@/lib/utils";
import type { FollowUp, Lead } from "@/types";

type Tab = "upcoming" | "overdue" | "completed" | "all";

export default function FollowUpsPage() {
  const { toast } = useToast();
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [tab, setTab] = useState<Tab>("upcoming");
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({ lead_id: "", title: "", notes: "", due_date: "" });

  const load = async () => {
    setLoading(true);
    try {
      const [fRes, lRes] = await Promise.all([
        fetch("/api/followups", { cache: "no-store" }),
        fetch("/api/leads", { cache: "no-store" }),
      ]);
      const fData = await fRes.json();
      const lData = await lRes.json();
      if (!fRes.ok) throw new Error(fData.error || "Failed to load follow-ups");
      setFollowups(fData.followups || []);
      setLeads(lData.leads || []);
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to load follow-ups"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const categorized = useMemo(() => {
    const overdue = followups.filter((f) => isOverdue(f.due_date, f.completed));
    const upcoming = followups.filter((f) => !f.completed && !isOverdue(f.due_date, f.completed));
    const completed = followups.filter((f) => f.completed);
    return { overdue, upcoming, completed };
  }, [followups]);

  const visible = useMemo(() => {
    if (tab === "overdue") return categorized.overdue;
    if (tab === "upcoming") return categorized.upcoming;
    if (tab === "completed") return categorized.completed;
    return [...categorized.overdue, ...categorized.upcoming, ...categorized.completed];
  }, [tab, categorized]);

  const onCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.lead_id) { toast("Select a lead", "error"); return; }
    if (!form.title.trim()) { toast("Title is required", "error"); return; }
    if (!form.due_date) { toast("Due date is required", "error"); return; }
    setSaving(true);
    try {
      const res = await fetch("/api/followups", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          lead_id: form.lead_id,
          title: form.title.trim(),
          notes: form.notes.trim() || null,
          due_date: new Date(form.due_date).toISOString(),
        }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create follow-up");
      toast("Follow-up created");
      setOpen(false);
      setForm({ lead_id: "", title: "", notes: "", due_date: "" });
      await load();
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to create follow-up"), "error");
    } finally {
      setSaving(false);
    }
  };

  const toggleComplete = async (f: FollowUp) => {
    try {
      const res = await fetch(`/api/followups/${f.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ completed: !f.completed }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update");
      toast(f.completed ? "Follow-up reopened" : "Follow-up completed");
      await load();
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to update follow-up"), "error");
    }
  };

  const remove = async (f: FollowUp) => {
    if (!confirm("Delete this follow-up?")) return;
    try {
      const res = await fetch(`/api/followups/${f.id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to delete");
      toast("Follow-up deleted");
      await load();
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to delete follow-up"), "error");
    }
  };

  const tabs: { key: Tab; label: string; count: number }[] = [
    { key: "upcoming", label: "Upcoming", count: categorized.upcoming.length },
    { key: "overdue", label: "Overdue", count: categorized.overdue.length },
    { key: "completed", label: "Completed", count: categorized.completed.length },
    { key: "all", label: "All", count: followups.length },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Sales workspace</p>
          <h1 className="page-title mt-1">Follow-ups</h1>
          <p className="page-subtitle">Stay on top of every commitment and next step.</p>
        </div>
        <button onClick={() => setOpen(true)} className="btn-primary self-start">
          <Plus size={16} />
          Add follow-up
        </button>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard icon={Clock} label="Upcoming" value={String(categorized.upcoming.length)} tone="text-brand" bg="bg-brand/10" />
        <SummaryCard icon={AlertCircle} label="Overdue" value={String(categorized.overdue.length)} tone="text-danger" bg="bg-[#FDECEC]" />
        <SummaryCard icon={CheckCircle2} label="Completed" value={String(categorized.completed.length)} tone="text-success" bg="bg-[#ECF9F2]" />
      </div>

      <div className="card">
        <div className="border-b border-surface-border px-4 pt-4">
          <div className="flex flex-wrap gap-2">
            {tabs.map((t) => (
              <button
                key={t.key}
                onClick={() => setTab(t.key)}
                className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${tab === t.key ? "bg-brand/10 text-brand" : "text-ink-muted hover:bg-[#F7F8FC] hover:text-ink"}`}
              >
                {t.label}
                <span className={`rounded-full px-1.5 py-0.5 text-[11px] ${tab === t.key ? "bg-white/80" : "bg-[#F0F1F5]"}`}>{t.count}</span>
              </button>
            ))}
          </div>
          <div className="mt-4" />
        </div>

        {loading ? (
          <div className="p-6 space-y-3">{[...Array(5)].map((_, i) => <Skeleton key={i} className="h-16 w-full" />)}</div>
        ) : visible.length === 0 ? (
          <EmptyState
            icon={CalendarClock}
            title="No follow-ups here"
            description={tab === "overdue" ? "Great work â€” nothing is overdue." : "Create a follow-up to keep your next steps organized."}
            action={tab !== "completed" ? <button onClick={() => setOpen(true)} className="btn-primary"><Plus size={16} />Add follow-up</button> : undefined}
          />
        ) : (
          <div className="divide-y divide-surface-border">
            {visible.map((f) => {
              const overdue = isOverdue(f.due_date, f.completed);
              return (
                <div key={f.id} className="flex flex-col gap-4 px-5 py-4 sm:flex-row sm:items-start sm:justify-between">
                  <div className="flex items-start gap-3 min-w-0">
                    <button
                      onClick={() => toggleComplete(f)}
                      className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full border transition ${f.completed ? "border-success bg-success text-white" : "border-[#C9CEDA] bg-white hover:border-brand text-transparent"}`}
                      aria-label={f.completed ? "Mark as incomplete" : "Mark as complete"}
                      title={f.completed ? "Mark as incomplete" : "Mark as complete"}
                    >
                      <Check size={13} />
                    </button>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-medium ${f.completed ? "text-ink-muted line-through" : "text-ink"}`}>{f.title}</p>
                        {overdue && <span className="badge bg-[#FDECEC] text-danger">Overdue</span>}
                        {f.completed && <span className="badge bg-[#ECF9F2] text-success">Completed</span>}
                      </div>
                      <p className="mt-1 text-sm text-ink-muted">
                        {f.lead?.name || "Unknown lead"}
                        {f.lead?.company?.company_name ? <span className="text-[#A0A6B5]"> Â· {f.lead.company.company_name}</span> : null}
                      </p>
                      {f.notes && <p className="mt-1.5 text-sm text-ink-muted">{f.notes}</p>}
                    </div>
                  </div>
                  <div className="flex items-center gap-3 sm:shrink-0 pl-9 sm:pl-0">
                    <div className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium ${overdue ? "bg-[#FDECEC] text-danger" : "bg-[#F4F5F8] text-ink-muted"}`}>
                      <CalendarClock size={13} />
                      {formatDate(f.due_date)}
                    </div>
                    <button onClick={() => remove(f)} className="inline-flex h-8 w-8 items-center justify-center rounded-md text-ink-muted hover:bg-[#FDECEC] hover:text-danger" aria-label="Delete follow-up">
                      <Trash2 size={15} />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Modal open={open} onClose={() => setOpen(false)} title="Add follow-up" description="Schedule the next step for a lead.">
        <form onSubmit={onCreate} className="space-y-4">
          <div>
            <label className="label">Lead <span className="text-danger">*</span></label>
            <select className="input" value={form.lead_id} onChange={(e) => setForm({ ...form, lead_id: e.target.value })} required>
              <option value="">Select a lead</option>
              {leads.map((l) => (
                <option key={l.id} value={l.id}>{l.name}{l.company?.company_name ? ` â€” ${l.company.company_name}` : ""}</option>
              ))}
            </select>
          </div>
          <div>
            <label className="label">Title <span className="text-danger">*</span></label>
            <input className="input" value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} placeholder="e.g. Follow up on proposal" required />
          </div>
          <div>
            <label className="label">Due date <span className="text-danger">*</span></label>
            <input className="input" type="date" value={form.due_date} onChange={(e) => setForm({ ...form, due_date: e.target.value })} required />
          </div>
          <div>
            <label className="label">Notes</label>
            <textarea className="input min-h-[90px] py-2.5" value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} placeholder="Add context for this follow-up..." />
          </div>
          <div className="flex items-center justify-end gap-3 pt-2">
            <button type="button" className="btn-secondary" onClick={() => setOpen(false)}>Cancel</button>
            <button type="submit" className="btn-primary" disabled={saving}>{saving ? "Saving..." : "Create follow-up"}</button>
          </div>
        </form>
      </Modal>
    </div>
  );
}

function SummaryCard({ icon: Icon, label, value, tone, bg }: { icon: React.ElementType; label: string; value: string; tone: string; bg: string }) {
  return (
    <div className="card p-5">
      <div className="flex items-center gap-3">
        <div className={`flex h-10 w-10 items-center justify-center rounded-lg ${bg} ${tone}`}>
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

