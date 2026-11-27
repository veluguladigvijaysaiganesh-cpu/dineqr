import React from 'react';
import { MenuItem } from 'shared';
import { formatINR } from 'shared';
import { Plus, Minus, Clock, Flame } from 'lucide-react';
import { useCart } from '../context/CartContext';

interface FoodCardProps {
  item: MenuItem;
}

export const FoodCard: React.FC<FoodCardProps> = ({ item }) => {
  const { getItemQuantity, addToCart, updateQuantity } = useCart();
  const quantity = getItemQuantity(item.id);

  const hasDiscount = (item.discount_percent || 0) > 0;
  const discountedPrice = hasDiscount
    ? item.price * (1 - (item.discount_percent || 0) / 100)
    : item.price;

  return (
    <div className={`bg-white rounded-2xl p-3.5 border transition-all ${
      !item.is_available 
        ? 'opacity-60 border-stone-200 bg-stone-50/50' 
        : 'border-stone-200 hover:border-orange-300 hover:shadow-md'
    }`}>
      <div className="flex gap-3.5">
        {/* Left: Food Details */}
        <div className="flex-1 min-w-0 flex flex-col justify-between">
          <div className="space-y-1">
            {/* Veg / Non-Veg & Feature Badges */}
            <div className="flex items-center gap-2">
              <span
                className={`inline-flex items-center justify-center w-4 h-4 border-2 rounded-sm ${
                  item.is_veg
                    ? 'border-emerald-600 bg-emerald-50'
                    : 'border-red-600 bg-red-50'
                }`}
                title={item.is_veg ? 'Vegetarian' : 'Non-Vegetarian'}
              >
                <span
                  className={`w-2 h-2 rounded-full ${
                    item.is_veg ? 'bg-emerald-600' : 'bg-red-600'
                  }`}
                />
              </span>

              {item.is_featured && (
                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold text-amber-700 bg-amber-100 px-1.5 py-0.5 rounded-full">
                  <Flame className="w-2.5 h-2.5 fill-amber-600 text-amber-600" />
                  Must Try
                </span>
              )}

              {item.spiciness_level === 'spicy' && (
                <span className="text-[10px] font-medium text-rose-600 bg-rose-50 px-1.5 py-0.2 rounded">
                  🌶️ Spicy
                </span>
              )}
            </div>

            {/* Food Name */}
            <h4 className="font-bold text-stone-900 text-sm sm:text-base leading-snug line-clamp-1">
              {item.name}
            </h4>

            {/* Food Description */}
            <p className="text-xs text-stone-500 line-clamp-2 leading-relaxed">
              {item.description}
            </p>
          </div>

          {/* Pricing & Prep Time */}
          <div className="mt-3 flex items-center justify-between">
            <div className="flex items-baseline gap-1.5">
              <span className="text-sm sm:text-base font-extrabold text-stone-900">
                {formatINR(discountedPrice)}
              </span>
              {hasDiscount && (
                <span className="text-xs text-stone-400 line-through">
                  {formatINR(item.price)}
                </span>
              )}
            </div>

            <div className="flex items-center gap-1 text-[11px] text-stone-500 font-medium bg-stone-100 px-2 py-0.5 rounded-md">
              <Clock className="w-3 h-3 text-stone-400" />
              <span>{item.preparation_time_minutes}m</span>
            </div>
          </div>
        </div>

        {/* Right: Food Image & Add Button */}
        <div className="relative w-28 sm:w-32 flex flex-col items-center flex-shrink-0">
          <div className="relative w-full h-24 sm:h-28 rounded-xl overflow-hidden bg-stone-100 shadow-inner">
            <img
              src={item.image_url}
              alt={item.name}
              className="w-full h-full object-cover transition-transform duration-300 hover:scale-105"
              loading="lazy"
              onError={(e) => {
                // Fallback food image
                (e.target as HTMLImageElement).src =
                  'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?w=500';
              }}
            />
            {hasDiscount && (
              <span className="absolute top-1 left-1 bg-rose-600 text-white font-extrabold text-[10px] px-1.5 py-0.5 rounded-md shadow">
                {item.discount_percent}% OFF
              </span>
            )}
            {!item.is_available && (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex items-center justify-center">
                <span className="text-white text-[11px] font-bold px-2 py-1 bg-red-600 rounded">
                  Sold Out
                </span>
              </div>
            )}
          </div>

          {/* Add / Quantity Button Overlapping Bottom */}
          <div className="mt-1.5 w-full flex justify-center">
            {!item.is_available ? (
              <button
                disabled
                className="w-full py-1 text-center text-xs font-semibold text-stone-400 bg-stone-100 rounded-lg cursor-not-allowed"
              >
                Unavailable
              </button>
            ) : quantity === 0 ? (
              <button
                onClick={() => addToCart(item)}
                className="w-full py-1.5 px-3 bg-white text-orange-600 border border-orange-300 hover:bg-orange-600 hover:text-white rounded-xl text-xs font-bold shadow-sm transition active:scale-95 flex items-center justify-center gap-1 uppercase tracking-wider"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>Add</span>
              </button>
            ) : (
              <div className="w-full bg-orange-600 text-white rounded-xl shadow-md flex items-center justify-between p-1">
                <button
                  onClick={() => updateQuantity(item.id, -1)}
                  className="w-6 h-6 rounded-lg bg-orange-700/60 hover:bg-orange-800 flex items-center justify-center text-white active:scale-90"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="font-bold text-xs px-2">{quantity}</span>
                <button
                  onClick={() => updateQuantity(item.id, 1)}
                  className="w-6 h-6 rounded-lg bg-orange-700/60 hover:bg-orange-800 flex items-center justify-center text-white active:scale-90"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

