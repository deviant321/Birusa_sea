import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { BOAT_ROUTES, MAP_POINTS, WEATHER_SNAPSHOT } from './data.js';
import {
  BOOKING_STATUS,
  calculateBookingPrice,
  findCatalogItem,
  generateConfirmationCode,
  getCatalog,
  hasBookingConflict,
  validateBookingInput,
} from './bookingLogic.js';
import {
  cancelBookingByCode,
  ensureDatabaseReady,
  insertBooking,
  readBookings,
} from './store.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DIST_DIR = path.resolve(__dirname, '..', 'dist');

export function createApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  app.get('/api/health', async (_req, res) => {
    try {
      await ensureDatabaseReady();
      res.json({ ok: true, service: 'birusa-bay-api', db: 'postgresql' });
    } catch (err) {
      console.error('Healthcheck DB error:', err);
      res.status(500).json({
        ok: false,
        hasDatabaseUrl: Boolean(process.env.DATABASE_URL),
        error: err instanceof Error ? err.message : 'Database connection error',
      });
    }
  });

  app.get('/api/catalog', (_req, res) => {
    res.json({
      ...getCatalog(),
      mapPoints: MAP_POINTS,
      weather: WEATHER_SNAPSHOT,
    });
  });

  app.get('/api/bookings', async (req, res) => {
    try {
      const bookings = await readBookings();
      const { query } = req.query;
      let filtered = bookings;
      if (query && String(query).trim()) {
        const q = String(query).trim().toLowerCase();
        const digitsQ = q.replace(/\D/g, '');
        filtered = bookings.filter((b) => {
          const codeMatch = b.code.toLowerCase().includes(q);
          const nameMatch = b.customerName.toLowerCase().includes(q);
          const phoneDigits = b.customerPhone.replace(/\D/g, '');
          const phoneMatch = digitsQ.length >= 4 && phoneDigits.includes(digitsQ);
          return codeMatch || nameMatch || phoneMatch;
        });
      }
      res.json({ bookings: filtered.slice().reverse() });
    } catch (err) {
      console.error('GET /api/bookings error:', err);
      res.status(500).json({
        error: err instanceof Error ? `Ошибка БД: ${err.message}` : 'Не удалось загрузить бронирования из базы данных',
      });
    }
  });

  app.get('/api/availability', async (req, res) => {
    try {
      const { type, itemId, date, checkIn, checkOut } = req.query;
      const bookings = await readBookings();
      const active = bookings.filter(
        (b) => b.status !== BOOKING_STATUS.CANCELLED && b.type === type && b.itemId === itemId
      );

      if (type === 'cabin') {
        const busyRanges = active.map((b) => ({
          checkIn: b.checkIn,
          checkOut: b.checkOut,
          code: b.code,
        }));
        const available =
          checkIn && checkOut
            ? !hasBookingConflict({ type: 'cabin', itemId, checkIn, checkOut }, bookings)
            : true;
        return res.json({ available, busyRanges });
      }

      if (type === 'boat' || type === 'leisure') {
        const dayBookings = date ? active.filter((b) => b.date === date) : active;
        const busySlots = dayBookings.map((b) => ({
          date: b.date,
          startTime: b.startTime,
          durationHours: b.durationHours,
          guests: b.guests,
        }));
        return res.json({ busySlots });
      }

      return res.status(400).json({ error: 'Неизвестный тип объекта' });
    } catch (err) {
      res.status(500).json({ error: 'Ошибка проверки доступности' });
    }
  });

  app.post('/api/bookings', async (req, res) => {
    try {
      const payload = req.body || {};
      const validationErrors = validateBookingInput(payload);
      if (validationErrors.length > 0) {
        return res.status(400).json({ error: validationErrors[0], errors: validationErrors });
      }

      const bookings = await readBookings();
      if (hasBookingConflict(payload, bookings)) {
        return res.status(409).json({
          error:
            payload.type === 'cabin'
              ? 'Выбранные даты для этого домика уже заняты. Пожалуйста, выберите другой период.'
              : 'Выбранное время уже занято или не хватает свободных мест. Выберите другой слот.',
        });
      }

      const pricing = calculateBookingPrice(payload);
      const item = findCatalogItem(payload.type, payload.itemId);
      const route = payload.routeId ? BOAT_ROUTES.find((r) => r.id === payload.routeId) : null;

      let code = generateConfirmationCode();
      while (bookings.some((b) => b.code === code)) {
        code = generateConfirmationCode();
      }

      const newBooking = {
        id: `bk-${Date.now()}`,
        code,
        type: payload.type,
        itemId: payload.itemId,
        itemName: item.name || item.title,
        routeId: route ? route.id : null,
        routeTitle: route ? route.title : null,
        date: payload.date || null,
        startTime: payload.startTime || null,
        durationHours: payload.durationHours ? Number(payload.durationHours) : item.durationHours || null,
        checkIn: payload.checkIn || null,
        checkOut: payload.checkOut || null,
        guests: Number(payload.guests),
        customerName: String(payload.customerName).trim(),
        customerPhone: String(payload.customerPhone).trim(),
        comment: String(payload.comment || '').trim(),
        addonIds: Array.isArray(payload.addonIds) ? payload.addonIds : [],
        basePrice: pricing.basePrice,
        addonsPrice: pricing.addonsPrice,
        totalPrice: pricing.totalPrice,
        unitsLabel: pricing.unitsLabel,
        status: BOOKING_STATUS.CONFIRMED,
        createdAt: new Date().toISOString(),
      };

      const saved = await insertBooking(newBooking);
      return res.status(201).json({ booking: saved });
    } catch (err) {
      return res.status(400).json({ error: err.message || 'Не удалось создать бронь' });
    }
  });

  app.patch('/api/bookings/:code/cancel', async (req, res) => {
    try {
      const code = String(req.params.code || '').trim().toUpperCase();
      const updated = await cancelBookingByCode(code);
      if (!updated) {
        return res.status(404).json({ error: 'Бронирование с таким кодом не найдено' });
      }
      return res.json({ booking: updated });
    } catch (err) {
      return res.status(500).json({ error: 'Не удалось отменить бронирование' });
    }
  });

  if (!process.env.VERCEL && fs.existsSync(DIST_DIR)) {
    app.use(express.static(DIST_DIR));
    app.get('/{*splat}', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      return res.sendFile(path.join(DIST_DIR, 'index.html'));
    });
  }

  return app;
}

const isDirectRun =
  process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);

if (isDirectRun) {
  const port = Number(process.env.PORT || 3001);
  ensureDatabaseReady()
    .then(() => {
      const app = createApp();
      app.listen(port, () => {
        console.log(`Birusa Bay server listening on http://localhost:${port} (PostgreSQL connected)`);
      });
    })
    .catch((err) => {
      console.error('Failed to initialize PostgreSQL database:', err.message);
      process.exit(1);
    });
}
