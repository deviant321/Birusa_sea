import { BOAT_ROUTES, MAP_POINTS, WEATHER_SNAPSHOT } from '../../server/data.js';
import {
  BOOKING_STATUS,
  calculateBookingPrice,
  findCatalogItem,
  generateConfirmationCode,
  getCatalog,
  hasBookingConflict,
  validateBookingInput,
} from '../../server/bookingLogic.js';
import type { Booking, BookingType, CatalogResponse } from '../types';

const STORAGE_KEY = 'birusa_demo_bookings_v1';

const SEED_BOOKINGS: Booking[] = [
  {
    id: 'seed-demo-1',
    code: 'BRS-482190',
    type: 'boat',
    itemId: 'boat-enisey-700',
    itemName: 'Катер «Енисей-700»',
    routeId: 'route-birusa-bay',
    routeTitle: 'Бирюсинский залив',
    date: '2026-12-10',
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
    status: 'confirmed',
    createdAt: '2026-12-01T10:20:00.000Z',
  },
  {
    id: 'seed-demo-2',
    code: 'BRS-739051',
    type: 'cabin',
    itemId: 'cabin-kedr-aframe',
    itemName: 'A-frame «Кедр»',
    checkIn: '2026-12-12',
    checkOut: '2026-12-14',
    guests: 2,
    customerName: 'Марина Соколова',
    customerPhone: '+7 (913) 550-88-41',
    comment: 'Годовщина, хотим чан к 20:00',
    addonIds: ['addon-tub-heating'],
    basePrice: 19600,
    addonsPrice: 3500,
    totalPrice: 23100,
    unitsLabel: '2 ноч. (будни: 0, вых.: 2)',
    status: 'confirmed',
    createdAt: '2026-12-02T14:10:00.000Z',
  },
];

function readMockBookings(): Booking[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(SEED_BOOKINGS));
      return [...SEED_BOOKINGS];
    }
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [...SEED_BOOKINGS];
  } catch {
    return [...SEED_BOOKINGS];
  }
}

function writeMockBookings(bookings: Booking[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(bookings));
  } catch {
    // Ignore storage quota / private mode errors
  }
}

export async function fetchCatalog(): Promise<CatalogResponse> {
  return {
    ...getCatalog(),
    mapPoints: MAP_POINTS,
    weather: WEATHER_SNAPSHOT,
  };
}

export async function fetchBookings(query = ''): Promise<Booking[]> {
  const bookings = readMockBookings();
  let filtered = bookings;
  if (query.trim()) {
    const q = query.trim().toLowerCase();
    const digitsQ = q.replace(/\D/g, '');
    filtered = bookings.filter((b) => {
      const codeMatch = b.code.toLowerCase().includes(q);
      const nameMatch = b.customerName.toLowerCase().includes(q);
      const phoneDigits = b.customerPhone.replace(/\D/g, '');
      const phoneMatch = digitsQ.length >= 4 && phoneDigits.includes(digitsQ);
      return codeMatch || nameMatch || phoneMatch;
    });
  }
  return filtered.slice().reverse();
}

export interface AvailabilityResponse {
  available?: boolean;
  busyRanges?: Array<{ checkIn: string; checkOut: string; code: string }>;
  busySlots?: Array<{ date: string; startTime: string; durationHours: number; guests: number }>;
}

export async function fetchAvailability(params: {
  type: BookingType;
  itemId: string;
  date?: string;
  checkIn?: string;
  checkOut?: string;
}): Promise<AvailabilityResponse> {
  const bookings = readMockBookings();
  const active = bookings.filter(
    (b) => b.status !== BOOKING_STATUS.CANCELLED && b.type === params.type && b.itemId === params.itemId
  );

  if (params.type === 'cabin') {
    const busyRanges = active.map((b) => ({
      checkIn: b.checkIn || '',
      checkOut: b.checkOut || '',
      code: b.code,
    }));
    const available =
      params.checkIn && params.checkOut
        ? !hasBookingConflict({ type: 'cabin', itemId: params.itemId, checkIn: params.checkIn, checkOut: params.checkOut }, bookings)
        : true;
    return { available, busyRanges };
  }

  if (params.type === 'boat' || params.type === 'leisure') {
    const dayBookings = params.date ? active.filter((b) => b.date === params.date) : active;
    const busySlots = dayBookings.map((b) => ({
      date: b.date || '',
      startTime: b.startTime || '',
      durationHours: b.durationHours || 1,
      guests: b.guests,
    }));
    return { busySlots };
  }

  throw new Error('Неизвестный тип объекта');
}

export interface CreateBookingPayload {
  type: BookingType;
  itemId: string;
  routeId?: string | null;
  date?: string;
  startTime?: string;
  durationHours?: number;
  checkIn?: string;
  checkOut?: string;
  guests: number;
  customerName: string;
  customerPhone: string;
  comment?: string;
  addonIds: string[];
}

export async function createBooking(payload: CreateBookingPayload): Promise<Booking> {
  const validationErrors = validateBookingInput(payload as unknown as Record<string, unknown>);
  if (validationErrors.length > 0) {
    throw new Error(validationErrors[0]);
  }

  const bookings = readMockBookings();
  if (hasBookingConflict(payload as unknown as Record<string, unknown>, bookings)) {
    throw new Error(
      payload.type === 'cabin'
        ? 'Выбранные даты для этого домика уже заняты. Пожалуйста, выберите другой период.'
        : 'Выбранное время уже занято или не хватает свободных мест. Выберите другой слот.'
    );
  }

  const pricing = calculateBookingPrice(payload);
  const item = findCatalogItem(payload.type, payload.itemId);
  if (!item) {
    throw new Error('Объект бронирования не найден');
  }

  const itemName = 'name' in item ? item.name : item.title;
  const itemDuration = 'durationHours' in item ? item.durationHours : null;
  const route = payload.routeId ? BOAT_ROUTES.find((r) => r.id === payload.routeId) : null;

  let code = generateConfirmationCode();
  while (bookings.some((b) => b.code === code)) {
    code = generateConfirmationCode();
  }

  const newBooking: Booking = {
    id: `bk-${Date.now()}`,
    code,
    type: payload.type,
    itemId: payload.itemId,
    itemName,
    routeId: route ? route.id : null,
    routeTitle: route ? route.title : null,
    date: payload.date || null,
    startTime: payload.startTime || null,
    durationHours: payload.durationHours ? Number(payload.durationHours) : itemDuration,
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

  bookings.push(newBooking);
  writeMockBookings(bookings);
  return newBooking;
}

export async function cancelBooking(code: string): Promise<Booking> {
  const bookings = readMockBookings();
  const idx = bookings.findIndex((b) => b.code.toLowerCase() === code.trim().toLowerCase());
  if (idx === -1) {
    throw new Error('Бронирование не найдено');
  }
  const updated: Booking = {
    ...bookings[idx],
    status: BOOKING_STATUS.CANCELLED,
    cancelledAt: new Date().toISOString(),
  };
  bookings[idx] = updated;
  writeMockBookings(bookings);
  return updated;
}
