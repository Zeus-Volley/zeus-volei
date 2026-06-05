create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  event_date date not null,
  start_time time not null,
  end_time time,
  max_participants integer,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  closed_at timestamptz
);

create table if not exists public.participants (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events(id) on delete cascade,
  name text not null,
  device_id text not null,
  status text not null check (status in ('participant', 'waiting')),
  created_at timestamptz not null default now()
);

create index if not exists participants_event_id_idx
  on public.participants(event_id);

create index if not exists participants_event_device_idx
  on public.participants(event_id, device_id);

create table if not exists public.admins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  role text not null check (role in ('MASTER', 'ADMIN')),
  created_at timestamptz not null default now()
);

create index if not exists admins_user_id_idx
  on public.admins(user_id);

create table if not exists public.audit_logs (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  admin_user_id uuid references auth.users(id) on delete set null,
  admin_email text,
  action text not null,
  entity_type text not null,
  entity_id uuid,
  description text not null,
  metadata jsonb not null default '{}'::jsonb
);

create index if not exists audit_logs_created_at_idx
  on public.audit_logs(created_at desc);

create index if not exists audit_logs_admin_email_idx
  on public.audit_logs(admin_email);

create index if not exists audit_logs_action_idx
  on public.audit_logs(action);

-- Migration helpers for projects created with the previous schema.
alter table public.events
  add column if not exists start_time time;

alter table public.events
  add column if not exists end_time time;

do $$
begin
  if exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'events'
      and column_name = 'event_time'
  ) then
    execute 'update public.events set start_time = event_time where start_time is null';
    execute 'alter table public.events drop column event_time';
  end if;
end $$;

alter table public.participants
  drop column if exists whatsapp;
