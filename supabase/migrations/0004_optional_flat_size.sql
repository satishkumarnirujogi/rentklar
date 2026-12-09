-- Make flat_size_m2 optional so users can analyze a bill without entering room area first
alter table public.checks alter column flat_size_m2 drop not null;
