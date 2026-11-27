import React, { useState } from 'react';
import { Restaurant, RestaurantTable } from 'shared';
import { MapPin, Phone, Clock, Bell, CheckCircle2 } from 'lucide-react';

interface HeaderProps {
  restaurant: Restaurant;
  table: RestaurantTable | null;
}

export const Header: React.FC<HeaderProps> = ({ restaurant, table }) => {
  const [waiterCalled, setWaiterCalled] = useState(false);
  const [showWaiterModal, setShowWaiterModal] = useState(false);

  const handleCallWaiter = () => {
    setWaiterCalled(true);
    setShowWaiterModal(false);
    setTimeout(() => setWaiterCalled(false), 8000);
  };

  return (
    <div className="relative bg-white shadow-sm border-b border-stone-200">
      {/* Cover Image */}
      <div className="relative h-44 sm:h-56 w-full overflow-hidden bg-stone-900">
        <img
          src={restaurant.cover_image_url || 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200'}
          alt={restaurant.name}
          className="w-full h-full object-cover opacity-80"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/40 to-transparent" />

        {/* Top Badges */}
        <div className="absolute top-3 left-3 right-3 flex items-center justify-between">
          <div className="bg-black/60 backdrop-blur-md px-3 py-1 rounded-full text-xs font-medium text-white flex items-center gap-1.5 border border-white/10">
            <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse"></span>
            Kitchen Open
          </div>

          {table ? (
            <div className="bg-orange-600 text-white font-bold px-3.5 py-1 rounded-full text-xs shadow-md flex items-center gap-1.5 border border-orange-400/30">
              <span className="text-orange-200">📍</span>
              {table.table_number}
            </div>
          ) : (
            <div className="bg-amber-500/90 text-white text-xs font-semibold px-3 py-1 rounded-full backdrop-blur-md">
              No Table Selected
            </div>
          )}
        </div>

        {/* Restaurant Title on Cover bottom */}
        <div className="absolute bottom-3 left-3 right-3 flex items-end gap-3">
          <div className="relative flex-shrink-0 w-16 h-16 sm:w-20 sm:h-20 rounded-2xl overflow-hidden border-2 border-white shadow-lg bg-white">
            <img
              src={restaurant.logo_url || 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200'}
              alt={restaurant.name}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0 text-white pb-0.5">
            <h1 className="text-xl sm:text-2xl font-extrabold tracking-tight truncate drop-shadow-md">
              {restaurant.name}
            </h1>
            <p className="text-xs sm:text-sm text-stone-200 truncate drop-shadow">
              {restaurant.tagline || restaurant.description}
            </p>
          </div>
        </div>
      </div>

      {/* Meta Info Bar */}
      <div className="px-4 py-2.5 bg-stone-50 border-t border-stone-100 flex items-center justify-between text-xs text-stone-600">
        <div className="flex items-center gap-1.5 truncate">
          <MapPin className="w-3.5 h-3.5 text-orange-600 flex-shrink-0" />
          <span className="truncate">{restaurant.address}</span>
        </div>

        <button
          onClick={() => setShowWaiterModal(true)}
          className="flex-shrink-0 ml-2 inline-flex items-center gap-1 bg-white hover:bg-orange-50 text-orange-600 border border-orange-200 px-2.5 py-1 rounded-full font-medium shadow-sm transition active:scale-95"
        >
          <Bell className="w-3 h-3" />
          <span>Call Waiter</span>
        </button>
      </div>

      {/* Waiter Alert Notification */}
      {waiterCalled && (
        <div className="bg-emerald-600 text-white text-xs px-4 py-2 flex items-center justify-center gap-1.5 animate-fadeIn">
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span>Table assistance requested. Staff is on the way to {table?.table_number || 'your table'}!</span>
        </div>
      )}

      {/* Call Waiter Modal */}
      {showWaiterModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 shadow-2xl text-center space-y-4 animate-scaleUp">
            <div className="w-12 h-12 bg-orange-100 text-orange-600 rounded-full flex items-center justify-center mx-auto">
              <Bell className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-stone-900">Need Table Assistance?</h3>
              <p className="text-xs text-stone-500 mt-1">
                A server will be dispatched to {table ? table.table_number : 'your table'} immediately.
              </p>
            </div>
            <div className="flex gap-2">
              <button
                onClick={() => setShowWaiterModal(false)}
                className="flex-1 py-2.5 border border-stone-200 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-50"
              >
                Cancel
              </button>
              <button
                onClick={handleCallWaiter}
                className="flex-1 py-2.5 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow-md shadow-orange-500/20"
              >
                Notify Staff
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

