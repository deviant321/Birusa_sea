import { ADDONS, BOATS, BOAT_ROUTES, CABINS, LEISURE } from './data.js';

export const BOOKING_STATUS = {
  CONFIRMED: 'confirmed',
  CANCELLED: 'cancelled',
};

export function getCatalog() {
  return {
    boats: BOATS,
    routes: BOAT_ROUTES,
    cabins: CABINS,
    leisure: LEISURE,
    addons: ADDONS,
  };
}

export function parseDateOnly(dateStr) {
  if (typeof dateStr !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
    return null;
  }
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return null;
  }
  return dt;
}

export function diffNights(checkInStr, checkOutStr) {
  const start = parseDateOnly(checkInStr);
  const end = parseDateOnly(checkOutStr);
  if (!start || !end) return 0;
  return Math.round((end.getTime() - start.getTime()) / (1000 * 60 * 60 * 24));
}

export function isWeekendNight(dateUtc) {
  const day = dateUtc.getUTCDay(); // 5 = Fri, 6 = Sat
  return day === 5 || day === 6;
}

export function parseTimeToHours(timeStr) {
  if (typeof timeStr !== 'string' || !/^\d{2}:\d{2}$/.test(timeStr)) return null;
  const [hh, mm] = timeStr.split(':').map(Number);
  if (hh < 0 || hh > 23 || mm < 0 || mm > 59) return null;
  return hh + mm / 60;
}

export function findCatalogItem(type, itemId) {
  if (type === 'boat') return BOATS.find((b) => b.id === itemId) || null;
  if (type === 'cabin') return CABINS.find((c) => c.id === itemId) || null;
  if (type === 'leisure') return LEISURE.find((l) => l.id === itemId) || null;
  return null;
}

export function calculateBookingPrice(payload) {
  const { type, itemId, checkIn, checkOut, durationHours, guests, addonIds = [] } = payload;
  const item = findCatalogItem(type, itemId);
  if (!item) {
    throw new Error('Выбранный объект не найден в каталоге');
  }

  let basePrice = 0;
  let unitsLabel = '';

  if (type === 'cabin') {
    const nights = diffNights(checkIn, checkOut);
    if (nights < 1) {
      throw new Error('Дата выезда должна быть позже даты заезда');
    }
    const start = parseDateOnly(checkIn);
    let weekdayNights = 0;
    let weekendNights = 0;
    for (let i = 0; i < nights; i += 1) {
      const cur = new Date(start.getTime() + i * 86400000);
      if (isWeekendNight(cur)) {
        weekendNights += 1;
        basePrice += item.weekendPricePerNight;
      } else {
        weekdayNights += 1;
        basePrice += item.pricePerNight;
      }
    }
    unitsLabel = `${nights} ноч. (будни: ${weekdayNights}, вых.: ${weekendNights})`;
  } else if (type === 'boat') {
    const hrs = Number(durationHours);
    if (!Number.isFinite(hrs) || hrs < item.minHours || hrs > 12) {
      throw new Error(`Минимальная аренда для этого судна — ${item.minHours} ч.`);
    }
    basePrice = item.hourlyPrice * hrs;
    unitsLabel = `${hrs} ч. × ${item.hourlyPrice.toLocaleString('ru-RU')} ₽`;
  } else if (type === 'leisure') {
    const guestCount = Number(guests || 1);
    const perPerson = item.id === 'leisure-sup-kayak' || item.id === 'leisure-beach-daypass';
    if (perPerson) {
      basePrice = item.price * guestCount;
      unitsLabel = `${guestCount} гост. × ${item.price.toLocaleString('ru-RU')} ₽`;
    } else {
      const hrs = Number(durationHours || item.durationHours);
      const sessions = Math.max(1, Math.round(hrs / item.durationHours));
      basePrice = item.price * sessions;
      unitsLabel = `${sessions} × ${item.unit}`;
    }
  }

  const availableAddons = ADDONS[type] || [];
  const selectedAddons = availableAddons.filter((a) => addonIds.includes(a.id));
  const addonsPrice = selectedAddons.reduce((sum, a) => sum + a.price, 0);

  return {
    basePrice,
    addonsPrice,
    totalPrice: basePrice + addonsPrice,
    selectedAddons,
    unitsLabel,
  };
}

