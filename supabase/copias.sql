-- Copia del avance de las apps que guardan en el navegador (Daily Tracker, Cibercurso, Prep Olimpiadas, FindU).
-- Vive en el proyecto de Supabase de Metodología. Se corre una vez, a mano, en su SQL Editor. No toca ninguna otra tabla.
create table public.hub_copies (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  key text not null check (key ~ '^[A-Za-z][A-Za-z0-9.-]{0,59}$'),
  data json not null check (json_typeof(data) in ('object', 'array') and octet_length(data::text) <= 4000000),
  version integer not null default 1,
  updated_at timestamptz not null default now(),
  primary key (user_id, key)
);

-- Lo que había antes del primer cambio de cada día, 30 días: para volver atrás si algo sale mal.
create table public.hub_copies_old (
  user_id uuid not null references auth.users (id) on delete cascade,
  key text not null,
  day date not null,
  data json not null,
  version integer not null,
  primary key (user_id, key, day)
);

alter table public.hub_copies enable row level security;
create policy "solo el dueño" on public.hub_copies
  for all to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
revoke all on public.hub_copies from anon, authenticated;
grant select, insert, update on public.hub_copies to authenticated;

-- El navegador puede leer las de antes, pero no cambiarlas ni borrarlas.
alter table public.hub_copies_old enable row level security;
create policy "solo el dueño" on public.hub_copies_old
  for select to authenticated using (user_id = auth.uid());
revoke all on public.hub_copies_old from anon, authenticated;
grant select on public.hub_copies_old to authenticated;

-- Corre con permisos del dueño de las tablas para poder guardar la versión anterior.
create function public.hub_copies_keep() returns trigger
  language plpgsql security definer set search_path = '' as $$
begin
  new.user_id := old.user_id;
  new.key := old.key;
  new.version := old.version + 1;
  new.updated_at := now();
  insert into public.hub_copies_old (user_id, key, day, data, version)
    values (old.user_id, old.key, current_date, old.data, old.version)
    on conflict do nothing;
  delete from public.hub_copies_old where user_id = old.user_id and key = old.key and day < current_date - 30;
  return new;
end $$;
revoke execute on function public.hub_copies_keep() from public, anon, authenticated;
create trigger hub_copies_keep before update on public.hub_copies for each row execute function public.hub_copies_keep();
