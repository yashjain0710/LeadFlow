-- LeadFlow seed data
-- Run after 001_init.sql

insert into public.companies (id, company_name, website, industry, location, created_at) values
  ('11111111-1111-1111-1111-111111111111', 'Acme Technologies', 'https://acme.tech', 'SaaS', 'Bengaluru, India', now() - interval '40 days'),
  ('22222222-2222-2222-2222-222222222222', 'Nimbus Labs', 'https://nimbuslabs.io', 'Fintech', 'Mumbai, India', now() - interval '32 days'),
  ('33333333-3333-3333-3333-333333333333', 'Vertex Systems', 'https://vertexsys.com', 'Enterprise Software', 'Delhi, India', now() - interval '25 days'),
  ('44444444-4444-4444-4444-444444444444', 'Bluewave Retail', 'https://bluewaveretail.com', 'Retail', 'Pune, India', now() - interval '20 days'),
  ('55555555-5555-5555-5555-555555555555', 'Summit Health', 'https://summithealth.in', 'Healthcare', 'Hyderabad, India', now() - interval '14 days')
on conflict (id) do nothing;

insert into public.leads (id, name, email, phone, company_id, deal_value, status, source, assigned_to, notes, last_contacted, created_at, updated_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Priya Nair', 'priya.nair@acme.tech', '+91 98765 43210', '11111111-1111-1111-1111-111111111111', 180000, 'qualified', 'Website', 'Anita Rao', 'Interested in annual plan. Asked for security docs.', now() - interval '2 days', now() - interval '18 days', now() - interval '2 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Rohan Mehta', 'rohan@nimbuslabs.io', '+91 91234 56780', '22222222-2222-2222-2222-222222222222', 320000, 'proposal', 'Referral', 'Karan Singh', 'Proposal sent on Tuesday. Waiting for procurement.', now() - interval '1 day', now() - interval '15 days', now() - interval '1 day'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Sarah Collins', 'sarah.collins@vertexsys.com', '+1 415 555 0192', '33333333-3333-3333-3333-333333333333', 450000, 'won', 'LinkedIn', 'Anita Rao', 'Closed annual contract.', now() - interval '5 days', now() - interval '30 days', now() - interval '5 days'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Arjun Patel', 'arjun@bluewaveretail.com', '+91 99887 76655', '44444444-4444-4444-4444-444444444444', 95000, 'new', 'Inbound', 'Maya Iyer', 'Requested demo next week.', null, now() - interval '1 day', now() - interval '1 day'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Neha Kapoor', 'neha.kapoor@summithealth.in', '+91 98111 22334', '55555555-5555-5555-5555-555555555555', 210000, 'contacted', 'Event', 'Karan Singh', 'Had intro call. Needs team pricing.', now() - interval '3 days', now() - interval '7 days', now() - interval '3 days'),
  ('ffffffff-ffff-ffff-ffff-ffffffffffff', 'Vikram Shah', 'vikram@acme.tech', '+91 90000 11223', '11111111-1111-1111-1111-111111111111', 75000, 'lost', 'Cold outreach', 'Maya Iyer', 'Went with competitor due to timing.', now() - interval '10 days', now() - interval '22 days', now() - interval '10 days'),
  ('11111111-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Ananya Gupta', 'ananya.gupta@nimbuslabs.io', '+91 93456 78123', '22222222-2222-2222-2222-222222222222', 160000, 'qualified', 'Website', 'Anita Rao', 'Evaluating integration options.', now() - interval '4 days', now() - interval '12 days', now() - interval '4 days'),
  ('22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Daniel Kim', 'daniel.kim@vertexsys.com', '+1 628 555 0148', '33333333-3333-3333-3333-333333333333', 280000, 'contacted', 'Referral', 'Karan Singh', 'Follow up after product demo.', now() - interval '6 days', now() - interval '9 days', now() - interval '6 days')
on conflict (id) do nothing;

insert into public.followups (lead_id, title, notes, due_date, completed, created_at) values
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Share security documentation', 'Send SOC2 summary and DPA.', now() + interval '1 day', false, now() - interval '2 days'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Check on proposal status', 'Procurement review expected this week.', now(), false, now() - interval '1 day'),
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'Schedule product demo', 'Customer asked for next-week demo.', now() + interval '3 days', false, now() - interval '1 day'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Send team pricing', 'Include 25-seat tier.', now() - interval '1 day', false, now() - interval '3 days'),
  ('22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'Post-demo follow-up call', 'Confirm technical fit.', now() + interval '2 days', false, now() - interval '6 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'Onboarding kickoff', 'Kickoff completed.', now() - interval '4 days', true, now() - interval '6 days');

insert into public.activities (lead_id, activity_type, description, created_at) values
  ('dddddddd-dddd-dddd-dddd-dddddddddddd', 'lead_created', 'New lead Arjun Patel was created', now() - interval '1 day'),
  ('bbbbbbbb-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'status_changed', 'Rohan Mehta moved to Proposal', now() - interval '1 day'),
  ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'note_added', 'Note added for Priya Nair', now() - interval '2 days'),
  ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'followup_created', 'Follow-up scheduled for Neha Kapoor', now() - interval '3 days'),
  ('cccccccc-cccc-cccc-cccc-cccccccccccc', 'deal_won', 'Deal won with Sarah Collins (₹4,50,000)', now() - interval '5 days'),
  ('22222222-bbbb-bbbb-bbbb-bbbbbbbbbbbb', 'lead_contacted', 'Intro call completed with Daniel Kim', now() - interval '6 days');
