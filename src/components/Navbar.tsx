import { CalendarCheck2, Compass, Home, Waves } from 'lucide-react';
import type { WeatherSnapshot } from '../types';

interface NavbarProps {
  weather: WeatherSnapshot | null;
  activeBookingsCount: number;
  onOpenMyBookings: () => void;
}

export function Navbar({ weather, activeBookingsCount, onOpenMyBookings }: NavbarProps) {
  return (
    <header className="sticky top-0 z-40 border-b border-taiga-900/10 bg-sand-50/90 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-2.5 sm:px-6 lg:px-8">
        <a href="#top" className="flex items-center gap-3 group">
          <img
            src="/images/logo-24more.jpg"
            alt="24 Море — Красноярское море"
            className="h-11 w-11 rounded-full bg-white object-cover ring-2 ring-taiga-900/15 shadow-sm transition-transform group-hover:scale-105"
          />
          <div>
            <div className="font-display text-2xl font-bold leading-none tracking-tight text-taiga-950">
              24 Море
            </div>
            <div className="mt-0.5 text-[11px] font-semibold uppercase tracking-widest text-cedar-600">
              На море без перелётов
            </div>
          </div>
        </a>

        <nav className="hidden items-center gap-7 text-sm font-medium text-taiga-800 md:flex">
          <a href="#boats" className="flex items-center gap-1.5 transition hover:text-cedar-600">
            <Compass className="h-4 w-4 text-cedar-500" />
            Прогулки по воде
          </a>
          <a href="#cabins" className="flex items-center gap-1.5 transition hover:text-cedar-600">
            <Home className="h-4 w-4 text-cedar-500" />
            Проживание
          </a>
          <a href="#leisure" className="flex items-center gap-1.5 transition hover:text-cedar-600">
            <Waves className="h-4 w-4 text-cedar-500" />
            Досуг и баня
          </a>
          <a href="#map" className="transition hover:text-cedar-600">
            Карта акватории
          </a>
        </nav>

        <div className="flex items-center gap-3">
          {weather && (
            <div className="hidden items-center gap-2 rounded-full border border-sea-600/20 bg-sea-100/70 px-3 py-1.5 text-xs font-medium text-sea-900 xl:flex">
              <span className="inline-block h-2 w-2 rounded-full bg-emerald-500" />
              <span>Вода +{weather.waterTempC}°C</span>
              <span className="text-sea-600/60">•</span>
              <span>Воздух +{weather.airTempC}°C</span>
            </div>
          )}

          <button
            type="button"
            onClick={onOpenMyBookings}
            className="inline-flex items-center gap-2 rounded-full bg-taiga-900 px-4 py-2 text-sm font-semibold text-sand-50 shadow-sm transition hover:bg-taiga-800"
          >
            <CalendarCheck2 className="h-4 w-4 text-cedar-300" />
            <span>Мои брони</span>
            {activeBookingsCount > 0 && (
              <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-cedar-500 px-1.5 text-xs font-bold text-white">
                {activeBookingsCount}
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}
