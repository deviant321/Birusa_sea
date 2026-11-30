import 'dotenv/config';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import { BOOKING_STATUS } from './bookingLogic.js';

const { Pool } = pg;

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LEGACY_JSON_FILE = path.resolve(__dirname, '..', 'data', 'bookings.json');

const rawDatabaseUrl = process.env.DATABASE_URL ? process.env.DATABASE_URL.trim() : '';

const isLocalDatabase =
  !rawDatabaseUrl ||
  rawDatabaseUrl.includes('127.0.0.1') ||
  rawDatabaseUrl.includes('localhost');

function sanitizeConnectionString(urlStr) {
  try {
    const u = new URL(urlStr);
    u.searchParams.delete('sslmode');
    return u.toString();
  } catch {
    return urlStr;
  }
}

const pool = new Pool(
  rawDatabaseUrl
    ? {
        connectionString: isLocalDatabase ? rawDatabaseUrl : sanitizeConnectionString(rawDatabaseUrl),
        ssl: isLocalDatabase ? false : { rejectUnauthorized: false },
        max: process.env.VERCEL ? 3 : 10,
        connectionTimeoutMillis: 10000,
      }
    : {
        host: process.env.PGHOST || '127.0.0.1',
        port: Number(process.env.PGPORT || 5432),
        user: process.env.PGUSER || 'postgres',
        password: process.env.PGPASSWORD,
        database: process.env.PGDATABASE || 'birusa_bay',
        max: process.env.VERCEL ? 3 : 10,
        connectionTimeoutMillis: 10000,
      }
);

function formatOffsetDate(offsetDays) {
  const dt = new Date();
  dt.setUTCDate(dt.getUTCDate() + offsetDays);
  return dt.toISOString().slice(0, 10);
}

function createInitialSeedBookings() {
  return [
    {
      id: 'seed-1',
      code: 'BRS-482190',
      type: 'boat',
      itemId: 'boat-enisey-700',
      itemName: 'Катер «Енисей-700»',
      routeId: 'route-birusa-gates',
      routeTitle: 'Залив Бирюса и Царские ворота',
      date: formatOffsetDate(2),
      startTime: '12:30',
      durationHours: 3,
      guests: 4,
      customerName: 'Алексей Морозов',
      customerPhone: '+7 (902) 914-32-10',
      comment: 'Просим подготовить пледы для детей',
      addonIds: ['addon-picnic-board'],
      basePrice: 19500,
      addonsPrice: 2900,
      totalPrice: 22400,
      unitsLabel: '3 ч. × 6 500 ₽',
      status: BOOKING_STATUS.CONFIRMED,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-2',
      code: 'BRS-739051',
      type: 'cabin',
      itemId: 'cabin-kedr-aframe',
      itemName: 'A-frame «Кедр»',
      checkIn: formatOffsetDate(3),
      checkOut: formatOffsetDate(5),
      guests: 2,
      customerName: 'Марина Соколова',
      customerPhone: '+7 (913) 550-88-41',
      comment: 'Годовщина, хотим чан к 20:00',
      addonIds: ['addon-tub-heating'],
      basePrice: 19600,
      addonsPrice: 3500,
      totalPrice: 23100,
      unitsLabel: '2 ноч.',
      status: BOOKING_STATUS.CONFIRMED,
      createdAt: new Date().toISOString(),
    },
    {
      id: 'seed-3',
      code: 'BRS-615408',
      type: 'leisure',
      itemId: 'leisure-floating-banya',
      itemName: 'Плавучая баня на понтоне',
      date: formatOffsetDate(1),
      startTime: '18:00',
      durationHours: 2,
      guests: 5,
      customerName: 'Дмитрий Волков',
      customerPhone: '+7 (983) 201-74-90',
      comment: 'Нужен дополнительный пихтовый веник',
      addonIds: ['addon-banya-broom'],
      basePrice: 7200,
      addonsPrice: 650,
      totalPrice: 7850,
      unitsLabel: '1 × сеанс (2 часа)',
      status: BOOKING_STATUS.CONFIRMED,
      createdAt: new Date().toISOString(),
    },
  ];
}

function mapRowToBooking(row) {
  return {
    id: row.id,
    code: row.code,
    type: row.type,
    itemId: row.item_id,
    itemName: row.item_name,
    routeId: row.route_id,
    routeTitle: row.route_title,
    date: row.booking_date,
    startTime: row.start_time,
    durationHours: row.duration_hours !== null ? Number(row.duration_hours) : null,
    checkIn: row.check_in,
    checkOut: row.check_out,
    guests: Number(row.guests),
    customerName: row.customer_name,
    customerPhone: row.customer_phone,
    comment: row.comment || '',
    addonIds: Array.isArray(row.addon_ids) ? row.addon_ids : [],
    basePrice: Number(row.base_price),
    addonsPrice: Number(row.addons_price),
    totalPrice: Number(row.total_price),
    unitsLabel: row.units_label || '',
    status: row.status,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    cancelledAt: row.cancelled_at instanceof Date ? row.cancelled_at.toISOString() : row.cancelled_at,
  };
}

