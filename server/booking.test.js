import test from 'node:test';
import assert from 'node:assert/strict';
import {
  BOOKING_STATUS,
  calculateBookingPrice,
  hasBookingConflict,
  validateBookingInput,
} from './bookingLogic.js';

test('calculateBookingPrice computes cabin nights and addons accurately', () => {
  const price = calculateBookingPrice({
    type: 'cabin',
    itemId: 'cabin-beregovaya-villa', // 12000/night
    checkIn: '2026-12-04',
    checkOut: '2026-12-07',
    guests: 4,
    addonIds: ['addon-banya-session'], // 4000
  });

  assert.equal(price.basePrice, 36000);
  assert.equal(price.addonsPrice, 4000);
  assert.equal(price.totalPrice, 40000);
});

test('hasBookingConflict allows back-to-back cabin check-out and check-in on same day', () => {
  const existing = [
    {
      type: 'cabin',
      itemId: 'cabin-beregovaya-villa',
      checkIn: '2026-07-10',
      checkOut: '2026-07-12',
      status: BOOKING_STATUS.CONFIRMED,
    },
  ];

  assert.equal(
    hasBookingConflict(
      { type: 'cabin', itemId: 'cabin-beregovaya-villa', checkIn: '2026-07-12', checkOut: '2026-07-14' },
      existing
    ),
    false
  );

  assert.equal(
    hasBookingConflict(
      { type: 'cabin', itemId: 'cabin-beregovaya-villa', checkIn: '2026-07-11', checkOut: '2026-07-13' },
      existing
    ),
    true
  );
});

test('hasBookingConflict enforces boat turnaround buffer and ignores cancelled bookings', () => {
  const existing = [
    {
      type: 'boat',
      itemId: 'boat-celebrity-200',
      date: '2026-07-15',
      startTime: '10:00',
      durationHours: 2, // occupies 10:00 - 12:30 with 30m turnaround
      status: BOOKING_STATUS.CONFIRMED,
    },
    {
      type: 'boat',
      itemId: 'boat-celebrity-200',
      date: '2026-07-15',
      startTime: '16:00',
      durationHours: 3,
      status: BOOKING_STATUS.CANCELLED,
    },
  ];

  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-celebrity-200', date: '2026-07-15', startTime: '12:15', durationHours: 2 },
      existing
    ),
    true
  );

  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-celebrity-200', date: '2026-07-15', startTime: '12:30', durationHours: 2 },
      existing
    ),
    false
  );

  assert.equal(
    hasBookingConflict(
      { type: 'boat', itemId: 'boat-celebrity-200', date: '2026-07-15', startTime: '16:00', durationHours: 2 },
      existing
    ),
    false
  );
});

test('validateBookingInput enforces guest capacity and required fields', () => {
  const errors = validateBookingInput({
    type: 'boat',
    itemId: 'boat-yamaha-fr21', // capacity: 5
    date: '2026-07-20',
    startTime: '12:00',
    durationHours: 2,
    guests: 8,
    customerName: 'Иван',
    customerPhone: '+7 999 440-65-57',
  });

  assert.equal(errors.length, 1);
});
