-- ==============================================================================
-- RailVista 3D — Supabase PostgreSQL Initial Schema
-- Strict rule: Physical seats belong to coaches. Availability belongs to a
-- specific journey instance via seat_inventory (UNIQUE(journey_id, seat_id)).
-- ==============================================================================

create extension if not exists "pgcrypto";

create type user_role as enum ('passenger', 'admin');
create type seat_state as enum ('AVAILABLE', 'HELD', 'PAYMENT_PENDING', 'CONFIRMED', 'CANCELLED', 'EXPIRED', 'UNAVAILABLE');
create type hold_status as enum ('ACTIVE', 'CONVERTED', 'RELEASED', 'EXPIRED');
create type booking_status as enum ('PENDING_PAYMENT', 'CONFIRMED', 'CANCELLED', 'FAILED', 'REFUNDED');
create type payment_status as enum ('CREATED', 'PENDING', 'SUCCEEDED', 'FAILED', 'REFUNDED');
create type travel_class as enum ('1A', '2A', '3A', 'SL', 'CC', 'EC');

create table if not exists profiles (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  full_name text not null,
  phone text,
  role user_role not null default 'passenger',
  saved_passengers jsonb not null default '[]'::jsonb,
  notification_prefs jsonb not null default '{"email": true, "sms": false, "hold_alerts": true}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists stations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  city text not null,
  state text not null,
  latitude double precision not null,
  longitude double precision not null,
  platforms int not null default 6,
  created_at timestamptz not null default now()
);

