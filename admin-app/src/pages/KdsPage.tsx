import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, Order, soundAlert, formatRemainingTime } from 'shared';
import {
  ChefHat,
  Clock,
  Maximize2,
  Minimize2,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Volume2,
  Utensils,
  Check,
  RefreshCw
} from 'lucide-react';

export const KdsPage: React.FC = () => {
  const { currentRestaurant } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!currentRestaurant) return;

    let unsubscribe: (() => void) | null = null;

    async function load() {
      if (!currentRestaurant) return;
      try {
        const data = await dbClient.getOrders(currentRestaurant.id);
        // Only active kitchen orders: placed, accepted, preparing
        const kitchenOrders = data.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status));
        setOrders(kitchenOrders);
      } finally {
        setLoading(false);
      }

      // Realtime subscription
      unsubscribe = dbClient.subscribeToOrders(currentRestaurant.id, (event) => {
        if (event.type === 'ORDER_PLACED') {
          soundAlert.playNewOrderChime();
        }
        dbClient.getOrders(currentRestaurant.id).then(all => {
          setOrders(all.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status)));
        });
      });
    }

    load();

    const pollInterval = setInterval(() => {
      if (currentRestaurant) {
        dbClient.getOrders(currentRestaurant.id).then(all => {
          setOrders(all.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status)));
        }).catch(() => {});
      }
    }, 3000);

    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(pollInterval);
    };
  }, [currentRestaurant?.id]);

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
  };

  const toggleCheckItem = (itemId: string) => {
    setCheckedItems(prev => ({ ...prev, [itemId]: !prev[itemId] }));
  };

  const handleAdvanceStatus = async (order: Order) => {
    soundAlert.playStatusBeep();
    const nextStatus = order.status === 'placed' || order.status === 'accepted' ? 'preparing' : 'ready';
    await dbClient.updateOrderStatus(order.id, nextStatus, {
      notes: `Updated from Kitchen Display System`
    });
    const all = await dbClient.getOrders(currentRestaurant!.id);
    setOrders(all.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status)));
  };

  const getElapsedTimeMinutes = (placedAt: string) => {
    const elapsedMs = Date.now() - new Date(placedAt).getTime();
    return Math.max(0, Math.floor(elapsedMs / (60 * 1000)));
  };

  return (
    <div className={`space-y-4 max-w-7xl mx-auto ${isFullscreen ? 'p-4 bg-stone-950 min-h-screen text-white' : ''}`}>
      {/* KDS Header Bar */}
      <div className="bg-stone-900 text-white p-4 rounded-2xl flex items-center justify-between shadow-lg border border-stone-800">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-orange-600 flex items-center justify-center font-black text-white shadow-md">
            <ChefHat className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-lg font-black tracking-tight text-white">
                Kitchen Display System (KDS)
              </h1>
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
            </div>
            <p className="text-xs text-stone-400">
              {currentRestaurant?.name} • Live Cooking Pipeline ({orders.length} Active Tickets)
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={() => soundAlert.playNewOrderChime()}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700"
            title="Audio alert test"
          >
            <Volume2 className="w-4 h-4 text-orange-400" />
          </button>

          <button
            onClick={toggleFullscreen}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-xs font-bold text-stone-200 border border-stone-700"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}</span>
          </button>
        </div>
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="py-24 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-400">Loading Kitchen Stations...</p>
        </div>
      ) : orders.length === 0 ? (
        <div className="bg-white rounded-3xl p-16 text-center space-y-3 border border-stone-200 shadow-sm">
          <CheckCircle2 className="w-14 h-14 text-emerald-500 mx-auto" />
          <h3 className="text-xl font-black text-stone-900">Kitchen Pipeline All Clear!</h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            All customer dining orders are prepared and served. Waiting for new table tickets.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {orders.map(order => {
            const elapsed = getElapsedTimeMinutes(order.placed_at);
            const isUrgent = elapsed >= order.estimated_prep_time_minutes;
            const isMedium = elapsed >= 12;

            return (
              <div
                key={order.id}
                className={`rounded-2xl border flex flex-col justify-between overflow-hidden shadow-md transition-all ${
                  isUrgent
                    ? 'border-red-500 bg-red-50/20 ring-2 ring-red-400/40'
                    : isMedium
                    ? 'border-amber-400 bg-amber-50/20'
                    : 'border-stone-300 bg-white'
                }`}
              >
                {/* Header Ticket Bar */}
                <div className={`p-3.5 border-b text-white flex items-center justify-between ${
                  isUrgent
                    ? 'bg-red-700 border-red-800'
                    : order.status === 'preparing'
                    ? 'bg-orange-700 border-orange-800'
                    : 'bg-stone-800 border-stone-900'
                }`}>
                  <div>
                    <span className="text-[10px] font-extrabold uppercase tracking-widest text-orange-200 block">
                      TICKET #{order.order_number.replace('ORD-', '')}
                    </span>
                    <h3 className="text-lg font-black leading-tight text-white">
                      {order.table?.table_number || 'Table'}
                    </h3>
                  </div>

                  <div className="text-right">
                    <div className="flex items-center gap-1 font-black text-sm bg-black/40 px-2.5 py-1 rounded-lg">
                      <Clock className="w-3.5 h-3.5" />
                      <span>{elapsed}m ago</span>
                    </div>
                    <span className="text-[10px] uppercase font-bold text-orange-200 block mt-0.5">
                      Target: ~{order.estimated_prep_time_minutes}m
                    </span>
                  </div>
                </div>

                {/* Ticket Items Checklist */}
                <div className="p-4 flex-1 space-y-2.5 bg-stone-50">
                  <span className="text-[10px] font-black uppercase text-stone-400 tracking-wider block">
                    Dishes to Cook:
                  </span>

                  <div className="space-y-2">
                    {order.items?.map(item => {
                      const isChecked = !!checkedItems[item.id];

                      return (
                        <div
                          key={item.id}
                          onClick={() => toggleCheckItem(item.id)}
                          className={`p-2 rounded-xl border flex items-start gap-2.5 cursor-pointer transition select-none ${
                            isChecked
                              ? 'bg-emerald-50 border-emerald-300 opacity-60'
                              : 'bg-white border-stone-200 hover:border-orange-300'
                          }`}
                        >
                          <div className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 border ${
                            isChecked ? 'bg-emerald-600 border-emerald-600 text-white' : 'border-stone-300 bg-stone-50'
                          }`}>
                            {isChecked && <Check className="w-3.5 h-3.5" />}
                          </div>

                          <div className="flex-1 min-w-0">
                            <div className="flex items-baseline justify-between">
                              <span className={`text-xs font-bold leading-tight ${
                                isChecked ? 'line-through text-stone-400' : 'text-stone-900'
                              }`}>
                                {item.item_name}
                              </span>
                              <span className="font-black text-xs text-orange-600 ml-1">
                                ×{item.quantity}
                              </span>
                            </div>

                            {item.special_instructions && (
                              <p className="text-[11px] font-bold text-amber-700 bg-amber-100/70 px-1.5 py-0.5 rounded mt-1">
                                ⚠️ {item.special_instructions}
                              </p>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  {/* Order level notes */}
                  {order.special_instructions && (
                    <div className="bg-amber-100 border border-amber-300 rounded-xl p-2 text-xs text-amber-900">
                      <strong className="block text-[10px] font-black uppercase text-amber-800">
                        Special Prep Note:
                      </strong>
                      <span className="font-semibold">{order.special_instructions}</span>
                    </div>
                  )}
                </div>

                {/* Big Kitchen Action Button */}
                <div className="p-3 bg-white border-t border-stone-200">
                  {order.status === 'placed' || order.status === 'accepted' ? (
                    <button
                      onClick={() => handleAdvanceStatus(order)}
                      className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 active:scale-98 transition"
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>Start Cooking</span>
                    </button>
                  ) : (
                    <button
                      onClick={() => handleAdvanceStatus(order)}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-md flex items-center justify-center gap-1.5 active:scale-98 transition"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Ready to Serve!</span>
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

