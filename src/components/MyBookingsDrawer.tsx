import { useState } from 'react';
import { Anchor, Calendar, Home, Search, Trash2, Waves, X } from 'lucide-react';
import type { Booking } from '../types';
import { formatRub, formatRuDate } from '../utils/format';

interface MyBookingsDrawerProps {
  open: boolean;
  bookings: Booking[];
  onClose: () => void;
  onSearch: (query: string) => void;
  onCancelBooking: (code: string) => Promise<void>;
}

export function MyBookingsDrawer({
  open,
  bookings,
  onClose,
  onSearch,
  onCancelBooking,
}: MyBookingsDrawerProps) {
  const [query, setQuery] = useState('');
  const [cancellingCode, setCancellingCode] = useState<string | null>(null);

  if (!open) return null;

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSearch(query);
  };

  const handleCancel = async (code: string) => {
    setCancellingCode(code);
    try {
      await onCancelBooking(code);
    } finally {
      setCancellingCode(null);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-taiga-950/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-lg flex-col bg-sand-50 shadow-2xl">
        <div className="flex items-center justify-between border-b border-taiga-900/10 bg-white px-6 py-4">
          <div>
            <h3 className="font-display text-2xl font-bold text-taiga-950">Мои бронирования</h3>
            <p className="text-xs text-taiga-700">Поиск по коду (например, BRS-482190), имени или телефону</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть панель"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-sand-100 text-taiga-900 transition hover:bg-sand-200"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSearchSubmit} className="border-b border-taiga-900/10 bg-white px-6 py-3">
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-taiga-700" />
              <input
                type="text"
                placeholder="Код BRS-... или последние цифры телефона"
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  onSearch(e.target.value);
                }}
                className="w-full rounded-xl border border-taiga-900/15 bg-sand-50 py-2 pl-9 pr-3 text-sm focus:border-cedar-500 focus:outline-none"
              />
            </div>
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery('');
                  onSearch('');
                }}
                className="rounded-xl bg-sand-100 px-3 text-xs font-semibold text-taiga-800 hover:bg-sand-200"
              >
                Сброс
              </button>
            )}
          </div>
        </form>

        <div className="flex-1 space-y-3 overflow-y-auto p-6">
          {bookings.length === 0 ? (
            <div className="rounded-2xl border border-dashed border-taiga-900/20 bg-white p-8 text-center text-sm text-taiga-700">
              Бронирования не найдены. Выберите катер, домик или отдых на главной странице.
            </div>
          ) : (
            bookings.map((b) => {
              const Icon = b.type === 'boat' ? Anchor : b.type === 'cabin' ? Home : Waves;
              const isCancelled = b.status === 'cancelled';

              return (
                <div
                  key={b.id}
                  className={`rounded-2xl border p-4 transition ${
                    isCancelled
                      ? 'border-taiga-900/10 bg-sand-100/80 opacity-65'
                      : 'border-taiga-900/10 bg-white shadow-sm'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-taiga-900 text-cedar-300">
                        <Icon className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-bold tracking-wider text-cedar-600">{b.code}</div>
                        <div className="font-bold text-taiga-950">{b.itemName}</div>
                      </div>
                    </div>

                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        isCancelled
                          ? 'bg-red-100 text-red-700'
                          : 'bg-emerald-100 text-emerald-700'
                      }`}
                    >
                      {isCancelled ? 'Отменена' : 'Подтверждена'}
                    </span>
                  </div>

                  {b.routeTitle && (
                    <div className="mt-2 text-xs font-medium text-taiga-800">
                      Маршрут: {b.routeTitle}
                    </div>
                  )}

                  <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-taiga-700">
                    <span className="inline-flex items-center gap-1">
                      <Calendar className="h-3.5 w-3.5 text-cedar-500" />
                      {b.checkIn
                        ? `${formatRuDate(b.checkIn)} — ${formatRuDate(b.checkOut)}`
                        : `${formatRuDate(b.date)} в ${b.startTime} (${b.durationHours} ч.)`}
                    </span>
                    <span>Гостей: {b.guests}</span>
                  </div>

                  <div className="mt-2 text-xs text-taiga-700">
                    {b.customerName} • {b.customerPhone}
                  </div>
                  {b.comment && (
                    <div className="mt-1.5 rounded-lg bg-sand-50 px-2.5 py-1.5 text-xs italic text-taiga-800">
                      «{b.comment}»
                    </div>
                  )}

                  <div className="mt-4 flex items-center justify-between border-t border-taiga-900/10 pt-3">
                    <div className="text-base font-extrabold text-taiga-950">
                      {formatRub(b.totalPrice)}
                    </div>
                    {!isCancelled && (
                      <button
                        type="button"
                        disabled={cancellingCode === b.code}
                        onClick={() => handleCancel(b.code)}
                        className="inline-flex items-center gap-1 rounded-lg px-3 py-1.5 text-xs font-semibold text-red-600 transition hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                        {cancellingCode === b.code ? 'Отменяем...' : 'Отменить бронь'}
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
