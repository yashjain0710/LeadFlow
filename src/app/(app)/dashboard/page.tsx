"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import {
  Users,
  UserPlus,
  Trophy,
  IndianRupee,
  ArrowUpRight,
  CalendarClock,
  TrendingUp,
  Activity as ActivityIcon,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { StatCard, Badge, Skeleton, EmptyState } from "@/components/ui/ui";
import { formatCurrency, formatDate, formatRelativeDate } from "@/lib/utils";
import type { DashboardStats } from "@/types";

function getGreeting() {
  const h = new Date().getHours();
  if (h < 12) return "Good morning";
  if (h < 17) return "Good afternoon";
  return "Good evening";
}

export default function DashboardPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/dashboard", { cache: "no-store" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to load dashboard");
      setStats(data);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Failed to load dashboard");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  if (loading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-64" />
          <Skeleton className="mt-2 h-4 w-96" />
        </div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {[...Array(4)].map((_, i) => <Skeleton key={i} className="h-32 rounded-xl" />)}
        </div>
        <div className="grid gap-6 xl:grid-cols-3">
          <Skeleton className="h-96 rounded-xl xl:col-span-2" />
          <Skeleton className="h-96 rounded-xl" />
        </div>
      </div>
    );
  }

  if (error || !stats) {
    return (
      <div className="card p-8 text-center">
        <p className="text-sm text-danger">{error || "Could not load dashboard."}</p>
        <button onClick={load} className="btn-primary mt-4">Retry</button>
      </div>
    );
  }

  const maxPipeline = Math.max(1, ...Object.values(stats.statusCounts));

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-sm font-medium text-brand">Overview</p>
          <h1 className="page-title mt-1">{getGreeting()}, Anita</h1>
          <p className="page-subtitle">Here&apos;s what&apos;s happening with your sales pipeline today.</p>
        </div>
        <div className="flex items-center gap-3">
          <Link href="/leads" className="btn-secondary">View leads</Link>
          <Link href="/leads?new=1" className="btn-primary">
            <UserPlus size={16} />
            Add lead
          </Link>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Total leads"
          value={String(stats.totalLeads)}
          sub={`${stats.newLeads} new this pipeline`}
          icon={Users}
          iconClass="bg-brand/10 text-brand"
        />
        <StatCard
          label="New leads"
          value={String(stats.newLeads)}
          sub="Awaiting first contact"
          icon={UserPlus}
          iconClass="bg-[#EFF6FF] text-[#2563EB]"
        />
        <StatCard
          label="Won deals"
          value={String(stats.wonDeals)}
          sub={`${formatCurrency(stats.wonValue)} closed`}
          icon={Trophy}
          iconClass="bg-[#ECF9F2] text-success"
        />
        <StatCard
          label="Pipeline value"
          value={formatCurrency(stats.pipelineValue)}
          sub="Active opportunities"
          icon={IndianRupee}
          iconClass="bg-[#FFF8EB] text-[#B86E00]"
        />
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card p-5 xl:col-span-2">
          <div className="flex items-start justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold text-ink">Sales performance</h2>
              <p className="mt-1 text-sm text-ink-muted">Leads created and deals won over the last 6 months.</p>
            </div>
            <div className="flex items-center gap-4 text-xs text-ink-muted">
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-brand" />Leads</span>
              <span className="flex items-center gap-1.5"><span className="h-2 w-2 rounded-full bg-[#A7E0C6]" />Won</span>
            </div>
          </div>
          <div className="mt-6 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthlyLeads} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="colorLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#635BFF" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#635BFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} allowDecimals={false} />
                <Tooltip
                  contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", boxShadow: "0 8px 24px rgba(23,25,35,0.08)", fontSize: 13 }}
                  cursor={{ stroke: "#D9DCE6" }}
                />
                <Area type="monotone" dataKey="leads" name="Leads" stroke="#635BFF" strokeWidth={2} fill="url(#colorLeads)" />
                <Area type="monotone" dataKey="won" name="Won" stroke="#16A36A" strokeWidth={2} fill="transparent" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-start justify-between">
            <div>
              <h2 className="text-base font-semibold text-ink">Pipeline breakdown</h2>
              <p className="mt-1 text-sm text-ink-muted">Leads by current stage.</p>
            </div>
            <div className="rounded-full bg-[#F4F5F8] px-2.5 py-1 text-xs font-medium text-ink-muted">
              {stats.conversionRate}% win rate
            </div>
          </div>
          <div className="mt-6 space-y-4">
            {(["new", "contacted", "qualified", "proposal", "won", "lost"] as const).map((stage) => {
              const count = stats.statusCounts[stage] || 0;
              const pct = Math.round((count / maxPipeline) * 100);
              const colors: Record<string, string> = {
                new: "bg-brand",
                contacted: "bg-[#3B82F6]",
                qualified: "bg-[#E9A23B]",
                proposal: "bg-[#8B5CF6]",
                won: "bg-success",
                lost: "bg-danger",
              };
              return (
                <div key={stage}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="capitalize text-ink">{stage}</span>
                    <span className="font-medium text-ink-muted">{count}</span>
                  </div>
                  <div className="mt-1.5 h-2 rounded-full bg-[#F0F1F5]">
                    <div className={cnBar(colors[stage])} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              );
            })}
          </div>
          <div className="mt-6 rounded-lg bg-[#F7F8FC] border border-surface-border p-3">
            <div className="flex items-center gap-2 text-sm font-medium text-ink">
              <TrendingUp size={16} className="text-success" />
              {stats.conversionRate}% conversion rate
            </div>
            <p className="mt-1 text-xs text-ink-muted">Calculated from won deals across all closed opportunities.</p>
          </div>
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-3">
        <div className="card xl:col-span-2">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-surface-border">
            <div>
              <h2 className="text-base font-semibold text-ink">Recent leads</h2>
              <p className="mt-0.5 text-sm text-ink-muted">Latest opportunities added to your workspace.</p>
            </div>
            <Link href="/leads" className="text-sm font-medium text-brand hover:text-brand-dark inline-flex items-center gap-1">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>
          {stats.recentLeads.length === 0 ? (
            <EmptyState icon={Users} title="No leads yet" description="Leads you create will appear here." />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px]">
                <thead>
                  <tr className="border-b border-surface-border bg-[#FAFAFC]">
                    <th className="th">Customer</th>
                    <th className="th">Company</th>
                    <th className="th">Value</th>
                    <th className="th">Status</th>
                    <th className="th">Created</th>
                  </tr>
                </thead>
                <tbody>
                  {stats.recentLeads.map((lead) => (
                    <tr key={lead.id} className="border-b border-surface-border last:border-0 hover:bg-[#FAFAFC]">
                      <td className="td">
                        <div className="flex items-center gap-3">
                          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-[#F0F1F7] text-[11px] font-semibold text-ink-muted">
                            {lead.name.split(" ").filter(Boolean).slice(0,2).map(p=>p[0]).join("").toUpperCase()}
                          </div>
                          <div>
                            <p className="font-medium text-ink">{lead.name}</p>
                            <p className="text-xs text-ink-muted">{lead.email || "No email"}</p>
                          </div>
                        </div>
                      </td>
                      <td className="td text-ink-muted">{lead.company?.company_name || "â€”"}</td>
                      <td className="td font-medium">{formatCurrency(Number(lead.deal_value || 0))}</td>
                      <td className="td"><Badge status={lead.status} /></td>
                      <td className="td text-ink-muted">{formatDate(lead.created_at)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card">
          <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-surface-border">
            <div>
              <h2 className="text-base font-semibold text-ink">Upcoming follow-ups</h2>
              <p className="mt-0.5 text-sm text-ink-muted">Tasks that need your attention.</p>
            </div>
            <Link href="/follow-ups" className="text-sm font-medium text-brand hover:text-brand-dark inline-flex items-center gap-1">
              View all <ArrowUpRight size={15} />
            </Link>
          </div>
          {stats.upcomingFollowUps.length === 0 ? (
            <EmptyState icon={CalendarClock} title="All caught up" description="No pending follow-ups right now." />
          ) : (
            <div className="divide-y divide-surface-border">
              {stats.upcomingFollowUps.map((f) => {
                const overdue = !f.completed && new Date(f.due_date) < new Date(new Date().toDateString());
                return (
                  <div key={f.id} className="px-5 py-4">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-ink truncate">{f.title}</p>
                        <p className="mt-0.5 text-xs text-ink-muted truncate">
                          {f.lead?.name || "Unknown lead"}{f.lead?.company?.company_name ? ` Â· ${f.lead.company.company_name}` : ""}
                        </p>
                      </div>
                      <span className={cnTag(overdue ? "text-danger bg-[#FDECEC]" : "text-ink-muted bg-[#F4F5F8]")}>
                        {formatDate(f.due_date)}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="card">
        <div className="px-5 py-4 border-b border-surface-border">
          <h2 className="text-base font-semibold text-ink">Recent activity</h2>
          <p className="mt-0.5 text-sm text-ink-muted">A record of recent changes across your workspace.</p>
        </div>
        {stats.recentActivity.length === 0 ? (
          <EmptyState icon={ActivityIcon} title="No activity yet" description="Actions like lead creation and status changes will show up here." />
        ) : (
          <div className="divide-y divide-surface-border">
            {stats.recentActivity.map((a) => (
              <div key={a.id} className="flex items-start gap-3 px-5 py-4">
                <div className="mt-0.5 flex h-8 w-8 items-center justify-center rounded-full bg-[#F4F5F8] text-ink-muted">
                  <ActivityIcon size={14} />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="text-sm text-ink">{a.description}</p>
                  <p className="mt-0.5 text-xs text-ink-muted">{formatRelativeDate(a.created_at)}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

function cnBar(color: string) {
  return `h-2 rounded-full ${color} transition-all`;
}
function cnTag(cls: string) {
  return `shrink-0 rounded-full px-2 py-1 text-[11px] font-medium ${cls}`;
}

