export type BookingType = 'boat' | 'cabin' | 'leisure';

export interface BoatRoute {
  id: string;
  title: string;
  durationHours: number;
  distanceKm: number;
  badge: string;
  description: string;
  waypoints: string[];
}

export interface Boat {
  id: string;
  name: string;
  category: string;
  capacity: number;
  hourlyPrice: number;
  minHours: number;
  speedKmh: number;
  lengthM: number;
  captainIncluded: boolean;
  pier: string;
  image: string;
  badge: string;
  description: string;
  highlights: string[];
  recommendedRouteId: string;
}

export interface Cabin {
  id: string;
  name: string;
  type: string;
  maxGuests: number;
  bedrooms: number;
  areaSqm: number;
  pricePerNight: number;
  weekendPricePerNight: number;
  image: string;
  badge: string;
  petFriendly: boolean;
  description: string;
  amenities: string[];
}

export interface LeisureItem {
  id: string;
  title: string;
  subtitle: string;
  unit: string;
  durationHours: number;
  price: number;
  maxGuests: number;
  image: string;
  badge: string;
  highlights: string[];
}

export interface Addon {
  id: string;
  title: string;
  price: number;
}

export interface MapPoint {
  id: string;
  name: string;
  x: number;
  y: number;
  boatMinutes: number;
  tag: string;
  description: string;
  recommendedBoatId: string;
}

export interface WeatherSnapshot {
  waterTempC: number;
  airTempC: number;
  windMs: number;
  waveState: string;
  sunsetTime: string;
}

export interface CatalogResponse {
  boats: Boat[];
  routes: BoatRoute[];
  cabins: Cabin[];
  leisure: LeisureItem[];
  addons: Record<BookingType, Addon[]>;
  mapPoints: MapPoint[];
  weather: WeatherSnapshot;
}

export interface Booking {
  id: string;
  code: string;
  type: BookingType;
  itemId: string;
  itemName: string;
  routeId?: string | null;
  routeTitle?: string | null;
  date?: string | null;
  startTime?: string | null;
  durationHours?: number | null;
  checkIn?: string | null;
  checkOut?: string | null;
  guests: number;
  customerName: string;
  customerPhone: string;
  comment?: string;
  addonIds: string[];
  basePrice: number;
  addonsPrice: number;
  totalPrice: number;
  unitsLabel?: string;
  status: 'confirmed' | 'cancelled';
  createdAt: string;
  cancelledAt?: string;
}

export interface BookingDraft {
  type: BookingType;
  itemId: string;
  routeId?: string;
  date?: string;
  startTime?: string;
  durationHours?: number;
  checkIn?: string;
  checkOut?: string;
  guests?: number;
}
