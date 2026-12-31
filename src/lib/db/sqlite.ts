import { DatabaseSync } from "node:sqlite";
import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import {
  COACH_CONFIGS_SEED,
  FLEET_SEED,
  HOLD_DURATION_SECONDS,
  STATIONS_SEED,
  generateCoachSeats,
} from "@/config/fleet";
import { hashPassword } from "@/lib/auth";
import { computeFareBreakdown, generateDemoPnr, getTodayIsoOffset } from "@/lib/utils";
import type {
  BookingDTO,
  CoachSummaryDTO,
  PassengerInputDTO,
  Seat3DDTO,
  SeatHoldDTO,
  SeatState,
  SessionUser,
  StationDTO,
  TrainDetailDTO,
  TrainSearchResultDTO,
  TravelClass,
} from "@/types/railway";

let dbInstance: DatabaseSync | null = null;

function getDbPath(): string {
  if (process.env.LOCAL_DB_PATH) {
    return path.resolve(process.env.LOCAL_DB_PATH);
  }
  if (process.env.VERCEL) {
    return path.join("/tmp", "railvista.db");
  }
  return path.join(process.cwd(), "data", "railvista.db");
}

function deterministicHash(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

function initSchema(db: DatabaseSync): void {
  db.exec(`
    PRAGMA journal_mode = WAL;
    PRAGMA foreign_keys = ON;
    PRAGMA busy_timeout = 5000;

    CREATE TABLE IF NOT EXISTS profiles (
      id TEXT PRIMARY KEY,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      full_name TEXT NOT NULL,
      phone TEXT NOT NULL DEFAULT '',
      role TEXT NOT NULL DEFAULT 'passenger',
      saved_passengers TEXT NOT NULL DEFAULT '[]',
      notification_prefs TEXT NOT NULL DEFAULT '{"email":true,"sms":false,"holdAlerts":true}',
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS stations (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      city TEXT NOT NULL,
      state TEXT NOT NULL,
      latitude REAL NOT NULL,
      longitude REAL NOT NULL,
      platforms INTEGER NOT NULL DEFAULT 6
    );

    CREATE TABLE IF NOT EXISTS trains (
      id TEXT PRIMARY KEY,
      train_number TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      slug TEXT NOT NULL UNIQUE,
      train_type TEXT NOT NULL,
      description TEXT NOT NULL,
      livery_json TEXT NOT NULL,
      exterior_model_url TEXT,
      loco_model_url TEXT,
      coach_length_m REAL NOT NULL,
      coach_width_m REAL NOT NULL,
      coach_height_m REAL NOT NULL,
      max_speed_kmph INTEGER NOT NULL,
      scenery_profile TEXT NOT NULL,
      is_active INTEGER NOT NULL DEFAULT 1,
      is_simulated INTEGER NOT NULL DEFAULT 1
    );

    CREATE TABLE IF NOT EXISTS train_routes (
      id TEXT PRIMARY KEY,
      train_id TEXT NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
      origin_code TEXT NOT NULL,
      destination_code TEXT NOT NULL,
      distance_km INTEGER NOT NULL,
      duration_minutes INTEGER NOT NULL,
      departure_time TEXT NOT NULL,
      arrival_time TEXT NOT NULL,
      scenery_segments_json TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS train_stops (
      id TEXT PRIMARY KEY,
      route_id TEXT NOT NULL REFERENCES train_routes(id) ON DELETE CASCADE,
      station_code TEXT NOT NULL,
      stop_sequence INTEGER NOT NULL,
      arrival_time TEXT,
      departure_time TEXT,
      halt_minutes INTEGER NOT NULL,
      distance_km INTEGER NOT NULL,
      platform_number INTEGER NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coach_configurations (
      id TEXT PRIMARY KEY,
      code TEXT NOT NULL UNIQUE,
      name TEXT NOT NULL,
      travel_class TEXT NOT NULL,
      seat_count INTEGER NOT NULL,
      interior_model_url TEXT,
      length_m REAL NOT NULL,
      width_m REAL NOT NULL,
      height_m REAL NOT NULL,
      base_fare_inr REAL NOT NULL,
      layout_description TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS coaches (
      id TEXT PRIMARY KEY,
      train_id TEXT NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
      configuration_id TEXT NOT NULL REFERENCES coach_configurations(id),
      coach_code TEXT NOT NULL,
      position_index INTEGER NOT NULL,
      travel_class TEXT NOT NULL,
      is_powered INTEGER NOT NULL DEFAULT 0,
      UNIQUE(train_id, coach_code)
    );

    CREATE TABLE IF NOT EXISTS seats (
      id TEXT PRIMARY KEY,
      coach_id TEXT NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
      seat_number TEXT NOT NULL,
      seat_label TEXT NOT NULL,
      seat_category TEXT NOT NULL,
      window_position TEXT NOT NULL,
      bay_number INTEGER NOT NULL,
      row_index INTEGER NOT NULL,
      col_index INTEGER NOT NULL,
      object_identifier TEXT NOT NULL,
      pos_x REAL NOT NULL,
      pos_y REAL NOT NULL,
      pos_z REAL NOT NULL,
      rot_y REAL NOT NULL,
      cam_x REAL NOT NULL,
      cam_y REAL NOT NULL,
      cam_z REAL NOT NULL,
      fare_multiplier REAL NOT NULL,
      UNIQUE(coach_id, seat_number),
      UNIQUE(coach_id, object_identifier)
    );

    CREATE TABLE IF NOT EXISTS journeys (
      id TEXT PRIMARY KEY,
      train_id TEXT NOT NULL REFERENCES trains(id) ON DELETE CASCADE,
      route_id TEXT NOT NULL REFERENCES train_routes(id) ON DELETE CASCADE,
      journey_date TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'SCHEDULED',
      is_simulated INTEGER NOT NULL DEFAULT 1,
      UNIQUE(train_id, route_id, journey_date)
    );

    CREATE TABLE IF NOT EXISTS seat_inventory (
      id TEXT PRIMARY KEY,
      journey_id TEXT NOT NULL REFERENCES journeys(id) ON DELETE CASCADE,
      coach_id TEXT NOT NULL REFERENCES coaches(id) ON DELETE CASCADE,
      seat_id TEXT NOT NULL REFERENCES seats(id) ON DELETE CASCADE,
      state TEXT NOT NULL DEFAULT 'AVAILABLE',
      fare_inr REAL NOT NULL,
      held_by_session TEXT,
      held_until TEXT,
      version INTEGER NOT NULL DEFAULT 1,
      updated_at TEXT NOT NULL,
      UNIQUE(journey_id, seat_id)
    );

    CREATE INDEX IF NOT EXISTS idx_inv_jc ON seat_inventory(journey_id, coach_id, state);

    CREATE TABLE IF NOT EXISTS seat_holds (
      id TEXT PRIMARY KEY,
      journey_id TEXT NOT NULL REFERENCES journeys(id),
      coach_id TEXT NOT NULL REFERENCES coaches(id),
      user_id TEXT,
      session_id TEXT NOT NULL,
      seat_ids_json TEXT NOT NULL,
      status TEXT NOT NULL DEFAULT 'ACTIVE',
      total_fare_inr REAL NOT NULL,
      expires_at TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS bookings (
      id TEXT PRIMARY KEY,
      pnr TEXT NOT NULL UNIQUE,
      user_id TEXT,
      session_id TEXT NOT NULL,
      journey_id TEXT NOT NULL REFERENCES journeys(id),
      hold_id TEXT REFERENCES seat_holds(id),
      contact_email TEXT NOT NULL,
      contact_phone TEXT NOT NULL,
      status TEXT NOT NULL,
      subtotal_inr REAL NOT NULL,
      gst_inr REAL NOT NULL,
      service_fee_inr REAL NOT NULL,
      total_inr REAL NOT NULL,
      provider_name TEXT NOT NULL DEFAULT 'mock_railway_provider',
      is_simulated INTEGER NOT NULL DEFAULT 1,
      cancellation_reason TEXT,
      cancelled_at TEXT,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS passengers (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      seat_id TEXT NOT NULL REFERENCES seats(id),
      coach_code TEXT NOT NULL,
      seat_number TEXT NOT NULL,
      seat_category TEXT NOT NULL,
      full_name TEXT NOT NULL,
      age INTEGER NOT NULL,
      gender TEXT NOT NULL,
      id_type TEXT NOT NULL,
      id_last4 TEXT NOT NULL,
      meal_preference TEXT NOT NULL,
      fare_inr REAL NOT NULL
    );

    CREATE TABLE IF NOT EXISTS payments (
      id TEXT PRIMARY KEY,
      booking_id TEXT NOT NULL REFERENCES bookings(id) ON DELETE CASCADE,
      provider TEXT NOT NULL,
      provider_order_id TEXT NOT NULL UNIQUE,
      provider_payment_id TEXT UNIQUE,
      idempotency_key TEXT NOT NULL UNIQUE,
      amount_inr REAL NOT NULL,
      currency TEXT NOT NULL DEFAULT 'INR',
      status TEXT NOT NULL,
      refund_status TEXT,
      webhook_verified INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL,
      updated_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS booking_events (
      id TEXT PRIMARY KEY,
      booking_id TEXT,
      journey_id TEXT,
      event_type TEXT NOT NULL,
      actor TEXT NOT NULL,
      payload_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS audit_logs (
      id TEXT PRIMARY KEY,
      actor_email TEXT,
      action TEXT NOT NULL,
      entity_type TEXT NOT NULL,
      entity_id TEXT,
      details_json TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS webhook_events (
      event_id TEXT PRIMARY KEY,
      processed_at TEXT NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      user_id TEXT,
      booking_id TEXT,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      is_read INTEGER NOT NULL DEFAULT 0,
      created_at TEXT NOT NULL
    );
  `);
}

function seedIfNeeded(db: DatabaseSync): void {
  const row = db.prepare("SELECT COUNT(*) as c FROM trains").get() as { c: number } | undefined;
  if (row && Number(row.c) > 0) return;

  const now = new Date().toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    // Seed demo accounts (clearly documented demo logins)
    const insertProfile = db.prepare(`
      INSERT INTO profiles (id, email, password_hash, full_name, phone, role, saved_passengers, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    insertProfile.run(
      "user-demo-passenger",
      "passenger@railvista.demo",
      hashPassword("demo1234"),
      "Aarav Sharma",
      "+91 98765 43210",
      "passenger",
      JSON.stringify([
        { fullName: "Aarav Sharma", age: 31, gender: "M", mealPreference: "VEG" },
        { fullName: "Meera Nair", age: 29, gender: "F", mealPreference: "JAIN" },
      ]),
      now
    );
    insertProfile.run(
      "user-demo-admin",
      "admin@railvista.demo",
      hashPassword("admin1234"),
      "Priya Deshmukh",
      "+91 98100 11223",
      "admin",
      "[]",
      now
    );

    // Stations
    const insertStation = db.prepare(`
      INSERT INTO stations (id, code, name, city, state, latitude, longitude, platforms)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const s of STATIONS_SEED) {
      insertStation.run(`stn-${s.code}`, s.code, s.name, s.city, s.state, s.latitude, s.longitude, s.platforms);
    }

    // Coach configurations
    const insertConfig = db.prepare(`
      INSERT INTO coach_configurations (id, code, name, travel_class, seat_count, interior_model_url, length_m, width_m, height_m, base_fare_inr, layout_description)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    for (const cfg of Object.values(COACH_CONFIGS_SEED)) {
      insertConfig.run(
        `cfg-${cfg.code}`,
        cfg.code,
        cfg.name,
        cfg.travelClass,
        cfg.seatCount,
        cfg.interiorModelUrl,
        cfg.lengthM,
        cfg.widthM,
        cfg.heightM,
        cfg.baseFareInr,
        cfg.layoutDescription
      );
    }

    const insertTrain = db.prepare(`
      INSERT INTO trains (id, train_number, name, slug, train_type, description, livery_json, exterior_model_url, loco_model_url, coach_length_m, coach_width_m, coach_height_m, max_speed_kmph, scenery_profile, is_active, is_simulated)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
    `);
    const insertRoute = db.prepare(`
      INSERT INTO train_routes (id, train_id, origin_code, destination_code, distance_km, duration_minutes, departure_time, arrival_time, scenery_segments_json)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertStop = db.prepare(`
      INSERT INTO train_stops (id, route_id, station_code, stop_sequence, arrival_time, departure_time, halt_minutes, distance_km, platform_number)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertCoach = db.prepare(`
      INSERT INTO coaches (id, train_id, configuration_id, coach_code, position_index, travel_class, is_powered)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const insertSeat = db.prepare(`
      INSERT INTO seats (id, coach_id, seat_number, seat_label, seat_category, window_position, bay_number, row_index, col_index, object_identifier, pos_x, pos_y, pos_z, rot_y, cam_x, cam_y, cam_z, fare_multiplier)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const insertJourney = db.prepare(`
      INSERT INTO journeys (id, train_id, route_id, journey_date, status, is_simulated)
      VALUES (?, ?, ?, ?, 'SCHEDULED', 1)
    `);
    const insertInv = db.prepare(`
      INSERT INTO seat_inventory (id, journey_id, coach_id, seat_id, state, fare_inr, held_by_session, held_until, version, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?)
    `);

    // Generate next 7 days of journeys so search works cleanly across dates
    const journeyDates = [0, 1, 2, 3, 4, 5, 6].map((d) => getTodayIsoOffset(d));

    for (const t of FLEET_SEED) {
      const trainId = `trn-${t.trainNumber}`;
      const routeId = `rte-${t.trainNumber}`;
      insertTrain.run(
        trainId,
        t.trainNumber,
        t.name,
        t.slug,
        t.trainType,
        t.description,
        JSON.stringify(t.livery),
        t.exteriorModelUrl,
        t.locoModelUrl,
        t.coachLengthM,
        t.coachWidthM,
        t.coachHeightM,
        t.maxSpeedKmph,
        t.sceneryProfile
      );
      insertRoute.run(
        routeId,
        trainId,
        t.originCode,
        t.destinationCode,
        t.distanceKm,
        t.durationMinutes,
        t.departureTime,
        t.arrivalTime,
        JSON.stringify(t.scenerySegments)
      );

      t.stops.forEach((st, idx) => {
        insertStop.run(
          `stp-${t.trainNumber}-${idx + 1}`,
          routeId,
          st.code,
          idx + 1,
          st.arrival,
          st.departure,
          st.halt,
          st.distanceKm,
          st.platform
        );
      });

      const coachSeats: Array<{ coachId: string; seatId: string; fareInr: number; seatNo: string }> = [];
      t.coaches.forEach((c, idx) => {
        const coachId = `cch-${t.trainNumber}-${c.code}`;
        const cfg = COACH_CONFIGS_SEED[c.configCode];
        insertCoach.run(coachId, trainId, `cfg-${c.configCode}`, c.code, idx + 1, c.travelClass, c.isPowered ? 1 : 0);

        const specs = generateCoachSeats(c.configCode);
        for (const sp of specs) {
          const seatId = `seat-${t.trainNumber}-${c.code}-${sp.seatNumber}`;
          insertSeat.run(
            seatId,
            coachId,
            sp.seatNumber,
            sp.seatLabel,
            sp.seatCategory,
            sp.windowPosition,
            sp.bayNumber,
            sp.rowIndex,
            sp.colIndex,
            sp.objectIdentifier,
            sp.posX,
            sp.posY,
            sp.posZ,
            sp.rotY,
            sp.camX,
            sp.camY,
            sp.camZ,
            sp.fareMultiplier
          );
          coachSeats.push({
            coachId,
            seatId,
            fareInr: Math.round(cfg.baseFareInr * sp.fareMultiplier),
            seatNo: sp.seatNumber,
          });
        }
      });

      for (const jd of journeyDates) {
        const journeyId = `jrn-${t.trainNumber}-${jd}`;
        insertJourney.run(journeyId, trainId, routeId, jd);
        for (const cs of coachSeats) {
          const h = deterministicHash(`${journeyId}:${cs.seatId}`) % 100;
          let initState: SeatState = "AVAILABLE";
          if (h < 22) initState = "CONFIRMED";
          else if (h < 26) initState = "UNAVAILABLE";
          insertInv.run(`inv-${journeyId}-${cs.seatId}`, journeyId, cs.coachId, cs.seatId, initState, cs.fareInr, now);
        }
      }
    }

    db.prepare(`
      INSERT INTO audit_logs (id, actor_email, action, entity_type, entity_id, details_json, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?)
    `).run(
      crypto.randomUUID(),
      "system@railvista.demo",
      "INITIAL_SEED",
      "fleet",
      "all",
      JSON.stringify({ trains: FLEET_SEED.length, stations: STATIONS_SEED.length, days: journeyDates.length }),
      now
    );

    db.exec("COMMIT");
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getDb(): DatabaseSync {
  if (!dbInstance) {
    const dbPath = getDbPath();
    fs.mkdirSync(path.dirname(dbPath), { recursive: true });
    dbInstance = new DatabaseSync(dbPath);
    initSchema(dbInstance);
    seedIfNeeded(dbInstance);
  }
  return dbInstance;
}

export function releaseExpiredHolds(): number {
  const db = getDb();
  const now = new Date().toISOString();
  const r1 = db
    .prepare(
      `UPDATE seat_inventory
       SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
       WHERE state IN ('HELD', 'PAYMENT_PENDING') AND held_until IS NOT NULL AND held_until < ?`
    )
    .run(now, now);

  db.prepare(
    `UPDATE seat_holds SET status = 'EXPIRED' WHERE status = 'ACTIVE' AND expires_at < ?`
  ).run(now);

  return Number(r1.changes);
}

/** Ensures a journey row & inventory exist for a requested date up to 90 days out. */
export function ensureJourneyForDate(trainNumber: string, journeyDate: string): string | null {
  const db = getDb();
  const existing = db
    .prepare(
      `SELECT j.id FROM journeys j
       JOIN trains t ON t.id = j.train_id
       WHERE t.train_number = ? AND j.journey_date = ?`
    )
    .get(trainNumber, journeyDate) as { id: string } | undefined;
  if (existing) return existing.id;

  const train = db
    .prepare(
      `SELECT t.id as train_id, r.id as route_id FROM trains t
       JOIN train_routes r ON r.train_id = t.id
       WHERE t.train_number = ?`
    )
    .get(trainNumber) as { train_id: string; route_id: string } | undefined;
  if (!train) return null;

  const journeyId = `jrn-${trainNumber}-${journeyDate}`;
  const now = new Date().toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `INSERT OR IGNORE INTO journeys (id, train_id, route_id, journey_date, status, is_simulated)
       VALUES (?, ?, ?, ?, 'SCHEDULED', 1)`
    ).run(journeyId, train.train_id, train.route_id, journeyDate);

    const seats = db
      .prepare(
        `SELECT s.id as seat_id, s.coach_id, s.fare_multiplier, cfg.base_fare_inr
         FROM seats s
         JOIN coaches c ON c.id = s.coach_id
         JOIN coach_configurations cfg ON cfg.id = c.configuration_id
         WHERE c.train_id = ?`
      )
      .all(train.train_id) as Array<{
      seat_id: string;
      coach_id: string;
      fare_multiplier: number;
      base_fare_inr: number;
    }>;

    const insertInv = db.prepare(
      `INSERT OR IGNORE INTO seat_inventory (id, journey_id, coach_id, seat_id, state, fare_inr, held_by_session, held_until, version, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, NULL, NULL, 1, ?)`
    );
    for (const s of seats) {
      const h = deterministicHash(`${journeyId}:${s.seat_id}`) % 100;
      const state: SeatState = h < 22 ? "CONFIRMED" : h < 26 ? "UNAVAILABLE" : "AVAILABLE";
      insertInv.run(
        `inv-${journeyId}-${s.seat_id}`,
        journeyId,
        s.coach_id,
        s.seat_id,
        state,
        Math.round(Number(s.base_fare_inr) * Number(s.fare_multiplier)),
        now
      );
    }
    db.exec("COMMIT");
    return journeyId;
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function listStations(): StationDTO[] {
  const db = getDb();
  return db
    .prepare("SELECT * FROM stations ORDER BY name ASC")
    .all()
    .map((r) => ({
      id: String(r.id),
      code: String(r.code),
      name: String(r.name),
      city: String(r.city),
      state: String(r.state),
      latitude: Number(r.latitude),
      longitude: Number(r.longitude),
      platforms: Number(r.platforms),
    }));
}

export function searchTrains(params: {
  from?: string;
  to?: string;
  date?: string;
  travelClass?: TravelClass;
  trainType?: string;
  sort?: "departure" | "duration" | "fare";
}): TrainSearchResultDTO[] {
  releaseExpiredHolds();
  const db = getDb();
  const journeyDate = params.date || getTodayIsoOffset(1);

  const trains = db
    .prepare(
      `SELECT t.*, r.id as route_id, r.origin_code, r.destination_code, r.distance_km,
              r.duration_minutes, r.departure_time, r.arrival_time,
              so.name as origin_name, sd.name as destination_name
       FROM trains t
       JOIN train_routes r ON r.train_id = t.id
       JOIN stations so ON so.code = r.origin_code
       JOIN stations sd ON sd.code = r.destination_code
       WHERE t.is_active = 1`
    )
    .all() as Array<Record<string, unknown>>;

  const results: TrainSearchResultDTO[] = [];

  for (const row of trains) {
    const trainNumber = String(row.train_number);
    const routeId = String(row.route_id);
    if (params.trainType && String(row.train_type).toLowerCase() !== params.trainType.toLowerCase()) {
      continue;
    }

    // Match origin & destination along the train's actual stop sequence
    const stops = db
      .prepare("SELECT station_code, stop_sequence FROM train_stops WHERE route_id = ? ORDER BY stop_sequence ASC")
      .all(routeId) as Array<{ station_code: string; stop_sequence: number }>;

    if (params.from && params.to) {
      const fromIdx = stops.findIndex((s) => s.station_code === params.from!.toUpperCase());
      const toIdx = stops.findIndex((s) => s.station_code === params.to!.toUpperCase());
      if (fromIdx === -1 || toIdx === -1 || fromIdx >= toIdx) continue;
    } else if (params.from) {
      if (!stops.some((s) => s.station_code === params.from!.toUpperCase())) continue;
    } else if (params.to) {
      if (!stops.some((s) => s.station_code === params.to!.toUpperCase())) continue;
    }

    const journeyId = ensureJourneyForDate(trainNumber, journeyDate);
    if (!journeyId) continue;

    const classRows = db
      .prepare(
        `SELECT c.travel_class,
                COUNT(DISTINCT c.id) as coach_count,
                COUNT(si.id) as total_seats,
                SUM(CASE WHEN si.state = 'AVAILABLE' THEN 1 ELSE 0 END) as available_seats,
                MIN(si.fare_inr) as min_fare
         FROM coaches c
         JOIN seat_inventory si ON si.coach_id = c.id AND si.journey_id = ?
         WHERE c.train_id = ?
         GROUP BY c.travel_class`
      )
      .all(journeyId, String(row.id)) as Array<Record<string, unknown>>;

    const classes = classRows.map((c) => ({
      travelClass: String(c.travel_class) as TravelClass,
      fareInr: Math.round(Number(c.min_fare)),
      availableSeats: Number(c.available_seats),
      totalSeats: Number(c.total_seats),
      coachCount: Number(c.coach_count),
    }));

    if (params.travelClass && !classes.some((c) => c.travelClass === params.travelClass)) {
      continue;
    }

    results.push({
      journeyId,
      trainId: String(row.id),
      trainNumber,
      name: String(row.name),
      slug: String(row.slug),
      trainType: String(row.train_type),
      description: String(row.description),
      originCode: String(row.origin_code),
      originName: String(row.origin_name),
      destinationCode: String(row.destination_code),
      destinationName: String(row.destination_name),
      journeyDate,
      departureTime: String(row.departure_time),
      arrivalTime: String(row.arrival_time),
      durationMinutes: Number(row.duration_minutes),
      distanceKm: Number(row.distance_km),
      maxSpeedKmph: Number(row.max_speed_kmph),
      sceneryProfile: String(row.scenery_profile) as TrainSearchResultDTO["sceneryProfile"],
      livery: JSON.parse(String(row.livery_json)),
      exteriorModelUrl: row.exterior_model_url ? String(row.exterior_model_url) : null,
      locoModelUrl: row.loco_model_url ? String(row.loco_model_url) : null,
      classes,
      isSimulated: Boolean(row.is_simulated),
    });
  }

  const sort = params.sort || "departure";
  results.sort((a, b) => {
    if (sort === "duration") return a.durationMinutes - b.durationMinutes;
    if (sort === "fare") {
      const fa = Math.min(...a.classes.map((c) => c.fareInr));
      const fb = Math.min(...b.classes.map((c) => c.fareInr));
      return fa - fb;
    }
    return a.departureTime.localeCompare(b.departureTime);
  });

  return results;
}

export function getTrainDetail(trainNumberOrSlug: string, date?: string): TrainDetailDTO | null {
  releaseExpiredHolds();
  const db = getDb();
  const journeyDate = date || getTodayIsoOffset(1);

  const row = db
    .prepare(
      `SELECT t.*, r.id as route_id, r.origin_code, r.destination_code, r.distance_km,
              r.duration_minutes, r.departure_time, r.arrival_time, r.scenery_segments_json,
              so.name as origin_name, sd.name as destination_name
       FROM trains t
       JOIN train_routes r ON r.train_id = t.id
       JOIN stations so ON so.code = r.origin_code
       JOIN stations sd ON sd.code = r.destination_code
       WHERE t.train_number = ? OR t.slug = ? OR t.id = ?`
    )
    .get(trainNumberOrSlug, trainNumberOrSlug, trainNumberOrSlug) as Record<string, unknown> | undefined;

  if (!row) return null;
  const trainNumber = String(row.train_number);
  const journeyId = ensureJourneyForDate(trainNumber, journeyDate);
  if (!journeyId) return null;

  const stops = db
    .prepare(
      `SELECT ts.*, s.name as station_name, s.city
       FROM train_stops ts
       JOIN stations s ON s.code = ts.station_code
       WHERE ts.route_id = ?
       ORDER BY ts.stop_sequence ASC`
    )
    .all(String(row.route_id))
    .map((s) => ({
      stopSequence: Number(s.stop_sequence),
      stationCode: String(s.station_code),
      stationName: String(s.station_name),
      city: String(s.city),
      arrivalTime: s.arrival_time ? String(s.arrival_time) : null,
      departureTime: s.departure_time ? String(s.departure_time) : null,
      haltMinutes: Number(s.halt_minutes),
      distanceKm: Number(s.distance_km),
      platformNumber: Number(s.platform_number),
    }));

  const coaches: CoachSummaryDTO[] = db
    .prepare(
      `SELECT c.id, c.coach_code, c.position_index, c.travel_class, c.is_powered,
              cfg.code as config_code, cfg.name as config_name, cfg.seat_count,
              cfg.base_fare_inr, cfg.length_m, cfg.width_m, cfg.height_m,
              SUM(CASE WHEN si.state = 'AVAILABLE' THEN 1 ELSE 0 END) as available_count,
              SUM(CASE WHEN si.state IN ('HELD','PAYMENT_PENDING') THEN 1 ELSE 0 END) as held_count,
              SUM(CASE WHEN si.state = 'CONFIRMED' THEN 1 ELSE 0 END) as booked_count
       FROM coaches c
       JOIN coach_configurations cfg ON cfg.id = c.configuration_id
       LEFT JOIN seat_inventory si ON si.coach_id = c.id AND si.journey_id = ?
       WHERE c.train_id = ?
       GROUP BY c.id
       ORDER BY c.position_index ASC`
    )
    .all(journeyId, String(row.id))
    .map((c) => ({
      id: String(c.id),
      coachCode: String(c.coach_code),
      positionIndex: Number(c.position_index),
      travelClass: String(c.travel_class) as TravelClass,
      configCode: String(c.config_code),
      configName: String(c.config_name),
      isPowered: Boolean(c.is_powered),
      seatCount: Number(c.seat_count),
      availableCount: Number(c.available_count || 0),
      heldCount: Number(c.held_count || 0),
      bookedCount: Number(c.booked_count || 0),
      baseFareInr: Number(c.base_fare_inr),
      lengthM: Number(c.length_m),
      widthM: Number(c.width_m),
      heightM: Number(c.height_m),
    }));

  const classMap = new Map<TravelClass, { fareInr: number; availableSeats: number; totalSeats: number; coachCount: number }>();
  for (const ch of coaches) {
    const cur = classMap.get(ch.travelClass) || {
      fareInr: ch.baseFareInr,
      availableSeats: 0,
      totalSeats: 0,
      coachCount: 0,
    };
    cur.fareInr = Math.min(cur.fareInr, ch.baseFareInr);
    cur.availableSeats += ch.availableCount;
    cur.totalSeats += ch.seatCount;
    cur.coachCount += 1;
    classMap.set(ch.travelClass, cur);
  }

  return {
    journeyId,
    trainId: String(row.id),
    trainNumber,
    name: String(row.name),
    slug: String(row.slug),
    trainType: String(row.train_type),
    description: String(row.description),
    originCode: String(row.origin_code),
    originName: String(row.origin_name),
    destinationCode: String(row.destination_code),
    destinationName: String(row.destination_name),
    journeyDate,
    departureTime: String(row.departure_time),
    arrivalTime: String(row.arrival_time),
    durationMinutes: Number(row.duration_minutes),
    distanceKm: Number(row.distance_km),
    maxSpeedKmph: Number(row.max_speed_kmph),
    coachLengthM: Number(row.coach_length_m),
    coachWidthM: Number(row.coach_width_m),
    coachHeightM: Number(row.coach_height_m),
    sceneryProfile: String(row.scenery_profile) as TrainDetailDTO["sceneryProfile"],
    scenerySegments: JSON.parse(String(row.scenery_segments_json)),
    livery: JSON.parse(String(row.livery_json)),
    exteriorModelUrl: row.exterior_model_url ? String(row.exterior_model_url) : null,
    locoModelUrl: row.loco_model_url ? String(row.loco_model_url) : null,
    classes: Array.from(classMap.entries()).map(([travelClass, v]) => ({ travelClass, ...v })),
    stops,
    coaches,
    isSimulated: Boolean(row.is_simulated),
  };
}

export function getCoachSeats(
  journeyId: string,
  coachId: string,
  clientSessionId: string
): { coach: CoachSummaryDTO; seats: Seat3DDTO[]; configCode: string; interiorModelUrl: string | null } | null {
  releaseExpiredHolds();
  const db = getDb();

  const coachRow = db
    .prepare(
      `SELECT c.*, cfg.code as config_code, cfg.name as config_name, cfg.seat_count,
              cfg.base_fare_inr, cfg.length_m, cfg.width_m, cfg.height_m, cfg.interior_model_url
       FROM coaches c
       JOIN coach_configurations cfg ON cfg.id = c.configuration_id
       WHERE c.id = ?`
    )
    .get(coachId) as Record<string, unknown> | undefined;

  if (!coachRow) return null;

  const rows = db
    .prepare(
      `SELECT s.*, si.id as inventory_id, si.state, si.fare_inr, si.held_by_session, si.held_until, si.version
       FROM seats s
       JOIN seat_inventory si ON si.seat_id = s.id AND si.journey_id = ?
       WHERE s.coach_id = ?
       ORDER BY s.row_index ASC, s.col_index ASC`
    )
    .all(journeyId, coachId) as Array<Record<string, unknown>>;

  let avail = 0;
  let held = 0;
  let booked = 0;
  const seats: Seat3DDTO[] = rows.map((r) => {
    const state = String(r.state) as SeatState;
    if (state === "AVAILABLE") avail++;
    else if (state === "HELD" || state === "PAYMENT_PENDING") held++;
    else if (state === "CONFIRMED") booked++;
    const heldByMe =
      (state === "HELD" || state === "PAYMENT_PENDING") &&
      r.held_by_session === clientSessionId;
    return {
      seatId: String(r.id),
      inventoryId: String(r.inventory_id),
      coachId,
      coachCode: String(coachRow.coach_code),
      seatNumber: String(r.seat_number),
      seatLabel: String(r.seat_label),
      seatCategory: String(r.seat_category),
      windowPosition: String(r.window_position) as Seat3DDTO["windowPosition"],
      bayNumber: Number(r.bay_number),
      rowIndex: Number(r.row_index),
      colIndex: Number(r.col_index),
      objectIdentifier: String(r.object_identifier),
      pos: [Number(r.pos_x), Number(r.pos_y), Number(r.pos_z)],
      rotY: Number(r.rot_y),
      cam: [Number(r.cam_x), Number(r.cam_y), Number(r.cam_z)],
      lookAt: [Number(r.pos_x), Number(r.pos_y) + 0.72, Number(r.pos_z)],
      fareInr: Number(r.fare_inr),
      state,
      heldByMe,
      heldUntil: r.held_until ? String(r.held_until) : null,
      version: Number(r.version),
    };
  });

  return {
    configCode: String(coachRow.config_code),
    interiorModelUrl: coachRow.interior_model_url ? String(coachRow.interior_model_url) : null,
    coach: {
      id: String(coachRow.id),
      coachCode: String(coachRow.coach_code),
      positionIndex: Number(coachRow.position_index),
      travelClass: String(coachRow.travel_class) as TravelClass,
      configCode: String(coachRow.config_code),
      configName: String(coachRow.config_name),
      isPowered: Boolean(coachRow.is_powered),
      seatCount: Number(coachRow.seat_count),
      availableCount: avail,
      heldCount: held,
      bookedCount: booked,
      baseFareInr: Number(coachRow.base_fare_inr),
      lengthM: Number(coachRow.length_m),
      widthM: Number(coachRow.width_m),
      heightM: Number(coachRow.height_m),
    },
    seats,
  };
}

/**
 * Atomic transactional multi-seat hold.
 * Uses SQLite BEGIN IMMEDIATE write lock to guarantee zero double-booking.
 */
export function holdSeatsAtomic(params: {
  journeyId: string;
  coachId: string;
  seatIds: string[];
  sessionId: string;
  userId?: string | null;
  holdSeconds?: number;
}): { ok: true; hold: SeatHoldDTO } | { ok: false; error: string; conflictSeatNumbers: string[] } {
  const db = getDb();
  const uniqueSeatIds = [...new Set(params.seatIds)].sort();
  const nowDate = new Date();
  const now = nowDate.toISOString();
  const expiresAt = new Date(
    nowDate.getTime() + (params.holdSeconds || HOLD_DURATION_SECONDS) * 1000
  ).toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    // Sweep expired holds inside the same exclusive transaction
    db.prepare(
      `UPDATE seat_inventory
       SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
       WHERE state IN ('HELD', 'PAYMENT_PENDING') AND held_until IS NOT NULL AND held_until < ?`
    ).run(now, now);
    db.prepare(
      `UPDATE seat_holds SET status = 'EXPIRED' WHERE status = 'ACTIVE' AND expires_at < ?`
    ).run(now);

    const placeholders = uniqueSeatIds.map(() => "?").join(",");
    const rows = db
      .prepare(
        `SELECT si.id, si.seat_id, si.state, si.fare_inr, si.held_by_session, s.seat_number
         FROM seat_inventory si
         JOIN seats s ON s.id = si.seat_id
         WHERE si.journey_id = ? AND si.coach_id = ? AND si.seat_id IN (${placeholders})
         ORDER BY si.seat_id ASC`
      )
      .all(params.journeyId, params.coachId, ...uniqueSeatIds) as Array<Record<string, unknown>>;

    if (rows.length !== uniqueSeatIds.length) {
      db.exec("ROLLBACK");
      return { ok: false, error: "One or more selected seats do not exist for this journey.", conflictSeatNumbers: [] };
    }

    const conflicts = rows
      .filter((r) => !(r.state === "AVAILABLE" || (r.state === "HELD" && r.held_by_session === params.sessionId)))
      .map((r) => String(r.seat_number));

    if (conflicts.length > 0) {
      db.exec("ROLLBACK");
      return {
        ok: false,
        error: `Seat(s) ${conflicts.join(", ")} are no longer available. Please choose another seat.`,
        conflictSeatNumbers: conflicts,
      };
    }

    // Release any older active holds by this same session on the same journey not in the new set
    db.prepare(
      `UPDATE seat_inventory
       SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
       WHERE journey_id = ? AND held_by_session = ? AND state = 'HELD' AND seat_id NOT IN (${placeholders})`
    ).run(now, params.journeyId, params.sessionId, ...uniqueSeatIds);

    const updateInv = db.prepare(
      `UPDATE seat_inventory
       SET state = 'HELD', held_by_session = ?, held_until = ?, version = version + 1, updated_at = ?
       WHERE id = ?`
    );
    let totalFare = 0;
    const seatNumbers: string[] = [];
    for (const r of rows) {
      updateInv.run(params.sessionId, expiresAt, now, String(r.id));
      totalFare += Number(r.fare_inr);
      seatNumbers.push(String(r.seat_number));
    }

    const holdId = `hold-${crypto.randomUUID()}`;
    db.prepare(
      `INSERT INTO seat_holds (id, journey_id, coach_id, user_id, session_id, seat_ids_json, status, total_fare_inr, expires_at, created_at)
       VALUES (?, ?, ?, ?, ?, ?, 'ACTIVE', ?, ?, ?)`
    ).run(
      holdId,
      params.journeyId,
      params.coachId,
      params.userId || null,
      params.sessionId,
      JSON.stringify(uniqueSeatIds),
      totalFare,
      expiresAt,
      now
    );

    const meta = db
      .prepare(
        `SELECT t.train_number, t.name as train_name, j.journey_date, c.coach_code, c.travel_class
         FROM journeys j
         JOIN trains t ON t.id = j.train_id
         JOIN coaches c ON c.id = ?
         WHERE j.id = ?`
      )
      .get(params.coachId, params.journeyId) as Record<string, unknown>;

    db.prepare(
      `INSERT INTO booking_events (id, booking_id, journey_id, event_type, actor, payload_json, created_at)
       VALUES (?, NULL, ?, 'SEATS_HELD', ?, ?, ?)`
    ).run(
      crypto.randomUUID(),
      params.journeyId,
      params.sessionId,
      JSON.stringify({ holdId, seatNumbers }),
      now
    );

    db.exec("COMMIT");

    return {
      ok: true,
      hold: {
        id: holdId,
        journeyId: params.journeyId,
        coachId: params.coachId,
        coachCode: String(meta.coach_code),
        trainNumber: String(meta.train_number),
        trainName: String(meta.train_name),
        journeyDate: String(meta.journey_date),
        travelClass: String(meta.travel_class) as TravelClass,
        seatIds: uniqueSeatIds,
        seatNumbers,
        totalFareInr: totalFare,
        status: "ACTIVE",
        expiresAt,
      },
    };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getHoldById(holdId: string, sessionId: string): SeatHoldDTO | null {
  releaseExpiredHolds();
  const db = getDb();
  const row = db
    .prepare(
      `SELECT h.*, c.coach_code, c.travel_class, t.train_number, t.name as train_name, j.journey_date
       FROM seat_holds h
       JOIN coaches c ON c.id = h.coach_id
       JOIN journeys j ON j.id = h.journey_id
       JOIN trains t ON t.id = j.train_id
       WHERE h.id = ? AND h.session_id = ?`
    )
    .get(holdId, sessionId) as Record<string, unknown> | undefined;
  if (!row) return null;

  const seatIds = JSON.parse(String(row.seat_ids_json)) as string[];
  const placeholders = seatIds.map(() => "?").join(",");
  const seatNums = db
    .prepare(`SELECT seat_number FROM seats WHERE id IN (${placeholders}) ORDER BY row_index ASC, col_index ASC`)
    .all(...seatIds)
    .map((s) => String(s.seat_number));

  return {
    id: String(row.id),
    journeyId: String(row.journey_id),
    coachId: String(row.coach_id),
    coachCode: String(row.coach_code),
    trainNumber: String(row.train_number),
    trainName: String(row.train_name),
    journeyDate: String(row.journey_date),
    travelClass: String(row.travel_class) as TravelClass,
    seatIds,
    seatNumbers: seatNums,
    totalFareInr: Number(row.total_fare_inr),
    status: String(row.status) as SeatHoldDTO["status"],
    expiresAt: String(row.expires_at),
  };
}

export function createBookingPendingPayment(params: {
  holdId: string;
  sessionId: string;
  userId?: string | null;
  contactEmail: string;
  contactPhone: string;
  passengers: PassengerInputDTO[];
}): { ok: true; booking: BookingDTO; providerOrderId: string } | { ok: false; error: string } {
  const db = getDb();
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    db.prepare(
      `UPDATE seat_inventory
       SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
       WHERE state IN ('HELD', 'PAYMENT_PENDING') AND held_until IS NOT NULL AND held_until < ?`
    ).run(now, now);
    db.prepare(`UPDATE seat_holds SET status = 'EXPIRED' WHERE status = 'ACTIVE' AND expires_at < ?`).run(now);

    const hold = db
      .prepare(
        `SELECT h.*, t.train_number, c.coach_code
         FROM seat_holds h
         JOIN journeys j ON j.id = h.journey_id
         JOIN trains t ON t.id = j.train_id
         JOIN coaches c ON c.id = h.coach_id
         WHERE h.id = ? AND h.session_id = ?`
      )
      .get(params.holdId, params.sessionId) as Record<string, unknown> | undefined;

    if (!hold || hold.status !== "ACTIVE") {
      db.exec("ROLLBACK");
      return { ok: false, error: "Your seat hold has expired. Please select your seats again." };
    }

    const holdSeatIds = JSON.parse(String(hold.seat_ids_json)) as string[];
    if (params.passengers.length !== holdSeatIds.length) {
      db.exec("ROLLBACK");
      return { ok: false, error: "Passenger details must be provided for every held seat." };
    }

    // Recompute authoritative fare from seat_inventory (never trust client price!)
    const placeholders = holdSeatIds.map(() => "?").join(",");
    const invRows = db
      .prepare(
        `SELECT si.seat_id, si.fare_inr, s.seat_number, s.seat_category
         FROM seat_inventory si
         JOIN seats s ON s.id = si.seat_id
         WHERE si.journey_id = ? AND si.seat_id IN (${placeholders})`
      )
      .all(String(hold.journey_id), ...holdSeatIds) as Array<Record<string, unknown>>;

    const fareMap = new Map(invRows.map((r) => [String(r.seat_id), r]));
    const subtotal = invRows.reduce((acc, r) => acc + Number(r.fare_inr), 0);
    const breakdown = computeFareBreakdown(subtotal);

    const bookingId = `bkg-${crypto.randomUUID()}`;
    const pnr = generateDemoPnr(String(hold.train_number));
    const providerOrderId = `ord_sim_${crypto.randomBytes(8).toString("hex")}`;
    const idempotencyKey = `idem_${bookingId}`;

    db.prepare(
      `INSERT INTO bookings (id, pnr, user_id, session_id, journey_id, hold_id, contact_email, contact_phone, status, subtotal_inr, gst_inr, service_fee_inr, total_inr, provider_name, is_simulated, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'PENDING_PAYMENT', ?, ?, ?, ?, 'mock_railway_provider', 1, ?)`
    ).run(
      bookingId,
      pnr,
      params.userId || null,
      params.sessionId,
      String(hold.journey_id),
      params.holdId,
      params.contactEmail,
      params.contactPhone,
      breakdown.subtotalInr,
      breakdown.gstInr,
      breakdown.serviceFeeInr,
      breakdown.totalInr,
      now
    );

    const insertPax = db.prepare(
      `INSERT INTO passengers (id, booking_id, seat_id, coach_code, seat_number, seat_category, full_name, age, gender, id_type, id_last4, meal_preference, fare_inr)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    );
    for (const p of params.passengers) {
      const seatMeta = fareMap.get(p.seatId);
      if (!seatMeta) {
        db.exec("ROLLBACK");
        return { ok: false, error: "Passenger assigned to invalid seat." };
      }
      insertPax.run(
        `pax-${crypto.randomUUID()}`,
        bookingId,
        p.seatId,
        String(hold.coach_code),
        String(seatMeta.seat_number),
        String(seatMeta.seat_category),
        p.fullName,
        p.age,
        p.gender,
        p.idType,
        p.idLast4,
        p.mealPreference,
        Number(seatMeta.fare_inr)
      );
    }

    // Move inventory to PAYMENT_PENDING
    db.prepare(
      `UPDATE seat_inventory
       SET state = 'PAYMENT_PENDING', updated_at = ?, version = version + 1
       WHERE journey_id = ? AND seat_id IN (${placeholders})`
    ).run(now, String(hold.journey_id), ...holdSeatIds);

    db.prepare(
      `INSERT INTO payments (id, booking_id, provider, provider_order_id, idempotency_key, amount_inr, currency, status, webhook_verified, created_at, updated_at)
       VALUES (?, ?, 'sandbox', ?, ?, ?, 'INR', 'PENDING', 0, ?, ?)`
    ).run(crypto.randomUUID(), bookingId, providerOrderId, idempotencyKey, breakdown.totalInr, now, now);

    db.prepare(
      `INSERT INTO booking_events (id, booking_id, journey_id, event_type, actor, payload_json, created_at)
       VALUES (?, ?, ?, 'PAYMENT_SESSION_CREATED', ?, ?, ?)`
    ).run(crypto.randomUUID(), bookingId, String(hold.journey_id), params.contactEmail, JSON.stringify({ providerOrderId, totalInr: breakdown.totalInr }), now);

    db.exec("COMMIT");

    const booking = getBookingById(bookingId)!;
    return { ok: true, booking, providerOrderId };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function applyVerifiedPaymentWebhook(params: {
  eventId: string;
  providerOrderId: string;
  providerPaymentId: string;
  status: "SUCCEEDED" | "FAILED";
  amountInr: number;
}): { ok: boolean; duplicate?: boolean; bookingId?: string; status?: string; error?: string } {
  const db = getDb();
  const now = new Date().toISOString();

  db.exec("BEGIN IMMEDIATE");
  try {
    // Idempotency guard for duplicate webhook delivery
    const seen = db.prepare("SELECT event_id FROM webhook_events WHERE event_id = ?").get(params.eventId);
    if (seen) {
      db.exec("COMMIT");
      return { ok: true, duplicate: true };
    }

    const pay = db
      .prepare("SELECT * FROM payments WHERE provider_order_id = ?")
      .get(params.providerOrderId) as Record<string, unknown> | undefined;

    if (!pay) {
      db.exec("ROLLBACK");
      return { ok: false, error: "Payment order not found" };
    }

    if (Math.round(Number(pay.amount_inr)) !== Math.round(params.amountInr)) {
      db.exec("ROLLBACK");
      return { ok: false, error: "Payment amount mismatch" };
    }

    const bookingId = String(pay.booking_id);
    const booking = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as Record<string, unknown>;
    const paxSeats = db
      .prepare("SELECT seat_id FROM passengers WHERE booking_id = ?")
      .all(bookingId)
      .map((r) => String(r.seat_id));
    const placeholders = paxSeats.map(() => "?").join(",");

    if (params.status === "SUCCEEDED") {
      db.prepare(
        `UPDATE payments SET status = 'SUCCEEDED', provider_payment_id = ?, webhook_verified = 1, updated_at = ? WHERE id = ?`
      ).run(params.providerPaymentId, now, String(pay.id));
      db.prepare(`UPDATE bookings SET status = 'CONFIRMED' WHERE id = ?`).run(bookingId);
      if (booking.hold_id) {
        db.prepare(`UPDATE seat_holds SET status = 'CONVERTED' WHERE id = ?`).run(String(booking.hold_id));
      }
      db.prepare(
        `UPDATE seat_inventory
         SET state = 'CONFIRMED', held_until = NULL, version = version + 1, updated_at = ?
         WHERE journey_id = ? AND seat_id IN (${placeholders})`
      ).run(now, String(booking.journey_id), ...paxSeats);
      db.prepare(
        `INSERT INTO notifications (id, user_id, booking_id, title, message, is_read, created_at)
         VALUES (?, ?, ?, 'Booking Confirmed (Simulated)', ?, 0, ?)`
      ).run(
        crypto.randomUUID(),
        booking.user_id ? String(booking.user_id) : null,
        bookingId,
        `Your reservation ${String(booking.pnr)} is confirmed.`,
        now
      );
    } else {
      db.prepare(
        `UPDATE payments SET status = 'FAILED', provider_payment_id = ?, webhook_verified = 1, updated_at = ? WHERE id = ?`
      ).run(params.providerPaymentId, now, String(pay.id));
      db.prepare(`UPDATE bookings SET status = 'FAILED' WHERE id = ?`).run(bookingId);
      if (booking.hold_id) {
        db.prepare(`UPDATE seat_holds SET status = 'RELEASED' WHERE id = ?`).run(String(booking.hold_id));
      }
      db.prepare(
        `UPDATE seat_inventory
         SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
         WHERE journey_id = ? AND seat_id IN (${placeholders})`
      ).run(now, String(booking.journey_id), ...paxSeats);
    }

    db.prepare(`INSERT INTO webhook_events (event_id, processed_at) VALUES (?, ?)`).run(params.eventId, now);
    db.prepare(
      `INSERT INTO booking_events (id, booking_id, journey_id, event_type, actor, payload_json, created_at)
       VALUES (?, ?, ?, ?, 'payment_webhook', ?, ?)`
    ).run(
      crypto.randomUUID(),
      bookingId,
      String(booking.journey_id),
      `PAYMENT_${params.status}`,
      JSON.stringify({ providerOrderId: params.providerOrderId, providerPaymentId: params.providerPaymentId }),
      now
    );

    db.exec("COMMIT");
    return { ok: true, bookingId, status: params.status === "SUCCEEDED" ? "CONFIRMED" : "FAILED" };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function getBookingById(bookingId: string): BookingDTO | null {
  const db = getDb();
  const b = db
    .prepare(
      `SELECT b.*, j.journey_date, t.train_number, t.name as train_name,
              r.origin_code, r.destination_code, r.departure_time, r.arrival_time,
              so.name as origin_name, sd.name as destination_name,
              p.status as payment_status, p.provider_order_id
       FROM bookings b
       JOIN journeys j ON j.id = b.journey_id
       JOIN trains t ON t.id = j.train_id
       JOIN train_routes r ON r.id = j.route_id
       JOIN stations so ON so.code = r.origin_code
       JOIN stations sd ON sd.code = r.destination_code
       LEFT JOIN payments p ON p.booking_id = b.id
       WHERE b.id = ? OR b.pnr = ?`
    )
    .get(bookingId, bookingId) as Record<string, unknown> | undefined;

  if (!b) return null;
  const pax = db
    .prepare("SELECT * FROM passengers WHERE booking_id = ?")
    .all(String(b.id))
    .map((p) => ({
      id: String(p.id),
      seatId: String(p.seat_id),
      coachCode: String(p.coach_code),
      seatNumber: String(p.seat_number),
      seatCategory: String(p.seat_category),
      fullName: String(p.full_name),
      age: Number(p.age),
      gender: String(p.gender),
      mealPreference: String(p.meal_preference),
      fareInr: Number(p.fare_inr),
    }));

  const firstCoach = pax[0]?.coachCode || "";
  const coachRow = db
    .prepare(
      `SELECT c.travel_class FROM coaches c
       JOIN journeys j ON j.train_id = c.train_id
       WHERE j.id = ? AND c.coach_code = ?`
    )
    .get(String(b.journey_id), firstCoach) as { travel_class: string } | undefined;

  return {
    id: String(b.id),
    pnr: String(b.pnr),
    journeyId: String(b.journey_id),
    trainNumber: String(b.train_number),
    trainName: String(b.train_name),
    originCode: String(b.origin_code),
    originName: String(b.origin_name),
    destinationCode: String(b.destination_code),
    destinationName: String(b.destination_name),
    journeyDate: String(b.journey_date),
    departureTime: String(b.departure_time),
    arrivalTime: String(b.arrival_time),
    coachCode: firstCoach,
    travelClass: (coachRow?.travel_class || "CC") as TravelClass,
    contactEmail: String(b.contact_email),
    contactPhone: String(b.contact_phone),
    status: String(b.status) as BookingDTO["status"],
    subtotalInr: Number(b.subtotal_inr),
    gstInr: Number(b.gst_inr),
    serviceFeeInr: Number(b.service_fee_inr),
    totalInr: Number(b.total_inr),
    paymentStatus: b.payment_status ? (String(b.payment_status) as BookingDTO["paymentStatus"]) : null,
    paymentOrderId: b.provider_order_id ? String(b.provider_order_id) : null,
    isSimulated: Boolean(b.is_simulated),
    cancellationReason: b.cancellation_reason ? String(b.cancellation_reason) : null,
    cancelledAt: b.cancelled_at ? String(b.cancelled_at) : null,
    createdAt: String(b.created_at),
    passengers: pax,
  };
}

export function listBookingsForUserOrSession(userId: string | null, sessionId: string): BookingDTO[] {
  const db = getDb();
  const rows = userId
    ? (db
        .prepare("SELECT id FROM bookings WHERE user_id = ? OR session_id = ? ORDER BY created_at DESC")
        .all(userId, sessionId) as Array<{ id: string }>)
    : (db
        .prepare("SELECT id FROM bookings WHERE session_id = ? ORDER BY created_at DESC")
        .all(sessionId) as Array<{ id: string }>);
  return rows.map((r) => getBookingById(String(r.id))).filter((b): b is BookingDTO => b !== null);
}

export function cancelBooking(bookingId: string, reason: string, actor: string): { ok: boolean; booking?: BookingDTO; error?: string } {
  const db = getDb();
  const now = new Date().toISOString();
  db.exec("BEGIN IMMEDIATE");
  try {
    const b = db.prepare("SELECT * FROM bookings WHERE id = ?").get(bookingId) as Record<string, unknown> | undefined;
    if (!b) {
      db.exec("ROLLBACK");
      return { ok: false, error: "Booking not found" };
    }
    if (b.status === "CANCELLED" || b.status === "REFUNDED") {
      db.exec("ROLLBACK");
      return { ok: false, error: "Booking is already cancelled" };
    }

    const paxSeats = db
      .prepare("SELECT seat_id FROM passengers WHERE booking_id = ?")
      .all(bookingId)
      .map((r) => String(r.seat_id));
    if (paxSeats.length > 0) {
      const ph = paxSeats.map(() => "?").join(",");
      db.prepare(
        `UPDATE seat_inventory
         SET state = 'AVAILABLE', held_by_session = NULL, held_until = NULL, version = version + 1, updated_at = ?
         WHERE journey_id = ? AND seat_id IN (${ph})`
      ).run(now, String(b.journey_id), ...paxSeats);
    }

    db.prepare(
      `UPDATE bookings SET status = 'CANCELLED', cancellation_reason = ?, cancelled_at = ? WHERE id = ?`
    ).run(reason, now, bookingId);
    db.prepare(
      `UPDATE payments SET status = CASE WHEN status = 'SUCCEEDED' THEN 'REFUNDED' ELSE status END, refund_status = 'SIMULATED_REFUND_INITIATED', updated_at = ? WHERE booking_id = ?`
    ).run(now, bookingId);
    db.prepare(
      `INSERT INTO booking_events (id, booking_id, journey_id, event_type, actor, payload_json, created_at)
       VALUES (?, ?, ?, 'BOOKING_CANCELLED', ?, ?, ?)`
    ).run(crypto.randomUUID(), bookingId, String(b.journey_id), actor, JSON.stringify({ reason }), now);

    db.exec("COMMIT");
    return { ok: true, booking: getBookingById(bookingId) || undefined };
  } catch (err) {
    db.exec("ROLLBACK");
    throw err;
  }
}

export function findProfileByEmail(email: string): (SessionUser & { passwordHash: string }) | null {
  const db = getDb();
  const r = db
    .prepare("SELECT * FROM profiles WHERE lower(email) = lower(?)")
    .get(email) as Record<string, unknown> | undefined;
  if (!r) return null;
  return {
    id: String(r.id),
    email: String(r.email),
    fullName: String(r.full_name),
    phone: String(r.phone),
    role: String(r.role) as SessionUser["role"],
    passwordHash: String(r.password_hash),
  };
}

export function createProfile(data: { fullName: string; email: string; phone?: string; passwordHash: string }): SessionUser {
  const db = getDb();
  const id = `user-${crypto.randomUUID()}`;
  const now = new Date().toISOString();
  db.prepare(
    `INSERT INTO profiles (id, email, password_hash, full_name, phone, role, saved_passengers, created_at)
     VALUES (?, ?, ?, ?, ?, 'passenger', '[]', ?)`
  ).run(id, data.email.toLowerCase(), data.passwordHash, data.fullName, data.phone || "", now);
  return {
    id,
    email: data.email.toLowerCase(),
    fullName: data.fullName,
    phone: data.phone || "",
    role: "passenger",
  };
}

export function getAdminOverview() {
  releaseExpiredHolds();
  const db = getDb();
  const trainCount = Number((db.prepare("SELECT COUNT(*) as c FROM trains").get() as { c: number }).c);
  const stationCount = Number((db.prepare("SELECT COUNT(*) as c FROM stations").get() as { c: number }).c);
  const bookingStats = db
    .prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN status = 'CONFIRMED' THEN 1 ELSE 0 END) as confirmed,
              SUM(CASE WHEN status = 'CANCELLED' THEN 1 ELSE 0 END) as cancelled,
              COALESCE(SUM(CASE WHEN status = 'CONFIRMED' THEN total_inr ELSE 0 END), 0) as revenue
       FROM bookings`
    )
    .get() as Record<string, unknown>;

  const invStats = db
    .prepare(
      `SELECT COUNT(*) as total,
              SUM(CASE WHEN state = 'AVAILABLE' THEN 1 ELSE 0 END) as available,
              SUM(CASE WHEN state IN ('HELD','PAYMENT_PENDING') THEN 1 ELSE 0 END) as held,
              SUM(CASE WHEN state = 'CONFIRMED' THEN 1 ELSE 0 END) as booked
       FROM seat_inventory`
    )
    .get() as Record<string, unknown>;

  const trains = db
    .prepare("SELECT id, train_number, name, train_type, max_speed_kmph, is_active, exterior_model_url, loco_model_url FROM trains ORDER BY train_number ASC")
    .all();

  const recentBookings = db
    .prepare("SELECT id FROM bookings ORDER BY created_at DESC LIMIT 20")
    .all()
    .map((r) => getBookingById(String(r.id)))
    .filter((b): b is BookingDTO => b !== null);

  const recentPayments = db
    .prepare(
      `SELECT p.*, b.pnr FROM payments p
       JOIN bookings b ON b.id = p.booking_id
       ORDER BY p.created_at DESC LIMIT 20`
    )
    .all();

  const auditLogs = db
    .prepare("SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT 25")
    .all()
    .map((l) => ({
      id: String(l.id),
      actorEmail: String(l.actor_email || "system"),
      action: String(l.action),
      entityType: String(l.entity_type),
      entityId: String(l.entity_id || ""),
      details: JSON.parse(String(l.details_json)),
      createdAt: String(l.created_at),
    }));

  return {
    kpis: {
      trainCount,
      stationCount,
      totalBookings: Number(bookingStats.total || 0),
      confirmedBookings: Number(bookingStats.confirmed || 0),
      cancelledBookings: Number(bookingStats.cancelled || 0),
      simulatedRevenueInr: Number(bookingStats.revenue || 0),
      totalInventorySeats: Number(invStats.total || 0),
      availableSeats: Number(invStats.available || 0),
      heldSeats: Number(invStats.held || 0),
      bookedSeats: Number(invStats.booked || 0),
    },
    trains,
    recentBookings,
    recentPayments,
    auditLogs,
  };
}

export function logAudit(actorEmail: string, action: string, entityType: string, entityId: string, details: object): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO audit_logs (id, actor_email, action, entity_type, entity_id, details_json, created_at)
     VALUES (?, ?, ?, ?, ?, ?, ?)`
  ).run(crypto.randomUUID(), actorEmail, action, entityType, entityId, JSON.stringify(details), new Date().toISOString());
}
