-- Выполните этот скрипт целиком в Supabase Dashboard -> SQL Editor -> New query.
-- Доступ к сохранениям идёт строго по точному ключу профиля через RPC-функции;
-- прямой SELECT/INSERT/UPDATE/DELETE для роли anon закрыт через RLS.

create table if not exists public.player_saves (
  profile_key text primary key,
  save_version integer not null default 1,
  state_json jsonb not null,
  client_updated_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint player_saves_key_format check (
    length(profile_key) >= 10
    and length(profile_key) <= 32
    and profile_key ~ '^[A-Z0-9-]+$'
  )
);

alter table public.player_saves enable row level security;

-- Запрещаем прямой доступ к таблице для публичных клиентов (нет политик RLS).
revoke all on table public.player_saves from anon, authenticated;

-- Загрузка сохранения по точному ключу профиля
create or replace function public.load_player_save(p_profile_key text)
returns table (
  profile_key text,
  save_version integer,
  state_json jsonb,
  client_updated_at bigint,
  updated_at timestamptz
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := upper(trim(coalesce(p_profile_key, '')));
begin
  if length(v_key) < 10 or length(v_key) > 32 or v_key !~ '^[A-Z0-9-]+$' then
    raise exception 'INVALID_PROFILE_KEY';
  end if;

  return query
    select
      ps.profile_key,
      ps.save_version,
      ps.state_json,
      ps.client_updated_at,
      ps.updated_at
    from public.player_saves ps
    where ps.profile_key = v_key
    limit 1;
end;
$$;

-- Сохранение/обновление прогресса (не перезаписывает более свежую версию)
create or replace function public.upsert_player_save(
  p_profile_key text,
  p_state_json jsonb,
  p_save_version integer,
  p_client_updated_at bigint
)
returns table (
  updated_at timestamptz,
  client_updated_at bigint
)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_key text := upper(trim(coalesce(p_profile_key, '')));
  v_ts bigint := greatest(coalesce(p_client_updated_at, 0), 0);
  v_payload_bytes integer;
begin
  if length(v_key) < 10 or length(v_key) > 32 or v_key !~ '^[A-Z0-9-]+$' then
    raise exception 'INVALID_PROFILE_KEY';
  end if;

  if p_state_json is null or jsonb_typeof(p_state_json) <> 'object' then
    raise exception 'INVALID_SAVE_PAYLOAD';
  end if;

  v_payload_bytes := octet_length(p_state_json::text);
  if v_payload_bytes > 262144 then
    raise exception 'SAVE_TOO_LARGE';
  end if;

  insert into public.player_saves as ps (
    profile_key,
    save_version,
    state_json,
    client_updated_at,
    updated_at
  )
  values (
    v_key,
    coalesce(p_save_version, 1),
    p_state_json,
    v_ts,
    now()
  )
  on conflict (profile_key) do update
  set
    save_version = excluded.save_version,
    state_json = excluded.state_json,
    client_updated_at = excluded.client_updated_at,
    updated_at = now()
  where excluded.client_updated_at >= ps.client_updated_at;

  return query
    select ps.updated_at, ps.client_updated_at
    from public.player_saves ps
    where ps.profile_key = v_key
    limit 1;
end;
$$;

revoke all on function public.load_player_save(text) from public;
revoke all on function public.upsert_player_save(text, jsonb, integer, bigint) from public;

grant execute on function public.load_player_save(text) to anon, authenticated;
grant execute on function public.upsert_player_save(text, jsonb, integer, bigint) to anon, authenticated;
