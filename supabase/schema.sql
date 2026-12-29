-- Выполните этот скрипт целиком в Supabase Dashboard -> SQL Editor -> New query.
-- Доступ к таблице и RPC-функциям закрыт для anon/authenticated (RLS + REVOKE);
-- клиент ходит через Edge Function `player-save` с IP rate limiting и строгим CORS.

create table if not exists public.player_saves (
  profile_key text primary key,
  save_version integer not null default 1,
  state_json jsonb not null,
  client_updated_at bigint not null default 0,
  updated_at timestamptz not null default now(),
  constraint player_saves_key_format check (
    length(profile_key) >= 10
    and length(profile_key) <= 32
    and profile_key ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'
    and length(replace(profile_key, '-', '')) >= 10
  )
);

alter table public.player_saves enable row level security;
revoke all on table public.player_saves from anon, authenticated, public, service_role;
grant select, insert, update, delete on table public.player_saves to service_role;

-- Таблица счётчиков rate limiting (только для service_role из Edge Function)
create table if not exists public.save_rate_limits (
  bucket text primary key,
  hits integer not null default 1,
  window_start timestamptz not null default now()
);

create index if not exists save_rate_limits_window_start_idx
  on public.save_rate_limits (window_start);

alter table public.save_rate_limits enable row level security;
revoke all on table public.save_rate_limits from anon, authenticated, public, service_role;
grant select, insert, update, delete on table public.save_rate_limits to service_role;

-- Строгая проверка формата/энтропии ключа профиля (без подряд идущих дефисов, >= 10 алфавитно-цифровых символов)
create or replace function public.is_valid_profile_key(p_key text)
returns boolean
language sql
immutable
security invoker
set search_path = public
as $$
  select
    p_key is not null
    and length(p_key) >= 10
    and length(p_key) <= 32
    and p_key ~ '^[A-Z0-9]+(-[A-Z0-9]+)*$'
    and length(replace(p_key, '-', '')) >= 10;
$$;

-- Атомарная проверка и инкремент лимита запросов
create or replace function public.check_and_bump_rate_limit(
  p_bucket text,
  p_window_seconds integer,
  p_max_hits integer
)
returns boolean
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_hits integer;
  v_window interval := make_interval(secs => greatest(coalesce(p_window_seconds, 60), 1));
begin
  insert into public.save_rate_limits as rl (bucket, hits, window_start)
  values (p_bucket, 1, now())
  on conflict (bucket) do update
  set
    hits = case
      when rl.window_start + v_window <= now() then 1
      else rl.hits + 1
    end,
    window_start = case
      when rl.window_start + v_window <= now() then now()
      else rl.window_start
    end
  returning rl.hits into v_hits;

  return v_hits <= greatest(coalesce(p_max_hits, 1), 1);
end;
$$;

-- Валидация структуры, типов и размера JSON-сохранения (макс. 32 КБ)
create or replace function public.validate_save_payload(
  p_state_json jsonb,
  p_save_version integer
)
returns void
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_payload_bytes integer;
  v_cells jsonb;
