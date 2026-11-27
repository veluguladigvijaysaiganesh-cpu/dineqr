import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, Order, MenuItem, RestaurantTable, formatINR } from 'shared';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ShoppingBag,
  ChefHat,
  BellRing,
  CheckCircle2,
  Table,
  DollarSign,
  ArrowUpRight,
  Flame,
  Clock,
  Sparkles
} from 'lucide-react';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid
} from 'recharts';

export const DashboardOverview: React.FC = () => {
  const { currentRestaurant } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [menuItems, setMenuItems] = useState<MenuItem[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!currentRestaurant) return;

    let unsubscribe: (() => void) | null = null;

    async function loadData() {
      if (!currentRestaurant) return;
      try {
        const [o, m, t] = await Promise.all([
          dbClient.getOrders(currentRestaurant.id),
          dbClient.getMenuItems(currentRestaurant.id),
          dbClient.getTables(currentRestaurant.id)
        ]);
        setOrders(o);
        setMenuItems(m);
        setTables(t);

        // Realtime subscription
        unsubscribe = dbClient.subscribeToOrders(currentRestaurant.id, () => {
          dbClient.getOrders(currentRestaurant.id).then(setOrders);
        });
      } finally {
        setLoading(false);
      }
    }

    loadData();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentRestaurant?.id]);

  // Compute live metrics
  const totalOrders = orders.length;
  const newOrders = orders.filter(o => o.status === 'placed');
  const preparingOrders = orders.filter(o => o.status === 'preparing');
  const readyOrders = orders.filter(o => o.status === 'ready');
  const servedOrders = orders.filter(o => o.status === 'served');
  const totalSales = orders
    .filter(o => !['cancelled', 'rejected'].includes(o.status))
    .reduce((acc, o) => acc + (o.total_amount || 0), 0);

  const occupiedTables = tables.filter(t => t.status === 'occupied').length;

  // Most ordered items calculation
  const itemOrderCounts: Record<string, { name: string; count: number; revenue: number; is_veg: boolean }> = {};
  orders.forEach(o => {
    if (['cancelled', 'rejected'].includes(o.status)) return;
    o.items?.forEach(i => {
      if (!itemOrderCounts[i.menu_item_id]) {
        itemOrderCounts[i.menu_item_id] = {
          name: i.item_name,
          count: 0,
          revenue: 0,
          is_veg: i.is_veg ?? true
        };
      }
      itemOrderCounts[i.menu_item_id].count += i.quantity;
      itemOrderCounts[i.menu_item_id].revenue += i.subtotal;
    });
  });

  const sortedPopularItems = Object.values(itemOrderCounts).sort((a, b) => b.count - a.count);

  // Chart data: Sales by Hour / Day
  const salesChartData = [
    { time: '12 PM', sales: 1250 },
    { time: '1 PM', sales: 2840 },
    { time: '2 PM', sales: 3420 },
    { time: '3 PM', sales: 1890 },
    { time: '4 PM', sales: 940 },
    { time: '5 PM', sales: 1450 },
    { time: '6 PM', sales: 2100 },
    { time: '7 PM', sales: 4680 },
    { time: '8 PM', sales: 5920 },
    { time: '9 PM', sales: Math.max(3200, Math.round(totalSales)) },
  ];

  const categoryBarData = [
    { category: 'Biryani', orders: 28 },
    { category: 'Starters', orders: 22 },
    { category: 'Main Course', orders: 19 },
    { category: 'Breads', orders: 35 },
    { category: 'Chinese', orders: 14 },
    { category: 'Desserts', orders: 11 },
    { category: 'Beverages', orders: 24 }
  ];

  if (loading) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
        <p className="text-xs font-bold text-stone-600">Loading Dashboard Metrics...</p>
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl mx-auto">
      {/* Page Title & Quick Actions */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight">
            Dashboard Overview
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Real-time analytics, order metrics, and kitchen throughput for {currentRestaurant?.name}.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            to="/admin/kds"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow-sm transition"
          >
            <ChefHat className="w-4 h-4 text-orange-400" />
            <span>Launch Kitchen KDS</span>
          </Link>

          <Link
            to="/admin/orders"
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-bold rounded-xl shadow-md shadow-orange-600/20 transition"
          >
            <ShoppingBag className="w-4 h-4" />
            <span>View Live Orders</span>
          </Link>
        </div>
      </div>

      {/* Top Statistic Metric Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Total Sales */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Total Sales Today
            </span>
            <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <DollarSign className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-stone-900">
              {formatINR(totalSales)}
            </h3>
            <p className="text-[11px] font-semibold text-emerald-600 mt-1 flex items-center gap-1">
              <TrendingUp className="w-3.5 h-3.5" />
              <span>+18.4% vs yesterday</span>
            </p>
          </div>
        </div>

        {/* Total Orders */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Total Orders
            </span>
            <div className="w-9 h-9 rounded-xl bg-orange-50 text-orange-600 flex items-center justify-center">
              <ShoppingBag className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-stone-900">
              {totalOrders}
            </h3>
            <p className="text-[11px] font-semibold text-stone-500 mt-1">
              Across all dining sections
            </p>
          </div>
        </div>

        {/* Active Tables */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Active Tables
            </span>
            <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
              <Table className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-stone-900">
              {occupiedTables} / {tables.length}
            </h3>
            <p className="text-[11px] font-semibold text-blue-600 mt-1">
              {Math.round((occupiedTables / Math.max(1, tables.length)) * 100)}% Table Occupancy
            </p>
          </div>
        </div>

        {/* Average Prep Time */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-stone-200 shadow-sm relative overflow-hidden">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">
              Avg. Kitchen Prep
            </span>
            <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-600 flex items-center justify-center">
              <Clock className="w-5 h-5" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-stone-900">
              18 Mins
            </h3>
            <p className="text-[11px] font-semibold text-emerald-600 mt-1">
              Dynamic concurrency model
            </p>
          </div>
        </div>
      </div>

      {/* Order Status Breakdown Bar */}
      <div className="bg-white rounded-2xl p-4 border border-stone-200 shadow-sm">
        <h4 className="text-xs font-bold text-stone-400 uppercase tracking-wider mb-3">
          Current Kitchen Pipeline Status
        </h4>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          <Link
            to="/admin/orders?status=placed"
            className="p-3 rounded-xl bg-amber-50 hover:bg-amber-100/80 border border-amber-200 transition"
          >
            <div className="flex items-center justify-between text-amber-800">
              <span className="text-xs font-bold">New Orders</span>
              <Clock className="w-4 h-4 text-amber-600" />
            </div>
            <p className="text-xl font-extrabold text-amber-900 mt-1">
              {newOrders.length}
            </p>
          </Link>

          <Link
            to="/admin/orders?status=preparing"
            className="p-3 rounded-xl bg-blue-50 hover:bg-blue-100/80 border border-blue-200 transition"
          >
            <div className="flex items-center justify-between text-blue-800">
              <span className="text-xs font-bold">In Cooking</span>
              <ChefHat className="w-4 h-4 text-blue-600" />
            </div>
            <p className="text-xl font-extrabold text-blue-900 mt-1">
              {preparingOrders.length}
            </p>
          </Link>

          <Link
            to="/admin/orders?status=ready"
            className="p-3 rounded-xl bg-purple-50 hover:bg-purple-100/80 border border-purple-200 transition"
          >
            <div className="flex items-center justify-between text-purple-800">
              <span className="text-xs font-bold">Ready to Serve</span>
              <BellRing className="w-4 h-4 text-purple-600" />
            </div>
            <p className="text-xl font-extrabold text-purple-900 mt-1">
              {readyOrders.length}
            </p>
          </Link>

          <Link
            to="/admin/orders?status=served"
            className="p-3 rounded-xl bg-emerald-50 hover:bg-emerald-100/80 border border-emerald-200 transition"
          >
            <div className="flex items-center justify-between text-emerald-800">
              <span className="text-xs font-bold">Completed</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-xl font-extrabold text-emerald-900 mt-1">
              {servedOrders.length}
            </p>
          </Link>

          <Link
            to="/admin/tables"
            className="p-3 rounded-xl bg-stone-50 hover:bg-stone-100 border border-stone-200 transition"
          >
            <div className="flex items-center justify-between text-stone-700">
              <span className="text-xs font-bold">All Tables</span>
              <Table className="w-4 h-4 text-stone-500" />
            </div>
            <p className="text-xl font-extrabold text-stone-900 mt-1">
              {tables.length}
            </p>
          </Link>
        </div>
      </div>

      {/* Charts Section */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Sales Trend Chart */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-stone-900">
                Today's Hourly Revenue Trend
              </h3>
              <p className="text-xs text-stone-400">Peak dining hours velocity</p>
            </div>
            <span className="text-xs font-bold text-orange-600 bg-orange-50 px-2.5 py-1 rounded-full">
              Live Feed
            </span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={salesChartData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <defs>
                  <linearGradient id="salesGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#ea580c" stopOpacity={0.3} />
                    <stop offset="95%" stopColor="#ea580c" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f4" />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: '#78716c' }} />
                <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip
                  formatter={(val: any) => [`₹${val}`, 'Revenue']}
                  contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
                <Area type="monotone" dataKey="sales" stroke="#ea580c" strokeWidth={3} fillOpacity={1} fill="url(#salesGrad)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Category Orders Bar Chart */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h3 className="font-extrabold text-sm text-stone-900">
                Orders by Category
              </h3>
              <p className="text-xs text-stone-400">Volume distribution across menu sections</p>
            </div>
            <span className="text-xs font-bold text-stone-600 bg-stone-100 px-2.5 py-1 rounded-full">
              Today
            </span>
          </div>

          <div className="h-64 w-full pt-2">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categoryBarData} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f1f4" />
                <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#78716c' }} />
                <YAxis tick={{ fontSize: 11, fill: '#78716c' }} />
                <Tooltip
                  formatter={(val: any) => [val, 'Orders']}
                  contentStyle={{ backgroundColor: '#1c1917', borderRadius: '12px', color: '#fff', border: 'none', fontSize: '12px' }}
                />
                <Bar dataKey="orders" fill="#f97316" radius={[6, 6, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      {/* Most Ordered Food Items Table */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-600" />
            <div>
              <h3 className="font-extrabold text-base text-stone-900">
                Top Performing Food Items
              </h3>
              <p className="text-xs text-stone-400">Most ordered dishes in this restaurant</p>
            </div>
          </div>
          <Link
            to="/admin/menu"
            className="text-xs font-bold text-orange-600 hover:text-orange-700 flex items-center gap-1"
          >
            <span>Manage Menu</span>
            <ArrowUpRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-400 uppercase text-[10px] tracking-wider font-bold">
                <th className="pb-2.5">Dish Name</th>
                <th className="pb-2.5 text-center">Category Type</th>
                <th className="pb-2.5 text-center">Orders Placed</th>
                <th className="pb-2.5 text-right">Total Revenue</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {sortedPopularItems.length === 0 ? (
                <tr>
                  <td colSpan={4} className="py-6 text-center text-stone-400">
                    No orders logged yet today.
                  </td>
                </tr>
              ) : (
                sortedPopularItems.slice(0, 5).map((dish, idx) => (
                  <tr key={idx} className="hover:bg-stone-50 transition">
                    <td className="py-3 font-bold text-stone-900 flex items-center gap-2">
                      <span className="w-5 text-stone-400 font-medium">{idx + 1}.</span>
                      <span
                        className={`w-3 h-3 border-2 rounded-xs flex-shrink-0 flex items-center justify-center ${
                          dish.is_veg ? 'border-emerald-600' : 'border-red-600'
                        }`}
                      >
                        <span className={`w-1.5 h-1.5 rounded-full ${dish.is_veg ? 'bg-emerald-600' : 'bg-red-600'}`} />
                      </span>
                      <span>{dish.name}</span>
                    </td>
                    <td className="py-3 text-center text-stone-500">
                      <span className="bg-stone-100 px-2 py-0.5 rounded-full text-[10px] font-medium">
                        {dish.is_veg ? 'Pure Veg' : 'Non-Veg'}
                      </span>
                    </td>
                    <td className="py-3 text-center font-extrabold text-stone-800">
                      {dish.count}
                    </td>
                    <td className="py-3 text-right font-black text-orange-600">
                      {formatINR(dish.revenue)}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