let initPromise = null;

export async function ensureDatabaseReady() {
  if (process.env.VERCEL && !rawDatabaseUrl) {
    throw new Error('DATABASE_URL не задана в Environment Variables на Vercel');
  }
  if (!initPromise) {
    initPromise = (async () => {
      await pool.query(`
        CREATE TABLE IF NOT EXISTS bookings (
          id TEXT PRIMARY KEY,
          code TEXT NOT NULL UNIQUE,
          type TEXT NOT NULL CHECK (type IN ('boat', 'cabin', 'leisure')),
          item_id TEXT NOT NULL,
          item_name TEXT NOT NULL,
          route_id TEXT,
          route_title TEXT,
          booking_date TEXT,
          start_time TEXT,
          duration_hours NUMERIC(5, 2),
          check_in TEXT,
          check_out TEXT,
          guests INTEGER NOT NULL,
          customer_name TEXT NOT NULL,
          customer_phone TEXT NOT NULL,
          comment TEXT NOT NULL DEFAULT '',
          addon_ids JSONB NOT NULL DEFAULT '[]'::jsonb,
          base_price INTEGER NOT NULL,
          addons_price INTEGER NOT NULL DEFAULT 0,
          total_price INTEGER NOT NULL,
          units_label TEXT NOT NULL DEFAULT '',
          status TEXT NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
          created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
          cancelled_at TIMESTAMPTZ
        );
      `);

      await pool.query(`
        CREATE INDEX IF NOT EXISTS idx_bookings_type_item_status
        ON bookings (type, item_id, status);
      `);

      const { rows } = await pool.query('SELECT COUNT(*)::int AS cnt FROM bookings;');
      if (rows[0].cnt === 0) {
        let initialItems = null;
        try {
          const raw = await fs.readFile(LEGACY_JSON_FILE, 'utf8');
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) {
            initialItems = parsed;
          }
        } catch {
          // No legacy JSON file or invalid JSON; fall back to default seed
        }
        const toInsert = initialItems || createInitialSeedBookings();
        for (const booking of toInsert) {
          await insertBooking(booking, true);
        }
      }
    })().catch((err) => {
      initPromise = null;
      throw err;
    });
  }
  return initPromise;
}

export async function readBookings() {
  await ensureDatabaseReady();
  const { rows } = await pool.query('SELECT * FROM bookings ORDER BY created_at ASC;');
  return rows.map(mapRowToBooking);
}

export async function insertBooking(booking, skipInit = false) {
  if (!skipInit) {
    await ensureDatabaseReady();
  }
  const { rows } = await pool.query(
    `
      INSERT INTO bookings (
        id, code, type, item_id, item_name, route_id, route_title,
        booking_date, start_time, duration_hours, check_in, check_out,
        guests, customer_name, customer_phone, comment, addon_ids,
        base_price, addons_price, total_price, units_label, status, created_at, cancelled_at
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7,
        $8, $9, $10, $11, $12,
        $13, $14, $15, $16, $17::jsonb,
        $18, $19, $20, $21, $22, $23, $24
      )
      RETURNING *;
    `,
    [
      booking.id,
      booking.code,
      booking.type,
      booking.itemId,
      booking.itemName,
      booking.routeId || null,
      booking.routeTitle || null,
      booking.date || null,
      booking.startTime || null,
      booking.durationHours ?? null,
      booking.checkIn || null,
      booking.checkOut || null,
      booking.guests,
      booking.customerName,
      booking.customerPhone,
      booking.comment || '',
      JSON.stringify(Array.isArray(booking.addonIds) ? booking.addonIds : []),
      booking.basePrice,
      booking.addonsPrice || 0,
      booking.totalPrice,
      booking.unitsLabel || '',
      booking.status || BOOKING_STATUS.CONFIRMED,
      booking.createdAt || new Date().toISOString(),
      booking.cancelledAt || null,
    ]
  );
  return mapRowToBooking(rows[0]);
}

export async function cancelBookingByCode(code) {
  await ensureDatabaseReady();
  const { rows } = await pool.query(
    `
      UPDATE bookings
      SET status = $1, cancelled_at = NOW()
      WHERE UPPER(code) = UPPER($2)
      RETURNING *;
    `,
    [BOOKING_STATUS.CANCELLED, code]
  );
  return rows[0] ? mapRowToBooking(rows[0]) : null;
}

export async function closePool() {
  await pool.end();
}
