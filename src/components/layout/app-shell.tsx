"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Users,
  KanbanSquare,
  Building2,
  CalendarClock,
  BarChart3,
  Settings,
  Sparkles,
  Menu,
  X,
  Search,
  Bell,
} from "lucide-react";
import { useState } from "react";
import { cn } from "@/lib/utils";

const nav = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/leads", label: "Leads", icon: Users },
  { href: "/pipeline", label: "Pipeline", icon: KanbanSquare },
  { href: "/companies", label: "Companies", icon: Building2 },
  { href: "/follow-ups", label: "Follow-ups", icon: CalendarClock },
  { href: "/reports", label: "Reports", icon: BarChart3 },
  { href: "/settings", label: "Settings", icon: Settings },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const SidebarContent = (
    <div className="flex h-full flex-col">
      <div className="flex h-16 items-center gap-3 px-5 border-b border-surface-border">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand text-white shadow-sm">
          <Sparkles size={18} />
        </div>
        <div>
          <div className="text-[15px] font-semibold tracking-tight text-ink">LeadFlow</div>
          <div className="text-[11px] text-ink-muted -mt-0.5">Sales operations</div>
        </div>
      </div>

      <nav className="flex-1 px-3 py-4 space-y-1">
        <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-[0.08em] text-[#8A90A2]">Workspace</p>
        {nav.map((item) => {
          const active = pathname === item.href || (item.href !== "/dashboard" && pathname.startsWith(item.href));
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand/10 text-brand"
                  : "text-ink-muted hover:bg-[#F4F5F8] hover:text-ink"
              )}
            >
              <Icon size={18} className={active ? "text-brand" : "text-[#7A8092]"} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-surface-border p-4">
        <div className="rounded-lg bg-[#F7F8FC] border border-surface-border p-3">
          <div className="flex items-center gap-2 text-xs font-medium text-ink">
            <span className="inline-flex h-2 w-2 rounded-full bg-success" />
            Connected to Claude via MCP
          </div>
          <p className="mt-1.5 text-[11px] leading-relaxed text-ink-muted">
            Manage leads from Claude or directly in this workspace.
          </p>
        </div>
        <div className="mt-4 flex items-center gap-3 px-1">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand/10 text-xs font-semibold text-brand">
            AR
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-medium text-ink">Anita Rao</p>
            <p className="truncate text-[11px] text-ink-muted">Workspace owner</p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-surface-bg">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-[260px] border-r border-surface-border bg-white lg:block">
        {SidebarContent}
      </aside>

      {/* Mobile sidebar */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-[#171923]/30" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-[280px] bg-white border-r border-surface-border shadow-xl">
            <button
              onClick={() => setMobileOpen(false)}
              className="absolute right-3 top-4 rounded-md p-1.5 text-ink-muted hover:bg-[#F4F5F8]"
              aria-label="Close menu"
            >
              <X size={18} />
            </button>
            {SidebarContent}
          </aside>
        </div>
      )}

      <div className="lg:pl-[260px]">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-surface-border bg-white/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-3">
            <button
              className="inline-flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border text-ink-muted hover:bg-[#F7F8FC] lg:hidden"
              onClick={() => setMobileOpen(true)}
              aria-label="Open menu"
            >
              <Menu size={18} />
            </button>
            <div className="hidden sm:flex items-center gap-2 rounded-lg border border-surface-border bg-[#FAFAFC] px-3 h-9 w-[280px] text-sm text-ink-muted">
              <Search size={15} className="text-[#9AA0AF]" />
              <span>Search leads, companies...</span>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <div className="hidden md:flex items-center gap-2 rounded-full border border-[#DCEFE4] bg-[#F2FBF7] px-3 py-1.5 text-xs font-medium text-[#1A7A52]">
              <span className="h-1.5 w-1.5 rounded-full bg-success" />
              MCP server ready
            </div>
            <button className="relative inline-flex h-9 w-9 items-center justify-center rounded-lg border border-surface-border text-ink-muted hover:bg-[#F7F8FC]" aria-label="Notifications">
              <Bell size={17} />
              <span className="absolute right-2 top-2 h-1.5 w-1.5 rounded-full bg-brand" />
            </button>
            <div className="ml-1 flex h-9 w-9 items-center justify-center rounded-full bg-[#EEF0FF] text-xs font-semibold text-brand">
              AR
            </div>
          </div>
        </header>

        <main className="p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  );
}