begin
  if coalesce(p_save_version, 0) < 1 or coalesce(p_save_version, 0) > 10 then
    raise exception 'INVALID_SAVE_VERSION';
  end if;

  if p_state_json is null or jsonb_typeof(p_state_json) <> 'object' then
    raise exception 'INVALID_SAVE_PAYLOAD';
  end if;

  v_payload_bytes := octet_length(p_state_json::text);
  if v_payload_bytes > 32768 then
    raise exception 'SAVE_TOO_LARGE';
  end if;

  v_cells := p_state_json -> 'unlockedCells';
  if v_cells is null
     or jsonb_typeof(v_cells) <> 'array'
     or jsonb_array_length(v_cells) < 1
     or jsonb_array_length(v_cells) > 100 then
    raise exception 'INVALID_SAVE_SCHEMA';
  end if;

  if exists (
    select 1
    from jsonb_array_elements(v_cells) as elem
    where jsonb_typeof(elem) <> 'string'
       or (elem #>> '{}') !~ '^-?\d+,-?\d+$'
  ) then
    raise exception 'INVALID_SAVE_SCHEMA';
  end if;

  if (p_state_json ? 'coins') and (
    jsonb_typeof(p_state_json -> 'coins') <> 'number'
    or (p_state_json ->> 'coins')::numeric < 0
  ) then
    raise exception 'INVALID_SAVE_SCHEMA';
  end if;

  if (p_state_json ? 'diamonds') and (
    jsonb_typeof(p_state_json -> 'diamonds') <> 'number'
    or (p_state_json ->> 'diamonds')::numeric < 0
  ) then
    raise exception 'INVALID_SAVE_SCHEMA';
  end if;

  if (p_state_json ? 'bestRecordScore') and (
    jsonb_typeof(p_state_json -> 'bestRecordScore') <> 'number'
    or (p_state_json ->> 'bestRecordScore')::numeric < 0
  ) then
    raise exception 'INVALID_SAVE_SCHEMA';
  end if;
end;
$$;

-- Загрузка сохранения по точному ключу профиля (только через Edge Function / service_role)
create or replace function public.load_player_save(p_profile_key text)
returns table (
  profile_key text,
  save_version integer,
  state_json jsonb,
  client_updated_at bigint,
  updated_at timestamptz
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_key text := upper(trim(coalesce(p_profile_key, '')));
begin
  if not public.is_valid_profile_key(v_key) then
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

-- Сохранение/обновление прогресса (client_updated_at ограничен серверным временем +5 мин)
create or replace function public.upsert_player_save(
  p_profile_key text,
  p_state_json jsonb,
  p_save_version integer,
  p_client_updated_at bigint,
  p_ip_hash text default 'unknown'
)
returns table (
  updated_at timestamptz,
  client_updated_at bigint
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_key text := upper(trim(coalesce(p_profile_key, '')));
  v_now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  v_ts bigint := least(greatest(coalesce(p_client_updated_at, 0), 0), v_now_ms + 300000);
  v_exists boolean;
begin
  if not public.is_valid_profile_key(v_key) then
    raise exception 'INVALID_PROFILE_KEY';
  end if;

  perform public.validate_save_payload(p_state_json, p_save_version);

  select exists(select 1 from public.player_saves where profile_key = v_key) into v_exists;
  if not v_exists then
    if not public.check_and_bump_rate_limit('new_ip:' || coalesce(nullif(p_ip_hash, ''), 'unknown'), 3600, 15) then
      raise exception 'RATE_LIMIT_EXCEEDED';
    end if;
    if not public.check_and_bump_rate_limit('new_global', 3600, 200) then
      raise exception 'RATE_LIMIT_EXCEEDED';
    end if;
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

-- Атомарная смена ключа профиля (FOR UPDATE, защита от STALE_SAVE, unique_violation, rate limit и идемпотентный retry)
create or replace function public.rotate_player_key(
  p_old_key text,
  p_new_key text,
  p_state_json jsonb,
  p_save_version integer,
  p_client_updated_at bigint,
  p_ip_hash text default 'unknown'
)
returns table (
  updated_at timestamptz,
  client_updated_at bigint
)
language plpgsql
security invoker
set search_path = public
as $$
declare
  v_old text := upper(trim(coalesce(p_old_key, '')));
  v_new text := upper(trim(coalesce(p_new_key, '')));
  v_now_ms bigint := (extract(epoch from now()) * 1000)::bigint;
  v_ts bigint := least(greatest(coalesce(p_client_updated_at, 0), 0), v_now_ms + 300000);
  v_old_ts bigint;
  v_existing_new_ts bigint;
begin
  if not public.is_valid_profile_key(v_old) then
    raise exception 'INVALID_PROFILE_KEY';
  end if;
  if not public.is_valid_profile_key(v_new) or v_new = v_old then
    raise exception 'INVALID_PROFILE_KEY';
  end if;

  perform public.validate_save_payload(p_state_json, p_save_version);

  if not public.check_and_bump_rate_limit('rotate_ip:' || coalesce(nullif(p_ip_hash, ''), 'unknown'), 3600, 10) then
    raise exception 'RATE_LIMIT_EXCEEDED';
  end if;

  select ps.client_updated_at
    into v_old_ts
  from public.player_saves ps
  where ps.profile_key = v_old
  for update;

  if found then
    if not public.check_and_bump_rate_limit('rotate_key:' || v_old, 3600, 5) then
      raise exception 'RATE_LIMIT_EXCEEDED';
    end if;

    if v_ts < v_old_ts then
      raise exception 'STALE_SAVE';
    end if;

    begin
      update public.player_saves
      set
        profile_key = v_new,
        save_version = coalesce(p_save_version, 1),
        state_json = p_state_json,
        client_updated_at = v_ts,
        updated_at = now()
      where profile_key = v_old;
    exception
      when unique_violation then
        raise exception 'PROFILE_KEY_CONFLICT';
    end;
  else
    select ps.client_updated_at
      into v_existing_new_ts
    from public.player_saves ps
    where ps.profile_key = v_new
    limit 1;

    if found then
      if v_existing_new_ts = v_ts then
        return query
          select ps.updated_at, ps.client_updated_at
          from public.player_saves ps
          where ps.profile_key = v_new
          limit 1;
        return;
      end if;
      raise exception 'PROFILE_KEY_CONFLICT';
    end if;

    if not public.check_and_bump_rate_limit('new_ip:' || coalesce(nullif(p_ip_hash, ''), 'unknown'), 3600, 15) then
      raise exception 'RATE_LIMIT_EXCEEDED';
    end if;
    if not public.check_and_bump_rate_limit('new_global', 3600, 200) then
      raise exception 'RATE_LIMIT_EXCEEDED';
    end if;

    begin
      insert into public.player_saves (
        profile_key,
        save_version,
        state_json,
        client_updated_at,
        updated_at
      )
      values (
        v_new,
        coalesce(p_save_version, 1),
        p_state_json,
        v_ts,
        now()
      );
    exception
      when unique_violation then
        raise exception 'PROFILE_KEY_CONFLICT';
    end;
  end if;

  return query
    select ps.updated_at, ps.client_updated_at
    from public.player_saves ps
    where ps.profile_key = v_new
    limit 1;
end;
$$;

revoke all on function public.is_valid_profile_key(text) from public, anon, authenticated;
revoke all on function public.check_and_bump_rate_limit(text, integer, integer) from public, anon, authenticated;
revoke all on function public.validate_save_payload(jsonb, integer) from public, anon, authenticated;
revoke all on function public.load_player_save(text) from public, anon, authenticated;
revoke all on function public.upsert_player_save(text, jsonb, integer, bigint, text) from public, anon, authenticated;
revoke all on function public.rotate_player_key(text, text, jsonb, integer, bigint, text) from public, anon, authenticated;

grant execute on function public.is_valid_profile_key(text) to service_role;
grant execute on function public.check_and_bump_rate_limit(text, integer, integer) to service_role;
grant execute on function public.validate_save_payload(jsonb, integer) to service_role;
grant execute on function public.load_player_save(text) to service_role;
grant execute on function public.upsert_player_save(text, jsonb, integer, bigint, text) to service_role;
grant execute on function public.rotate_player_key(text, text, jsonb, integer, bigint, text) to service_role;
