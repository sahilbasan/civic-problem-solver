-- Run ONCE in the Supabase SQL Editor (after migration_v2.sql) to switch citizen login from mobile to email.
alter table complaints add column if not exists email text;
alter table complaints alter column mobile drop not null;

-- Demo citizen emails (log in with one of these; the code is shown on screen in demo mode)
update complaints set email = case ticket_code
  when 'BGM-2026-101' then 'ramesh.patil@example.com'  when 'BGM-2026-102' then 'savita.kulkarni@example.com'
  when 'BGM-2026-103' then 'imran.shaikh@example.com'  when 'BGM-2026-104' then 'anita.deshpande@example.com'
  when 'BGM-2026-105' then 'vinayak.more@example.com'  when 'BGM-2026-106' then 'pooja.naik@example.com'
  else email end
where email is null;
create index if not exists complaints_email_idx on complaints (lower(email));
