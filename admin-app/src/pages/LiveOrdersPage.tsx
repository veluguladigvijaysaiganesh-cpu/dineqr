import React, { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useSearchParams } from 'react-router-dom';
import { dbClient, Order, OrderStatus, soundAlert, formatINR, formatRemainingTime } from 'shared';
import {
  Clock,
  CheckCircle2,
  ChefHat,
  BellRing,
  Utensils,
  XCircle,
  AlertCircle,
  Volume2,
  VolumeX,
  Plus,
  Minus,
  Sparkles,
  Search,
  Filter,
  User,
  Phone
} from 'lucide-react';

export const LiveOrdersPage: React.FC = () => {
  const { currentRestaurant, user } = useAuth();
  const [searchParams, setSearchParams] = useSearchParams();
  const statusFilter = searchParams.get('status') || 'all';

  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [adjustingOrderId, setAdjustingOrderId] = useState<string | null>(null);
  const [adjustTimeInput, setAdjustTimeInput] = useState<number>(20);
  const [rejectingOrder, setRejectingOrder] = useState<Order | null>(null);
  const [rejectionReason, setRejectionReason] = useState('Kitchen at peak capacity');

  // Load orders and listen for Realtime events
  useEffect(() => {
    if (!currentRestaurant) return;

    let unsubscribe: (() => void) | null = null;

    async function fetchOrders() {
      if (!currentRestaurant) return;
      try {
        const data = await dbClient.getOrders(currentRestaurant.id);
        setOrders(data);
      } finally {
        setLoading(false);
      }

      // Realtime subscription
      unsubscribe = dbClient.subscribeToOrders(currentRestaurant.id, (event) => {
        if (event.type === 'ORDER_PLACED') {
          soundAlert.playNewOrderChime();
        }
        // Refresh list
        dbClient.getOrders(currentRestaurant.id).then(setOrders);
      });
    }

    fetchOrders();

    const pollInterval = setInterval(() => {
      if (currentRestaurant) {
        dbClient.getOrders(currentRestaurant.id).then(setOrders).catch(() => {});
      }
    }, 3000);

    return () => {
      if (unsubscribe) unsubscribe();
      clearInterval(pollInterval);
    };
  }, [currentRestaurant?.id]);

  // Status transition handler
  const handleUpdateStatus = async (orderId: string, newStatus: OrderStatus, options?: { rejectionReason?: string; adjustedPrepMinutes?: number }) => {
    try {
      soundAlert.playStatusBeep();
      await dbClient.updateOrderStatus(orderId, newStatus, {
        notes: `Status changed by ${user?.name || 'Staff'}`,
        rejectionReason: options?.rejectionReason,
        adjustedPrepMinutes: options?.adjustedPrepMinutes
      });
      // Orders state will automatically refresh via realtime subscription
      const refreshed = await dbClient.getOrders(currentRestaurant!.id);
      setOrders(refreshed);
    } catch (e) {
      console.error('Error updating status:', e);
    }
  };

  const handleAdjustPrepTime = async (orderId: string, newMinutes: number) => {
    try {
      soundAlert.playStatusBeep();
      await dbClient.updateOrderStatus(orderId, 'preparing', {
        notes: `Prep time adjusted to ${newMinutes}m`,
        adjustedPrepMinutes: newMinutes
      });
      setAdjustingOrderId(null);
      const refreshed = await dbClient.getOrders(currentRestaurant!.id);
      setOrders(refreshed);
    } catch (e) {}
  };

  // Filter orders
  const filteredOrders = orders.filter(o => {
    if (statusFilter !== 'all' && o.status !== statusFilter) return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const matchNum = o.order_number.toLowerCase().includes(q);
      const matchTable = o.table?.table_number.toLowerCase().includes(q);
      const matchCustomer = o.customer_name?.toLowerCase().includes(q);
      const matchItem = o.items?.some(i => i.item_name.toLowerCase().includes(q));
      if (!matchNum && !matchTable && !matchCustomer && !matchItem) return false;
    }
    return true;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'placed':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-amber-300 animate-pulse">New Order</span>;
      case 'accepted':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-blue-300">Accepted</span>;
      case 'preparing':
        return <span className="bg-orange-100 text-orange-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-orange-300">In Kitchen</span>;
      case 'ready':
        return <span className="bg-purple-100 text-purple-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-purple-300 animate-bounce">Ready to Serve</span>;
      case 'served':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-emerald-300">Served</span>;
      case 'rejected':
      case 'cancelled':
        return <span className="bg-red-100 text-red-800 text-[10px] font-black uppercase px-2 py-0.5 rounded-full border border-red-300">Cancelled</span>;
    }
  };

  return (
    <div className="space-y-5 max-w-7xl mx-auto">
      {/* Header bar */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2">
            <span>Live Order Management</span>
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-ping" />
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Incoming orders update instantly. Changing order status notifies customers in real time.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Audio Chime Quick test */}
          <button
            onClick={() => soundAlert.playNewOrderChime()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-white border border-stone-200 rounded-xl text-xs font-semibold text-stone-600 hover:bg-stone-50 shadow-xs"
          >
            <Volume2 className="w-3.5 h-3.5 text-orange-600" />
            <span>Test Sound Chime</span>
          </button>
        </div>
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white p-3 rounded-2xl border border-stone-200 shadow-sm space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          {/* Status Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
            {[
              { id: 'all', label: 'All Orders', count: orders.length },
              { id: 'placed', label: 'New / Placed', count: orders.filter(o => o.status === 'placed').length },
              { id: 'accepted', label: 'Accepted', count: orders.filter(o => o.status === 'accepted').length },
              { id: 'preparing', label: 'In Kitchen', count: orders.filter(o => o.status === 'preparing').length },
              { id: 'ready', label: 'Ready', count: orders.filter(o => o.status === 'ready').length },
              { id: 'served', label: 'Served', count: orders.filter(o => o.status === 'served').length },
              { id: 'cancelled', label: 'Cancelled', count: orders.filter(o => ['cancelled', 'rejected'].includes(o.status)).length }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setSearchParams({ status: tab.id })}
                className={`px-3 py-1.5 rounded-xl text-xs font-bold transition-all flex items-center gap-1.5 flex-shrink-0 ${
                  statusFilter === tab.id
                    ? 'bg-stone-900 text-white shadow-sm'
                    : 'bg-stone-100 text-stone-600 hover:bg-stone-200'
                }`}
              >
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.2 rounded-full text-[10px] font-black ${
                  statusFilter === tab.id ? 'bg-orange-600 text-white' : 'bg-stone-200 text-stone-700'
                }`}>
                  {tab.count}
                </span>
              </button>
            ))}
          </div>

          {/* Search Box */}
          <div className="relative w-full sm:w-64">
            <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search table, order ID..."
              className="w-full pl-9 pr-3 py-1.5 bg-stone-50 border border-stone-200 rounded-xl text-xs text-stone-900 focus:outline-none focus:border-orange-500"
            />
          </div>
        </div>
      </div>

      {/* Orders Grid */}
      {loading ? (
        <div className="py-20 text-center space-y-3">
          <div className="w-10 h-10 border-4 border-orange-500 border-t-transparent rounded-full animate-spin mx-auto" />
          <p className="text-xs font-bold text-stone-600">Loading Orders...</p>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="bg-white rounded-3xl p-12 text-center space-y-3 border border-stone-200 shadow-sm">
          <Utensils className="w-12 h-12 text-stone-300 mx-auto" />
          <h3 className="font-extrabold text-base text-stone-800">No Orders in this View</h3>
          <p className="text-xs text-stone-400 max-w-sm mx-auto">
            When customers place orders from their dining tables, they will pop up here in real time.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {filteredOrders.map(order => {
            const isTerminated = ['served', 'rejected', 'cancelled'].includes(order.status);
            const orderTimeStr = new Date(order.placed_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

            return (
              <div
                key={order.id}
                className={`bg-white rounded-2xl border transition-all flex flex-col justify-between shadow-sm hover:shadow-md ${
                  order.status === 'placed'
                    ? 'border-amber-400 ring-2 ring-amber-100'
                    : order.status === 'ready'
                    ? 'border-purple-400 ring-2 ring-purple-100'
                    : 'border-stone-200'
                }`}
              >
                {/* Order Card Top Header */}
                <div className="p-4 border-b border-stone-100 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <span className="font-black text-base text-stone-900">
                        {order.order_number}
                      </span>
                      {getStatusBadge(order.status)}
                    </div>

                    <div className="bg-orange-600 text-white font-black text-xs px-2.5 py-1 rounded-lg shadow-sm">
                      {order.table?.table_number || 'Table'}
                    </div>
                  </div>

                  <div className="flex items-center justify-between text-xs text-stone-500">
                    <div className="flex items-center gap-1.5">
                      <Clock className="w-3.5 h-3.5 text-stone-400" />
                      <span>Placed at {orderTimeStr}</span>
                    </div>

                    <div className="font-bold text-stone-800">
                      Total: {formatINR(order.total_amount)}
                    </div>
                  </div>

                  <div className="pt-1 border-t border-stone-100 flex flex-wrap items-center justify-between gap-1 text-[11px]">
                    <div className="flex items-center gap-1 text-stone-600 font-semibold">
                      <User className="w-3 h-3 text-stone-400" />
                      <span>{order.customer_name || 'Guest'}</span>
                      {order.customer_phone && <span className="text-stone-400">({order.customer_phone})</span>}
                    </div>

                    <div className="flex items-center gap-1">
                      <span className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase tracking-wider ${
                        order.payment_status === 'paid'
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200'
                          : 'bg-amber-50 text-amber-700 border border-amber-200'
                      }`}>
                        {order.payment_status === 'paid' ? 'Paid' : 'Counter Pay'} • {order.payment_method?.toUpperCase() || 'CASH'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Items List */}
                <div className="p-4 flex-1 space-y-3 bg-stone-50/50">
                  <div className="space-y-1.5">
                    {order.items?.map(item => (
                      <div key={item.id} className="flex items-start justify-between text-xs">
                        <div className="flex items-start gap-1.5 min-w-0 pr-2">
                          <span className="font-extrabold text-orange-600 flex-shrink-0">
                            {item.quantity}×
                          </span>
                          <div className="min-w-0">
                            <span className="font-semibold text-stone-900">
                              {item.item_name}
                            </span>
                            {item.special_instructions && (
                              <p className="text-[10px] text-amber-700 italic font-medium">
                                Note: {item.special_instructions}
                              </p>
                            )}
                          </div>
                        </div>

                        <span className="font-bold text-stone-700 flex-shrink-0">
                          {formatINR(item.subtotal)}
                        </span>
                      </div>
                    ))}
                  </div>

                  {/* Special Cooking Instructions for Order */}
                  {order.special_instructions && (
                    <div className="bg-amber-50 border border-amber-200 rounded-xl p-2 text-xs text-amber-900">
                      <strong className="block text-[10px] font-black uppercase text-amber-800">
                        Chef Note:
                      </strong>
                      <span>{order.special_instructions}</span>
                    </div>
                  )}

                  {/* Estimated Time Badge */}
                  {!isTerminated && (
                    <div className="flex items-center justify-between bg-stone-100 rounded-xl px-3 py-2 text-xs">
                      <div className="flex items-center gap-1.5 text-stone-600">
                        <ChefHat className="w-4 h-4 text-orange-600" />
                        <span>Prep Time: <strong>~{order.estimated_prep_time_minutes} min</strong></span>
                      </div>

                      <button
                        onClick={() => {
                          setAdjustingOrderId(order.id);
                          setAdjustTimeInput(order.estimated_prep_time_minutes);
                        }}
                        className="text-[11px] font-bold text-orange-600 hover:text-orange-700 underline"
                      >
                        Adjust
                      </button>
                    </div>
                  )}

                  {/* Adjust Time Popover/Modal */}
                  {adjustingOrderId === order.id && (
                    <div className="bg-white border border-stone-300 rounded-xl p-3 shadow-lg space-y-2 animate-scaleUp">
                      <span className="text-xs font-bold text-stone-800 block">
                        Adjust Estimated Prep Time:
                      </span>
                      <div className="flex items-center justify-between gap-2">
                        <button
                          onClick={() => setAdjustTimeInput(Math.max(5, adjustTimeInput - 5))}
                          className="w-7 h-7 bg-stone-100 rounded-lg font-black text-stone-700 flex items-center justify-center"
                        >
                          -5
                        </button>
                        <span className="font-black text-sm text-stone-900">
                          {adjustTimeInput} mins
                        </span>
                        <button
                          onClick={() => setAdjustTimeInput(adjustTimeInput + 5)}
                          className="w-7 h-7 bg-stone-100 rounded-lg font-black text-stone-700 flex items-center justify-center"
                        >
                          +5
                        </button>
                      </div>
                      <div className="flex gap-2 pt-1">
                        <button
                          onClick={() => setAdjustingOrderId(null)}
                          className="flex-1 py-1 text-xs border rounded-lg text-stone-500 font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          onClick={() => handleAdjustPrepTime(order.id, adjustTimeInput)}
                          className="flex-1 py-1 text-xs bg-orange-600 text-white rounded-lg font-bold"
                        >
                          Update Customer
                        </button>
                      </div>
                    </div>
                  )}
                </div>

                {/* Action Buttons Bar */}
                <div className="p-3 bg-white border-t border-stone-100 space-y-1.5">
                  {order.status === 'placed' && (
                    <div className="flex gap-2">
                      <button
                        onClick={() => setRejectingOrder(order)}
                        className="px-3 py-2 border border-red-200 text-red-600 hover:bg-red-50 rounded-xl text-xs font-bold transition"
                      >
                        Reject
                      </button>
                      <button
                        onClick={() => handleUpdateStatus(order.id, 'accepted')}
                        className="flex-1 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs font-bold shadow transition"
                      >
                        Accept Order
                      </button>
                    </div>
                  )}

                  {order.status === 'accepted' && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, 'preparing')}
                      className="w-full py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1.5"
                    >
                      <ChefHat className="w-4 h-4" />
                      <span>Start Preparing</span>
                    </button>
                  )}

                  {order.status === 'preparing' && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, 'ready')}
                      className="w-full py-2 bg-purple-600 hover:bg-purple-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1.5"
                    >
                      <BellRing className="w-4 h-4" />
                      <span>Mark as Ready to Serve</span>
                    </button>
                  )}

                  {order.status === 'ready' && (
                    <button
                      onClick={() => handleUpdateStatus(order.id, 'served')}
                      className="w-full py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold shadow transition flex items-center justify-center gap-1.5"
                    >
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Mark as Served</span>
                    </button>
                  )}

                  {order.status === 'served' && (
                    <div className="text-center text-xs font-bold text-emerald-700 bg-emerald-50 py-1.5 rounded-xl">
                      ✓ Order Successfully Served
                    </div>
                  )}

                  {['rejected', 'cancelled'].includes(order.status) && (
                    <div className="text-center text-xs font-bold text-red-700 bg-red-50 py-1.5 rounded-xl">
                      ✕ Order Cancelled
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Reject Order Modal */}
      {rejectingOrder && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-sm w-full p-5 space-y-4 shadow-2xl animate-scaleUp">
            <div className="flex items-center gap-2 text-red-600">
              <XCircle className="w-6 h-6" />
              <h3 className="text-base font-bold text-stone-900">Reject {rejectingOrder.order_number}?</h3>
            </div>
            <p className="text-xs text-stone-500">
              The customer tracking page will be updated immediately with the rejection status.
            </p>
            <div>
              <label className="text-xs font-bold text-stone-700 block mb-1">Reason for Rejection:</label>
              <select
                value={rejectionReason}
                onChange={(e) => setRejectionReason(e.target.value)}
                className="w-full text-xs p-2.5 rounded-xl border border-stone-200 bg-stone-50"
              >
                <option value="Kitchen at peak capacity">Kitchen at peak capacity</option>
                <option value="One or more items sold out">One or more items sold out</option>
                <option value="Restaurant closing soon">Restaurant closing soon</option>
                <option value="Duplicate order submitted">Duplicate order submitted</option>
              </select>
            </div>
            <div className="flex gap-2 pt-2">
              <button
                onClick={() => setRejectingOrder(null)}
                className="flex-1 py-2 border rounded-xl text-xs font-semibold text-stone-600"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  handleUpdateStatus(rejectingOrder.id, 'rejected', { rejectionReason });
                  setRejectingOrder(null);
                }}
                className="flex-1 py-2 bg-red-600 hover:bg-red-700 text-white rounded-xl text-xs font-bold"
              >
                Confirm Reject
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

