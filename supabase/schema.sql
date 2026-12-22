-- GHOST-OS schema — run in Supabase SQL Editor.
-- Private tables are protected by owner-scoped Row Level Security.

create extension if not exists pgcrypto;

create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null default '',
  username text unique not null,
  title text default 'Developer',
  photo_url text,
  whatsapp text,
  email text,
  bio text,
  currency text not null default 'NGN' check (currency in ('NGN','USD','CAD')),
  theme text not null default 'dark' check (theme in ('dark','light')),
  notifications_enabled boolean not null default true,
  laptop_target numeric(14,2) not null default 1800000,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  business_name text,
  phone text,
  whatsapp text,
  email text,
  birthday date,
  need text,
  source text,
  status text not null default 'New',
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.projects (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  title text not null,
  type text,
  price numeric(14,2) not null default 0,
  paid_amount numeric(14,2) not null default 0,
  deadline date,
  progress integer not null default 0 check (progress between 0 and 100),
  status text not null default 'Not Started',
  requirements text,
  live_url text,
  github_url text,
  figma_url text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint projects_amounts_nonnegative check (price >= 0 and paid_amount >= 0)
);

create table if not exists public.transactions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  date date not null default current_date,
  type text not null check (type in ('income','expense')),
  category text,
  amount numeric(14,2) not null check (amount >= 0),
  note text,
  created_at timestamptz not null default now()
);

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  client_id uuid references public.clients(id) on delete set null,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text,
  due_date date,
  priority text not null default 'Medium' check (priority in ('High','Medium','Low')),
  completed boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  description text,
  target_value numeric(14,2) not null default 1,
  current_value numeric(14,2) not null default 0,
  unit text,
  deadline date,
  checklist jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.portfolio_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  title text not null,
  description text,
  tech_used text,
  image_path text,
  live_url text,
  testimonial text,
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique(user_id, project_id)
);

create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  content text,
  category text,
  pinned boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.birthdays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  relationship text,
  phone text,
  birth_date date not null,
  notes text,
  created_at timestamptz not null default now()
);

create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  body text,
  kind text,
  read_at timestamptz,
  due_at timestamptz,
  created_at timestamptz not null default now()
);

create table if not exists public.activity_logs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  action text not null,
  entity text,
  entity_id uuid,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists public.client_requests (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  username text not null,
  client_id uuid references public.clients(id) on delete set null,
  name text not null,
  business_name text,
  email text,
  phone text,
  need text,
  created_at timestamptz not null default now()
);

-- Default profile and personal goals on every signup.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  raw_username text;
begin
  raw_username := coalesce(new.raw_user_meta_data->>'username', split_part(new.email,'@',1), 'developer');
  raw_username := regexp_replace(lower(raw_username), '[^a-z0-9_-]', '', 'g');
  if raw_username = '' then raw_username := 'developer'; end if;
  if exists (select 1 from public.profiles where username = raw_username) then
    raw_username := raw_username || '_' || substr(new.id::text, 1, 6);
  end if;

  insert into public.profiles(id, full_name, username, email)
  values (new.id, coalesce(new.raw_user_meta_data->>'full_name',''), raw_username, new.email)
  on conflict (id) do nothing;

  insert into public.goals(user_id,title,description,target_value,current_value,unit)
  values
    (new.id,'Better Laptop','Build a reliable development workstation.',1800000,0,'NGN'),
    (new.id,'Portfolio Ready','Publish strong case studies for your best work.',6,0,'projects'),
    (new.id,'First $1000','Reach your first $1,000 in independent income.',1000,0,'USD'),
    (new.id,'IELTS 7.0','Prepare for an IELTS band score of 7.0.',7,0,'band'),
    (new.id,'Remote Job','Secure a suitable remote developer role.',1,0,'role'),
    (new.id,'Flight to Canada','Plan and fund your next travel milestone.',1,0,'milestone')
  on conflict do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created_ghost_os on auth.users;
create trigger on_auth_user_created_ghost_os
after insert on auth.users
for each row execute procedure public.handle_new_user();

