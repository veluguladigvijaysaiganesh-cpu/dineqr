import React from 'react';
import { FoodCategory } from 'shared';

interface CategoryNavProps {
  categories: FoodCategory[];
  activeCategory: string; // 'all' or category id
  onSelectCategory: (id: string) => void;
  vegFilter: 'all' | 'veg' | 'non-veg';
  onVegFilterChange: (filter: 'all' | 'veg' | 'non-veg') => void;
}

export const CategoryNav: React.FC<CategoryNavProps> = ({
  categories,
  activeCategory,
  onSelectCategory,
  vegFilter,
  onVegFilterChange
}) => {
  return (
    <div className="sticky top-0 z-20 bg-white/95 backdrop-blur-md border-b border-stone-200 shadow-sm py-2 px-4 space-y-2">
      {/* Category Pills Slider */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar scroll-smooth">
        <button
          onClick={() => onSelectCategory('all')}
          className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
            activeCategory === 'all'
              ? 'bg-stone-900 text-white shadow-sm'
              : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
          }`}
        >
          All Items
        </button>

        {categories.map(cat => {
          const isActive = activeCategory === cat.id;
          return (
            <button
              key={cat.id}
              onClick={() => onSelectCategory(cat.id)}
              className={`flex-shrink-0 px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all ${
                isActive
                  ? 'bg-stone-900 text-white shadow-sm'
                  : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
              }`}
            >
              {cat.name}
            </button>
          );
        })}
      </div>

      {/* Veg / Non-Veg Quick Filter Bar */}
      <div className="flex items-center justify-between text-xs pt-1 border-t border-stone-100">
        <span className="text-stone-400 font-medium text-[11px]">Dietary Preference:</span>
        <div className="flex items-center bg-stone-100 p-0.5 rounded-lg">
          <button
            onClick={() => onVegFilterChange('all')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium transition ${
              vegFilter === 'all' ? 'bg-white text-stone-900 shadow-xs' : 'text-stone-500'
            }`}
          >
            All
          </button>
          <button
            onClick={() => onVegFilterChange('veg')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${
              vegFilter === 'veg' ? 'bg-white text-emerald-700 shadow-xs' : 'text-stone-500'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-emerald-600"></span>
            Pure Veg
          </button>
          <button
            onClick={() => onVegFilterChange('non-veg')}
            className={`px-2.5 py-1 rounded-md text-[11px] font-medium flex items-center gap-1 transition ${
              vegFilter === 'non-veg' ? 'bg-white text-red-700 shadow-xs' : 'text-stone-500'
            }`}
          >
            <span className="w-2 h-2 rounded-full bg-red-600"></span>
            Non-Veg
          </button>
        </div>
      </div>
    </div>
  );
};

