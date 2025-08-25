-- Kairos initial schema: notes, tags, note_tags, tasks, ethos, user_profile
-- Run with: supabase db reset (local) or apply via SQL editor in Supabase

-- Enable extensions if needed
create extension if not exists pgcrypto;

-- Users are managed by Supabase auth; we reference auth.uid() in RLS

-- Notes
create table if not exists public.notes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  date date not null,
  title text not null default ''::text,
  content text not null default ''::text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists notes_user_id_idx on public.notes(user_id);
create index if not exists notes_user_id_date_idx on public.notes(user_id, date);
create index if not exists notes_updated_at_idx on public.notes(updated_at);

-- Tasks
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid references public.notes(id) on delete set null,
  content text not null,
  completed boolean not null default false,
  due_date date,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists tasks_user_id_idx on public.tasks(user_id);
create index if not exists tasks_note_id_idx on public.tasks(note_id);
create index if not exists tasks_user_id_completed_idx on public.tasks(user_id, completed);
create index if not exists tasks_updated_at_idx on public.tasks(updated_at);

-- Tags
create table if not exists public.tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  name_lc text not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, name_lc)
);

create index if not exists tags_user_id_idx on public.tags(user_id);
create index if not exists tags_name_lc_idx on public.tags(name_lc);

-- Note_Tags (join)
create table if not exists public.note_tags (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  note_id uuid not null references public.notes(id) on delete cascade,
  tag_id uuid not null references public.tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (note_id, tag_id)
);

create index if not exists note_tags_user_id_idx on public.note_tags(user_id);
create index if not exists note_tags_note_id_idx on public.note_tags(note_id);
create index if not exists note_tags_tag_id_idx on public.note_tags(tag_id);

-- Ethos (one per user)
create table if not exists public.ethos (
  user_id uuid primary key references auth.users(id) on delete cascade,
  content text not null default ''::text,
  updated_at timestamptz not null default now()
);

-- User Profile (Kai context)
create table if not exists public.user_profile (
  user_id uuid primary key references auth.users(id) on delete cascade,
  goals jsonb,
  beliefs jsonb,
  family jsonb,
  kai_context jsonb,
  updated_at timestamptz not null default now()
);

-- Updated_at triggers
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger set_updated_at_notes
before update on public.notes
for each row execute procedure public.set_updated_at();

create trigger set_updated_at_tasks
before update on public.tasks
for each row execute procedure public.set_updated_at();

create trigger set_updated_at_tags
before update on public.tags
for each row execute procedure public.set_updated_at();

create trigger set_updated_at_note_tags
before update on public.note_tags
for each row execute procedure public.set_updated_at();

create trigger set_updated_at_ethos
before update on public.ethos
for each row execute procedure public.set_updated_at();

create trigger set_updated_at_user_profile
before update on public.user_profile
for each row execute procedure public.set_updated_at();

-- RLS: only row owner can CRUD
alter table public.notes enable row level security;
alter table public.tasks enable row level security;
alter table public.tags enable row level security;
alter table public.note_tags enable row level security;
alter table public.ethos enable row level security;
alter table public.user_profile enable row level security;

-- Policies
-- Notes
create policy if not exists notes_select on public.notes
for select using (auth.uid() = user_id);
create policy if not exists notes_insert on public.notes
for insert with check (auth.uid() = user_id);
create policy if not exists notes_update on public.notes
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists notes_delete on public.notes
for delete using (auth.uid() = user_id);

-- Tasks
create policy if not exists tasks_select on public.tasks
for select using (auth.uid() = user_id);
create policy if not exists tasks_insert on public.tasks
for insert with check (auth.uid() = user_id);
create policy if not exists tasks_update on public.tasks
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists tasks_delete on public.tasks
for delete using (auth.uid() = user_id);

-- Tags
create policy if not exists tags_select on public.tags
for select using (auth.uid() = user_id);
create policy if not exists tags_insert on public.tags
for insert with check (auth.uid() = user_id);
create policy if not exists tags_update on public.tags
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists tags_delete on public.tags
for delete using (auth.uid() = user_id);

-- Note_Tags
create policy if not exists note_tags_select on public.note_tags
for select using (auth.uid() = user_id);
create policy if not exists note_tags_insert on public.note_tags
for insert with check (auth.uid() = user_id);
create policy if not exists note_tags_update on public.note_tags
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists note_tags_delete on public.note_tags
for delete using (auth.uid() = user_id);

-- Ethos (one row per user)
create policy if not exists ethos_select on public.ethos
for select using (auth.uid() = user_id);
create policy if not exists ethos_insert on public.ethos
for insert with check (auth.uid() = user_id);
create policy if not exists ethos_update on public.ethos
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists ethos_delete on public.ethos
for delete using (auth.uid() = user_id);

-- User Profile
create policy if not exists user_profile_select on public.user_profile
for select using (auth.uid() = user_id);
create policy if not exists user_profile_insert on public.user_profile
for insert with check (auth.uid() = user_id);
create policy if not exists user_profile_update on public.user_profile
for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy if not exists user_profile_delete on public.user_profile
for delete using (auth.uid() = user_id);



