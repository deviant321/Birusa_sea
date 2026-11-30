import type { Booking, BookingType, CatalogResponse } from '../types';

export async function fetchCatalog(): Promise<CatalogResponse> {
  const res = await fetch('/api/catalog');
  if (!res.ok) throw new Error('Не удалось загрузить каталог');
  return res.json();
}

export async function fetchBookings(query = ''): Promise<Booking[]> {
  const url = query.trim()
    ? `/api/bookings?query=${encodeURIComponent(query.trim())}`
    : '/api/bookings';
  const res = await fetch(url);
  if (!res.ok) throw new Error('Не удалось загрузить список бронирований');
  const data = await res.json();
  return data.bookings || [];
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
  const search = new URLSearchParams();
  search.set('type', params.type);
  search.set('itemId', params.itemId);
  if (params.date) search.set('date', params.date);
  if (params.checkIn) search.set('checkIn', params.checkIn);
  if (params.checkOut) search.set('checkOut', params.checkOut);
  const res = await fetch(`/api/availability?${search.toString()}`);
  if (!res.ok) throw new Error('Ошибка проверки расписания');
  return res.json();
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
  const res = await fetch('/api/bookings', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Не удалось оформить бронирование');
  }
  return data.booking;
}

export async function cancelBooking(code: string): Promise<Booking> {
  const res = await fetch(`/api/bookings/${encodeURIComponent(code)}/cancel`, {
    method: 'PATCH',
  });
  const data = await res.json();
  if (!res.ok) {
    throw new Error(data.error || 'Не удалось отменить бронь');
  }
  return data.booking;
}
