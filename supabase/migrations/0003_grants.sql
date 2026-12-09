-- Explicit Postgres schema & table grants for Supabase Data API roles
grant usage on schema public to anon, authenticated, service_role;

grant all on all tables in schema public to service_role;
grant all on all sequences in schema public to service_role;

grant select, insert, update, delete on
  public.checks,
  public.documents,
  public.bills,
  public.bill_items,
  public.findings,
  public.letters,
  public.reminders,
  public.outcomes,
  public.feedback
to authenticated;

grant select on public.stats_daily to anon, authenticated;
