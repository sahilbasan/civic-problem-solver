-- Belagavi Seva: PostgreSQL schema + 6 seeded Belagavi tickets
-- Run in Supabase Dashboard -> SQL Editor. Re-running resets the table.
create extension if not exists "pgcrypto";

drop table if exists complaints cascade;

create table complaints (
  id               uuid primary key default gen_random_uuid(),
  ticket_code      text unique not null,
  citizen_name     text not null,
  mobile           text check (mobile ~ '^[0-9]{10}$'),
  email            text,
  ward             text not null,
  address          text,
  title            text not null,
  description      text not null,
  category         text not null check (category in ('Potholes','Garbage','Water Leak','Streetlight','Drainage')),
  department       text not null,
  priority         text not null check (priority in ('Low','Medium','High','Critical')),
  status           text not null default 'Classified' check (status in ('Classified','In Progress','Resolved')),
  latitude         double precision not null,
  longitude        double precision not null,
  before_photo_url text,
  after_photo_url  text,
  officer_remarks  text,
  sla_hours        int  not null,
  sla_deadline     timestamptz not null,
  resolved_at      timestamptz,
  sms_log          jsonb not null default '[]'::jsonb,
  upvotes          int  not null default 0,
  upvoters         jsonb not null default '[]'::jsonb,
  feedback_rating  int  check (feedback_rating between 1 and 5),
  feedback_comment text,
  feedback_at      timestamptz,
  reopened_count   int  not null default 0,
  reopen_reason    text,
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

create index complaints_status_idx   on complaints (status);
create index complaints_ward_idx     on complaints (ward);
create index complaints_created_idx  on complaints (created_at desc);

-- The Express server uses the service_role key (bypasses RLS). Anonymous browser access stays blocked.
alter table complaints enable row level security;

insert into complaints
  (ticket_code, citizen_name, mobile, ward, address, title, description, category, department, priority, status,
   latitude, longitude, before_photo_url, after_photo_url, officer_remarks, sla_hours, sla_deadline, resolved_at, sms_log, created_at, updated_at)
values
('BGM-2026-101','Ramesh Patil','9845012301','Ward 14 - Tilakwadi','Near Tilakwadi Railway Gate, Ward 14 - Tilakwadi',
 'Deep pothole near Tilakwadi railway gate',
 'A deep pothole has formed right before the railway gate. Two-wheelers are skidding and traffic piles up every evening.',
 'Potholes','Engineering & PWD Cell','High','In Progress',15.8338,74.5041,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Potholes+-+Before',null,'Material arrived, patchwork scheduled.',72,
 now() - interval '30 hours' + interval '72 hours', null,
 jsonb_build_array(
   jsonb_build_object('to','9845012301','message','Belagavi Seva: Complaint BGM-2026-101 registered and assigned to Engineering & PWD Cell.','sent_at',now() - interval '30 hours','mode','simulated','ok',true),
   jsonb_build_object('to','9845012301','message','Belagavi Seva: Work has started on complaint BGM-2026-101.','sent_at',now() - interval '26 hours','mode','simulated','ok',true)),
 now() - interval '30 hours', now() - interval '26 hours'),

('BGM-2026-102','Savita Kulkarni','9731144502','Ward 22 - Shahapur','Shahapur Market Road, Ward 22 - Shahapur',
 'Garbage not collected for 3 days near Shahapur market',
 'Garbage bins are overflowing near the vegetable market and the smell is spreading. The collection vehicle has not come for three days.',
 'Garbage','Solid Waste Management','High','Classified',15.8451,74.5170,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Garbage+-+Before',null,null,24,
 now() - interval '30 hours' + interval '24 hours', null,
 jsonb_build_array(
   jsonb_build_object('to','9731144502','message','Belagavi Seva: Complaint BGM-2026-102 registered and assigned to Solid Waste Management.','sent_at',now() - interval '30 hours','mode','simulated','ok',true)),
 now() - interval '30 hours', now() - interval '30 hours'),

('BGM-2026-103','Imran Shaikh','9900233703','Ward 08 - Camp','Camp Main Road, Ward 08 - Camp',
 'Water pipeline leaking on Camp main road',
 'Drinking water has been leaking from the pipeline joint since morning and is flooding the road edge.',
 'Water Leak','KUWSDB Water Supply','Medium','Resolved',15.8552,74.5009,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Leak+-+Before','https://placehold.co/640x400/059669/FFFFFF?text=Leak+-+Fixed',
 'Pipeline joint replaced by KUWSDB crew; supply restored.',48,
 now() - interval '60 hours' + interval '48 hours', now() - interval '60 hours' + interval '20 hours',
 jsonb_build_array(
   jsonb_build_object('to','9900233703','message','Belagavi Seva: Complaint BGM-2026-103 registered and assigned to KUWSDB Water Supply.','sent_at',now() - interval '60 hours','mode','simulated','ok',true),
   jsonb_build_object('to','9900233703','message','Belagavi Seva: Complaint BGM-2026-103 has been resolved. Thank you for helping Belagavi.','sent_at',now() - interval '40 hours','mode','simulated','ok',true)),
 now() - interval '60 hours', now() - interval '40 hours'),

('BGM-2026-104','Anita Deshpande','9449055604','Ward 31 - Sadashiv Nagar','3rd Cross, Ward 31 - Sadashiv Nagar',
 'Streetlights not working on 3rd Cross, Sadashiv Nagar',
 'Four streetlights on the 3rd Cross have been off for a week. The lane is completely dark after 7 pm.',
 'Streetlight','Electrical Wing (BCC/HESCOM)','Medium','Classified',15.8671,74.5115,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Streetlight+-+Before',null,null,36,
 now() - interval '10 hours' + interval '36 hours', null,
 jsonb_build_array(
   jsonb_build_object('to','9449055604','message','Belagavi Seva: Complaint BGM-2026-104 registered and assigned to Electrical Wing (BCC/HESCOM).','sent_at',now() - interval '10 hours','mode','simulated','ok',true)),
 now() - interval '10 hours', now() - interval '10 hours'),

('BGM-2026-105','Vinayak More','9886066805','Ward 48 - Udyambag','Udyambag Industrial Estate Road, Ward 48 - Udyambag',
 'Sewage overflowing onto road near Udyambag industrial estate',
 'The underground drainage is blocked and sewage is flowing across the road. Workers and school children have to walk through it. Health risk.',
 'Drainage','Underground Drainage (UGD) Cell','Critical','In Progress',15.8176,74.4931,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Drainage+-+Before',null,'UGD jetting machine deployed.',48,
 now() - interval '20 hours' + interval '48 hours', null,
 jsonb_build_array(
   jsonb_build_object('to','9886066805','message','Belagavi Seva: Complaint BGM-2026-105 registered and assigned to Underground Drainage (UGD) Cell.','sent_at',now() - interval '20 hours','mode','simulated','ok',true),
   jsonb_build_object('to','9886066805','message','Belagavi Seva: Work has started on complaint BGM-2026-105.','sent_at',now() - interval '16 hours','mode','simulated','ok',true)),
 now() - interval '20 hours', now() - interval '16 hours'),

('BGM-2026-106','Pooja Naik','9741177006','Ward 05 - Rani Channamma Circle','Near Bus Stop, Ward 05 - Rani Channamma Circle',
 'Road cave-in near Rani Channamma Circle bus stop',
 'A section of the road has caved in near the bus stop. It is dangerous for buses and pedestrians, especially at night.',
 'Potholes','Engineering & PWD Cell','Critical','Classified',15.8601,74.5142,
 'https://placehold.co/640x400/0F2942/FFFFFF?text=Potholes+-+Before',null,null,72,
 now() - interval '5 hours' + interval '72 hours', null,
 jsonb_build_array(
   jsonb_build_object('to','9741177006','message','Belagavi Seva: Complaint BGM-2026-106 registered and assigned to Engineering & PWD Cell.','sent_at',now() - interval '5 hours','mode','simulated','ok',true)),
 now() - interval '5 hours', now() - interval '5 hours');

-- Demo supporter counts
update complaints set upvotes = case ticket_code
  when 'BGM-2026-101' then 14 when 'BGM-2026-102' then 9 when 'BGM-2026-103' then 3
  when 'BGM-2026-104' then 5  when 'BGM-2026-105' then 22 when 'BGM-2026-106' then 11
  else upvotes end;

-- Demo citizen emails (log in with one of these; the code is shown on screen in demo mode)
update complaints set email = case ticket_code
  when 'BGM-2026-101' then 'ramesh.patil@example.com'  when 'BGM-2026-102' then 'savita.kulkarni@example.com'
  when 'BGM-2026-103' then 'imran.shaikh@example.com'  when 'BGM-2026-104' then 'anita.deshpande@example.com'
  when 'BGM-2026-105' then 'vinayak.more@example.com'  when 'BGM-2026-106' then 'pooja.naik@example.com'
  else email end;
create index if not exists complaints_email_idx on complaints (lower(email));
