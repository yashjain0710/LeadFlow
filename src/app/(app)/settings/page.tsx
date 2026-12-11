"use client";

import { useEffect, useState } from "react";
import { User, Building, Bell, Shield, Database, Save, CheckCircle2 } from "lucide-react";
import { useToast } from "@/components/ui/toast";

type SettingsState = {
  name: string;
  email: string;
  role: string;
  company: string;
  timezone: string;
  currency: string;
  pipelineDefault: string;
  emailNotifications: boolean;
  followUpReminders: boolean;
  weeklyDigest: boolean;
};

const DEFAULTS: SettingsState = {
  name: "Anita Rao",
  email: "anita.rao@leadflow.app",
  role: "Workspace owner",
  company: "LeadFlow Demo Workspace",
  timezone: "Asia/Kolkata (IST)",
  currency: "INR (â‚¹)",
  pipelineDefault: "new",
  emailNotifications: true,
  followUpReminders: true,
  weeklyDigest: false,
};

export default function SettingsPage() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<SettingsState>(DEFAULTS);
  const [health, setHealth] = useState<{ dataSource?: string; supabaseConfigured?: boolean } | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem("leadflow_settings");
      if (raw) setSettings({ ...DEFAULTS, ...JSON.parse(raw) });
    } catch {}
    fetch("/api/health").then((r) => r.json()).then(setHealth).catch(() => {});
  }, []);

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      localStorage.setItem("leadflow_settings", JSON.stringify(settings));
      await new Promise((r) => setTimeout(r, 300));
      toast("Settings saved");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <div>
        <p className="text-sm font-medium text-brand">Workspace</p>
        <h1 className="page-title mt-1">Settings</h1>
        <p className="page-subtitle">Manage your profile, preferences, and workspace configuration.</p>
      </div>

      <form onSubmit={save} className="space-y-6">
        <Section icon={User} title="Profile" description="Your personal information visible in the workspace.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Full name">
              <input className="input" value={settings.name} onChange={(e) => setSettings({ ...settings, name: e.target.value })} />
            </Field>
            <Field label="Email address">
              <input className="input" type="email" value={settings.email} onChange={(e) => setSettings({ ...settings, email: e.target.value })} />
            </Field>
            <Field label="Role">
              <input className="input" value={settings.role} onChange={(e) => setSettings({ ...settings, role: e.target.value })} />
            </Field>
            <Field label="Workspace name">
              <input className="input" value={settings.company} onChange={(e) => setSettings({ ...settings, company: e.target.value })} />
            </Field>
          </div>
        </Section>

        <Section icon={Building} title="Business preferences" description="Defaults used across your CRM workspace.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Timezone">
              <select className="input" value={settings.timezone} onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}>
                <option>Asia/Kolkata (IST)</option>
                <option>UTC</option>
                <option>America/New_York (ET)</option>
                <option>Europe/London (GMT)</option>
                <option>Asia/Singapore (SGT)</option>
              </select>
            </Field>
            <Field label="Currency display">
              <select className="input" value={settings.currency} onChange={(e) => setSettings({ ...settings, currency: e.target.value })}>
                <option>INR (â‚¹)</option>
                <option>USD ($)</option>
                <option>EUR (â‚¬)</option>
                <option>GBP (Â£)</option>
              </select>
            </Field>
            <Field label="Default lead status">
              <select className="input" value={settings.pipelineDefault} onChange={(e) => setSettings({ ...settings, pipelineDefault: e.target.value })}>
                <option value="new">New</option>
                <option value="contacted">Contacted</option>
                <option value="qualified">Qualified</option>
              </select>
            </Field>
          </div>
        </Section>

        <Section icon={Bell} title="Notifications" description="Choose what updates you want to receive.">
          <div className="space-y-4">
            <ToggleRow
              label="Email notifications"
              description="Receive updates when leads are created or updated."
              checked={settings.emailNotifications}
              onChange={(v) => setSettings({ ...settings, emailNotifications: v })}
            />
            <ToggleRow
              label="Follow-up reminders"
              description="Get reminders for upcoming and overdue follow-ups."
              checked={settings.followUpReminders}
              onChange={(v) => setSettings({ ...settings, followUpReminders: v })}
            />
            <ToggleRow
              label="Weekly digest"
              description="A weekly summary of pipeline activity and performance."
              checked={settings.weeklyDigest}
              onChange={(v) => setSettings({ ...settings, weeklyDigest: v })}
            />
          </div>
        </Section>

        <Section icon={Database} title="Data & connection" description="How LeadFlow stores data and connects to Claude.">
          <div className="space-y-4">
            <div className="rounded-lg border border-surface-border bg-[#FAFAFC] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">Data source</p>
                  <p className="mt-1 text-sm text-ink-muted">
                    {health?.dataSource === "supabase"
                      ? "Connected to Supabase PostgreSQL. All records are persisted remotely."
                      : "Using local development fallback (.data/leadflow.json). Set Supabase env vars to enable remote persistence."}
                  </p>
                </div>
                <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium ${health?.dataSource === "supabase" ? "bg-[#ECF9F2] text-success" : "bg-[#FFF8EB] text-[#B86E00]"}`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${health?.dataSource === "supabase" ? "bg-success" : "bg-[#E9A23B]"}`} />
                  {health?.dataSource === "supabase" ? "Supabase" : "Local fallback"}
                </span>
              </div>
            </div>
            <div className="rounded-lg border border-surface-border bg-[#FAFAFC] p-4">
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-ink">MCP integration</p>
                  <p className="mt-1 text-sm text-ink-muted">The MCP server exposes LeadFlow tools to Claude over HTTPS. Configure it in Claude settings using the endpoint and API key from your environment.</p>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-brand/10 px-2.5 py-1 text-xs font-medium text-brand">
                  <CheckCircle2 size={12} />
                  Ready
                </span>
              </div>
            </div>
          </div>
        </Section>

        <Section icon={Shield} title="Account" description="Basic account controls for this demo workspace.">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between rounded-lg border border-surface-border bg-[#FAFAFC] p-4">
            <div>
              <p className="text-sm font-medium text-ink">Workspace session</p>
              <p className="mt-1 text-sm text-ink-muted">This demo uses a local workspace profile. Authentication can be connected to Supabase Auth for production.</p>
            </div>
            <button type="button" className="btn-secondary" onClick={() => { localStorage.removeItem("leadflow_settings"); setSettings(DEFAULTS); toast("Settings reset to defaults"); }}>
              Reset defaults
            </button>
          </div>
        </Section>

        <div className="flex items-center justify-end">
          <button type="submit" className="btn-primary" disabled={saving}>
            <Save size={16} />
            {saving ? "Saving..." : "Save settings"}
          </button>
        </div>
      </form>
    </div>
  );
}

