-- DERMÉA database (Supabase / PostgreSQL)
-- Run this once in the Supabase dashboard: SQL Editor → New query → paste → Run.
-- It is safe to run again (it skips anything that already exists).

-- ---------------------------------------------------------------- tables

-- One row per account (patient or doctor). Created automatically on sign-up.
create table if not exists public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  role          text not null default 'patient' check (role in ('patient', 'doctor')),
  full_name     text not null default '',
  email         text,
  date_of_birth date,
  specialty     text,                -- doctors only
  clinic        text,                -- doctors only
  status        text not null default 'Monitoring'
                check (status in ('Stable', 'Monitoring', 'Follow-up')),  -- set by doctors (patients only)
  created_at    timestamptz not null default now()
);

-- One row per skin scan.
create table if not exists public.scans (
  id          uuid primary key default gen_random_uuid(),
  patient_id  uuid not null references public.profiles (id) on delete cascade,
  created_at  timestamptz not null default now(),
  score       numeric not null check (score between 0 and 100),
  levels      jsonb not null,         -- {"acne": "Mild", "wrinkles": "None", ...}
  result      jsonb not null,         -- full analysis (scores, confidence, feedback, skin age)
  photo_path  text                    -- face photo in the "scan-photos" storage bucket
);
create index if not exists scans_patient_created on public.scans (patient_id, created_at desc);

-- Doctors' clinical notes about a patient.
create table if not exists public.notes (
  id          uuid primary key default gen_random_uuid(),
  patient_id  uuid not null references public.profiles (id) on delete cascade,
  doctor_id   uuid references public.profiles (id) on delete set null,
  text        text not null check (char_length(text) between 1 and 2000),
  created_at  timestamptz not null default now()
);
create index if not exists notes_patient_created on public.notes (patient_id, created_at desc);

-- ---------------------------------------------------------------- helpers

-- True if the signed-in user is a doctor.
create or replace function public.is_doctor()
returns boolean
language sql stable security definer set search_path = public
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'doctor');
$$;

-- Create the profile when someone signs up (details come from the sign-up form).
create or replace function public.handle_new_user()
returns trigger
language plpgsql security definer set search_path = public
as $$
begin
  insert into public.profiles (id, role, full_name, email, date_of_birth)
  values (
    new.id,
    case when new.raw_user_meta_data ->> 'role' = 'doctor' then 'doctor' else 'patient' end,
    coalesce(new.raw_user_meta_data ->> 'full_name', ''),
    new.email,
    nullif(new.raw_user_meta_data ->> 'date_of_birth', '')::date
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Doctors change a patient's status (Stable / Monitoring / Follow-up).
create or replace function public.set_patient_status(patient uuid, new_status text)
returns void
language plpgsql security definer set search_path = public
as $$
begin
  if not public.is_doctor() then
    raise exception 'Only doctors can change a patient''s status';
  end if;
  update public.profiles set status = new_status where id = patient and role = 'patient';
end;
$$;

-- ---------------------------------------------------------------- table access
-- Signed-in users may use the tables (row level security below decides WHICH rows).
-- Visitors who are not signed in get nothing.
revoke all on public.profiles, public.scans, public.notes from anon;
grant select on public.profiles to authenticated;
grant select, insert, delete on public.scans to authenticated;
grant select, insert, delete on public.notes to authenticated;
grant execute on function public.is_doctor() to authenticated;
grant execute on function public.set_patient_status(uuid, text) to authenticated;

-- ---------------------------------------------------------------- security (row level security)

alter table public.profiles enable row level security;
alter table public.scans    enable row level security;
alter table public.notes    enable row level security;

-- Profiles: you see your own; doctors also see patients.
drop policy if exists "profiles: read own or doctor" on public.profiles;
create policy "profiles: read own or doctor" on public.profiles
  for select using (id = auth.uid() or public.is_doctor());

-- You can edit your own details, but not your role or status.
drop policy if exists "profiles: update own" on public.profiles;
create policy "profiles: update own" on public.profiles
  for update using (id = auth.uid()) with check (id = auth.uid());
revoke update on public.profiles from authenticated;
grant update (full_name, date_of_birth, specialty, clinic) on public.profiles to authenticated;

-- Scans: patients see and add their own; doctors see all.
drop policy if exists "scans: read own or doctor" on public.scans;
create policy "scans: read own or doctor" on public.scans
  for select using (patient_id = auth.uid() or public.is_doctor());

drop policy if exists "scans: insert own" on public.scans;
create policy "scans: insert own" on public.scans
  for insert with check (patient_id = auth.uid());

drop policy if exists "scans: delete own" on public.scans;
create policy "scans: delete own" on public.scans
  for delete using (patient_id = auth.uid());

-- Notes: doctors only.
drop policy if exists "notes: doctors read" on public.notes;
create policy "notes: doctors read" on public.notes
  for select using (public.is_doctor());

drop policy if exists "notes: doctors add" on public.notes;
create policy "notes: doctors add" on public.notes
  for insert with check (public.is_doctor() and doctor_id = auth.uid());

drop policy if exists "notes: doctors delete" on public.notes;
create policy "notes: doctors delete" on public.notes
  for delete using (public.is_doctor());

-- ---------------------------------------------------------------- photo storage

-- Private bucket for face photos: <patient id>/<scan id>.jpg
insert into storage.buckets (id, name, public)
values ('scan-photos', 'scan-photos', false)
on conflict (id) do nothing;

drop policy if exists "photos: upload own" on storage.objects;
create policy "photos: upload own" on storage.objects
  for insert with check (
    bucket_id = 'scan-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );

drop policy if exists "photos: read own or doctor" on storage.objects;
create policy "photos: read own or doctor" on storage.objects
  for select using (
    bucket_id = 'scan-photos'
    and ((storage.foldername(name))[1] = auth.uid()::text or public.is_doctor())
  );

drop policy if exists "photos: delete own" on storage.objects;
create policy "photos: delete own" on storage.objects
  for delete using (
    bucket_id = 'scan-photos' and (storage.foldername(name))[1] = auth.uid()::text
  );
