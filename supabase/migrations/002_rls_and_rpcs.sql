-- ==============================================================================
-- RailVista 3D — Row-Level Security Policies & Atomic Reservation RPCs
-- Prevents double-booking across concurrent users via row locks (FOR UPDATE).
-- ==============================================================================

alter table profiles enable row level security;
alter table stations enable row level security;
alter table trains enable row level security;
alter table train_routes enable row level security;
alter table train_stops enable row level security;
alter table coach_configurations enable row level security;
alter table coaches enable row level security;
alter table seats enable row level security;
alter table journeys enable row level security;
alter table seat_inventory enable row level security;
alter table seat_holds enable row level security;
alter table bookings enable row level security;
alter table passengers enable row level security;
alter table payments enable row level security;
alter table booking_events enable row level security;
alter table notifications enable row level security;
alter table audit_logs enable row level security;

-- Public catalog read policies
create policy "public_read_stations" on stations for select using (true);
create policy "public_read_trains" on trains for select using (is_active = true);
create policy "public_read_routes" on train_routes for select using (true);
create policy "public_read_stops" on train_stops for select using (true);
create policy "public_read_configs" on coach_configurations for select using (true);
create policy "public_read_coaches" on coaches for select using (true);
create policy "public_read_seats" on seats for select using (true);
create policy "public_read_journeys" on journeys for select using (true);
create policy "public_read_inventory" on seat_inventory for select using (true);

-- User-scoped private records
create policy "user_read_own_profile" on profiles for select using (auth.uid() = id);
create policy "user_update_own_profile" on profiles for update using (auth.uid() = id);
create policy "user_read_own_bookings" on bookings for select using (auth.uid() = user_id);
create policy "user_read_own_passengers" on passengers for select using (
  exists (select 1 from bookings b where b.id = passengers.booking_id and b.user_id = auth.uid())
);
create policy "user_read_own_payments" on payments for select using (
  exists (select 1 from bookings b where b.id = payments.booking_id and b.user_id = auth.uid())
);
create policy "user_read_own_notifications" on notifications for select using (auth.uid() = user_id);

-- Atomic expiration sweep
create or replace function release_expired_holds()
returns int
language plpgsql
security definer
as $$
declare
  released_count int;
begin
  update seat_inventory
  set state = 'AVAILABLE',
      held_by_session = null,
      held_until = null,
      version = version + 1,
      updated_at = now()
  where state in ('HELD', 'PAYMENT_PENDING')
    and held_until < now();
  get diagnostics released_count = row_count;

  update seat_holds
  set status = 'EXPIRED',
      updated_at = now()
  where status = 'ACTIVE'
    and expires_at < now();

  return released_count;
end;
$$;

-- Atomic multi-seat hold preventing race conditions & double booking
create or replace function hold_seats_atomic(
  p_journey_id uuid,
  p_coach_id uuid,
  p_seat_ids uuid[],
  p_session_id text,
  p_user_id uuid default null,
  p_hold_seconds int default 480
)
returns table (hold_id uuid, expires_at timestamptz, total_fare_inr numeric)
language plpgsql
security definer
as $$
declare
  v_expires timestamptz := now() + make_interval(secs => p_hold_seconds);
  v_locked_count int;
  v_total numeric(10,2);
  v_hold_id uuid;
begin
  perform release_expired_holds();

  -- Lock candidate inventory rows in deterministic order to avoid deadlocks
  select count(*), coalesce(sum(si.fare_inr), 0)
    into v_locked_count, v_total
  from (
    select id, fare_inr, state, held_by_session
    from seat_inventory
    where journey_id = p_journey_id
      and coach_id = p_coach_id
      and seat_id = any(p_seat_ids)
    order by seat_id
    for update
  ) si
  where si.state = 'AVAILABLE'
     or (si.state = 'HELD' and si.held_by_session = p_session_id);

  if v_locked_count <> array_length(p_seat_ids, 1) then
    raise exception 'ONE_OR_MORE_SEATS_UNAVAILABLE';
  end if;

  update seat_inventory
  set state = 'HELD',
      held_by_session = p_session_id,
      held_until = v_expires,
      version = version + 1,
      updated_at = now()
  where journey_id = p_journey_id
    and coach_id = p_coach_id
    and seat_id = any(p_seat_ids);

  insert into seat_holds (journey_id, coach_id, user_id, session_id, seat_ids, status, total_fare_inr, expires_at)
  values (p_journey_id, p_coach_id, p_user_id, p_session_id, p_seat_ids, 'ACTIVE', v_total, v_expires)
  returning id into v_hold_id;

  return query select v_hold_id, v_expires, v_total;
end;
$$;

-- Enable Supabase Realtime broadcast for live seat inventory updates
alter publication supabase_realtime add table seat_inventory;
