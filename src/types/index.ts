export type LeadStatus = 'new' | 'contacted' | 'qualified' | 'proposal' | 'won' | 'lost';

export const LEAD_STATUSES: { value: LeadStatus; label: string; color: string }[] = [
  { value: 'new', label: 'New', color: '#635BFF' },
  { value: 'contacted', label: 'Contacted', color: '#3B82F6' },
  { value: 'qualified', label: 'Qualified', color: '#E9A23B' },
  { value: 'proposal', label: 'Proposal', color: '#8B5CF6' },
  { value: 'won', label: 'Won', color: '#16A36A' },
  { value: 'lost', label: 'Lost', color: '#E05252' },
];

export interface Company {
  id: string;
  company_name: string;
  website: string | null;
  industry: string | null;
  location: string | null;
  created_at: string;
}

export interface Lead {
  id: string;
  name: string;
  email: string | null;
  phone: string | null;
  company_id: string | null;
  company?: Company | null;
  deal_value: number;
  status: LeadStatus;
  source: string | null;
  assigned_to: string | null;
  notes: string | null;
  last_contacted: string | null;
  created_at: string;
  updated_at: string;
}

export interface FollowUp {
  id: string;
  lead_id: string;
  lead?: Pick<Lead, 'id' | 'name' | 'company_id'> & { company?: Pick<Company, 'company_name'> | null } | null;
  title: string;
  notes: string | null;
  due_date: string;
  completed: boolean;
  created_at: string;
}

export interface Activity {
  id: string;
  lead_id: string | null;
  activity_type: string;
  description: string;
  created_at: string;
  lead?: Pick<Lead, 'id' | 'name'> | null;
}

export interface DashboardStats {
  totalLeads: number;
  newLeads: number;
  wonDeals: number;
  pipelineValue: number;
  wonValue: number;
  conversionRate: number;
  statusCounts: Record<LeadStatus, number>;
  recentLeads: Lead[];
  upcomingFollowUps: FollowUp[];
  recentActivity: Activity[];
  monthlyLeads: { month: string; leads: number; won: number }[];
}

export interface LeadInput {
  name: string;
  email?: string | null;
  phone?: string | null;
  company_id?: string | null;
  company_name?: string | null;
  deal_value?: number;
  status?: LeadStatus;
  source?: string | null;
  assigned_to?: string | null;
  notes?: string | null;
  last_contacted?: string | null;
}

export interface FollowUpInput {
  lead_id: string;
  title: string;
  notes?: string | null;
  due_date: string;
  completed?: boolean;
}
