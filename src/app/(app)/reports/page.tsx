"use client";

import { useEffect, useMemo, useState } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  AreaChart,
  Area,
} from "recharts";
import { TrendingUp, Target, Trophy, XCircle } from "lucide-react";
import { Skeleton, StatCard } from "@/components/ui/ui";
import { formatCurrency } from "@/lib/utils";
import type { DashboardStats, Lead } from "@/types";

const STATUS_COLORS: Record<string, string> = {
  new: "#635BFF",
  contacted: "#3B82F6",
  qualified: "#E9A23B",
  proposal: "#8B5CF6",
  won: "#16A36A",
  lost: "#E05252",
};

export default function ReportsPage() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [leads, setLeads] = useState<Lead[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const load = async () => {
      try {
        const [sRes, lRes] = await Promise.all([
          fetch("/api/dashboard", { cache: "no-store" }),
          fetch("/api/leads", { cache: "no-store" }),
        ]);
        const sData = await sRes.json();
        const lData = await lRes.json();
        setStats(sData);
        setLeads(lData.leads || []);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const pipelineData = useMemo(() => {
    if (!stats) return [];
    return (["new", "contacted", "qualified", "proposal", "won", "lost"] as const).map((s) => ({
      name: s.charAt(0).toUpperCase() + s.slice(1),
      value: stats.statusCounts[s] || 0,
      key: s,
    }));
  }, [stats]);

  const pipelineValueData = useMemo(() => {
    const stages = ["new", "contacted", "qualified", "proposal", "won", "lost"] as const;
    return stages.map((s) => ({
      name: s.charAt(0).toUpperCase() + s.slice(1),
      value: leads.filter((l) => l.status === s).reduce((sum, l) => sum + Number(l.deal_value || 0), 0),
    }));
  }, [leads]);

  const wonLostData = useMemo(() => {
    const won = leads.filter((l) => l.status === "won");
    const lost = leads.filter((l) => l.status === "lost");
    return [
      { name: "Won", count: won.length, value: won.reduce((s, l) => s + Number(l.deal_value || 0), 0) },
      { name: "Lost", count: lost.length, value: lost.reduce((s, l) => s + Number(l.deal_value || 0), 0) },
    ];
  }, [leads]);

  const sourceData = useMemo(() => {
    const map = new Map<string, number>();
    for (const l of leads) {
      const key = l.source?.trim() || "Unknown";
      map.set(key, (map.get(key) || 0) + 1);
    }
    return Array.from(map.entries())
      .map(([name, value]) => ({ name, value }))
      .sort((a, b) => b.value - a.value)
      .slice(0, 6);
  }, [leads]);

  if (loading || !stats) {
    return (
      <div className="space-y-6">
        <div><Skeleton className="h-8 w-48" /><Skeleton className="mt-2 h-4 w-80" /></div>
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-28 rounded-xl" />)}</div>
        <div className="grid gap-6 xl:grid-cols-2">{[...Array(4)].map((_, i) => <Skeleton key={i} className="h-80 rounded-xl" />)}</div>
      </div>
    );
  }

  const wonCount = stats.statusCounts.won || 0;
  const lostCount = stats.statusCounts.lost || 0;

  return (
    <div className="space-y-6">
      <div>
        <p className="text-sm font-medium text-brand">Insights</p>
        <h1 className="page-title mt-1">Reports</h1>
        <p className="page-subtitle">Understand how your pipeline is performing across stages and time.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Conversion rate" value={`${stats.conversionRate}%`} sub="Won deals / closed deals" icon={Target} iconClass="bg-brand/10 text-brand" />
        <StatCard label="Won deals" value={String(wonCount)} sub={formatCurrency(stats.wonValue) + " total value"} icon={Trophy} iconClass="bg-[#ECF9F2] text-success" />
        <StatCard label="Lost deals" value={String(lostCount)} sub="Opportunities closed lost" icon={XCircle} iconClass="bg-[#FDECEC] text-danger" />
        <StatCard label="Active pipeline" value={formatCurrency(stats.pipelineValue)} sub="Open opportunities value" icon={TrendingUp} iconClass="bg-[#FFF8EB] text-[#B86E00]" />
      </div>

      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card p-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Lead acquisition</h2>
            <p className="mt-1 text-sm text-ink-muted">New leads created over the last 6 months.</p>
          </div>
          <div className="mt-6 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={stats.monthlyLeads} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="rLeads" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#635BFF" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#635BFF" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                <XAxis dataKey="month" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} allowDecimals={false} />
                <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", boxShadow: "0 8px 24px rgba(23,25,35,0.08)", fontSize: 13 }} />
                <Area type="monotone" dataKey="leads" name="Leads created" stroke="#635BFF" strokeWidth={2} fill="url(#rLeads)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Pipeline value by stage</h2>
            <p className="mt-1 text-sm text-ink-muted">Total deal value sitting in each stage.</p>
          </div>
          <div className="mt-6 h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={pipelineValueData} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
                <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} />
                <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} tickFormatter={(v) => v >= 100000 ? `${(v/100000).toFixed(0)}L` : v >= 1000 ? `${(v/1000).toFixed(0)}k` : String(v)} />
                <Tooltip
                  formatter={(value: number) => formatCurrency(value)}
                  contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", boxShadow: "0 8px 24px rgba(23,25,35,0.08)", fontSize: 13 }}
                  cursor={{ fill: "#F7F8FC" }}
                />
                <Bar dataKey="value" name="Deal value" fill="#635BFF" radius={[6, 6, 0, 0]} barSize={36} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card p-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Won vs lost</h2>
            <p className="mt-1 text-sm text-ink-muted">A comparison of closed outcomes.</p>
          </div>
          <div className="mt-6 grid gap-6 sm:grid-cols-2 items-center">
            <div className="h-[240px]">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={wonLostData} dataKey="count" nameKey="name" innerRadius={65} outerRadius={95} paddingAngle={4}>
                    <Cell fill="#16A36A" />
                    <Cell fill="#E05252" />
                  </Pie>
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", fontSize: 13 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4">
              {wonLostData.map((d, i) => (
                <div key={d.name} className="flex items-center justify-between gap-4">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: i === 0 ? "#16A36A" : "#E05252" }} />
                    <div>
                      <p className="text-sm font-medium text-ink">{d.name}</p>
                      <p className="text-xs text-ink-muted">{d.count} deal{d.count === 1 ? "" : "s"}</p>
                    </div>
                  </div>
                  <p className="text-sm font-semibold text-ink">{formatCurrency(d.value)}</p>
                </div>
              ))}
              <div className="border-t border-surface-border pt-4">
                <p className="text-xs text-ink-muted">Win rate</p>
                <p className="text-2xl font-semibold text-ink mt-1">{stats.conversionRate}%</p>
              </div>
            </div>
          </div>
        </div>

        <div className="card p-5">
          <div>
            <h2 className="text-base font-semibold text-ink">Lead sources</h2>
            <p className="mt-1 text-sm text-ink-muted">Where your leads are coming from.</p>
          </div>
          <div className="mt-6 h-[300px]">
            {sourceData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-ink-muted">No source data yet.</div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={sourceData} layout="vertical" margin={{ top: 5, right: 20, left: 10, bottom: 0 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" horizontal={false} />
                  <XAxis type="number" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} allowDecimals={false} />
                  <YAxis type="category" dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} width={90} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", boxShadow: "0 8px 24px rgba(23,25,35,0.08)", fontSize: 13 }} cursor={{ fill: "#F7F8FC" }} />
                  <Bar dataKey="value" name="Leads" fill="#635BFF" radius={[0, 6, 6, 0]} barSize={22} />
                </BarChart>
              </ResponsiveContainer>
            )}
          </div>
        </div>
      </div>

      <div className="card p-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-base font-semibold text-ink">Pipeline composition</h2>
            <p className="mt-1 text-sm text-ink-muted">Number of leads currently in each stage.</p>
          </div>
        </div>
        <div className="mt-6 h-[280px]">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={pipelineData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#EEF0F4" vertical={false} />
              <XAxis dataKey="name" tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} />
              <YAxis tickLine={false} axisLine={false} tick={{ fontSize: 12, fill: "#71778A" }} allowDecimals={false} />
              <Tooltip contentStyle={{ borderRadius: 10, border: "1px solid #E8EAF1", boxShadow: "0 8px 24px rgba(23,25,35,0.08)", fontSize: 13 }} cursor={{ fill: "#F7F8FC" }} />
              <Bar dataKey="value" name="Leads" radius={[6, 6, 0, 0]} barSize={44}>
                {pipelineData.map((entry) => (
                  <Cell key={entry.key} fill={STATUS_COLORS[entry.key]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  );
}