function Section({ icon: Icon, title, description, children }: { icon: React.ElementType; title: string; description: string; children: React.ReactNode }) {
  return (
    <div className="card">
      <div className="flex items-start gap-3 border-b border-surface-border px-5 py-4">
        <div className="mt-0.5 flex h-9 w-9 items-center justify-center rounded-lg bg-[#F4F5F8] text-ink-muted">
          <Icon size={18} />
        </div>
        <div>
          <h2 className="text-base font-semibold text-ink">{title}</h2>
          <p className="mt-0.5 text-sm text-ink-muted">{description}</p>
        </div>
      </div>
      <div className="p-5">{children}</div>
    </div>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="label">{label}</label>
      {children}
    </div>
  );
}

function ToggleRow({ label, description, checked, onChange }: { label: string; description: string; checked: boolean; onChange: (v: boolean) => void }) {
  return (
    <div className="flex items-center justify-between gap-4 py-1">
      <div>
        <p className="text-sm font-medium text-ink">{label}</p>
        <p className="text-sm text-ink-muted">{description}</p>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition ${checked ? "bg-brand" : "bg-[#D5D9E3]"}`}
      >
        <span className={`inline-block h-4 w-4 transform rounded-full bg-white transition ${checked ? "translate-x-6" : "translate-x-1"}`} />
      </button>
    </div>
  );
}

