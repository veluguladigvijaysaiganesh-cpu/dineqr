import React from 'react';
import { Sparkles, Flame, Tag } from 'lucide-react';

export const OffersBanner: React.FC = () => {
  return (
    <div className="px-4 py-3">
      <div className="bg-gradient-to-r from-orange-600 via-amber-600 to-rose-600 rounded-2xl p-3.5 text-white shadow-md relative overflow-hidden">
        {/* Decorative background shape */}
        <div className="absolute -right-6 -bottom-6 w-24 h-24 bg-white/10 rounded-full blur-xl pointer-events-none" />

        <div className="flex items-center justify-between">
          <div className="space-y-0.5">
            <div className="flex items-center gap-1.5 text-orange-200 text-[11px] font-bold uppercase tracking-wider">
              <Sparkles className="w-3.5 h-3.5 text-amber-300" />
              <span>Dine-In Special</span>
            </div>
            <h3 className="font-extrabold text-sm sm:text-base leading-tight">
              10% OFF on Chef's Tandoori Specials
            </h3>
            <p className="text-xs text-orange-100">
              Discounts applied automatically on selected dishes
            </p>
          </div>

          <div className="flex-shrink-0 bg-white/20 backdrop-blur-md px-3 py-2 rounded-xl text-center border border-white/20">
            <Tag className="w-4 h-4 mx-auto text-amber-300" />
            <span className="text-[10px] font-black tracking-wide block uppercase mt-0.5">
              AUTO SAVE
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

