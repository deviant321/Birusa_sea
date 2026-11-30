import { useState } from 'react';
import { Anchor, Clock, Compass, Gauge, MapPin, ShieldCheck, Users } from 'lucide-react';
import type { Boat, BoatRoute, BookingDraft } from '../types';
import { formatRub } from '../utils/format';

interface BoatsSectionProps {
  boats: Boat[];
  routes: BoatRoute[];
  onBookBoat: (draft: BookingDraft) => void;
}

export function BoatsSection({ boats, routes, onBookBoat }: BoatsSectionProps) {
  const [selectedRouteId, setSelectedRouteId] = useState<string>(routes[0]?.id || 'route-birusa-gates');
  const activeRoute = routes.find((r) => r.id === selectedRouteId) || routes[0];

  return (
    <section id="boats" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cedar-600">
            <Compass className="h-4 w-4" />
            Водные прогулки с капитаном
          </span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-taiga-950 sm:text-5xl">
            Флот и маршруты по заливам
          </h2>
        </div>
        <p className="max-w-md text-sm text-taiga-800/85">
          Все суда сертифицированы ГИМС, укомплектованы жилетами и выходят с нашего закрытого пирса
          в бухте Шумиха.
        </p>
      </div>

      {/* Scenic Route Selector */}
      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {routes.map((route) => {
          const isSelected = route.id === selectedRouteId;
          return (
            <button
              key={route.id}
              type="button"
              onClick={() => setSelectedRouteId(route.id)}
              className={`flex flex-col justify-between rounded-2xl border p-4 text-left transition ${
                isSelected
                  ? 'border-taiga-900 bg-taiga-900 text-sand-50 shadow-lg'
                  : 'border-taiga-900/10 bg-white text-taiga-950 hover:border-cedar-500/50'
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                      isSelected ? 'bg-cedar-500 text-white' : 'bg-cedar-100 text-cedar-600'
                    }`}
                  >
                    {route.badge}
                  </span>
                  <span className={`text-xs font-medium ${isSelected ? 'text-sand-200' : 'text-taiga-700'}`}>
                    {route.durationHours} ч • {route.distanceKm} км
                  </span>
                </div>
                <h3 className="mt-3 font-display text-xl font-semibold leading-snug">{route.title}</h3>
                <p className={`mt-1.5 text-xs leading-relaxed ${isSelected ? 'text-sand-100/80' : 'text-taiga-800/75'}`}>
                  {route.description}
                </p>
              </div>

              <div className="mt-4 flex flex-wrap gap-1.5">
                {route.waypoints.map((wp) => (
                  <span
                    key={wp}
                    className={`rounded-md px-2 py-0.5 text-[11px] ${
                      isSelected ? 'bg-white/10 text-sand-100' : 'bg-sand-100 text-taiga-800'
                    }`}
                  >
                    {wp}
                  </span>
                ))}
              </div>
            </button>
          );
        })}
      </div>

      {/* Fleet Grid */}
      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        {boats.map((boat) => {
          const duration = Math.max(boat.minHours, activeRoute?.durationHours || boat.minHours);
          const estimatedPrice = boat.hourlyPrice * duration;

          return (
            <article
              key={boat.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-taiga-900/10 bg-white shadow-sm transition hover:shadow-xl"
            >
              <div className="relative h-60 overflow-hidden bg-sea-900">
                <img
                  src={boat.image}
                  alt={boat.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-taiga-950/75 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/90 px-3 py-1 text-xs font-bold text-taiga-950 shadow-sm">
                  {boat.badge}
                </span>
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <div className="text-xs font-medium text-cedar-300">{boat.category}</div>
                    <h3 className="font-display text-2xl font-bold">{boat.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{formatRub(boat.hourlyPrice)}</div>
                    <div className="text-[11px] text-sand-200">за час (мин. {boat.minHours} ч.)</div>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap gap-3 text-xs font-medium text-taiga-800">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2.5 py-1">
                      <Users className="h-3.5 w-3.5 text-cedar-600" />
                      до {boat.capacity} гостей
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2.5 py-1">
                      <Gauge className="h-3.5 w-3.5 text-cedar-600" />
                      до {boat.speedKmh} км/ч • {boat.lengthM} м
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2.5 py-1">
                      <MapPin className="h-3.5 w-3.5 text-cedar-600" />
                      {boat.pier}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-taiga-800/85">{boat.description}</p>

                  <div className="mt-4 grid grid-cols-2 gap-2">
                    {boat.highlights.map((h) => (
                      <div key={h} className="flex items-center gap-1.5 text-xs text-taiga-900">
                        <ShieldCheck className="h-3.5 w-3.5 shrink-0 text-emerald-600" />
                        <span>{h}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between gap-4 border-t border-taiga-900/10 pt-4">
                  <div className="text-xs text-taiga-700">
                    <div className="flex items-center gap-1 font-semibold text-taiga-950">
                      <Clock className="h-3.5 w-3.5 text-cedar-500" />
                      Маршрут «{activeRoute?.title}»
                    </div>
                    <div className="mt-0.5">
                      {duration} ч. ≈ <strong className="text-taiga-950">{formatRub(estimatedPrice)}</strong>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onBookBoat({
                        type: 'boat',
                        itemId: boat.id,
                        routeId: activeRoute?.id,
                        durationHours: duration,
                        guests: Math.min(4, boat.capacity),
                      })
                    }
                    className="inline-flex shrink-0 items-center gap-2 rounded-xl bg-taiga-900 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-cedar-500"
                  >
                    <Anchor className="h-4 w-4" />
                    Выбрать время
                  </button>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </section>
  );
}
