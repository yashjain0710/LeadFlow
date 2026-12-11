"use client";

import { useEffect, useState } from "react";
import { GripVertical, IndianRupee } from "lucide-react";
import { useToast } from "@/components/ui/toast";
import { Skeleton } from "@/components/ui/ui";
import { formatCurrency, getInitials } from "@/lib/utils";
import type { Lead, LeadStatus } from "@/types";
import { LEAD_STATUSES } from "@/types";

const COLUMNS: LeadStatus[] = ["new", "contacted", "qualified", "proposal", "won", "lost"];

const columnStyles: Record<LeadStatus, { dot: string; header: string }> = {
  new: { dot: "bg-brand", header: "border-t-brand" },
  contacted: { dot: "bg-[#3B82F6]", header: "border-t-[#3B82F6]" },
  qualified: { dot: "bg-[#E9A23B]", header: "border-t-[#E9A23B]" },
  proposal: { dot: "bg-[#8B5CF6]", header: "border-t-[#8B5CF6]" },
  won: { dot: "bg-success", header: "border-t-success" },
  lost: { dot: "bg-danger", header: "border-t-danger" },
};

export default function PipelinePage() {
  const { toast } = useToast();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOver, setDragOver] = useState<LeadStatus | null>(null);
  const [savingId, setSavingId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/leads", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load leads");
      setLeads(data.leads || []);
    } catch (e: unknown) {
      toast((e instanceof Error ? e.message : "Failed to load pipeline"), "error");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const moveLead = async (leadId: string, newStatus: LeadStatus) => {
    const lead = leads.find((l) => l.id === leadId);
    if (!lead || lead.status === newStatus) return;
    const prev = leads;
    setLeads((ls) => ls.map((l) => (l.id === leadId ? { ...l, status: newStatus } : l)));
    setSavingId(leadId);
    try {
      const res = await fetch(`/api/leads/${leadId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update status");
      setLeads((ls) => ls.map((l) => (l.id === leadId ? data.lead : l)));
      toast(`${lead.name} moved to ${LEAD_STATUSES.find((s) => s.value === newStatus)?.label}`);
    } catch (e: unknown) {
      setLeads(prev);
      toast((e instanceof Error ? e.message : "Could not move lead"), "error");
    } finally {
      setSavingId(null);
    }
  };

  const onDrop = (status: LeadStatus) => {
    if (draggingId) moveLead(draggingId, status);
    setDraggingId(null);
    setDragOver(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Sales workspace</p>
          <h1 className="page-title mt-1">Pipeline</h1>
          <p className="page-subtitle">Track deals across stages and move opportunities forward.</p>
        </div>
        <div className="text-sm text-ink-muted">
          <span className="font-medium text-ink">{leads.length}</span> total deals Â·{" "}
          <span className="font-medium text-ink">{formatCurrency(leads.filter(l => !["won","lost"].includes(l.status)).reduce((s,l)=>s+Number(l.deal_value||0),0))}</span> in pipeline
        </div>
      </div>

      {loading ? (
        <div className="grid gap-4 xl:grid-cols-6">
          {COLUMNS.map((c) => <Skeleton key={c} className="h-[420px] rounded-xl" />)}
        </div>
      ) : (
        <div className="overflow-x-auto pb-2">
          <div className="grid min-w-[1200px] gap-4 grid-cols-6">
            {COLUMNS.map((status) => {
              const columnLeads = leads.filter((l) => l.status === status);
              const total = columnLeads.reduce((s, l) => s + Number(l.deal_value || 0), 0);
              const meta = LEAD_STATUSES.find((s) => s.value === status)!;
              const styles = columnStyles[status];
              const isOver = dragOver === status;
              return (
                <div
                  key={status}
                  className={`rounded-xl border bg-[#FBFBFD] min-h-[520px] flex flex-col transition ${isOver ? "border-brand ring-2 ring-brand/10 bg-[#F6F6FF]" : "border-surface-border"}`}
                  onDragOver={(e) => { e.preventDefault(); setDragOver(status); }}
                  onDragLeave={() => setDragOver((cur) => (cur === status ? null : cur))}
                  onDrop={(e) => { e.preventDefault(); onDrop(status); }}
                >
                  <div className={`border-t-2 ${styles.header} rounded-t-xl px-4 py-3 border-b border-surface-border bg-white`}>
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 rounded-full ${styles.dot}`} />
                        <h2 className="text-sm font-semibold text-ink">{meta.label}</h2>
                        <span className="rounded-full bg-[#F4F5F8] px-2 py-0.5 text-[11px] font-medium text-ink-muted">{columnLeads.length}</span>
                      </div>
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">{formatCurrency(total)}</p>
                  </div>

                  <div className="flex-1 space-y-3 p-3">
                    {columnLeads.length === 0 ? (
                      <div className="flex h-24 items-center justify-center rounded-lg border border-dashed border-[#DCDDE6] text-xs text-ink-muted">
                        No deals
                      </div>
                    ) : (
                      columnLeads.map((lead) => (
                        <div
                          key={lead.id}
                          draggable
                          onDragStart={() => setDraggingId(lead.id)}
                          onDragEnd={() => { setDraggingId(null); setDragOver(null); }}
                          className={`rounded-lg border border-surface-border bg-white p-3 shadow-sm cursor-grab active:cursor-grabbing hover:shadow-card transition ${draggingId === lead.id ? "opacity-50" : ""} ${savingId === lead.id ? "ring-2 ring-brand/20" : ""}`}
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                              <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#F0F1F7] text-[10px] font-semibold text-ink-muted">
                                {getInitials(lead.name)}
                              </div>
                              <div className="min-w-0">
                                <p className="truncate text-sm font-medium text-ink">{lead.name}</p>
                                <p className="truncate text-[11px] text-ink-muted">{lead.company?.company_name || "No company"}</p>
                              </div>
                            </div>
                            <GripVertical size={14} className="mt-1 shrink-0 text-[#B8BDCA]" />
                          </div>
                          <div className="mt-3 flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 text-xs font-medium text-ink">
                              <IndianRupee size={12} className="text-ink-muted" />
                              {formatCurrency(Number(lead.deal_value || 0))}
                            </span>
                            {lead.source && <span className="truncate text-[11px] text-ink-muted">{lead.source}</span>}
                          </div>
                          <div className="mt-3">
                            <select
                              value={lead.status}
                              onChange={(e) => moveLead(lead.id, e.target.value as LeadStatus)}
                              className="h-8 w-full rounded-md border border-surface-border bg-[#FAFAFC] px-2 text-xs text-ink-muted outline-none focus:border-brand"
                              aria-label="Move to stage"
                            >
                              {LEAD_STATUSES.map((s) => (
                                <option key={s.value} value={s.value}>Move to {s.label}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}
      <p className="text-xs text-ink-muted">Tip: drag a card to another column, or use the stage selector on a card to move it.</p>
    </div>
  );
}



