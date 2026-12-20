-- MiniJoburi — Supabase PostgreSQL schema & Row Level Security (RLS)
-- Rulează acest script în Supabase Dashboard → SQL Editor → New query.
-- Este idempotent: îl poți rula din nou fără să dubleze datele.

create extension if not exists pgcrypto;
create schema if not exists private;

-- =============================================================================
-- 1. PROFILES (profil minimal sincronizat cu auth.users)
-- =============================================================================
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  phone text not null default '',
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own"
  on public.profiles for select
  to authenticated
  using ((select auth.uid()) = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own"
  on public.profiles for insert
  to authenticated
  with check ((select auth.uid()) = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own"
  on public.profiles for update
  to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

drop trigger if exists on_auth_user_created on auth.users;
drop function if exists public.handle_new_user();

create or replace function private.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = ''
as $$
begin
  insert into public.profiles (id, full_name)
  values (
    new.id,
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', '')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

revoke execute on function private.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure private.handle_new_user();

-- =============================================================================
-- 2. JOBS (anunțuri de minijoburi)
-- =============================================================================
create table if not exists public.jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete set null,
  title text not null check (char_length(trim(title)) >= 4),
  poster_type text not null check (poster_type in ('individual', 'company')),
  poster_name text not null check (char_length(trim(poster_name)) >= 1),
  category text not null,
  city text not null check (char_length(trim(city)) >= 1),
  duration_label text not null,
  duration_group text not null check (duration_group in ('hours', 'days', 'week')),
  duration_hours integer not null check (duration_hours > 0),
  pay_amount integer not null check (pay_amount > 0),
  pay_unit text not null check (pay_unit in ('total', 'hour')),
  schedule text not null default 'Program flexibil',
  description text not null check (char_length(trim(description)) >= 10),
  urgent boolean not null default false,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

create index if not exists idx_jobs_created_at on public.jobs (created_at desc);
create index if not exists idx_jobs_user_id on public.jobs (user_id);

alter table public.jobs enable row level security;

drop policy if exists "jobs_select_public" on public.jobs;
create policy "jobs_select_public"
  on public.jobs for select
  to anon, authenticated
  using (true);

drop policy if exists "jobs_insert_authenticated_owner" on public.jobs;
create policy "jobs_insert_authenticated_owner"
  on public.jobs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "jobs_update_owner" on public.jobs;
create policy "jobs_update_owner"
  on public.jobs for update
  to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

drop policy if exists "jobs_delete_owner" on public.jobs;
create policy "jobs_delete_owner"
  on public.jobs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- 3. APPLICATIONS (aplicări reale la minijoburi)
-- =============================================================================
create table if not exists public.applications (
  id uuid primary key default gen_random_uuid(),
  job_id uuid not null references public.jobs(id) on delete cascade,
  applicant_id uuid not null references auth.users(id) on delete cascade,
  applicant_name text not null check (char_length(trim(applicant_name)) >= 2),
  contact text not null check (char_length(trim(contact)) >= 5),
  message text not null check (char_length(trim(message)) >= 5),
  status text not null default 'pending' check (status in ('pending', 'accepted', 'rejected')),
  created_at timestamptz not null default now(),
  unique (job_id, applicant_id)
);

create index if not exists idx_applications_job_id on public.applications (job_id);
create index if not exists idx_applications_applicant_id on public.applications (applicant_id);

alter table public.applications enable row level security;

drop policy if exists "applications_select_applicant_or_owner" on public.applications;
create policy "applications_select_applicant_or_owner"
  on public.applications for select
  to authenticated
  using (
    (select auth.uid()) = applicant_id
    or exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.user_id = (select auth.uid())
    )
  );

drop policy if exists "applications_insert_non_owner" on public.applications;
create policy "applications_insert_non_owner"
  on public.applications for insert
  to authenticated
  with check (
    (select auth.uid()) = applicant_id
    and not exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.user_id = (select auth.uid())
    )
  );

drop policy if exists "applications_update_job_owner" on public.applications;
create policy "applications_update_job_owner"
  on public.applications for update
  to authenticated
  using (
    exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.user_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from public.jobs
      where jobs.id = applications.job_id
        and jobs.user_id = (select auth.uid())
    )
  );

drop policy if exists "applications_delete_applicant" on public.applications;
create policy "applications_delete_applicant"
  on public.applications for delete
  to authenticated
  using ((select auth.uid()) = applicant_id);

-- =============================================================================
-- 4. SAVED JOBS (favorite sincronizate pe cont)
-- =============================================================================
create table if not exists public.saved_jobs (
  user_id uuid not null references auth.users(id) on delete cascade,
  job_id uuid not null references public.jobs(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, job_id)
);

create index if not exists idx_saved_jobs_job_id on public.saved_jobs (job_id);

alter table public.saved_jobs enable row level security;

drop policy if exists "saved_jobs_select_own" on public.saved_jobs;
create policy "saved_jobs_select_own"
  on public.saved_jobs for select
  to authenticated
  using ((select auth.uid()) = user_id);

drop policy if exists "saved_jobs_insert_own" on public.saved_jobs;
create policy "saved_jobs_insert_own"
  on public.saved_jobs for insert
  to authenticated
  with check ((select auth.uid()) = user_id);

