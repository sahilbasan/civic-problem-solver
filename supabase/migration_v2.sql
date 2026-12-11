-- Run ONCE in the Supabase SQL Editor if you already created the table from the first version.
-- Adds columns for upvotes, citizen feedback and reopen. Existing tickets are kept.
alter table complaints
  add column if not exists upvotes          int  not null default 0,
  add column if not exists upvoters         jsonb not null default '[]'::jsonb,
  add column if not exists feedback_rating  int  check (feedback_rating between 1 and 5),
  add column if not exists feedback_comment text,
  add column if not exists feedback_at      timestamptz,
  add column if not exists reopened_count   int  not null default 0,
  add column if not exists reopen_reason    text;

-- Demo supporter counts
update complaints set upvotes = case ticket_code
  when 'BGM-2026-101' then 14 when 'BGM-2026-102' then 9 when 'BGM-2026-103' then 3
  when 'BGM-2026-104' then 5  when 'BGM-2026-105' then 22 when 'BGM-2026-106' then 11
  else upvotes end;
