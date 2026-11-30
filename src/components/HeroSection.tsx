import { useState } from 'react';
import { Anchor, ArrowRight, Calendar, Home, Sparkles, Sun, Users, Waves } from 'lucide-react';
import type { Boat, BookingDraft, BookingType, Cabin, LeisureItem, WeatherSnapshot } from '../types';
import { offsetIsoDate } from '../utils/format';

interface HeroSectionProps {
  boats: Boat[];
  cabins: Cabin[];
  leisure: LeisureItem[];
  weather: WeatherSnapshot | null;
  onQuickBook: (draft: BookingDraft) => void;
}

export function HeroSection({ boats, cabins, leisure, weather, onQuickBook }: HeroSectionProps) {
  const [tab, setTab] = useState<BookingType>('boat');
  const [boatId, setBoatId] = useState(boats[0]?.id || 'boat-enisey-700');
  const [cabinId, setCabinId] = useState(cabins[0]?.id || 'cabin-kedr-aframe');
  const [leisureId, setLeisureId] = useState(leisure[0]?.id || 'leisure-floating-banya');

  const [date, setDate] = useState(offsetIsoDate(1));
  const [startTime, setStartTime] = useState('12:30');
  const [checkIn, setCheckIn] = useState(offsetIsoDate(1));
  const [checkOut, setCheckOut] = useState(offsetIsoDate(3));
  const [guests, setGuests] = useState(4);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (tab === 'boat') {
      const selected = boats.find((b) => b.id === boatId) || boats[0];
      onQuickBook({
        type: 'boat',
        itemId: selected?.id || boatId,
        routeId: selected?.recommendedRouteId,
        date,
        startTime,
        durationHours: selected?.minHours || 3,
        guests: Math.min(guests, selected?.capacity || 6),
      });
    } else if (tab === 'cabin') {
      const selected = cabins.find((c) => c.id === cabinId) || cabins[0];
      onQuickBook({
        type: 'cabin',
        itemId: selected?.id || cabinId,
        checkIn,
        checkOut,
        guests: Math.min(guests, selected?.maxGuests || 4),
      });
    } else {
      const selected = leisure.find((l) => l.id === leisureId) || leisure[0];
      onQuickBook({
        type: 'leisure',
        itemId: selected?.id || leisureId,
        date,
        startTime,
        durationHours: selected?.durationHours || 2,
        guests: Math.min(guests, selected?.maxGuests || 6),
      });
    }
  };

  return (
    <section id="top" className="relative overflow-hidden bg-taiga-950 text-sand-50">
      <div className="absolute inset-0">
        <img
          src="/images/hero-krasnoyarsk.jpg"
          alt="Красноярское водохранилище — скалы, сосновый берег и катера"
          className="h-full w-full object-cover object-center opacity-75"
        />
        <div className="absolute inset-0 bg-gradient-to-b from-taiga-950/75 via-taiga-950/45 to-taiga-950/90" />
      </div>

      <div className="relative mx-auto max-w-7xl px-4 pb-16 pt-16 sm:px-6 lg:px-8 lg:pb-24 lg:pt-24">
        <div className="max-w-3xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-4 py-1.5 text-xs font-semibold uppercase tracking-widest text-cedar-300 backdrop-blur-md">
            <Sparkles className="h-3.5 w-3.5" />
            40 минут от Красноярска • Залив Шумиха и Бирюса
          </div>

          <h1 className="mt-6 font-display text-4xl font-semibold leading-[1.05] tracking-tight text-white sm:text-6xl lg:text-7xl">
            Красноярское море: катера, тёплые домики и тишина тайги
          </h1>

          <p className="mt-5 max-w-2xl text-base leading-relaxed text-sand-100/90 sm:text-lg">
            Отправляйтесь на скоростном катере к Царским воротам, просыпайтесь в панорамном A-frame
            с кедровым чаном или приезжайте просто отдохнуть на день — в плавучую баню, на SUP и к
            мангалу у самой воды.
          </p>

          {weather && (
            <div className="mt-6 flex flex-wrap items-center gap-4 text-xs text-sand-100/85 sm:text-sm">
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                <Sun className="h-4 w-4 text-amber-300" />
                Воздух +{weather.airTempC}°C • Закат в {weather.sunsetTime}
              </span>
              <span className="inline-flex items-center gap-1.5 rounded-lg bg-white/10 px-3 py-1.5 backdrop-blur-sm">
                <Waves className="h-4 w-4 text-sky-300" />
                Вода +{weather.waterTempC}°C • {weather.waveState}
              </span>
            </div>
          )}
        </div>

        {/* Interactive Quick Booking Widget */}
        <div className="mt-10 rounded-2xl border border-white/15 bg-sand-50 p-3 text-taiga-950 shadow-2xl sm:p-5">
          <div className="flex flex-wrap gap-2 border-b border-taiga-900/10 pb-3">
            <button
              type="button"
              onClick={() => setTab('boat')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'boat'
                  ? 'bg-taiga-900 text-white shadow-sm'
                  : 'bg-sand-100 text-taiga-800 hover:bg-sand-200'
              }`}
            >
              <Anchor className="h-4 w-4" />
              Прогулка на катере
            </button>
            <button
              type="button"
              onClick={() => setTab('cabin')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'cabin'
                  ? 'bg-taiga-900 text-white shadow-sm'
                  : 'bg-sand-100 text-taiga-800 hover:bg-sand-200'
              }`}
            >
              <Home className="h-4 w-4" />
              Аренда домика
            </button>
            <button
              type="button"
              onClick={() => setTab('leisure')}
              className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-semibold transition ${
                tab === 'leisure'
                  ? 'bg-taiga-900 text-white shadow-sm'
                  : 'bg-sand-100 text-taiga-800 hover:bg-sand-200'
              }`}
            >
              <Waves className="h-4 w-4" />
              Просто отдых (баня, SUP, пляж)
            </button>
          </div>

          <form onSubmit={handleSubmit} className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-12">
            {tab === 'boat' && (
              <>
                <div className="lg:col-span-4">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Катер или яхта
                  </label>
                  <select
                    value={boatId}
                    onChange={(e) => setBoatId(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium text-taiga-950 focus:border-cedar-500 focus:outline-none"
                  >
                    {boats.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} (до {b.capacity} чел. • {b.hourlyPrice.toLocaleString('ru-RU')} ₽/ч)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Дата выхода
                  </label>
                  <div className="relative">
                    <Calendar className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-taiga-700" />
                    <input
                      type="date"
                      value={date}
                      min={offsetIsoDate(0)}
                      onChange={(e) => setDate(e.target.value)}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white py-2.5 pl-9 pr-3 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    />
                  </div>
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Отправление
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  >
                    {['06:00', '09:00', '12:30', '16:00', '19:30'].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            {tab === 'cabin' && (
              <>
                <div className="lg:col-span-4">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Домик или шале
                  </label>
                  <select
                    value={cabinId}
                    onChange={(e) => setCabinId(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium text-taiga-950 focus:border-cedar-500 focus:outline-none"
                  >
                    {cabins.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name} (до {c.maxGuests} чел. • от {c.pricePerNight.toLocaleString('ru-RU')} ₽)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Заезд
                  </label>
                  <input
                    type="date"
                    value={checkIn}
                    min={offsetIsoDate(0)}
                    onChange={(e) => {
                      setCheckIn(e.target.value);
                      if (e.target.value >= checkOut) {
                        const dt = new Date(`${e.target.value}T00:00:00Z`);
                        dt.setUTCDate(dt.getUTCDate() + 2);
                        setCheckOut(dt.toISOString().slice(0, 10));
                      }
                    }}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Выезд
                  </label>
                  <input
                    type="date"
                    value={checkOut}
                    min={checkIn}
                    onChange={(e) => setCheckOut(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  />
                </div>
              </>
            )}

            {tab === 'leisure' && (
              <>
                <div className="lg:col-span-4">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Формат отдыха
                  </label>
                  <select
                    value={leisureId}
                    onChange={(e) => setLeisureId(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium text-taiga-950 focus:border-cedar-500 focus:outline-none"
                  >
                    {leisure.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title} ({l.price.toLocaleString('ru-RU')} ₽)
                      </option>
                    ))}
                  </select>
                </div>
                <div className="lg:col-span-3">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Дата визита
                  </label>
                  <input
                    type="date"
                    value={date}
                    min={offsetIsoDate(0)}
                    onChange={(e) => setDate(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  />
                </div>
                <div className="lg:col-span-2">
                  <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Время
                  </label>
                  <select
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  >
                    {['10:00', '12:30', '15:00', '18:00', '20:00'].map((t) => (
                      <option key={t} value={t}>
                        {t}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            )}

            <div className="lg:col-span-1">
              <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                Гостей
              </label>
              <div className="relative">
                <Users className="pointer-events-none absolute left-2.5 top-3 h-4 w-4 text-taiga-700" />
                <input
                  type="number"
                  min={1}
                  max={12}
                  value={guests}
                  onChange={(e) => setGuests(Math.max(1, Number(e.target.value)))}
                  className="w-full rounded-xl border border-taiga-900/15 bg-white py-2.5 pl-8 pr-2 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="flex items-end lg:col-span-2">
              <button
                type="submit"
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cedar-500 px-4 py-2.5 text-sm font-bold text-white shadow-md transition hover:bg-cedar-600"
              >
                <span>Забронировать</span>
                <ArrowRight className="h-4 w-4" />
              </button>
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}
