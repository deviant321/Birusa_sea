import { useState } from 'react';
import { Calendar, Check, Home, Maximize2, PawPrint, Users } from 'lucide-react';
import type { BookingDraft, Cabin } from '../types';
import { formatRub } from '../utils/format';

interface CabinsSectionProps {
  cabins: Cabin[];
  onBookCabin: (draft: BookingDraft) => void;
}

type CabinFilter = 'all' | 'small' | 'large' | 'pets';

export function CabinsSection({ cabins, onBookCabin }: CabinsSectionProps) {
  const [filter, setFilter] = useState<CabinFilter>('all');

  const filtered = cabins.filter((c) => {
    if (filter === 'small') return c.maxGuests <= 4;
    if (filter === 'large') return c.maxGuests >= 6;
    if (filter === 'pets') return c.petFriendly;
    return true;
  });

  return (
    <section id="cabins" className="border-y border-taiga-900/10 bg-sand-100/70 py-16 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cedar-600">
              <Home className="h-4 w-4" />
              Проживание на берегу
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold text-taiga-950 sm:text-5xl">
              Домики и шале среди сосен
            </h2>
          </div>

          <div className="flex flex-wrap gap-2">
            {(
              [
                ['all', 'Все домики'],
                ['small', 'Для 2–4 гостей'],
                ['large', 'Для компании (6–8)'],
                ['pets', 'Можно с питомцем'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() => setFilter(key)}
                className={`rounded-full px-4 py-1.5 text-xs font-semibold transition ${
                  filter === key
                    ? 'bg-taiga-900 text-white'
                    : 'border border-taiga-900/15 bg-white text-taiga-800 hover:bg-sand-200'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
          {filtered.map((cabin) => (
            <article
              key={cabin.id}
              className="group flex flex-col overflow-hidden rounded-3xl border border-taiga-900/10 bg-white shadow-sm transition hover:shadow-xl"
            >
              <div className="relative h-64 overflow-hidden bg-taiga-900">
                <img
                  src={cabin.image}
                  alt={cabin.name}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-taiga-950/80 via-transparent to-transparent" />
                <div className="absolute left-4 top-4 flex flex-wrap gap-2">
                  <span className="rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-taiga-950 shadow-sm">
                    {cabin.badge}
                  </span>
                  {cabin.petFriendly && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-taiga-900/85 px-2.5 py-1 text-xs font-medium text-sand-50 backdrop-blur-sm">
                      <PawPrint className="h-3 w-3 text-cedar-300" />
                      Pet-friendly
                    </span>
                  )}
                </div>

                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
                  <div>
                    <div className="text-xs font-medium text-cedar-300">{cabin.type}</div>
                    <h3 className="font-display text-2xl font-bold">{cabin.name}</h3>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-bold">{formatRub(cabin.pricePerNight)}</div>
                    <div className="text-[11px] text-sand-200">
                      будни • пт-сб {formatRub(cabin.weekendPricePerNight)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-1 flex-col justify-between p-6">
                <div>
                  <div className="flex flex-wrap gap-3 text-xs font-medium text-taiga-800">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2.5 py-1">
                      <Users className="h-3.5 w-3.5 text-cedar-600" />
                      до {cabin.maxGuests} гостей
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sand-100 px-2.5 py-1">
                      <Maximize2 className="h-3.5 w-3.5 text-cedar-600" />
                      {cabin.areaSqm} м² • {cabin.bedrooms} спальн.
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-taiga-800/85">{cabin.description}</p>

                  <div className="mt-4 flex flex-wrap gap-2">
                    {cabin.amenities.map((a) => (
                      <span
                        key={a}
                        className="inline-flex items-center gap-1 rounded-full border border-taiga-900/10 bg-sand-50 px-3 py-1 text-xs text-taiga-900"
                      >
                        <Check className="h-3 w-3 text-emerald-600" />
                        {a}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-between border-t border-taiga-900/10 pt-4">
                  <div className="text-xs text-taiga-700">
                    Заезд с 15:00 • Выезд до 12:00
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onBookCabin({
                        type: 'cabin',
                        itemId: cabin.id,
                        guests: Math.min(2, cabin.maxGuests),
                      })
                    }
                    className="inline-flex items-center gap-2 rounded-xl bg-cedar-500 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition hover:bg-cedar-600"
                  >
                    <Calendar className="h-4 w-4" />
                    Проверить даты
                  </button>
                </div>
              </div>
            </article>
          ))}
        </div>
      </div>
    </section>
  );
}