drop policy if exists "saved_jobs_delete_own" on public.saved_jobs;
create policy "saved_jobs_delete_own"
  on public.saved_jobs for delete
  to authenticated
  using ((select auth.uid()) = user_id);

-- =============================================================================
-- 5. DATA API GRANTS (acces explicit pentru rolurile anon și authenticated)
-- =============================================================================
grant usage on schema public to anon, authenticated;
grant select on public.jobs to anon, authenticated;
grant select, insert, update, delete on public.profiles, public.jobs, public.applications, public.saved_jobs to authenticated;

-- =============================================================================
-- 6. SEED INIȚIAL (idempotent: inserează doar dacă tabela jobs este goală)
-- =============================================================================
insert into public.jobs (
  title,
  poster_type,
  poster_name,
  category,
  city,
  duration_label,
  duration_group,
  duration_hours,
  pay_amount,
  pay_unit,
  schedule,
  description,
  urgent,
  status,
  created_at
)
select *
from (
  values
    (
      'Ajutor mutare mobilier apartament 2 camere',
      'individual',
      'Andrei M.',
      'Livrări & Mutări',
      'București',
      '4 ore',
      'hours',
      4,
      240,
      'total',
      'Sâmbătă, 10:00 – 14:00',
      'Am nevoie de o persoană serioasă pentru coborât și urcat câteva piese de mobilier (canapea, birou, cutii). Lift disponibil la ambele blocuri.',
      true,
      'open',
      timestamptz '2026-12-17T07:10:00Z'
    ),
    (
      'Promoter / Hostess eveniment tech de weekend',
      'company',
      'EventPulse SRL',
      'Evenimente & HoReCa',
      'Cluj-Napoca',
      '2 zile',
      'days',
      16,
      520,
      'total',
      'Sâmbătă – Duminică, 09:00 – 17:00',
      'Întâmpinare participanți, scanare bilete și distribuire badge-uri la o conferință IT. Asigurăm masa de prânz și contract zilier/colaborare.',
      true,
      'open',
      timestamptz '2026-12-17T06:40:00Z'
    ),
    (
      'Plimbat câine & hrănire cât sunt plecată',
      'individual',
      'Elena P.',
      'Curățenie & Casă',
      'Brașov',
      '3 zile',
      'days',
      6,
      210,
      'total',
      'Vineri – Duminică (2 plimbări/zi)',
      'Caut pe cineva iubitor de animale pentru un Beagle prietenos de 3 ani. Două plimbări scurte de 30–40 min dimineața și seara, zona Tractorul.',
      false,
      'open',
      timestamptz '2026-12-16T19:30:00Z'
    ),
    (
      'Asistent inventar magazin (tură de seară)',
      'company',
      'Nordic Retail SRL',
      'Livrări & Mutări',
      'Timișoara',
      '5 ore',
      'hours',
      5,
      45,
      'hour',
      'Joi, 18:00 – 23:00',
      'Scanare coduri de bare și verificare stocuri pe raft împreună cu echipa magazinului. Nu necesită experiență, instructaj inclus în prima jumătate de oră.',
      false,
      'open',
      timestamptz '2026-12-16T17:00:00Z'
    ),
    (
      'Configurare pagină de prezentare și formular contact',
      'company',
      'Studio Atelier SRL',
      'IT & Digital',
      'Remote',
      '1 zi',
      'days',
      8,
      480,
      'total',
      'Flexibil, livrare în 24h',
      'Avem designul în Figma pentru o pagină simplă de prezentare (HTML/CSS/JS) și vrem implementare responsive + formular funcțional.',
      false,
      'open',
      timestamptz '2026-12-16T14:20:00Z'
    ),
    (
      'Curățat curte și tuns gazon',
      'individual',
      'Mihai D.',
      'Grădinărit & Reparații',
      'Iași',
      '3 ore',
      'hours',
      3,
      180,
      'total',
      'Duminică, 11:00 – 14:00',
      'Tuns gazon ~150 mp și strâns frunze uscate. Mașina de tuns iarba, grebla și sacii sunt la locație (zona Copou).',
      false,
      'open',
      timestamptz '2026-12-16T11:15:00Z'
    ),
    (
      'Ospătar de rezervă pentru cină corporate',
      'company',
      'Grand Bistro Events',
      'Evenimente & HoReCa',
      'București',
      '6 ore',
      'hours',
      6,
      55,
      'hour',
      'Vineri, 17:30 – 23:30',
      'Servire băuturi și aperitive pentru un eveniment de 60 de persoane. Ținută all-black. Plata se face la finalul turei.',
      true,
      'open',
      timestamptz '2026-12-16T09:00:00Z'
    ),
    (
      'Pregătire intensivă matematică (clasa a VIII-a)',
      'individual',
      'Cristina V.',
      'Meditații & Suport',
      'Remote',
      '5 zile',
      'week',
      10,
      75,
      'hour',
      'Luni – Vineri, 2 ore/zi (după-amiază)',
      'Recapitulare pentru simularea de Evaluare Națională: algebră și geometrie plană, ședințe online pe Google Meet.',
      false,
      'open',
      timestamptz '2026-12-15T20:00:00Z'
    )
) as seed(
  title,
  poster_type,
  poster_name,
  category,
  city,
  duration_label,
  duration_group,
  duration_hours,
  pay_amount,
  pay_unit,
  schedule,
  description,
  urgent,
  status,
  created_at
)
where not exists (select 1 from public.jobs);
