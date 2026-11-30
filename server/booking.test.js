import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKING_STATUS,
  calculateBookingPrice,
  hasBookingConflict,
  validateBookingInput,
} from './bookingLogic.js';

test('calculateBookingPrice computes weekday and weekend cabin nights accurately', () => {
  // 2026-12-04 is Friday (weekend), 2026-12-05 is Saturday (weekend), 2026-12-06 is Sunday (weekday)
  const price = calculateBookingPrice({
    type: 'cabin',
    itemId: 'cabin-kedr-aframe', // weekday 9800, weekend 12400
    checkIn: '2026-12-04',
    checkOut: '2026-12-07',
    guests: 2,
    addonIds: ['addon-tub-heating'], // 3500
  });

  assert.equal(price.basePrice, 12400 + 12400 + 9800);
  assert.equal(price.addonsPrice, 3500);
  assert.equal(price.totalPrice, 38100);
});

test('hasBookingConflict allows back-to-back cabin check-out and check-in on same day', () => {
  const existing = [
    {
      type: 'cabin',
      itemId: 'cabin-kedr-aframe',
      checkIn: '2026-07-10',
      checkOut: '2026-07-12',
      status: BOOKING_STATUS.CONFIRMED,
    },
  ];

  assert.equal(
    hasBookingConflict(
      { type: 'cabin', itemId: 'cabin-kedr-aframe', checkIn: '2026-07-12', checkOut: '2026-07-14' },
      existing
    ),
    false
  );

  assert.equal(
    hasBookingConflict(
      { type: 'cabin', itemId: 'cabin-kedr-aframe', checkIn: '2026-07-11', checkOut: '2026-07-13' },
      existing
    ),
    true
  );
});

test('hasBookingConflict enforces boat turnaround buffer and ignores cancelled bookings', () => {
  const existing = [
    {
      type: 'boat',
      itemId: 'boat-enisey-700',
      date: '2026-07-15',
      startTime: '10:00',
      durationHours: 2, // occupies 10:00 - 12:30 with 30m turnaround
      status: BOOKING_STATUS.CONFIRMED,
    },
    {
      type: 'boat',
      itemId: 'boat-enisey-700',
      date: '2026-07-15',
      startTime: '16:00',
      durationHours: 3,
      status: BOOKING_STATUS.CANCELLED,
    },
  ];

  // 12:15 conflicts with 12:30 turnaround end
  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-enisey-700', date: '2026-07-15', startTime: '12:15', durationHours: 2 },
      existing
    ),
    true
  );

  // 12:30 is available
  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-enisey-700', date: '2026-07-15', startTime: '12:30', durationHours: 2 },
      existing
    ),
    false
  );

  // 16:00 was cancelled so it is available
  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-enisey-700', date: '2026-07-15', startTime: '16:00', durationHours: 2 },
      existing
    ),
    false
  );
});

test('validateBookingInput enforces guest capacity and boat minimum duration', () => {
  const errors = validateBookingInput({
    type: 'boat',
    itemId: 'boat-taiga-yacht', // minHours: 3, capacity: 10
    date: '2026-07-20',
    startTime: '12:00',
    durationHours: 2,
    guests: 12,
    customerName: 'Иван',
    customerPhone: '+7 902 123-45-67',
  });

  assert.equal(errors.length, 2);
});
