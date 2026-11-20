create table if not exists public.agendas (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  description text not null default '' check (char_length(description) <= 500),
  scheduled_date date not null,
  scheduled_time time,
  deadline date,
  priority text not null default 'normal' check (priority in ('low', 'normal', 'high')),
  status text not null default 'pending' check (status in ('pending', 'completed')),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  constraint agenda_deadline_after_schedule check (deadline is null or deadline >= scheduled_date)
);

create index if not exists agendas_user_date_idx
  on public.agendas (user_id, scheduled_date, scheduled_time);

revoke all on table public.agendas from anon;
grant select, insert, update, delete on table public.agendas to authenticated;

alter table public.agendas enable row level security;

create policy "Members can read their own agendas"
  on public.agendas for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Members can create their own agendas"
  on public.agendas for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Members can update their own agendas"
  on public.agendas for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Members can delete their own agendas"
  on public.agendas for delete to authenticated
  using ((select auth.uid()) = user_id);

create table if not exists public.documents (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 100),
  content_html text not null default '',
  updated_at timestamptz not null default now()
);

create index if not exists documents_user_updated_idx
  on public.documents (user_id, updated_at desc);

revoke all on table public.documents from anon;
grant select, insert, update, delete on table public.documents to authenticated;

alter table public.documents enable row level security;

create policy "Members can read their own documents"
  on public.documents for select to authenticated
  using ((select auth.uid()) = user_id);

create policy "Members can create their own documents"
  on public.documents for insert to authenticated
  with check ((select auth.uid()) = user_id);

create policy "Members can update their own documents"
  on public.documents for update to authenticated
  using ((select auth.uid()) = user_id)
  with check ((select auth.uid()) = user_id);

create policy "Members can delete their own documents"
  on public.documents for delete to authenticated
  using ((select auth.uid()) = user_id);
