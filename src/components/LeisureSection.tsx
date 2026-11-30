import { Flame, Sparkles, Trees, Waves } from 'lucide-react';
import type { BookingDraft, LeisureItem } from '../types';
import { formatRub } from '../utils/format';

interface LeisureSectionProps {
  leisure: LeisureItem[];
  onBookLeisure: (draft: BookingDraft) => void;
}

export function LeisureSection({ leisure, onBookLeisure }: LeisureSectionProps) {
  return (
    <section id="leisure" className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8 lg:py-20">
      <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cedar-600">
            <Trees className="h-4 w-4" />
            Без ночёвки • Приехать на день
          </span>
          <h2 className="mt-2 font-display text-3xl font-semibold text-taiga-950 sm:text-5xl">
            Просто отдых у воды и в тайге
          </h2>
        </div>
        <p className="max-w-md text-sm text-taiga-800/85">
          Не обязательно снимать домик на выходные: бронируйте плавучую баню, беседку с мангалом,
          SUP-доску или дневной пропуск на пляжный пирс.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3">
        {leisure.map((item, idx) => (
          <article
            key={item.id}
            className={`group flex flex-col justify-between overflow-hidden rounded-3xl border border-taiga-900/10 bg-white shadow-sm transition hover:shadow-xl ${
              idx === 0 ? 'md:col-span-2 lg:col-span-1' : ''
            }`}
          >
            <div>
              <div className="relative h-52 overflow-hidden bg-taiga-900">
                <img
                  src={item.image}
                  alt={item.title}
                  className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-taiga-950/75 via-transparent to-transparent" />
                <span className="absolute left-4 top-4 rounded-full bg-white/95 px-3 py-1 text-xs font-bold text-taiga-950">
                  {item.badge}
                </span>
                <div className="absolute bottom-3 left-4 right-4 flex items-end justify-between text-white">
                  <h3 className="font-display text-2xl font-bold leading-tight">{item.title}</h3>
                </div>
              </div>

              <div className="p-6">
                <p className="text-sm font-medium text-taiga-800">{item.subtitle}</p>
                <ul className="mt-4 space-y-2">
                  {item.highlights.map((h) => (
                    <li key={h} className="flex items-start gap-2 text-xs text-taiga-800/85">
                      <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-cedar-500" />
                      <span>{h}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-taiga-900/10 px-6 py-4">
              <div>
                <div className="text-lg font-bold text-taiga-950">{formatRub(item.price)}</div>
                <div className="text-[11px] text-taiga-700">{item.unit}</div>
              </div>
              <button
                type="button"
                onClick={() =>
                  onBookLeisure({
                    type: 'leisure',
                    itemId: item.id,
                    durationHours: item.durationHours,
                    guests: Math.min(2, item.maxGuests),
                  })
                }
                className="inline-flex items-center gap-1.5 rounded-xl bg-taiga-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-cedar-500"
              >
                {item.id.includes('banya') ? (
                  <Flame className="h-3.5 w-3.5" />
                ) : (
                  <Waves className="h-3.5 w-3.5" />
                )}
                Забронировать
              </button>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
