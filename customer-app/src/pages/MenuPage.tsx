import React, { useEffect, useState, useMemo } from 'react';
import { useParams, useSearchParams, Link } from 'react-router-dom';
import { dbClient, Restaurant, RestaurantTable, FoodCategory, MenuItem, formatINR } from 'shared';
import { useCart } from '../context/CartContext';
import { Header } from '../components/Header';
import { TableBanner } from '../components/TableBanner';
import { CategoryNav } from '../components/CategoryNav';
import { OffersBanner } from '../components/OffersBanner';
import { FoodCard } from '../components/FoodCard';
import { CartDrawer } from '../components/CartDrawer';
import { Search, ShoppingBag, ArrowRight, AlertCircle, UtensilsCrossed } from 'lucide-react';

export const MenuPage: React.FC = () => {
  const { restaurantSlug } = useParams<{ restaurantSlug: string }>();
  const [searchParams] = useSearchParams();
  const tableParam = searchParams.get('table') || '';

  const {
    restaurant,
    table,
    cartItems,
    totals,
    setRestaurant,
    setTable
  } = useCart();

  const [categories, setCategories] = useState<FoodCategory[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [tableValidationMessage, setTableValidationMessage] = useState<string | null>(null);

  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [vegFilter, setVegFilter] = useState<'all' | 'veg' | 'non-veg'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [isCartOpen, setIsCartOpen] = useState(false);

  // 1. Fetch Restaurant & Validate Table
  useEffect(() => {
    async function init() {
      setLoading(true);
      try {
        const targetSlug = restaurantSlug || 'royal-spice';
        const rest = await dbClient.getRestaurant(targetSlug);
        if (!rest) {
          setTableValidationMessage('Restaurant not found or inactive.');
          return;
        }
        setRestaurant(rest);

        // Fetch categories & menu items
        const [cats, items] = await Promise.all([
          dbClient.getCategories(rest.id),
          dbClient.getMenuItems(rest.id)
        ]);
        setCategories(cats);
        setMenuItems(items);

        // Validate table identifier
        if (tableParam) {
          let verifiedTable: RestaurantTable | null = null;
          // Check by token first
          verifiedTable = await dbClient.getTableByToken(tableParam);
          // If not found by token, check by table ID
          if (!verifiedTable) {
            verifiedTable = await dbClient.getTableById(tableParam);
          }

          if (verifiedTable && verifiedTable.restaurant_id === rest.id) {
            setTable(verifiedTable);
            setTableValidationMessage(null);
          } else {
            setTable(null);
            setTableValidationMessage('Invalid table QR code. Please scan a valid dining table code.');
          }
        }
      } catch (err: any) {
        console.error('Menu load error:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, [restaurantSlug, tableParam, setRestaurant, setTable]);

  // 2. Filter menu items
  const filteredItems = useMemo(() => {
    return menuItems.filter(item => {
      // Category filter
      if (activeCategory !== 'all' && item.category_id !== activeCategory) {
        return false;
      }
      // Veg / Non-Veg filter
      if (vegFilter === 'veg' && !item.is_veg) return false;
      if (vegFilter === 'non-veg' && item.is_veg) return false;
      // Search query
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase();
        const matchName = item.name.toLowerCase().includes(query);
        const matchDesc = item.description.toLowerCase().includes(query);
        if (!matchName && !matchDesc) return false;
      }
      return true;
    });
  }, [menuItems, activeCategory, vegFilter, searchQuery]);

  // Group items by category for cleaner display when 'all' is selected
  const itemsByCategory = useMemo(() => {
    if (activeCategory !== 'all' || searchQuery.trim()) {
      return [{ category: null, items: filteredItems }];
    }
    return categories.map(cat => ({
      category: cat,
      items: filteredItems.filter(i => i.category_id === cat.id)
    })).filter(group => group.items.length > 0);
  }, [categories, filteredItems, activeCategory, searchQuery]);

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center space-y-3">
          <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-600">Loading Restaurant Menu...</p>
        </div>
      </div>
    );
  }

  if (!restaurant) {
    return (
      <div className="min-h-screen bg-stone-50 flex items-center justify-center p-6">
        <div className="text-center space-y-4 max-w-sm">
          <AlertCircle className="w-12 h-12 text-red-500 mx-auto" />
          <h2 className="text-lg font-bold text-stone-900">Restaurant Not Found</h2>
          <p className="text-xs text-stone-500">
            The requested restaurant could not be located. Please check the URL or scan the QR code again.
          </p>
          <Link
            to="/"
            className="inline-block px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold"
          >
            Go to Home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-stone-50 pb-28">
      {/* Table Banner Notification if table is invalid or missing */}
      <TableBanner table={table} restaurantSlug={restaurant.slug} />

      {tableValidationMessage && (
        <div className="bg-red-50 border-b border-red-200 px-4 py-2 text-xs text-red-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 flex-shrink-0 text-red-500" />
          <span>{tableValidationMessage}</span>
        </div>
      )}

      {/* Restaurant Header */}
      <Header restaurant={restaurant} table={table} />

      {/* Search Input Bar */}
      <div className="px-4 pt-3 pb-1">
        <div className="relative">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-stone-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search for biryani, paneer, starters..."
            className="w-full pl-10 pr-4 py-2.5 bg-white border border-stone-200 rounded-2xl text-xs sm:text-sm text-stone-900 placeholder-stone-400 focus:outline-none focus:border-orange-500 shadow-sm"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              className="absolute right-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-stone-400 hover:text-stone-600"
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Special Offers Banner */}
      {!searchQuery && <OffersBanner />}

      {/* Sticky Category & Dietary Filter Nav */}
      <CategoryNav
        categories={categories}
        activeCategory={activeCategory}
        onSelectCategory={setActiveCategory}
        vegFilter={vegFilter}
        onVegFilterChange={setVegFilter}
      />

      {/* Food Items List */}
      <div className="px-4 py-4 space-y-6 max-w-2xl mx-auto">
        {filteredItems.length === 0 ? (
          <div className="py-16 text-center space-y-3">
            <UtensilsCrossed className="w-12 h-12 text-stone-300 mx-auto" />
            <h4 className="text-sm font-bold text-stone-700">No dishes match your filters</h4>
            <p className="text-xs text-stone-400">
              Try resetting your search query or dietary filters.
            </p>
            <button
              onClick={() => {
                setActiveCategory('all');
                setVegFilter('all');
                setSearchQuery('');
              }}
              className="px-4 py-2 bg-stone-900 text-white rounded-xl text-xs font-bold"
            >
              Reset Filters
            </button>
          </div>
        ) : (
          itemsByCategory.map((group, idx) => (
            <div key={idx} className="space-y-3">
              {group.category && (
                <div className="flex items-center justify-between pt-2">
                  <h3 className="font-extrabold text-base text-stone-900">
                    {group.category.name}
                  </h3>
                  <span className="text-xs text-stone-400 font-medium">
                    {group.items.length} {group.items.length === 1 ? 'dish' : 'dishes'}
                  </span>
                </div>
              )}

              <div className="space-y-3">
                {group.items.map(item => (
                  <FoodCard key={item.id} item={item} />
                ))}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Floating Bottom Cart Bar */}
      {cartItems.length > 0 && (
        <div className="fixed bottom-3 left-4 right-4 z-40 max-w-md mx-auto animate-slideUp">
          <button
            onClick={() => setIsCartOpen(true)}
            className="w-full bg-stone-900 hover:bg-stone-800 text-white p-3.5 rounded-2xl shadow-xl flex items-center justify-between transition-all active:scale-98 border border-stone-700/50"
          >
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-black text-xs text-white shadow">
                {totals.itemCount}
              </div>
              <div className="text-left">
                <span className="block text-[11px] text-stone-300 font-medium leading-none">
                  Total Payable
                </span>
                <span className="text-sm font-extrabold text-white">
                  {formatINR(totals.totalAmount)}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-extrabold text-orange-400 bg-white/10 px-3 py-1.5 rounded-xl">
              <span>View Cart</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </div>
          </button>
        </div>
      )}

      {/* Shopping Cart Drawer */}
      <CartDrawer isOpen={isCartOpen} onClose={() => setIsCartOpen(false)} />
    </div>
  );
};

