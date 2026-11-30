import { useCallback, useEffect, useState } from 'react';
import { Anchor, Car, Clock, MapPin, Phone } from 'lucide-react';
import { cancelBooking, fetchBookings, fetchCatalog } from './api/client';
import { BoatsSection } from './components/BoatsSection';
import { BookingModal } from './components/BookingModal';
import { CabinsSection } from './components/CabinsSection';
import { HeroSection } from './components/HeroSection';
import { LeisureSection } from './components/LeisureSection';
import { MyBookingsDrawer } from './components/MyBookingsDrawer';
import { Navbar } from './components/Navbar';
import { ReservoirMap } from './components/ReservoirMap';
import type { Booking, BookingDraft, CatalogResponse } from './types';

export function App() {
  const [catalog, setCatalog] = useState<CatalogResponse | null>(null);
  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [bookingDraft, setBookingDraft] = useState<BookingDraft | null>(null);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const loadBookings = useCallback(async (query = '') => {
    try {
      const list = await fetchBookings(query);
      setBookings(list);
    } catch {
      // Keep current list on transient search error
    }
  }, []);

  useEffect(() => {
    Promise.all([fetchCatalog(), fetchBookings()])
      .then(([cat, list]) => {
        setCatalog(cat);
        setBookings(list);
      })
      .catch((err) => {
        setLoadError(err instanceof Error ? err.message : 'Ошибка загрузки данных');
      })
      .finally(() => setLoading(false));
  }, []);

  const handleBookingSuccess = () => {
    loadBookings();
  };

  const handleCancelBooking = async (code: string) => {
    await cancelBooking(code);
    await loadBookings();
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50 text-taiga-900">
        <div className="text-center">
          <div className="mx-auto flex h-12 w-12 animate-pulse items-center justify-center rounded-2xl bg-taiga-900 text-cedar-300">
            <Anchor className="h-6 w-6" />
          </div>
          <p className="mt-3 text-sm font-semibold">Готовим причал и каталог «Бухты Бирюса»...</p>
        </div>
      </div>
    );
  }

  if (loadError || !catalog) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-sand-50 p-6 text-center">
        <div className="max-w-md rounded-3xl border border-taiga-900/10 bg-white p-8 shadow-lg">
          <h2 className="font-display text-2xl font-bold text-taiga-950">Не удалось связаться с сервером</h2>
          <p className="mt-2 text-sm text-taiga-800">{loadError || 'Проверьте запуск API-сервера'}</p>
          <button
            type="button"
            onClick={() => window.location.reload()}
            className="mt-5 rounded-xl bg-taiga-900 px-5 py-2.5 text-sm font-semibold text-white"
          >
            Обновить страницу
          </button>
        </div>
      </div>
    );
  }

  const activeBookingsCount = bookings.filter((b) => b.status === 'confirmed').length;

  return (
    <div className="min-h-screen bg-sand-50 text-taiga-950">
      <Navbar
        weather={catalog.weather}
        activeBookingsCount={activeBookingsCount}
        onOpenMyBookings={() => {
          loadBookings();
          setDrawerOpen(true);
        }}
      />

      <main>
        <HeroSection
          boats={catalog.boats}
          cabins={catalog.cabins}
          leisure={catalog.leisure}
          weather={catalog.weather}
          onQuickBook={(draft) => setBookingDraft(draft)}
        />

        <BoatsSection
          boats={catalog.boats}
          routes={catalog.routes}
          onBookBoat={(draft) => setBookingDraft(draft)}
        />

        <CabinsSection
          cabins={catalog.cabins}
          onBookCabin={(draft) => setBookingDraft(draft)}
        />

        <LeisureSection
          leisure={catalog.leisure}
          onBookLeisure={(draft) => setBookingDraft(draft)}
        />

        <ReservoirMap
          points={catalog.mapPoints}
          boats={catalog.boats}
          onBookPoint={(draft) => setBookingDraft(draft)}
        />
      </main>

      <footer className="border-t border-white/10 bg-taiga-950 py-12 text-sand-200">
        <div className="mx-auto grid max-w-7xl grid-cols-1 gap-8 px-4 sm:px-6 md:grid-cols-3 lg:px-8">
          <div>
            <div className="flex items-center gap-2.5 text-white">
              <Anchor className="h-5 w-5 text-cedar-300" />
              <span className="font-display text-2xl font-bold">Бухта Бирюса</span>
            </div>
            <p className="mt-3 text-xs leading-relaxed text-sand-200/75">
              Парк-отель и яхт-причал на берегу Красноярского водохранилища. Прогулки к Царским
              воротам, тёплые таёжные домики и отдых у воды круглый год.
            </p>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold uppercase tracking-wider text-white">Как добраться</div>
            <div className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-cedar-300" />
              <span>Красноярский край, г. Дивногорск, залив Шумиха, причал №1 «Бухта Бирюса»</span>
            </div>
            <div className="flex items-center gap-2">
              <Car className="h-4 w-4 shrink-0 text-cedar-300" />
              <span>40 минут по трассе Р-257 от центра Красноярска, охраняемая парковка</span>
            </div>
          </div>

          <div className="space-y-2 text-xs">
            <div className="font-bold uppercase tracking-wider text-white">Связь и часы работы</div>
            <div className="flex items-center gap-2">
              <Phone className="h-4 w-4 shrink-0 text-cedar-300" />
              <span>+7 (391) 204-88-15 • Дежурный капитан и администратор</span>
            </div>
            <div className="flex items-center gap-2">
              <Clock className="h-4 w-4 shrink-0 text-cedar-300" />
              <span>Выход катеров: 06:00 — 21:30 • Заселение в домики: с 15:00</span>
            </div>
          </div>
        </div>
      </footer>

      <BookingModal
        draft={bookingDraft}
        catalog={catalog}
        onClose={() => setBookingDraft(null)}
        onSuccess={handleBookingSuccess}
      />

      <MyBookingsDrawer
        open={drawerOpen}
        bookings={bookings}
        onClose={() => setDrawerOpen(false)}
        onSearch={(q) => loadBookings(q)}
        onCancelBooking={handleCancelBooking}
      />
    </div>
  );
}

export default App;
