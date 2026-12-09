-- ClearRent / RentKlar Phase 0 initial schema
-- Target region: EU (Frankfurt, eu-central-1)

create extension if not exists "pgcrypto";

-- 1. Checks (guest checks have user_id = null; saved cases attach user_id)
create table if not exists public.checks (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  user_id uuid references auth.users(id) on delete cascade,
  saved_at timestamptz,
  keep_documents boolean not null default false,
  last_activity_at timestamptz not null default now(),
  closed_at timestamptz,
  data_delete_after timestamptz,
  status text not null default 'uploaded' check (
    status in ('uploaded', 'extracted', 'confirmed', 'checked', 'letter_sent', 'replied', 'resolved')
  ),
  flat_size_m2 numeric(8, 2) not null check (flat_size_m2 > 0),
  monthly_advance_eur numeric(10, 2),
  received_on date not null,
  move_in_on date
);

create index if not exists checks_user_id_idx on public.checks (user_id);
create index if not exists checks_delete_after_idx on public.checks (data_delete_after);
create index if not exists checks_last_activity_idx on public.checks (last_activity_at);

-- 2. Documents (bills, contracts, generated letters)
create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references public.checks(id) on delete cascade,
  kind text not null check (kind in ('bill', 'contract', 'letter')),
  storage_path text not null,
  pages integer not null default 1 check (pages >= 1),
  delete_after timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists documents_check_id_idx on public.documents (check_id);
create index if not exists documents_delete_after_idx on public.documents (delete_after);

-- 3. Extracted / confirmed bills
create table if not exists public.bills (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null unique references public.checks(id) on delete cascade,
  period_start date not null,
  period_end date not null,
  bill_date date,
  total_cost_eur numeric(12, 2) not null,
  advances_eur numeric(12, 2) not null,
  balance_eur numeric(12, 2) not null,
  heating_type text not null,
  heating_total_eur numeric(12, 2),
  heating_consumption_pct numeric(5, 2),
  heating_area_pct numeric(5, 2),
  co2_info_present boolean not null default false,
  raw_json jsonb,
  created_at timestamptz not null default now()
);

-- 4. Bill line items
create table if not exists public.bill_items (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references public.checks(id) on delete cascade,
  item_index integer not null check (item_index >= 0),
  name_de text not null,
  name_en text not null default '',
  category text not null default 'other',
  building_total_eur numeric(12, 2),
  key text not null default 'unknown',
  key_detail text,
  tenant_share_eur numeric(12, 2) not null,
  estimated boolean not null default false,
  confidence numeric(4, 3) not null default 1.0,
  source_page integer not null default 1
);

create index if not exists bill_items_check_id_idx on public.bill_items (check_id);

-- 5. Rule findings (R1..R8)
create table if not exists public.findings (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references public.checks(id) on delete cascade,
  rule_id text not null check (rule_id in ('R1', 'R2', 'R3', 'R4', 'R5', 'R6', 'R7', 'R8')),
  status text not null check (status in ('fine', 'check', 'likely_error')),
  amount_at_risk_eur numeric(12, 2) not null default 0,
  items_affected integer[] not null default '{}',
  summary_en text not null,
  explanation_en text not null,
  values jsonb not null default '{}'::jsonb,
  legal_ref text not null,
  created_at timestamptz not null default now()
);

create index if not exists findings_check_id_idx on public.findings (check_id);

-- 6. Generated letters
create table if not exists public.letters (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references public.checks(id) on delete cascade,
  type text not null check (type in ('objection', 'receipts')),
  sent_on date,
  pdf_path text not null,
  created_at timestamptz not null default now()
);

create index if not exists letters_check_id_idx on public.letters (check_id);

-- 7. Scheduled reminders
create table if not exists public.reminders (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null references public.checks(id) on delete cascade,
  kind text not null check (kind in ('objection_deadline', 'follow_up', 'inactivity_warning')),
  due_on date not null,
  sent_at timestamptz,
  created_at timestamptz not null default now()
);

create index if not exists reminders_check_id_idx on public.reminders (check_id);

