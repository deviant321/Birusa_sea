import type { Addon, Boat, BoatRoute, Booking, BookingType, Cabin, LeisureItem } from '../src/types';

export const BOOKING_STATUS: {
  CONFIRMED: 'confirmed';
  CANCELLED: 'cancelled';
};

export function getCatalog(): {
  boats: Boat[];
  routes: BoatRoute[];
  cabins: Cabin[];
  leisure: LeisureItem[];
  addons: Record<BookingType, Addon[]>;
};

export function findCatalogItem(type: BookingType, itemId: string): (Boat | Cabin | LeisureItem) | null;

export function calculateBookingPrice(payload: {
  type: BookingType;
  itemId: string;
  checkIn?: string;
  checkOut?: string;
  durationHours?: number;
  guests?: number;
  addonIds?: string[];
}): {
  basePrice: number;
  addonsPrice: number;
  totalPrice: number;
  selectedAddons: Addon[];
  unitsLabel: string;
};

export function validateBookingInput(payload: Record<string, unknown>): string[];
export function hasBookingConflict(candidate: Record<string, unknown>, existingBookings: Booking[]): boolean;
export function generateConfirmationCode(): string;
