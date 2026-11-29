import KDSAuth from './KDSAuth';
import React, { useEffect, useState, useRef } from 'react';
import {
  dbClient,
  Order,
  Restaurant,
  soundAlert,
  formatINR
} from 'shared';
import {
  ChefHat,
  Clock,
  Maximize2,
  Minimize2,
  CheckCircle2,
  AlertTriangle,
  Flame,
  Volume2,
  VolumeX,
  Utensils,
  Check,
  RefreshCw,
  Search,
  Wifi,
  Sparkles,
  Layers,
  ArrowRight,
  RotateCcw,
  Ban,
  Bell
} from 'lucide-react';

type FilterTab = 'active' | 'new' | 'preparing' | 'ready' | 'served';

const KitchenDashboard: React.FC = () => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [selectedRestaurant, setSelectedRestaurant] = useState<Restaurant | null>(null);
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [filterTab, setFilterTab] = useState<FilterTab>('active');
  const [searchQuery, setSearchQuery] = useState('');
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [currentTime, setCurrentTime] = useState<string>('');
  const [checkedItems, setCheckedItems] = useState<Record<string, boolean>>({});
  const [lastActionMsg, setLastActionMsg] = useState<string | null>(null);

  // Digital clock for kitchen
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })
      );
    };
    updateTime();
    const timer = setInterval(updateTime, 1000);
    return () => clearInterval(timer);
  }, []);

  // Load restaurants on mount
  useEffect(() => {
    async function init() {
      try {
        const restList = await dbClient.getRestaurants();
        setRestaurants(restList);
        if (restList.length > 0) {
          setSelectedRestaurant(restList[0]);
        }
      } catch (err) {
        console.error('Failed to load restaurants:', err);
      } finally {
        setLoading(false);
      }
    }
    init();
  }, []);

  // Fetch orders and subscribe to real-time events
  const loadOrders = async (restaurantId: string) => {
    try {
      const data = await dbClient.getOrders(restaurantId);
      setOrders(data);
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    }
  };

  useEffect(() => {
    if (!selectedRestaurant) return;

    loadOrders(selectedRestaurant.id);

    // Subscribe to SSE realtime events
    const unsubscribe = dbClient.subscribeToOrders(selectedRestaurant.id, (event) => {
      if (event.type === 'ORDER_PLACED') {
        if (soundEnabled) {
          soundAlert.playNewOrderChime();
        }
        showActionNotification(`ðŸ”” New Order Received: ${event.payload?.order_number || 'Just now'}!`);
      }
      loadOrders(selectedRestaurant.id);
    });

    // 3-second polling fallback for robust connection
    const interval = setInterval(() => {
      loadOrders(selectedRestaurant.id);
    }, 3000);

    return () => {
      unsubscribe();
      clearInterval(interval);
    };
  }, [selectedRestaurant?.id, soundEnabled]);

  const showActionNotification = (msg: string) => {
    setLastActionMsg(msg);
    setTimeout(() => {
      setLastActionMsg(null);
    }, 4000);
  };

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

  // Status transition handlers
  const handleStartCooking = async (order: Order) => {
    if (soundEnabled) soundAlert.playStatusBeep();
    await dbClient.updateOrderStatus(order.id, 'preparing', {
      notes: 'Station chef started cooking'
    });
    showActionNotification(`ðŸ”¥ Started cooking Ticket #${order.order_number}`);
    if (selectedRestaurant) loadOrders(selectedRestaurant.id);
  };

  const handleMarkReady = async (order: Order) => {
    if (soundEnabled) soundAlert.playStatusBeep();
    await dbClient.updateOrderStatus(order.id, 'ready', {
      notes: 'Plated & Ready for waiter pickup'
    });
    showActionNotification(`ðŸ½ï¸ Plated & Ready to Serve: Ticket #${order.order_number}`);
    if (selectedRestaurant) loadOrders(selectedRestaurant.id);
  };

  const handleMarkServed = async (order: Order) => {
    if (soundEnabled) soundAlert.playStatusBeep();
    await dbClient.updateOrderStatus(order.id, 'served', {
      notes: 'Delivered to dining table'
    });
    showActionNotification(`âœ… Completed & Served: Ticket #${order.order_number}`);
    if (selectedRestaurant) loadOrders(selectedRestaurant.id);
  };

  const handleRecallOrder = async (order: Order) => {
    if (!confirm(`Recall Ticket #${order.order_number} back to kitchen preparation?`)) return;
    await dbClient.updateOrderStatus(order.id, 'preparing', {
      notes: 'Recalled back to prep station'
    });
    showActionNotification(`â†©ï¸ Recalled Ticket #${order.order_number} back to Cooking`);
    if (selectedRestaurant) loadOrders(selectedRestaurant.id);
  };

  const handleRejectOrder = async (order: Order) => {
    const reason = prompt(`Enter rejection reason for Ticket #${order.order_number}:`, 'Item out of stock / Kitchen overloaded');
    if (!reason) return;
    await dbClient.updateOrderStatus(order.id, 'cancelled', {
      notes: `Rejected by Kitchen: ${reason}`
    });
    showActionNotification(`âŒ Rejected Ticket #${order.order_number}`);
    if (selectedRestaurant) loadOrders(selectedRestaurant.id);
  };

  // Filter and search orders
  const filteredOrders = orders.filter(order => {
    // Status filter
    if (filterTab === 'active') {
      if (!['placed', 'accepted', 'preparing', 'ready'].includes(order.status)) return false;
    } else if (filterTab === 'new') {
      if (!['placed', 'accepted'].includes(order.status)) return false;
    } else if (filterTab === 'preparing') {
      if (order.status !== 'preparing') return false;
    } else if (filterTab === 'ready') {
      if (order.status !== 'ready') return false;
    } else if (filterTab === 'served') {
      if (order.status !== 'served') return false;
    }

    // Search query filter
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = order.order_number.toLowerCase().includes(q);
      const matchTable = (order.table?.table_number || '').toLowerCase().includes(q);
      const matchItem = order.items?.some(it => it.item_name.toLowerCase().includes(q));
      if (!matchNum && !matchTable && !matchItem) return false;
    }

    return true;
  });

  // Calculate counts for badges
  const activeCount = orders.filter(o => ['placed', 'accepted', 'preparing', 'ready'].includes(o.status)).length;
  const newCount = orders.filter(o => ['placed', 'accepted'].includes(o.status)).length;
  const preparingCount = orders.filter(o => o.status === 'preparing').length;
  const readyCount = orders.filter(o => o.status === 'ready').length;
  const servedCount = orders.filter(o => o.status === 'served').length;

  const getElapsedTimeMinutes = (placedAt: string) => {
    const elapsedMs = Date.now() - new Date(placedAt).getTime();
    return Math.max(0, Math.floor(elapsedMs / (60 * 1000)));
  };

  return (
    <div className="min-h-screen bg-stone-950 text-stone-100 flex flex-col font-sans select-none">
      {/* ========================================================================= */}
      {/* 1. TOP KDS MASTER BAR (Industrial Kitchen Tablet & Display Header) */}
      {/* ========================================================================= */}
      <header className="bg-stone-900 border-b border-stone-800 px-4 py-3 flex flex-wrap items-center justify-between gap-3 sticky top-0 z-40 shadow-xl">
        {/* Left: Brand & Restaurant Selector */}
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-orange-600 flex items-center justify-center font-black text-white shadow-lg shadow-orange-600/30">
            <ChefHat className="w-6 h-6" />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-base font-black tracking-tight text-white uppercase flex items-center gap-2">
                Kitchen Display System
                <span className="text-[10px] bg-orange-500/20 text-orange-400 border border-orange-500/40 px-2 py-0.5 rounded-full font-bold">
                  KDS ONLY
                </span>
              </h1>
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-ping" title="Realtime SSE Active" />
            </div>

            {/* Restaurant Selector */}
            <div className="flex items-center gap-2 mt-0.5">
              <select
                value={selectedRestaurant?.id || ''}
                onChange={(e) => {
                  const found = restaurants.find(r => r.id === e.target.value);
                  if (found) setSelectedRestaurant(found);
                }}
                className="bg-stone-800 text-stone-200 text-xs font-bold py-1 px-2.5 rounded-lg border border-stone-700 focus:outline-none focus:border-orange-500 cursor-pointer"
              >
                {restaurants.map(r => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>

              <span className="text-[11px] text-stone-400 hidden sm:inline">
                â€¢ {activeCount} Active Tickets
              </span>
            </div>
          </div>
        </div>

        {/* Center: Digital Kitchen Clock & Live notification */}
        <div className="hidden lg:flex items-center gap-4">
          {lastActionMsg && (
            <div className="bg-orange-500/20 border border-orange-500/40 text-orange-300 text-xs font-bold px-3 py-1.5 rounded-xl flex items-center gap-2 animate-pulse">
              <Bell className="w-3.5 h-3.5 text-orange-400" />
              <span>{lastActionMsg}</span>
            </div>
          )}

          <div className="bg-stone-950 px-4 py-1.5 rounded-xl border border-stone-800 flex items-center gap-2">
            <Clock className="w-4 h-4 text-orange-400" />
            <span className="font-mono text-sm font-black tracking-wider text-orange-300">
              {currentTime}
            </span>
          </div>
        </div>

        {/* Right: Sound Alert, Fullscreen, Search & Refresh */}
        <div className="flex items-center gap-2">
          {/* Quick Search */}
          <div className="relative hidden md:block">
            <Search className="w-3.5 h-3.5 text-stone-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              placeholder="Filter ticket or table..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-stone-950 text-stone-200 text-xs pl-8 pr-3 py-1.5 rounded-xl border border-stone-800 focus:outline-none focus:border-orange-500 w-44"
            />
          </div>

          {/* Sound Toggle */}
          <button
            onClick={() => {
              const next = !soundEnabled;
              setSoundEnabled(next);
              if (next) soundAlert.playNewOrderChime();
            }}
            className={`p-2 rounded-xl border text-xs font-bold flex items-center gap-1.5 transition ${
              soundEnabled
                ? 'bg-stone-800 text-orange-400 border-orange-500/30 hover:bg-stone-700'
                : 'bg-stone-900 text-stone-500 border-stone-800 hover:text-stone-300'
            }`}
            title={soundEnabled ? 'Kitchen Chime Sound ON (Click to mute)' : 'Sound Muted (Click to enable)'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">{soundEnabled ? 'Sound ON' : 'Muted'}</span>
          </button>

          {/* Refresh Button */}
          <button
            onClick={() => {
              if (selectedRestaurant) loadOrders(selectedRestaurant.id);
            }}
            className="p-2 rounded-xl bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 transition"
            title="Refresh ticket queue"
          >
            <RefreshCw className="w-4 h-4" />
          </button>

          {/* Fullscreen Button */}
          <button
            onClick={toggleFullscreen}
            className="p-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-md shadow-orange-600/30 transition"
            title="Toggle Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            <span className="hidden sm:inline">{isFullscreen ? 'Exit' : 'Full Screen'}</span>
          </button>
        </div>
      </header>

      {/* ========================================================================= */}
      {/* 2. KDS STATUS FILTER TABS BAR (Order Pipeline Stages) */}
      {/* ========================================================================= */}
      <div className="bg-stone-900/80 backdrop-blur border-b border-stone-800/80 px-4 py-2.5 flex items-center justify-between gap-2 overflow-x-auto">
        <div className="flex items-center gap-2">
          {/* Active Orders */}
          <button
            onClick={() => setFilterTab('active')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition ${
              filterTab === 'active'
                ? 'bg-orange-600 text-white shadow-md shadow-orange-600/30'
                : 'bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Flame className="w-3.5 h-3.5" />
            <span>All Active</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              filterTab === 'active' ? 'bg-orange-950 text-orange-200' : 'bg-stone-700 text-stone-300'
            }`}>
              {activeCount}
            </span>
          </button>

          {/* New Orders */}
          <button
            onClick={() => setFilterTab('new')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition ${
              filterTab === 'new'
                ? 'bg-amber-500 text-stone-950 shadow-md shadow-amber-500/30'
                : 'bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            <AlertTriangle className="w-3.5 h-3.5" />
            <span>New Orders</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              filterTab === 'new' ? 'bg-amber-950 text-amber-200' : 'bg-stone-700 text-stone-300'
            }`}>
              {newCount}
            </span>
          </button>

          {/* Preparing */}
          <button
            onClick={() => setFilterTab('preparing')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition ${
              filterTab === 'preparing'
                ? 'bg-blue-600 text-white shadow-md shadow-blue-600/30'
                : 'bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5" />
            <span>Cooking</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              filterTab === 'preparing' ? 'bg-blue-950 text-blue-200' : 'bg-stone-700 text-stone-300'
            }`}>
              {preparingCount}
            </span>
          </button>

          {/* Ready */}
          <button
            onClick={() => setFilterTab('ready')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition ${
              filterTab === 'ready'
                ? 'bg-purple-600 text-white shadow-md shadow-purple-600/30'
                : 'bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            <Utensils className="w-3.5 h-3.5" />
            <span>Ready to Plate</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              filterTab === 'ready' ? 'bg-purple-950 text-purple-200' : 'bg-stone-700 text-stone-300'
            }`}>
              {readyCount}
            </span>
          </button>

          {/* Served */}
          <button
            onClick={() => setFilterTab('served')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-black uppercase tracking-wider flex items-center gap-2 transition ${
              filterTab === 'served'
                ? 'bg-emerald-600 text-white shadow-md shadow-emerald-600/30'
                : 'bg-stone-800 text-stone-400 hover:text-stone-200'
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>Served Today</span>
            <span className={`px-1.5 py-0.2 rounded-full text-[10px] ${
              filterTab === 'served' ? 'bg-emerald-950 text-emerald-200' : 'bg-stone-700 text-stone-300'
            }`}>
              {servedCount}
            </span>
          </button>
        </div>

        {/* Quick Legend / Guide */}
        <div className="hidden xl:flex items-center gap-3 text-[11px] text-stone-400">
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500" /> &lt;10m
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-amber-500" /> 10-18m
          </span>
          <span className="flex items-center gap-1">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500 animate-pulse" /> &gt;18m (Overdue)
          </span>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. KDS TICKETS GRID (ONLY ORDERS DISPLAY) */}
      {/* ========================================================================= */}
      <main className="flex-1 p-4 overflow-y-auto">
        {loading ? (
          <div className="py-32 text-center space-y-4">
            <div className="w-12 h-12 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
            <p className="text-sm font-bold text-stone-400 uppercase tracking-widest">
              Connecting to Kitchen Pipeline...
            </p>
          </div>
        ) : filteredOrders.length === 0 ? (
          <div className="bg-stone-900 border border-stone-800 rounded-3xl p-16 text-center space-y-4 max-w-lg mx-auto my-12 shadow-2xl">
            <div className="w-20 h-20 rounded-full bg-stone-800 flex items-center justify-center mx-auto text-emerald-400">
              <CheckCircle2 className="w-10 h-10" />
            </div>
            <h3 className="text-2xl font-black text-white">Kitchen Line is Clear!</h3>
            <p className="text-xs text-stone-400 leading-relaxed">
              No orders waiting in this section. New tickets scanned from customer dining tables will appear here automatically with sound notification.
            </p>
            {filterTab !== 'active' && (
              <button
                onClick={() => setFilterTab('active')}
                className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold transition"
              >
                View All Active Orders
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
            {filteredOrders.map(order => {
              const elapsed = getElapsedTimeMinutes(order.placed_at);
              const isOverdue = elapsed >= order.estimated_prep_time_minutes;
              const isMedium = elapsed >= 12;

              return (
                <div
                  key={order.id}
                  className={`rounded-2xl border flex flex-col justify-between overflow-hidden shadow-xl transition-all duration-200 ${
                    isOverdue
                      ? 'border-red-500/80 bg-stone-900 ring-2 ring-red-500/50 shadow-red-950/40'
                      : order.status === 'ready'
                      ? 'border-purple-500/80 bg-stone-900 ring-1 ring-purple-500/30'
                      : order.status === 'preparing'
                      ? 'border-blue-500/80 bg-stone-900'
                      : isMedium
                      ? 'border-amber-500/80 bg-stone-900 ring-1 ring-amber-500/30'
                      : 'border-stone-800 bg-stone-900'
                  }`}
                >
                  {/* Ticket Header Bar */}
                  <div
                    className={`p-3.5 border-b text-white flex items-center justify-between ${
                      isOverdue
                        ? 'bg-red-950/80 border-red-800/80'
                        : order.status === 'ready'
                        ? 'bg-purple-950/80 border-purple-800/80'
                        : order.status === 'preparing'
                        ? 'bg-blue-950/80 border-blue-800/80'
                        : order.status === 'placed' || order.status === 'accepted'
                        ? 'bg-amber-950/80 border-amber-800/80'
                        : 'bg-stone-800 border-stone-700'
                    }`}
                  >
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] font-black uppercase tracking-widest text-stone-300">
                          TICKET #{order.order_number.replace('ORD-', '')}
                        </span>
                        <span
                          className={`text-[9px] font-black uppercase px-2 py-0.5 rounded-full ${
                            order.status === 'ready'
                              ? 'bg-purple-500/30 text-purple-300 border border-purple-400/40'
                              : order.status === 'preparing'
                              ? 'bg-blue-500/30 text-blue-300 border border-blue-400/40'
                              : order.status === 'served'
                              ? 'bg-emerald-500/30 text-emerald-300 border border-emerald-400/40'
                              : 'bg-amber-500/30 text-amber-300 border border-amber-400/40'
                          }`}
                        >
                          {order.status}
                        </span>
                      </div>
                      <h3 className="text-xl font-black text-white mt-0.5 tracking-tight">
                        {order.table?.table_number || 'Dine-In Table'}
                      </h3>
                      {order.customer_name && (
                        <span className="text-[11px] text-stone-300 font-semibold block truncate max-w-[140px]">
                          ðŸ‘¤ {order.customer_name}
                        </span>
                      )}
                    </div>

                    <div className="text-right space-y-0.5">
                      <div
                        className={`inline-flex items-center gap-1 font-black text-xs px-2.5 py-1 rounded-lg border ${
                          isOverdue
                            ? 'bg-red-600 text-white border-red-500 animate-pulse'
                            : isMedium
                            ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                            : 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                        }`}
                      >
                        <Clock className="w-3.5 h-3.5" />
                        <span>{elapsed}m ago</span>
                      </div>
                      <span className="text-[10px] font-bold text-stone-400 block">
                        Est: ~{order.estimated_prep_time_minutes}m
                      </span>
                    </div>
                  </div>

                  {/* Dish Checklist Area */}
                  <div className="p-3.5 flex-1 space-y-2 bg-stone-900/60">
                    <span className="text-[10px] font-black uppercase text-stone-500 tracking-wider block">
                      Dishes to Prepare ({order.items?.length || 0} items):
                    </span>

                    <div className="space-y-1.5">
                      {order.items?.map(item => {
                        const isChecked = !!checkedItems[item.id];

                        return (
                          <div
                            key={item.id}
                            onClick={() => toggleCheckItem(item.id)}
                            className={`p-2 rounded-xl border flex items-start gap-2.5 cursor-pointer transition select-none ${
                              isChecked
                                ? 'bg-emerald-950/30 border-emerald-500/40 opacity-50'
                                : 'bg-stone-800/80 border-stone-700/80 hover:border-orange-500/50'
                            }`}
                          >
                            {/* Tap checkbox */}
                            <div
                              className={`w-5 h-5 rounded-md flex items-center justify-center flex-shrink-0 mt-0.5 border ${
                                isChecked
                                  ? 'bg-emerald-600 border-emerald-500 text-white'
                                  : 'border-stone-600 bg-stone-900 text-transparent'
                              }`}
                            >
                              <Check className="w-3.5 h-3.5" />
                            </div>

                            <div className="flex-1 min-w-0">
                              <div className="flex items-baseline justify-between gap-1">
                                <span
                                  className={`text-xs font-bold leading-tight ${
                                    isChecked
                                      ? 'line-through text-stone-500'
                                      : 'text-stone-100'
                                  }`}
                                >
                                  {item.item_name}
                                </span>
                                <span className="font-mono font-black text-sm text-orange-400 flex-shrink-0">
                                  Ã—{item.quantity}
                                </span>
                              </div>

                              {/* Special Cooking Note for Item */}
                              {item.special_instructions && (
                                <p className="text-[11px] font-bold text-amber-300 bg-amber-950/60 border border-amber-500/30 px-2 py-0.5 rounded-md mt-1">
                                  âš ï¸ {item.special_instructions}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* Overall Order Notes */}
                    {order.special_instructions && (
                      <div className="bg-amber-950/50 border border-amber-500/40 rounded-xl p-2.5 text-xs text-amber-200 mt-2">
                        <strong className="block text-[10px] font-black uppercase text-amber-400 tracking-wider">
                          Special Preparation Instructions:
                        </strong>
                        <span className="font-semibold">{order.special_instructions}</span>
                      </div>
                    )}
                  </div>

                  {/* KDS Action Buttons Footer */}
                  <div className="p-3 bg-stone-950 border-t border-stone-800 space-y-2">
                    {order.status === 'placed' || order.status === 'accepted' ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleStartCooking(order)}
                          className="flex-1 py-3 bg-orange-600 hover:bg-orange-500 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg shadow-orange-600/30 flex items-center justify-center gap-1.5 transition active:scale-98"
                        >
                          <ChefHat className="w-4 h-4" />
                          <span>Start Cooking</span>
                        </button>

                        <button
                          onClick={() => handleRejectOrder(order)}
                          className="p-3 bg-stone-800 hover:bg-red-900/40 text-stone-400 hover:text-red-400 border border-stone-700 rounded-xl transition"
                          title="Reject order"
                        >
                          <Ban className="w-4 h-4" />
                        </button>
                      </div>
                    ) : order.status === 'preparing' ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleMarkReady(order)}
                          className="flex-1 py-3 bg-purple-600 hover:bg-purple-500 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg shadow-purple-600/30 flex items-center justify-center gap-1.5 transition active:scale-98"
                        >
                          <Utensils className="w-4 h-4" />
                          <span>Ready to Serve!</span>
                        </button>
                      </div>
                    ) : order.status === 'ready' ? (
                      <div className="flex gap-2">
                        <button
                          onClick={() => handleMarkServed(order)}
                          className="flex-1 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl font-black text-xs uppercase tracking-wider shadow-lg shadow-emerald-600/30 flex items-center justify-center gap-1.5 transition active:scale-98"
                        >
                          <CheckCircle2 className="w-4 h-4" />
                          <span>Mark as Served</span>
                        </button>

                        <button
                          onClick={() => handleRecallOrder(order)}
                          className="p-3 bg-stone-800 hover:bg-stone-700 text-stone-300 border border-stone-700 rounded-xl transition"
                          title="Recall back to cooking"
                        >
                          <RotateCcw className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="py-2 text-center text-xs font-bold text-stone-500">
                        Completed & Served
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>

      {/* ========================================================================= */}
      {/* 4. KDS FOOTER BAR */}
      {/* ========================================================================= */}
      <footer className="bg-stone-900 border-t border-stone-800 px-4 py-2 flex items-center justify-between text-xs text-stone-400">
        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-emerald-400" />
          <span>Realtime Kitchen Bus Connected</span>
        </div>

        <div>
          <span>DineQR Industrial KDS â€¢ Dedicated Kitchen Terminal</span>
        </div>
      </footer>
    </div>
  );
};
const App: React.FC = () => {
  return (
    <KDSAuth>
      <KitchenDashboard />
    </KDSAuth>
  );
};

export default App;