export function validateBookingInput(payload) {
  const errors = [];
  const { type, itemId, customerName, customerPhone, guests } = payload;

  if (!['boat', 'cabin', 'leisure'].includes(type)) {
    errors.push('Неверный тип бронирования');
  }
  const item = findCatalogItem(type, itemId);
  if (!item) {
    errors.push('Объект бронирования не найден');
  }

  if (!customerName || String(customerName).trim().length < 2) {
    errors.push('Укажите имя для оформления брони');
  }
  const digits = String(customerPhone || '').replace(/\D/g, '');
  if (digits.length < 10) {
    errors.push('Укажите корректный номер телефона (от 10 цифр)');
  }

  const guestCount = Number(guests);
  const maxCap = item ? item.capacity || item.maxGuests : 10;
  if (!Number.isFinite(guestCount) || guestCount < 1 || guestCount > maxCap) {
    errors.push(`Допустимое число гостей: от 1 до ${maxCap}`);
  }

  if (type === 'cabin') {
    const nights = diffNights(payload.checkIn, payload.checkOut);
    if (nights < 1 || nights > 30) {
      errors.push('Выберите корректные даты заезда и выезда (от 1 до 30 ночей)');
    }
  } else {
    if (!parseDateOnly(payload.date)) {
      errors.push('Выберите корректную дату');
    }
    const startH = parseTimeToHours(payload.startTime);
    if (startH === null || startH < 6 || startH > 21) {
      errors.push('Время старта доступно с 06:00 до 21:00');
    }
    if (type === 'boat' && item) {
      const hrs = Number(payload.durationHours);
      if (!Number.isFinite(hrs) || hrs < item.minHours || hrs > 12) {
        errors.push(`Длительность прогулки: от ${item.minHours} до 12 часов`);
      }
    }
  }

  return errors;
}

export function hasBookingConflict(candidate, existingBookings) {
  const active = existingBookings.filter(
    (b) => b.status !== BOOKING_STATUS.CANCELLED && b.type === candidate.type && b.itemId === candidate.itemId
  );

  if (candidate.type === 'cabin') {
    const candStart = parseDateOnly(candidate.checkIn)?.getTime();
    const candEnd = parseDateOnly(candidate.checkOut)?.getTime();
    if (!candStart || !candEnd) return false;

    return active.some((b) => {
      const bStart = parseDateOnly(b.checkIn)?.getTime();
      const bEnd = parseDateOnly(b.checkOut)?.getTime();
      if (!bStart || !bEnd) return false;
      // [start, end) half-open interval so checkout date === next check-in date is allowed
      return candStart < bEnd && bStart < candEnd;
    });
  }

  if (candidate.type === 'boat') {
    const candStart = parseTimeToHours(candidate.startTime);
    const candEnd = candStart + Number(candidate.durationHours) + 0.5; // 30m pier turnaround
    return active.some((b) => {
      if (b.date !== candidate.date) return false;
      const bStart = parseTimeToHours(b.startTime);
      const bEnd = bStart + Number(b.durationHours) + 0.5;
      return candStart < bEnd && bStart < candEnd;
    });
  }

  if (candidate.type === 'leisure') {
    const item = findCatalogItem('leisure', candidate.itemId);
    const isSharedPool =
      candidate.itemId === 'leisure-sup-kayak' || candidate.itemId === 'leisure-beach-daypass';
    const candStart = parseTimeToHours(candidate.startTime);
    const candDuration = Number(candidate.durationHours || item?.durationHours || 2);
    const candEnd = candStart + candDuration;

    const overlapping = active.filter((b) => {
      if (b.date !== candidate.date) return false;
      const bStart = parseTimeToHours(b.startTime);
      const bEnd = bStart + Number(b.durationHours || item?.durationHours || 2);
      return candStart < bEnd && bStart < candEnd;
    });

    if (!isSharedPool) {
      return overlapping.length > 0;
    }

    const bookedGuests = overlapping.reduce((sum, b) => sum + Number(b.guests || 0), 0);
    return bookedGuests + Number(candidate.guests || 0) > (item?.maxGuests || 10);
  }

  return false;
}

export function generateConfirmationCode() {
  const digits = Math.floor(100000 + Math.random() * 900000);
  return `BRS-${digits}`;
}
