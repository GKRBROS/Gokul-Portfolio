-- Supabase PostgreSQL Schema, Grants & Row-Level Security (RLS) Policies
-- Gokul Kiran Radhakrishnan Personal Portfolio
-- Safe to re-run in the Supabase SQL Editor.

grant usage on schema public to anon, authenticated;

create table if not exists public.portfolio_profile (
  id text primary key check (id in ('published', 'draft')),
  data jsonb not null,
  updated_at timestamptz not null default now()
);

create table if not exists public.experiences (
  id text primary key,
  company text not null,
  company_logo_url text,
  role text not null,
  location text not null,
  duration text not null,
  description text,
  responsibilities jsonb not null default '[]'::jsonb,
  achievements jsonb not null default '[]'::jsonb,
  technologies jsonb not null default '[]'::jsonb,
  sort_order int not null default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id text primary key,
  slug text unique not null,
  title text not null,
  date text not null,
  category text not null,
  short_description text not null,
  thumbnail_url text,
  technologies jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  published boolean not null default false,
  sort_order int not null default 0,
  github_url text,
  live_demo_url text,
  video_url text,
  overview text,
  problem_statement text,
  motivation text,
  objectives jsonb default '[]'::jsonb,
  system_architecture text,
  workflow jsonb default '[]'::jsonb,
  data_collection text,
  data_preprocessing text,
  model_development text,
  model_implementation text,
  training_process text,
  validation text,
  evaluation text,
  results jsonb default '[]'::jsonb,
  challenges jsonb default '[]'::jsonb,
  solutions jsonb default '[]'::jsonb,
  future_improvements jsonb default '[]'::jsonb,
  screenshots jsonb default '[]'::jsonb,
  architecture_diagrams jsonb default '[]'::jsonb,
  updated_at timestamptz not null default now()
);

create table if not exists public.skill_categories (
  id text primary key,
  name text not null,
  icon text not null default 'Code2',
  description text,
  skills jsonb not null default '[]'::jsonb,
  sort_order int not null default 0
);

create table if not exists public.education (
  id text primary key,
  institution text not null,
  degree text not null,
  field_of_study text,
  location text not null,
  duration text not null,
  grade text,
  focus text,
  project_title text,
  project_description text,
  achievements jsonb default '[]'::jsonb,
  sort_order int not null default 0,
  published boolean not null default true
);

create table if not exists public.certifications (
  id text primary key,
  title text not null,
  issuer text not null,
  date text not null,
  description text,
  credential_url text,
  image_url text,
  sort_order int not null default 0,
  published boolean not null default true
);

create table if not exists public.analytics_events (
  id uuid primary key default gen_random_uuid(),
  event_type text not null,
  target text,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

-- Ensure newly added columns exist on previously created tables
alter table public.experiences add column if not exists company_logo_url text;
alter table public.experiences add column if not exists description text;
alter table public.experiences add column if not exists achievements jsonb not null default '[]'::jsonb;

alter table public.projects add column if not exists video_url text;

alter table public.skill_categories add column if not exists description text;

alter table public.education add column if not exists field_of_study text;
alter table public.education add column if not exists achievements jsonb default '[]'::jsonb;

notify pgrst, 'reload schema';

-- Table-level grants (required for PostgREST / anon & authenticated roles)
grant usage on schema public to anon, authenticated;
grant select on all tables in schema public to anon, authenticated;
grant insert on public.analytics_events to anon, authenticated;
grant all on all tables in schema public to authenticated;
alter default privileges in schema public grant select on tables to anon, authenticated;

-- Enable RLS on all tables
alter table public.portfolio_profile enable row level security;
alter table public.experiences enable row level security;
alter table public.projects enable row level security;
alter table public.skill_categories enable row level security;
alter table public.education enable row level security;
alter table public.certifications enable row level security;
alter table public.analytics_events enable row level security;

-- Public Read Policies (idempotent)
drop policy if exists "Public can read published profile" on public.portfolio_profile;
create policy "Public can read published profile"
  on public.portfolio_profile for select using (id = 'published');

drop policy if exists "Public can read published experiences" on public.experiences;
create policy "Public can read published experiences"
  on public.experiences for select using (published = true);

drop policy if exists "Public can read published projects" on public.projects;
create policy "Public can read published projects"
  on public.projects for select using (published = true);

drop policy if exists "Public can read skill categories" on public.skill_categories;
create policy "Public can read skill categories"
  on public.skill_categories for select using (true);

drop policy if exists "Public can read published education" on public.education;
create policy "Public can read published education"
  on public.education for select using (published = true);

drop policy if exists "Public can read published certifications" on public.certifications;
create policy "Public can read published certifications"
  on public.certifications for select using (published = true);

drop policy if exists "Public can insert analytics events" on public.analytics_events;
create policy "Public can insert analytics events"
  on public.analytics_events for insert with check (true);

-- Authenticated Admin Policies (idempotent)
drop policy if exists "Admin full access profile" on public.portfolio_profile;
create policy "Admin full access profile"
  on public.portfolio_profile for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access experiences" on public.experiences;
create policy "Admin full access experiences"
  on public.experiences for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access projects" on public.projects;
create policy "Admin full access projects"
  on public.projects for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access skills" on public.skill_categories;
create policy "Admin full access skills"
  on public.skill_categories for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access education" on public.education;
create policy "Admin full access education"
  on public.education for all to authenticated using (true) with check (true);

drop policy if exists "Admin full access certifications" on public.certifications;
create policy "Admin full access certifications"
  on public.certifications for all to authenticated using (true) with check (true);

drop policy if exists "Admin can read analytics events" on public.analytics_events;
create policy "Admin can read analytics events"
  on public.analytics_events for select to authenticated using (true);

-- Storage Bucket & Policies (wrapped so insufficient_privilege on storage.objects never aborts table setup)
insert into storage.buckets (id, name, public)
values ('portfolio-assets', 'portfolio-assets', true)
on conflict (id) do nothing;

do $$
begin
  drop policy if exists "Public can view portfolio assets" on storage.objects;
  create policy "Public can view portfolio assets"
    on storage.objects for select using (bucket_id = 'portfolio-assets');

  drop policy if exists "Admin can upload portfolio assets" on storage.objects;
  create policy "Admin can upload portfolio assets"
    on storage.objects for insert to authenticated with check (bucket_id = 'portfolio-assets');

  drop policy if exists "Admin can update portfolio assets" on storage.objects;
  create policy "Admin can update portfolio assets"
    on storage.objects for update to authenticated using (bucket_id = 'portfolio-assets');

  drop policy if exists "Admin can delete portfolio assets" on storage.objects;
  create policy "Admin can delete portfolio assets"
    on storage.objects for delete to authenticated using (bucket_id = 'portfolio-assets');
exception
  when insufficient_privilege then
    raise notice 'Skipping storage.objects policies (manage them in Supabase Dashboard -> Storage -> Policies).';
end $$;
