import { useState } from 'react';
import { Anchor, Clock, Compass, MapPin } from 'lucide-react';
import type { Boat, BookingDraft, MapPoint } from '../types';

interface ReservoirMapProps {
  points: MapPoint[];
  boats: Boat[];
  onBookPoint: (draft: BookingDraft) => void;
}

export function ReservoirMap({ points, boats, onBookPoint }: ReservoirMapProps) {
  const [activeId, setActiveId] = useState<string>(points[2]?.id || points[0]?.id || '');
  const activePoint = points.find((p) => p.id === activeId) || points[0];
  const recommendedBoat = boats.find((b) => b.id === activePoint?.recommendedBoatId) || boats[0];

  if (!activePoint) return null;

  return (
    <section id="map" className="bg-taiga-950 py-16 text-sand-50 lg:py-20">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="flex flex-col justify-between gap-4 md:flex-row md:items-end">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-cedar-300">
              <Compass className="h-4 w-4" />
              Интерактивный лоцман
            </span>
            <h2 className="mt-2 font-display text-3xl font-semibold text-white sm:text-5xl">
              Карта Красноярского моря и залива Бирюса
            </h2>
          </div>
          <p className="max-w-md text-sm text-sand-200/80">
            Нажмите на любую точку на акватории, чтобы узнать время хода на катере от нашей марины и
            сразу выбрать судно.
          </p>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Interactive SVG Reservoir Map */}
          <div className="relative overflow-hidden rounded-3xl border border-white/15 bg-sea-900/90 p-4 shadow-2xl lg:col-span-7">
            <svg viewBox="0 0 100 85" className="h-[360px] w-full sm:h-[420px]">
              <defs>
                <linearGradient id="waterGrad" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#132836" />
                  <stop offset="50%" stopColor="#1E455B" />
                  <stop offset="100%" stopColor="#16302B" />
                </linearGradient>
              </defs>

              <rect width="100" height="85" rx="4" fill="url(#waterGrad)" />

              {/* Stylized mountain/taiga shorelines */}
              <path
                d="M0,0 L100,0 L100,14 C86,18 76,12 65,17 C54,22 44,12 31,18 C18,24 10,30 0,26 Z"
                fill="#18362F"
                opacity="0.92"
              />
              <path
                d="M0,62 C14,66 20,76 34,74 C48,72 58,54 74,56 C86,58 92,46 100,48 L100,85 L0,85 Z"
                fill="#122B25"
                opacity="0.95"
              />

              {/* Subtle contour lines */}
              <path
                d="M6,44 C26,48 38,60 56,48 C72,38 82,30 94,26"
                fill="none"
                stroke="#7EC4CF"
                strokeWidth="0.35"
                strokeDasharray="1.5 1.5"
                opacity="0.55"
              />

              {/* Route line from base to active point */}
              {points[0] && activePoint.id !== points[0].id && (
                <line
                  x1={points[0].x}
                  y1={points[0].y}
                  x2={activePoint.x}
                  y2={activePoint.y}
                  stroke="#E5B89B"
                  strokeWidth="0.8"
                  strokeDasharray="2 1.4"
                />
              )}

              {/* Map Pins */}
              {points.map((pt) => {
                const isSelected = pt.id === activePoint.id;
                return (
                  <g
                    key={pt.id}
                    onClick={() => setActiveId(pt.id)}
                    className="cursor-pointer"
                  >
                    {isSelected && (
                      <circle cx={pt.x} cy={pt.y} r="4.8" fill="#C86D3B" opacity="0.3">
                        <animate attributeName="r" values="3.5;6.5;3.5" dur="2.2s" repeatCount="indefinite" />
                      </circle>
                    )}
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={isSelected ? 2.6 : 1.9}
                      fill={isSelected ? '#C86D3B' : '#FAF8F4'}
                      stroke="#0D1F1C"
                      strokeWidth="0.6"
                    />
                    <text
                      x={pt.x}
                      y={pt.y - 3.6}
                      textAnchor="middle"
                      fill={isSelected ? '#F8EFE8' : '#D5E4E8'}
                      fontSize="2.7"
                      fontWeight={isSelected ? '700' : '500'}
                    >
                      {pt.name.replace('База «Бухта Бирюса» и марина', 'Марина «Бирюса»')}
                    </text>
                  </g>
                );
              })}
            </svg>

            <div className="mt-3 flex flex-wrap gap-2">
              {points.map((pt) => (
                <button
                  key={pt.id}
                  type="button"
                  onClick={() => setActiveId(pt.id)}
                  className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                    pt.id === activePoint.id
                      ? 'bg-cedar-500 text-white'
                      : 'bg-white/10 text-sand-100 hover:bg-white/20'
                  }`}
                >
                  {pt.name}
                </button>
              ))}
            </div>
          </div>

          {/* Selected Location Details Card */}
          <div className="flex flex-col justify-between rounded-3xl border border-white/15 bg-taiga-900/80 p-6 lg:col-span-5 lg:p-8">
            <div>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-cedar-500/20 px-3 py-1 text-xs font-semibold text-cedar-300">
                <MapPin className="h-3.5 w-3.5" />
                {activePoint.tag}
              </span>
              <h3 className="mt-4 font-display text-3xl font-semibold text-white">
                {activePoint.name}
              </h3>
              <p className="mt-3 text-sm leading-relaxed text-sand-100/85">
                {activePoint.description}
              </p>

              <div className="mt-6 grid grid-cols-2 gap-3">
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-sand-200/75">
                    <Clock className="h-3.5 w-3.5 text-cedar-300" />
                    Ход от причала
                  </div>
                  <div className="mt-1 text-xl font-bold text-white">
                    {activePoint.boatMinutes === 0 ? 'Точка старта' : `${activePoint.boatMinutes} мин.`}
                  </div>
                </div>
                <div className="rounded-2xl border border-white/10 bg-white/5 p-4">
                  <div className="flex items-center gap-1.5 text-xs text-sand-200/75">
                    <Anchor className="h-3.5 w-3.5 text-cedar-300" />
                    Рекомендуем судно
                  </div>
                  <div className="mt-1 text-sm font-bold text-white">
                    {recommendedBoat?.name}
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 border-t border-white/10 pt-5">
              <button
                type="button"
                onClick={() =>
                  onBookPoint({
                    type: 'boat',
                    itemId: recommendedBoat?.id || 'boat-enisey-700',
                    routeId: recommendedBoat?.recommendedRouteId,
                    durationHours: recommendedBoat?.minHours || 3,
                    guests: 4,
                  })
                }
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-cedar-500 px-5 py-3 text-sm font-bold text-white shadow-lg transition hover:bg-cedar-600"
              >
                <Anchor className="h-4 w-4" />
                Отправиться сюда на катере
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