-- Enable RLS and create owner-only policies.
do $$
declare t text;
begin
  foreach t in array array['clients','projects','transactions','tasks','goals','portfolio_entries','notes','birthdays','notifications','activity_logs','client_requests']
  loop
    execute format('alter table public.%I enable row level security', t);
    execute format('drop policy if exists owner_all on public.%I', t);
    execute format('create policy owner_all on public.%I for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- Profiles use id rather than user_id.
drop policy if exists profile_owner_all on public.profiles;
create policy profile_owner_all on public.profiles
for all to authenticated using (id = auth.uid()) with check (id = auth.uid());

-- Public portfolio data is returned only through a narrow RPC, never direct table access.
create or replace function public.get_public_portfolio(p_username text)
returns jsonb
language sql
stable
security definer
set search_path = public
as $$
  select jsonb_build_object(
    'profile', jsonb_build_object(
      'full_name', p.full_name, 'username', p.username, 'title', p.title,
      'photo_url', p.photo_url, 'email', p.email, 'bio', p.bio
    ),
    'projects', coalesce((
      select jsonb_agg(jsonb_build_object(
        'id', pe.id, 'title', pe.title, 'description', pe.description,
        'tech_used', pe.tech_used, 'live_url', pe.live_url,
        'image_path', pe.image_path, 'testimonial', pe.testimonial
      ) order by pe.created_at desc)
      from public.portfolio_entries pe
      where pe.user_id = p.id and pe.published = true
    ), '[]'::jsonb)
  )
  from public.profiles p
  where p.username = lower(p_username)
  limit 1;
$$;
grant execute on function public.get_public_portfolio(text) to anon, authenticated;

-- Public request form: validates username, then creates a private New client and request.
create or replace function public.submit_client_request(
  p_username text, p_name text, p_business_name text default null,
  p_email text default null, p_phone text default null, p_need text default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare owner_id uuid; new_client_id uuid;
begin
  if length(trim(coalesce(p_name,''))) < 2 then raise exception 'Please enter your name.'; end if;
  if length(trim(coalesce(p_need,''))) < 5 then raise exception 'Please describe what you need.'; end if;
  select id into owner_id from public.profiles where username = lower(p_username);
  if owner_id is null then raise exception 'This developer profile was not found.'; end if;

  insert into public.clients(user_id,name,business_name,email,phone,whatsapp,need,source,status)
  values(owner_id,trim(p_name),nullif(trim(p_business_name),''),nullif(trim(p_email),''),nullif(trim(p_phone),''),nullif(trim(p_phone),''),trim(p_need),'Other','New')
  returning id into new_client_id;

  insert into public.client_requests(user_id,username,client_id,name,business_name,email,phone,need)
  values(owner_id,lower(p_username),new_client_id,trim(p_name),p_business_name,p_email,p_phone,trim(p_need));

  return new_client_id;
end;
$$;
grant execute on function public.submit_client_request(text,text,text,text,text,text) to anon, authenticated;

-- Storage bucket for portfolio screenshots. Private by default; owner can upload/read/delete their own files.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('portfolio-assets','portfolio-assets',true,5242880,array['image/png','image/jpeg','image/webp'])
on conflict (id) do nothing;

drop policy if exists portfolio_assets_owner on storage.objects;
create policy portfolio_assets_owner on storage.objects
for all to authenticated
using (bucket_id='portfolio-assets' and (storage.foldername(name))[1]=auth.uid()::text)
with check (bucket_id='portfolio-assets' and (storage.foldername(name))[1]=auth.uid()::text);

create index if not exists clients_user_id_idx on public.clients(user_id);
create index if not exists projects_user_id_idx on public.projects(user_id);
create index if not exists tasks_user_due_idx on public.tasks(user_id,due_date);
create index if not exists transactions_user_date_idx on public.transactions(user_id,date);
create index if not exists birthdays_user_date_idx on public.birthdays(user_id,birth_date);
create index if not exists portfolio_public_idx on public.portfolio_entries(user_id,published);