-- 8. Case outcomes
create table if not exists public.outcomes (
  id uuid primary key default gen_random_uuid(),
  check_id uuid not null unique references public.checks(id) on delete cascade,
  result text not null check (result in ('corrected', 'waiting', 'refused')),
  saved_eur numeric(12, 2),
  reported_at timestamptz not null default now()
);

-- 9. Per-finding feedback
create table if not exists public.feedback (
  id uuid primary key default gen_random_uuid(),
  finding_id uuid not null references public.findings(id) on delete cascade,
  helpful boolean not null,
  note text,
  created_at timestamptz not null default now()
);

create index if not exists feedback_finding_id_idx on public.feedback (finding_id);

-- 10. Anonymous daily aggregates (preserved after check deletion)
create table if not exists public.stats_daily (
  day date primary key,
  checks_count integer not null default 0,
  outcomes_corrected_count integer not null default 0,
  total_saved_eur numeric(12, 2) not null default 0
);

-- Enable Row Level Security on every table in public
alter table public.checks enable row level security;
alter table public.documents enable row level security;
alter table public.bills enable row level security;
alter table public.bill_items enable row level security;
alter table public.findings enable row level security;
alter table public.letters enable row level security;
alter table public.reminders enable row level security;
alter table public.outcomes enable row level security;
alter table public.feedback enable row level security;
alter table public.stats_daily enable row level security;

-- Ownership RLS policies for authenticated users
create policy "checks_select_own" on public.checks
  for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "checks_insert_own" on public.checks
  for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "checks_update_own" on public.checks
  for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "checks_delete_own" on public.checks
  for delete to authenticated
  using ((select auth.uid()) = user_id);

-- Child tables inherit ownership via parent checks row
create policy "documents_select_own" on public.documents
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "documents_insert_own" on public.documents
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "documents_update_own" on public.documents
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "documents_delete_own" on public.documents
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bills_select_own" on public.bills
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bills_insert_own" on public.bills
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bills_update_own" on public.bills
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bills_delete_own" on public.bills
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bill_items_select_own" on public.bill_items
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bill_items_insert_own" on public.bill_items
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bill_items_update_own" on public.bill_items
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "bill_items_delete_own" on public.bill_items
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "findings_select_own" on public.findings
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "findings_insert_own" on public.findings
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "findings_update_own" on public.findings
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "findings_delete_own" on public.findings
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "letters_select_own" on public.letters
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "letters_insert_own" on public.letters
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "letters_update_own" on public.letters
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "letters_delete_own" on public.letters
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "reminders_select_own" on public.reminders
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "reminders_insert_own" on public.reminders
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "reminders_update_own" on public.reminders
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "reminders_delete_own" on public.reminders
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "outcomes_select_own" on public.outcomes
  for select to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "outcomes_insert_own" on public.outcomes
  for insert to authenticated
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "outcomes_update_own" on public.outcomes
  for update to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())))
  with check (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

create policy "outcomes_delete_own" on public.outcomes
  for delete to authenticated
  using (exists (select 1 from public.checks c where c.id = check_id and c.user_id = (select auth.uid())));

-- Feedback inherits ownership via findings -> checks
create policy "feedback_select_own" on public.feedback
  for select to authenticated
  using (
    exists (
      select 1
      from public.findings f
      join public.checks c on c.id = f.check_id
      where f.id = finding_id and c.user_id = (select auth.uid())
    )
  );

create policy "feedback_insert_own" on public.feedback
  for insert to authenticated
  with check (
    exists (
      select 1
      from public.findings f
      join public.checks c on c.id = f.check_id
      where f.id = finding_id and c.user_id = (select auth.uid())
    )
  );

-- Anonymous aggregate stats are readable publicly; writes happen via service role only
create policy "stats_daily_public_read" on public.stats_daily
  for select to anon, authenticated
  using (true);

-- Private storage bucket for uploaded bills, contracts, and generated PDFs
insert into storage.buckets (id, name, public)
values ('documents', 'documents', false)
on conflict (id) do nothing;
