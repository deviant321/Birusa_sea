import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  Anchor,
  Calendar,
  CheckCircle2,
  Clock,
  Home,
  Sparkles,
  Users,
  Waves,
  X,
} from 'lucide-react';
import { createBooking, fetchAvailability, type AvailabilityResponse } from '../api/client';
import type { Booking, BookingDraft, CatalogResponse } from '../types';
import { calcNights, formatRub, formatRuDate, isWeekendIsoNight, offsetIsoDate, pluralRu } from '../utils/format';

interface BookingModalProps {
  draft: BookingDraft | null;
  catalog: CatalogResponse;
  onClose: () => void;
  onSuccess: (booking: Booking) => void;
}

const BOAT_TIMES = ['06:00', '09:00', '12:30', '16:00', '19:30'];
const LEISURE_TIMES = ['09:00', '11:30', '14:00', '16:30', '19:00'];

function parseHours(t: string): number {
  const [h, m] = t.split(':').map(Number);
  return h + m / 60;
}

export function BookingModal({ draft, catalog, onClose, onSuccess }: BookingModalProps) {
  const [selectedItemId, setSelectedItemId] = useState('');
  const [routeId, setRouteId] = useState('');
  const [date, setDate] = useState(offsetIsoDate(1));
  const [startTime, setStartTime] = useState('12:30');
  const [durationHours, setDurationHours] = useState(3);
  const [checkIn, setCheckIn] = useState(offsetIsoDate(1));
  const [checkOut, setCheckOut] = useState(offsetIsoDate(3));
  const [guests, setGuests] = useState(2);
  const [addonIds, setAddonIds] = useState<string[]>([]);
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [comment, setComment] = useState('');

  const [availability, setAvailability] = useState<AvailabilityResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [confirmed, setConfirmed] = useState<Booking | null>(null);

  useEffect(() => {
    if (!draft) return;
    setSelectedItemId(draft.itemId);
    setRouteId(draft.routeId || catalog.routes[0]?.id || '');
    setDate(draft.date || offsetIsoDate(1));
    setStartTime(draft.startTime || (draft.type === 'boat' ? '12:30' : '11:30'));
    setDurationHours(draft.durationHours || (draft.type === 'boat' ? 3 : 2));
    setCheckIn(draft.checkIn || offsetIsoDate(1));
    setCheckOut(draft.checkOut || offsetIsoDate(3));
    setGuests(draft.guests || 2);
    setAddonIds([]);
    setError('');
    setConfirmed(null);
  }, [draft, catalog.routes]);

  const activeItem = useMemo(() => {
    if (!draft) return null;
    if (draft.type === 'boat') return catalog.boats.find((b) => b.id === selectedItemId) || catalog.boats[0];
    if (draft.type === 'cabin') return catalog.cabins.find((c) => c.id === selectedItemId) || catalog.cabins[0];
    return catalog.leisure.find((l) => l.id === selectedItemId) || catalog.leisure[0];
  }, [draft, selectedItemId, catalog]);

  useEffect(() => {
    if (!draft || !activeItem) return;
    let active = true;
    fetchAvailability({
      type: draft.type,
      itemId: activeItem.id,
      date: draft.type !== 'cabin' ? date : undefined,
      checkIn: draft.type === 'cabin' ? checkIn : undefined,
      checkOut: draft.type === 'cabin' ? checkOut : undefined,
    })
      .then((res) => {
        if (active) setAvailability(res);
      })
      .catch(() => {
        if (active) setAvailability(null);
      });
    return () => {
      active = false;
    };
  }, [draft, activeItem, date, checkIn, checkOut]);

  if (!draft || !activeItem) return null;

  const maxGuests =
    'capacity' in activeItem ? activeItem.capacity : activeItem.maxGuests;
  const availableAddons = catalog.addons[draft.type] || [];

  const priceBreakdown = (() => {
    let base = 0;
    let label = '';
    if (draft.type === 'boat' && 'hourlyPrice' in activeItem) {
      const hrs = Math.max(activeItem.minHours, durationHours);
      base = activeItem.hourlyPrice * hrs;
      label = `${hrs} ${pluralRu(hrs, 'час', 'часа', 'часов')} × ${formatRub(activeItem.hourlyPrice)}`;
    } else if (draft.type === 'cabin' && 'pricePerNight' in activeItem) {
      const nights = calcNights(checkIn, checkOut);
      const startMs = new Date(`${checkIn}T00:00:00Z`).getTime();
      for (let i = 0; i < nights; i += 1) {
        const curIso = new Date(startMs + i * 86400000).toISOString().slice(0, 10);
        base += isWeekendIsoNight(curIso)
          ? activeItem.weekendPricePerNight
          : activeItem.pricePerNight;
      }
      label = `${nights} ${pluralRu(nights, 'ночь', 'ночи', 'ночей')}`;
    } else if (draft.type === 'leisure' && 'price' in activeItem) {
      const perPerson = activeItem.id === 'leisure-sup-kayak' || activeItem.id === 'leisure-beach-daypass';
      if (perPerson) {
        base = activeItem.price * guests;
        label = `${guests} ${pluralRu(guests, 'гость', 'гостя', 'гостей')} × ${formatRub(activeItem.price)}`;
      } else {
        base = activeItem.price;
        label = activeItem.unit;
      }
    }
    const addonsSum = availableAddons
      .filter((a) => addonIds.includes(a.id))
      .reduce((s, a) => s + a.price, 0);
    return { base, addonsSum, total: base + addonsSum, label };
  })();

  const isSlotBlocked = (slot: string): boolean => {
    if (!availability?.busySlots) return false;
    const candStart = parseHours(slot);
    const buffer = draft.type === 'boat' ? 0.5 : 0;
    const candEnd = candStart + durationHours + buffer;
    if (
      draft.type === 'leisure' &&
      (activeItem.id === 'leisure-sup-kayak' || activeItem.id === 'leisure-beach-daypass')
    ) {
      const overlappingGuests = availability.busySlots
        .filter((s) => {
          const sStart = parseHours(s.startTime);
          const sEnd = sStart + s.durationHours;
          return candStart < sEnd && sStart < candEnd;
        })
        .reduce((sum, s) => sum + s.guests, 0);
      return overlappingGuests + guests > maxGuests;
    }

    return availability.busySlots.some((s) => {
      const sStart = parseHours(s.startTime);
      const sEnd = sStart + s.durationHours + buffer;
      return candStart < sEnd && sStart < candEnd;
    });
  };

  const toggleAddon = (id: string) => {
    setAddonIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const booking = await createBooking({
        type: draft.type,
        itemId: activeItem.id,
        routeId: draft.type === 'boat' ? routeId : null,
        date: draft.type !== 'cabin' ? date : undefined,
        startTime: draft.type !== 'cabin' ? startTime : undefined,
        durationHours: draft.type === 'boat' ? durationHours : 'durationHours' in activeItem ? activeItem.durationHours : undefined,
        checkIn: draft.type === 'cabin' ? checkIn : undefined,
        checkOut: draft.type === 'cabin' ? checkOut : undefined,
        guests: Math.min(guests, maxGuests),
        customerName,
        customerPhone,
        comment,
        addonIds,
      });
      setConfirmed(booking);
      onSuccess(booking);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Ошибка оформления брони');
    } finally {
      setSubmitting(false);
    }
  };

  const TypeIcon = draft.type === 'boat' ? Anchor : draft.type === 'cabin' ? Home : Waves;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-taiga-950/70 p-3 backdrop-blur-sm sm:p-6">
      <div className="relative max-h-[92vh] w-full max-w-2xl overflow-y-auto rounded-3xl bg-sand-50 shadow-2xl">
        <button
          type="button"
          onClick={onClose}
          aria-label="Закрыть окно"
          className="absolute right-4 top-4 z-10 flex h-9 w-9 items-center justify-center rounded-full bg-white/90 text-taiga-900 shadow-sm transition hover:bg-sand-200"
        >
          <X className="h-5 w-5" />
        </button>

        {confirmed ? (
          <div className="p-6 sm:p-10 text-center">
            <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
              <CheckCircle2 className="h-9 w-9" />
            </div>
            <h3 className="mt-4 font-display text-3xl font-bold text-taiga-950">
              Бронь подтверждена!
            </h3>
            <p className="mt-2 text-sm text-taiga-800">
              Мы закрепили за вами место и отправили детали. Покажите код на причале или ресепшене:
            </p>
            <div className="mx-auto mt-5 inline-block rounded-2xl border-2 border-dashed border-cedar-500 bg-white px-6 py-3">
              <div className="text-[11px] font-semibold uppercase tracking-widest text-taiga-700">
                Код подтверждения
              </div>
              <div className="mt-0.5 text-2xl font-extrabold tracking-wider text-taiga-950">
                {confirmed.code}
              </div>
            </div>

            <div className="mt-6 rounded-2xl border border-taiga-900/10 bg-white p-5 text-left text-sm">
              <div className="font-bold text-taiga-950">{confirmed.itemName}</div>
              {confirmed.routeTitle && (
                <div className="mt-1 text-taiga-800">Маршрут: {confirmed.routeTitle}</div>
              )}
              <div className="mt-2 grid grid-cols-2 gap-2 text-xs text-taiga-700">
                {confirmed.checkIn ? (
                  <div>
                    Даты: <strong className="text-taiga-950">{formatRuDate(confirmed.checkIn)} — {formatRuDate(confirmed.checkOut)}</strong>
                  </div>
                ) : (
                  <div>
                    Дата и время: <strong className="text-taiga-950">{formatRuDate(confirmed.date)} в {confirmed.startTime}</strong>
                  </div>
                )}
                <div>
                  Гостей: <strong className="text-taiga-950">{confirmed.guests}</strong>
                </div>
                <div>
                  Гость: <strong className="text-taiga-950">{confirmed.customerName}</strong>
                </div>
                <div>
                  Итого: <strong className="text-cedar-600">{formatRub(confirmed.totalPrice)}</strong>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="mt-6 w-full rounded-xl bg-taiga-900 py-3 text-sm font-bold text-white transition hover:bg-taiga-800"
            >
              Отлично, вернуться на сайт
            </button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 sm:p-8">
            <div className="flex items-center gap-3 pr-10">
              <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-taiga-900 text-cedar-300">
                <TypeIcon className="h-5 w-5" />
              </div>
              <div>
                <div className="text-xs font-bold uppercase tracking-widest text-cedar-600">
                  {draft.type === 'boat'
                    ? 'Бронирование прогулки на катере'
                    : draft.type === 'cabin'
                    ? 'Бронирование домика'
                    : 'Бронирование дневного отдыха'}
                </div>
                <h3 className="font-display text-2xl font-bold text-taiga-950 sm:text-3xl">
                  {'name' in activeItem ? activeItem.name : activeItem.title}
                </h3>
              </div>
            </div>

            {/* Object Switcher */}
            <div className="mt-5">
              <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                Выбранный вариант
              </label>
              <select
                value={activeItem.id}
                onChange={(e) => setSelectedItemId(e.target.value)}
                className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-semibold text-taiga-950 focus:border-cedar-500 focus:outline-none"
              >
                {draft.type === 'boat' &&
                  catalog.boats.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} — {formatRub(b.hourlyPrice)}/ч (до {b.capacity} чел.)
                    </option>
                  ))}
                {draft.type === 'cabin' &&
                  catalog.cabins.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} — от {formatRub(c.pricePerNight)}/ночь (до {c.maxGuests} чел.)
                    </option>
                  ))}
                {draft.type === 'leisure' &&
                  catalog.leisure.map((l) => (
                    <option key={l.id} value={l.id}>
                      {l.title} — {formatRub(l.price)} ({l.unit})
                    </option>
                  ))}
              </select>
            </div>

            {/* Type-specific controls */}
            {draft.type === 'boat' && 'minHours' in activeItem && (
              <div className="mt-4 space-y-4">
                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Маршрут прогулки
                  </label>
                  <select
                    value={routeId}
                    onChange={(e) => {
                      const nextId = e.target.value;
                      setRouteId(nextId);
                      const r = catalog.routes.find((x) => x.id === nextId);
                      if (r) setDurationHours(Math.max(activeItem.minHours, r.durationHours));
                    }}
                    className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                  >
                    {catalog.routes.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.title} ({r.durationHours} ч • {r.distanceKm} км)
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Дата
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

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Длительность (ч)
                    </label>
                    <select
                      value={durationHours}
                      onChange={(e) => setDurationHours(Number(e.target.value))}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    >
                      {[1, 2, 3, 4, 5, 6, 8]
                        .filter((h) => h >= activeItem.minHours)
                        .map((h) => (
                          <option key={h} value={h}>
                            {h} {pluralRu(h, 'час', 'часа', 'часов')}
                          </option>
                        ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Пассажиров (до {maxGuests})
                    </label>
                    <div className="relative">
                      <Users className="pointer-events-none absolute left-3 top-3 h-4 w-4 text-taiga-700" />
                      <input
                        type="number"
                        min={1}
                        max={maxGuests}
                        value={Math.min(guests, maxGuests)}
                        onChange={(e) => setGuests(Math.min(maxGuests, Math.max(1, Number(e.target.value))))}
                        className="w-full rounded-xl border border-taiga-900/15 bg-white py-2.5 pl-9 pr-3 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    <Clock className="h-3.5 w-3.5" />
                    Свободное время выхода (с учётом подготовки у причала)
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {BOAT_TIMES.map((slot) => {
                      const blocked = isSlotBlocked(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={blocked}
                          onClick={() => setStartTime(slot)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                            blocked
                              ? 'cursor-not-allowed bg-sand-200 text-taiga-700/45 line-through'
                              : startTime === slot
                              ? 'bg-taiga-900 text-white shadow-sm'
                              : 'border border-taiga-900/15 bg-white text-taiga-900 hover:border-cedar-500'
                          }`}
                        >
                          {slot} {blocked ? '• занято' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {draft.type === 'cabin' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Дата заезда
                    </label>
                    <input
                      type="date"
                      value={checkIn}
                      min={offsetIsoDate(0)}
                      onChange={(e) => {
                        const val = e.target.value;
                        setCheckIn(val);
                        if (val >= checkOut) {
                          const d = new Date(`${val}T00:00:00Z`);
                          d.setUTCDate(d.getUTCDate() + 1);
                          setCheckOut(d.toISOString().slice(0, 10));
                        }
                      }}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Дата выезда
                    </label>
                    <input
                      type="date"
                      value={checkOut}
                      min={checkIn}
                      onChange={(e) => setCheckOut(e.target.value)}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    />
                  </div>
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Гостей (до {maxGuests})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={maxGuests}
                      value={Math.min(guests, maxGuests)}
                      onChange={(e) => setGuests(Math.min(maxGuests, Math.max(1, Number(e.target.value))))}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    />
                  </div>
                </div>

                {availability?.available === false && (
                  <div className="flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    Выбранный период пересекается с существующей бронью. Сдвиньте даты заезда.
                  </div>
                )}

                {availability?.busyRanges && availability.busyRanges.length > 0 && (
                  <div className="rounded-xl border border-taiga-900/10 bg-white px-4 py-3 text-xs text-taiga-800">
                    <span className="font-semibold">Уже занятые даты для этого домика: </span>
                    {availability.busyRanges
                      .map((r) => `${formatRuDate(r.checkIn)} — ${formatRuDate(r.checkOut)}`)
                      .join(', ')}
                  </div>
                )}
              </div>
            )}

            {draft.type === 'leisure' && (
              <div className="mt-4 space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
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
                  <div>
                    <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                      Количество гостей (до {maxGuests})
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={maxGuests}
                      value={Math.min(guests, maxGuests)}
                      onChange={(e) => setGuests(Math.min(maxGuests, Math.max(1, Number(e.target.value))))}
                      className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm font-medium focus:border-cedar-500 focus:outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                    Время начала
                  </label>
                  <div className="flex flex-wrap gap-2">
                    {LEISURE_TIMES.map((slot) => {
                      const blocked = isSlotBlocked(slot);
                      return (
                        <button
                          key={slot}
                          type="button"
                          disabled={blocked}
                          onClick={() => setStartTime(slot)}
                          className={`rounded-xl px-4 py-2 text-xs font-bold transition ${
                            blocked
                              ? 'cursor-not-allowed bg-sand-200 text-taiga-700/45 line-through'
                              : startTime === slot
                              ? 'bg-taiga-900 text-white shadow-sm'
                              : 'border border-taiga-900/15 bg-white text-taiga-900 hover:border-cedar-500'
                          }`}
                        >
                          {slot} {blocked ? '• занято' : ''}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}

            {/* Addons */}
            {availableAddons.length > 0 && (
              <div className="mt-5">
                <label className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-taiga-700">
                  <Sparkles className="h-3.5 w-3.5 text-cedar-500" />
                  Дополнительно к отдыху
                </label>
                <div className="space-y-2">
                  {availableAddons.map((addon) => {
                    const checked = addonIds.includes(addon.id);
                    return (
                      <label
                        key={addon.id}
                        className={`flex cursor-pointer items-center justify-between rounded-xl border px-3.5 py-2.5 text-sm transition ${
                          checked
                            ? 'border-cedar-500 bg-cedar-100/50'
                            : 'border-taiga-900/10 bg-white hover:border-taiga-900/25'
                        }`}
                      >
                        <span className="flex items-center gap-2.5 font-medium text-taiga-950">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleAddon(addon.id)}
                            className="h-4 w-4 rounded accent-cedar-500"
                          />
                          {addon.title}
                        </span>
                        <span className="font-bold text-taiga-900">+{formatRub(addon.price)}</span>
                      </label>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Contact Details */}
            <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                  Ваше имя *
                </label>
                <input
                  type="text"
                  required
                  placeholder="Например, Анна Белова"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm focus:border-cedar-500 focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-semibold uppercase tracking-wider text-taiga-700">
                  Телефон для связи *
                </label>
                <input
                  type="tel"
                  required
                  placeholder="+7 (902) 000-00-00"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm focus:border-cedar-500 focus:outline-none"
                />
              </div>
            </div>

            <div className="mt-3">
              <input
                type="text"
                placeholder="Пожелания (например: детские спасжилеты, время растопки чана)"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="w-full rounded-xl border border-taiga-900/15 bg-white px-3.5 py-2.5 text-sm focus:border-cedar-500 focus:outline-none"
              />
            </div>

            {error && (
              <div className="mt-4 flex items-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-semibold text-red-700">
                <AlertCircle className="h-4 w-4 shrink-0" />
                {error}
              </div>
            )}

            {/* Total and Submit */}
            <div className="mt-6 flex flex-col items-stretch justify-between gap-4 rounded-2xl bg-taiga-900 p-4 text-sand-50 sm:flex-row sm:items-center">
              <div>
                <div className="text-xs text-sand-200">
                  {priceBreakdown.label}
                  {priceBreakdown.addonsSum > 0 && ` + доп. опции (${formatRub(priceBreakdown.addonsSum)})`}
                </div>
                <div className="mt-0.5 text-2xl font-extrabold text-white">
                  {formatRub(priceBreakdown.total)}
                </div>
              </div>
              <button
                type="submit"
                disabled={submitting || (draft.type === 'cabin' && availability?.available === false)}
                className="rounded-xl bg-cedar-500 px-6 py-3 text-sm font-bold text-white shadow-md transition hover:bg-cedar-600 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? 'Оформляем...' : 'Подтвердить бронь'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
