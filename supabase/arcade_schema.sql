-- GK Arcade Multiplayer & Server-Validated Game Engine Schema
-- Run this in the Supabase SQL Editor after supabase/schema.sql.
-- Safe to re-run (idempotent).

create table if not exists public.arcade_rooms (
  id uuid primary key default gen_random_uuid(),
  code text unique not null,
  game text not null check (game in ('tictactoe', 'connect4')),
  status text not null default 'waiting' check (status in ('waiting', 'playing', 'finished', 'closed')),
  host_session_id text not null,
  host_name text not null,
  guest_session_id text,
  guest_name text,
  host_ready boolean not null default false,
  guest_ready boolean not null default false,
  board_state jsonb not null,
  current_turn int not null default 1 check (current_turn in (1, 2)),
  winner int not null default 0 check (winner in (0, 1, 2, 3)),
  winning_line jsonb,
  move_count int not null default 0,
  rematch_host boolean not null default false,
  rematch_guest boolean not null default false,
  is_gokul_match boolean not null default false,
  last_activity_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create index if not exists idx_arcade_rooms_code on public.arcade_rooms (code);
create index if not exists idx_arcade_rooms_status on public.arcade_rooms (status, last_activity_at);

create table if not exists public.arcade_matches (
  id uuid primary key default gen_random_uuid(),
  game text not null check (game in ('tictactoe', 'connect4')),
  winner int not null check (winner in (1, 2, 3)),
  move_count int not null default 0,
  is_gokul_match boolean not null default false,
  created_at timestamptz not null default now()
);

-- Enable Realtime for arcade_rooms
do $$
begin
  alter publication supabase_realtime add table public.arcade_rooms;
exception
  when duplicate_object then null;
end $$;

-- Grants & RLS
grant select on public.arcade_rooms to anon, authenticated;
grant select on public.arcade_matches to anon, authenticated;
alter table public.arcade_rooms enable row level security;
alter table public.arcade_matches enable row level security;

drop policy if exists "Public can read active arcade rooms" on public.arcade_rooms;
create policy "Public can read active arcade rooms"
  on public.arcade_rooms for select using (true);

drop policy if exists "Public can read aggregate arcade matches" on public.arcade_matches;
create policy "Public can read aggregate arcade matches"
  on public.arcade_matches for select using (true);

-- Helper: Sanitize display names
create or replace function public.arcade_sanitize_name(raw_name text)
returns text
language plpgsql
immutable
as $$
declare
  cleaned text;
begin
  cleaned := regexp_replace(coalesce(raw_name, ''), '[<>''"`\r\n\t]', '', 'g');
  cleaned := btrim(cleaned);
  if char_length(cleaned) = 0 then
    return 'Guest';
  end if;
  return left(cleaned, 24);
end;
$$;

-- Helper: Check Tic-Tac-Toe winner on int[] (1-indexed, length 9)
create or replace function public.arcade_check_ttt_winner(b int[])
returns jsonb
language plpgsql
immutable
as $$
declare
  lines int[][] := array[
    array[1,2,3], array[4,5,6], array[7,8,9],
    array[1,4,7], array[2,5,8], array[3,6,9],
    array[1,5,9], array[3,5,7]
  ];
  i int;
  a int;
  c1 int;
  c2 int;
  c3 int;
  has_empty boolean := false;
begin
  for i in 1..8 loop
    c1 := b[lines[i][1]];
    c2 := b[lines[i][2]];
    c3 := b[lines[i][3]];
    if c1 <> 0 and c1 = c2 and c1 = c3 then
      return jsonb_build_object(
        'winner', c1,
        'line', jsonb_build_array(lines[i][1] - 1, lines[i][2] - 1, lines[i][3] - 1)
      );
    end if;
  end loop;

  for a in 1..9 loop
    if b[a] = 0 then
      has_empty := true;
      exit;
    end if;
  end loop;

  if not has_empty then
    return jsonb_build_object('winner', 3, 'line', null);
  end if;

  return jsonb_build_object('winner', 0, 'line', null);
end;
$$;

-- Helper: Check Connect Four winner on int[] (1-indexed, length 42 = 6x7)
create or replace function public.arcade_check_c4_winner(b int[])
returns jsonb
language plpgsql
immutable
as $$
declare
  r int;
  c int;
  p int;
  idx int;
  dirs int[][] := array[array[0,1], array[1,0], array[1,1], array[1,-1]];
  d int;
  dr int;
  dc int;
  er int;
  ec int;
  i1 int;
  i2 int;
  i3 int;
  i4 int;
  is_full boolean := true;
begin
  for r in 0..5 loop
    for c in 0..6 loop
      idx := r * 7 + c + 1;
      p := b[idx];
      if p = 0 then
        continue;
      end if;

      for d in 1..4 loop
        dr := dirs[d][1];
        dc := dirs[d][2];
        er := r + dr * 3;
        ec := c + dc * 3;
        if er < 0 or er > 5 or ec < 0 or ec > 6 then
          continue;
        end if;
        i1 := r * 7 + c + 1;
        i2 := (r + dr) * 7 + (c + dc) + 1;
        i3 := (r + dr * 2) * 7 + (c + dc * 2) + 1;
        i4 := er * 7 + ec + 1;

        if b[i1] = p and b[i2] = p and b[i3] = p and b[i4] = p then
          return jsonb_build_object(
            'winner', p,
            'line', jsonb_build_array(i1 - 1, i2 - 1, i3 - 1, i4 - 1)
          );
        end if;
      end loop;
    end loop;
  end loop;

  for c in 1..7 loop
    if b[c] = 0 then
      is_full := false;
      exit;
    end if;
  end loop;

  if is_full then
    return jsonb_build_object('winner', 3, 'line', null);
  end if;

  return jsonb_build_object('winner', 0, 'line', null);
end;
$$;

-- RPC: Create Room (rate-limited, auto-cleans abandoned rooms)
create or replace function public.arcade_create_room(
  p_game text,
  p_host_session_id text,
  p_host_name text,
  p_is_gokul_match boolean default false
)
returns public.arcade_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  recent_count int;
  v_code text;
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  v_board jsonb;
  v_room public.arcade_rooms;
  i int;
begin
  if p_game not in ('tictactoe', 'connect4') then
    raise exception 'Invalid game type';
  end if;
  if p_host_session_id is null or char_length(p_host_session_id) < 8 then
    raise exception 'Invalid session ID';
  end if;

  -- Expire abandoned rooms (> 30 min inactivity)
  update public.arcade_rooms
  set status = 'closed'
  where status in ('waiting', 'playing')
    and last_activity_at < now() - interval '30 minutes';

  -- Rate limit: max 5 rooms per 5 minutes per session
  select count(*) into recent_count
  from public.arcade_rooms
  where host_session_id = p_host_session_id
    and created_at > now() - interval '5 minutes';

  if recent_count >= 5 then
    raise exception 'Rate limit exceeded: please wait before creating another room';
  end if;

  loop
    v_code := '';
    for i in 1..6 loop
      v_code := v_code || substr(chars, floor(random() * length(chars) + 1)::int, 1);
    end loop;
    exit when not exists (select 1 from public.arcade_rooms where code = v_code);
  end loop;

  if p_game = 'tictactoe' then
    v_board := to_jsonb(array_fill(0, array[9]));
  else
    v_board := to_jsonb(array_fill(0, array[42]));
  end if;

  insert into public.arcade_rooms (
    code, game, status, host_session_id, host_name, host_ready, board_state, is_gokul_match
  ) values (
    v_code, p_game, 'waiting', p_host_session_id,
    public.arcade_sanitize_name(p_host_name), true, v_board, coalesce(p_is_gokul_match, false)
  )
  returning * into v_room;

  return v_room;
end;
$$;

-- RPC: Join Room (supports reconnection by matching session_id)
create or replace function public.arcade_join_room(
  p_code text,
  p_guest_session_id text,
  p_guest_name text
)
returns public.arcade_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.arcade_rooms;
  v_code text := upper(btrim(coalesce(p_code, '')));
begin
  if p_guest_session_id is null or char_length(p_guest_session_id) < 8 then
    raise exception 'Invalid session ID';
  end if;

  select * into v_room
  from public.arcade_rooms
  where code = v_code
  for update;

  if not found then
    raise exception 'Room not found';
  end if;

  if v_room.status = 'closed' then
    raise exception 'Room has been closed';
  end if;

  -- Reconnect existing player
  if v_room.host_session_id = p_guest_session_id or v_room.guest_session_id = p_guest_session_id then
    update public.arcade_rooms
    set last_activity_at = now()
    where id = v_room.id
    returning * into v_room;
    return v_room;
  end if;

  if v_room.guest_session_id is not null then
    raise exception 'Room is already full';
  end if;

  update public.arcade_rooms
  set guest_session_id = p_guest_session_id,
      guest_name = public.arcade_sanitize_name(p_guest_name),
      guest_ready = false,
      last_activity_at = now()
  where id = v_room.id
  returning * into v_room;

  return v_room;
end;
$$;

-- RPC: Set Ready State
create or replace function public.arcade_set_ready(
  p_room_id uuid,
  p_session_id text,
  p_ready boolean
)
returns public.arcade_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.arcade_rooms;
  v_host_ready boolean;
  v_guest_ready boolean;
  v_next_status text;
begin
  select * into v_room from public.arcade_rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.status = 'closed' then raise exception 'Room is closed'; end if;

  if p_session_id <> v_room.host_session_id and p_session_id <> coalesce(v_room.guest_session_id, '') then
    raise exception 'Unauthorized: not a member of this room';
  end if;

  v_host_ready := case when p_session_id = v_room.host_session_id then p_ready else v_room.host_ready end;
  v_guest_ready := case when p_session_id = v_room.guest_session_id then p_ready else v_room.guest_ready end;

  v_next_status := v_room.status;
  if v_room.status = 'waiting' and v_room.guest_session_id is not null and v_host_ready and v_guest_ready then
    v_next_status := 'playing';
  end if;

  update public.arcade_rooms
  set host_ready = v_host_ready,
      guest_ready = v_guest_ready,
      status = v_next_status,
      last_activity_at = now()
  where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;

-- RPC: Server-Validated Move Execution
create or replace function public.arcade_make_move(
  p_room_id uuid,
  p_session_id text,
  p_move int
)
returns public.arcade_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.arcade_rooms;
  v_player int;
  v_board int[];
  v_idx int;
  v_row int;
  v_check jsonb;
  v_winner int;
  v_line jsonb;
  v_next_status text;
  v_next_turn int;
begin
  select * into v_room from public.arcade_rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;
  if v_room.status <> 'playing' then raise exception 'Match is not active'; end if;

  if p_session_id = v_room.host_session_id then
    v_player := 1;
  elsif p_session_id = coalesce(v_room.guest_session_id, '') then
    v_player := 2;
  else
    raise exception 'Unauthorized: not a member of this room';
  end if;

  if v_room.current_turn <> v_player then
    raise exception 'Not your turn';
  end if;

  select array_agg((elem)::int) into v_board
  from jsonb_array_elements_text(v_room.board_state) as elem;

  if v_room.game = 'tictactoe' then
    if p_move < 0 or p_move > 8 then
      raise exception 'Invalid cell index';
    end if;
    v_idx := p_move + 1;
    if v_board[v_idx] <> 0 then
      raise exception 'Cell already occupied';
    end if;
    v_board[v_idx] := v_player;
    v_check := public.arcade_check_ttt_winner(v_board);
  else
    if p_move < 0 or p_move > 6 then
      raise exception 'Invalid column index';
    end if;
    v_idx := -1;
    for v_row in reverse 5..0 loop
      if v_board[v_row * 7 + p_move + 1] = 0 then
        v_idx := v_row * 7 + p_move + 1;
        exit;
      end if;
    end loop;
    if v_idx = -1 then
      raise exception 'Column is full';
    end if;
    v_board[v_idx] := v_player;
    v_check := public.arcade_check_c4_winner(v_board);
  end if;

  v_winner := (v_check->>'winner')::int;
  v_line := v_check->'line';

  if v_winner <> 0 then
    v_next_status := 'finished';
    v_next_turn := v_room.current_turn;
    insert into public.arcade_matches (game, winner, move_count, is_gokul_match)
    values (v_room.game, v_winner, v_room.move_count + 1, v_room.is_gokul_match);
  else
    v_next_status := 'playing';
    v_next_turn := case when v_player = 1 then 2 else 1 end;
  end if;

  update public.arcade_rooms
  set board_state = to_jsonb(v_board),
      current_turn = v_next_turn,
      winner = v_winner,
      winning_line = v_line,
      move_count = v_room.move_count + 1,
      status = v_next_status,
      last_activity_at = now()
  where id = p_room_id
  returning * into v_room;

  return v_room;
end;
$$;

-- RPC: Request Rematch
create or replace function public.arcade_request_rematch(
  p_room_id uuid,
  p_session_id text
)
returns public.arcade_rooms
language plpgsql
security definer
set search_path = public
as $$
declare
  v_room public.arcade_rooms;
  v_r_host boolean;
  v_r_guest boolean;
  v_board jsonb;
begin
  select * into v_room from public.arcade_rooms where id = p_room_id for update;
  if not found then raise exception 'Room not found'; end if;

  if p_session_id <> v_room.host_session_id and p_session_id <> coalesce(v_room.guest_session_id, '') then
    raise exception 'Unauthorized';
  end if;

  v_r_host := case when p_session_id = v_room.host_session_id then true else v_room.rematch_host end;
  v_r_guest := case when p_session_id = v_room.guest_session_id then true else v_room.rematch_guest end;

  if v_r_host and v_r_guest then
    v_board := case
      when v_room.game = 'tictactoe' then to_jsonb(array_fill(0, array[9]))
      else to_jsonb(array_fill(0, array[42]))
    end;

    update public.arcade_rooms
    set board_state = v_board,
        status = 'playing',
        winner = 0,
        winning_line = null,
        move_count = 0,
        current_turn = case when (v_room.move_count % 2) = 0 then 2 else 1 end,
        rematch_host = false,
        rematch_guest = false,
        last_activity_at = now()
    where id = p_room_id
    returning * into v_room;
  else
    update public.arcade_rooms
    set rematch_host = v_r_host,
        rematch_guest = v_r_guest,
        last_activity_at = now()
    where id = p_room_id
    returning * into v_room;
  end if;

  return v_room;
end;
$$;

-- RPC: Leave Room
create or replace function public.arcade_leave_room(
  p_room_id uuid,
  p_session_id text
)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  update public.arcade_rooms
  set status = 'closed',
      last_activity_at = now()
  where id = p_room_id
    and (host_session_id = p_session_id or guest_session_id = p_session_id);
end;
$$;

-- RPC: Admin Close Room (requires authenticated admin session)
create or replace function public.arcade_admin_close_room(p_room_id uuid)
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Admin authentication required';
  end if;

  update public.arcade_rooms
  set status = 'closed',
      last_activity_at = now()
  where id = p_room_id;
end;
$$;

-- Grant execute on RPCs
grant execute on function public.arcade_create_room(text, text, text, boolean) to anon, authenticated;
grant execute on function public.arcade_join_room(text, text, text) to anon, authenticated;
grant execute on function public.arcade_set_ready(uuid, text, boolean) to anon, authenticated;
grant execute on function public.arcade_make_move(uuid, text, int) to anon, authenticated;
grant execute on function public.arcade_request_rematch(uuid, text) to anon, authenticated;
grant execute on function public.arcade_leave_room(uuid, text) to anon, authenticated;
grant execute on function public.arcade_admin_close_room(uuid) to authenticated;
