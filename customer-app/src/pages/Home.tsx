import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { dbClient, Restaurant } from 'shared';
import { QrCode, Utensils, ArrowRight, Star, MapPin } from 'lucide-react';

export const Home: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function fetch() {
      try {
        const list = await dbClient.getRestaurants();
        setRestaurants(list);
      } finally {
        setLoading(false);
      }
    }
    fetch();
  }, []);

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col justify-between">
      {/* Hero Header */}
      <div className="bg-stone-900 text-white pt-10 pb-16 px-5 rounded-b-[2.5rem] shadow-xl relative overflow-hidden">
        <div className="absolute top-0 right-0 w-72 h-72 bg-orange-600/20 rounded-full blur-3xl pointer-events-none" />
        <div className="max-w-md mx-auto space-y-4 text-center">
          <div className="inline-flex items-center gap-2 bg-orange-600/30 border border-orange-500/30 px-3.5 py-1 rounded-full text-xs font-semibold text-orange-300">
            <QrCode className="w-3.5 h-3.5 text-orange-400" />
            <span>Contactless Dining Experience</span>
          </div>
          <h1 className="text-3xl font-extrabold tracking-tight sm:text-4xl text-white">
            Scan. Order. Savor.
          </h1>
          <p className="text-xs sm:text-sm text-stone-300 max-w-xs mx-auto leading-relaxed">
            Scan your table QR code to view live menus, customize dishes, and track preparation in real time.
          </p>

          <div className="pt-2">
            <Link
              to="/scan"
              className="inline-flex items-center justify-center gap-2 bg-orange-600 hover:bg-orange-700 text-white font-bold px-6 py-3.5 rounded-2xl text-sm shadow-lg shadow-orange-600/30 transition transform active:scale-95"
            >
              <QrCode className="w-5 h-5" />
              <span>Scan Dining Table QR</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Featured Restaurants Section */}
      <div className="max-w-md mx-auto w-full px-5 -mt-8 flex-1 space-y-4">
        <div className="flex items-center justify-between text-xs font-bold text-stone-700 px-1">
          <span className="uppercase tracking-wider text-stone-500">Partner Restaurants</span>
          <span>{restaurants.length} Active</span>
        </div>

        {loading ? (
          <div className="space-y-3">
            {[1, 2].map(n => (
              <div key={n} className="h-32 bg-white rounded-2xl animate-pulse shadow-sm" />
            ))}
          </div>
        ) : (
          <div className="space-y-4">
            {restaurants.map(rest => (
              <div
                key={rest.id}
                className="bg-white rounded-2xl overflow-hidden border border-stone-200 shadow-sm hover:shadow-md transition"
              >
                <div className="relative h-28 w-full">
                  <img
                    src={rest.cover_image_url}
                    alt={rest.name}
                    className="w-full h-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/70 to-transparent" />
                  <div className="absolute bottom-2 left-3 right-3 flex items-center justify-between text-white">
                    <h3 className="font-extrabold text-base leading-tight drop-shadow">
                      {rest.name}
                    </h3>
                    <div className="flex items-center gap-1 bg-black/50 px-2 py-0.5 rounded text-[11px] font-bold">
                      <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                      4.8
                    </div>
                  </div>
                </div>

                <div className="p-3.5 space-y-2">
                  <p className="text-xs text-stone-500 line-clamp-1">
                    {rest.tagline || rest.description}
                  </p>
                  <div className="flex items-center gap-1.5 text-xs text-stone-400">
                    <MapPin className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
                    <span className="truncate">{rest.address}</span>
                  </div>

                  <div className="pt-2 flex items-center gap-2">
                    <Link
                      to={`/menu/${rest.slug}`}
                      className="flex-1 py-2 text-center text-xs font-bold bg-stone-900 hover:bg-stone-800 text-white rounded-xl transition"
                    >
                      Browse Menu
                    </Link>
                    <Link
                      to={`/scan?restaurant=${rest.slug}`}
                      className="flex items-center justify-center gap-1 px-3 py-2 bg-orange-50 hover:bg-orange-100 text-orange-700 text-xs font-bold rounded-xl border border-orange-200"
                    >
                      <QrCode className="w-3.5 h-3.5" />
                      <span>Select Table</span>
                    </Link>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Footer Info */}
      <div className="max-w-md mx-auto w-full px-5 py-6 text-center text-xs text-stone-400">
        <p className="flex items-center justify-center gap-1">
          <Utensils className="w-3.5 h-3.5 text-orange-600" />
          <span>DineQR • Multi-Restaurant Food Ordering Platform</span>
        </p>
      </div>
    </div>
  );
};