create table if not exists trains (
  id uuid primary key default gen_random_uuid(),
  train_number text not null unique,
  name text not null,
  train_type text not null,
  slug text not null unique,
  description text not null,
  livery jsonb not null,
  exterior_model_url text,
  loco_model_url text,
  coach_length_m numeric(6,2) not null default 23.00,
  coach_width_m numeric(5,2) not null default 3.24,
  coach_height_m numeric(5,2) not null default 4.02,
  max_speed_kmph int not null default 130,
  scenery_profile text not null default 'plains',
  is_active boolean not null default true,
  is_simulated boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists train_routes (
  id uuid primary key default gen_random_uuid(),
  train_id uuid not null references trains(id) on delete cascade,
  origin_station_id uuid not null references stations(id),
  destination_station_id uuid not null references stations(id),
  distance_km int not null,
  duration_minutes int not null,
  departure_time time not null,
  arrival_time time not null,
  operating_days text[] not null default array['Mon','Tue','Wed','Thu','Fri','Sat','Sun'],
  scenery_segments jsonb not null default '[]'::jsonb,
  unique (train_id, origin_station_id, destination_station_id)
);

create table if not exists train_stops (
  id uuid primary key default gen_random_uuid(),
  route_id uuid not null references train_routes(id) on delete cascade,
  station_id uuid not null references stations(id),
  stop_sequence int not null,
  arrival_time time,
  departure_time time,
  halt_minutes int not null default 0,
  distance_from_origin_km int not null default 0,
  platform_number int not null default 1,
  unique (route_id, stop_sequence)
);

create table if not exists coach_configurations (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  name text not null,
  travel_class travel_class not null,
  seat_count int not null,
  interior_model_url text,
  length_m numeric(5,2) not null default 18.40,
  width_m numeric(4,2) not null default 3.10,
  height_m numeric(4,2) not null default 2.48,
  base_fare_inr numeric(10,2) not null,
  layout_schema jsonb not null,
  created_at timestamptz not null default now()
);

create table if not exists coaches (
  id uuid primary key default gen_random_uuid(),
  train_id uuid not null references trains(id) on delete cascade,
  configuration_id uuid not null references coach_configurations(id),
  coach_code text not null,
  position_index int not null,
  travel_class travel_class not null,
  is_powered boolean not null default false,
  unique (train_id, coach_code),
  unique (train_id, position_index)
);

create table if not exists seats (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references coaches(id) on delete cascade,
  seat_number text not null,
  seat_label text not null,
  seat_category text not null,
  window_position text not null check (window_position in ('WINDOW','MIDDLE','AISLE','SIDE_LOWER','SIDE_UPPER')),
  bay_number int not null,
  row_index int not null,
  col_index int not null,
  object_identifier text not null,
  pos_x double precision not null,
  pos_y double precision not null,
  pos_z double precision not null,
  rot_y double precision not null default 0,
  cam_x double precision not null,
  cam_y double precision not null,
  cam_z double precision not null,
  fare_multiplier numeric(5,2) not null default 1.00,
  unique (coach_id, seat_number),
  unique (coach_id, object_identifier)
);

create table if not exists journeys (
  id uuid primary key default gen_random_uuid(),
  train_id uuid not null references trains(id) on delete cascade,
  route_id uuid not null references train_routes(id) on delete cascade,
  journey_date date not null,
  departure_at timestamptz not null,
  arrival_at timestamptz not null,
  status text not null default 'SCHEDULED',
  is_simulated boolean not null default true,
  unique (train_id, route_id, journey_date)
);

create table if not exists seat_inventory (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references journeys(id) on delete cascade,
  coach_id uuid not null references coaches(id) on delete cascade,
  seat_id uuid not null references seats(id) on delete cascade,
  state seat_state not null default 'AVAILABLE',
  fare_inr numeric(10,2) not null,
  held_by_session text,
  held_until timestamptz,
  version int not null default 1,
  updated_at timestamptz not null default now(),
  unique (journey_id, seat_id)
);

create index if not exists idx_inventory_journey_coach on seat_inventory (journey_id, coach_id, state);
create index if not exists idx_inventory_held_until on seat_inventory (held_until) where state in ('HELD', 'PAYMENT_PENDING');

create table if not exists seat_holds (
  id uuid primary key default gen_random_uuid(),
  journey_id uuid not null references journeys(id) on delete cascade,
  coach_id uuid not null references coaches(id) on delete cascade,
  user_id uuid references profiles(id),
  session_id text not null,
  seat_ids uuid[] not null,
  status hold_status not null default 'ACTIVE',
  total_fare_inr numeric(10,2) not null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists bookings (
  id uuid primary key default gen_random_uuid(),
  pnr text not null unique,
  user_id uuid references profiles(id),
  session_id text not null,
  journey_id uuid not null references journeys(id),
  hold_id uuid references seat_holds(id),
  contact_email text not null,
  contact_phone text not null,
  status booking_status not null default 'PENDING_PAYMENT',
  subtotal_inr numeric(10,2) not null,
  gst_inr numeric(10,2) not null,
  service_fee_inr numeric(10,2) not null,
  total_inr numeric(10,2) not null,
  provider_name text not null default 'mock_railway_provider',
  is_simulated boolean not null default true,
  cancellation_reason text,
  cancelled_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists passengers (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  seat_id uuid not null references seats(id),
  coach_code text not null,
  seat_number text not null,
  seat_category text not null,
  full_name text not null,
  age int not null check (age >= 1 and age <= 120),
  gender text not null check (gender in ('M', 'F', 'O')),
  id_type text not null default 'AADHAAR_MASKED',
  id_last4 text,
  meal_preference text default 'VEG',
  fare_inr numeric(10,2) not null
);

create table if not exists payments (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null references bookings(id) on delete cascade,
  provider text not null,
  provider_order_id text not null unique,
  provider_payment_id text unique,
  idempotency_key text not null unique,
  amount_inr numeric(10,2) not null,
  currency text not null default 'INR',
  status payment_status not null default 'CREATED',
  refund_status text,
  webhook_verified boolean not null default false,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists booking_events (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid references bookings(id) on delete cascade,
  journey_id uuid references journeys(id) on delete set null,
  event_type text not null,
  actor text not null,
  payload jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade,
  booking_id uuid references bookings(id) on delete set null,
  title text not null,
  message text not null,
  channel text not null default 'in_app',
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create table if not exists audit_logs (
  id uuid primary key default gen_random_uuid(),
  actor_id uuid references profiles(id) on delete set null,
  actor_email text,
  action text not null,
  entity_type text not null,
  entity_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
