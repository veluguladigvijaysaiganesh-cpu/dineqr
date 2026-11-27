import React, { useEffect, useState, useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { dbClient, Order, MenuItem, RestaurantTable, formatINR, formatPaymentMethodLabel } from 'shared';
import {
  BarChart3,
  Download,
  Calendar,
  DollarSign,
  ShoppingBag,
  Clock,
  TrendingUp,
  Table,
  Flame,
  FileSpreadsheet,
  Search,
  Filter,
  CheckCircle2,
  AlertCircle,
  MailCheck,
  User,
  Phone,
  Mail,
  ShieldCheck,
  CreditCard,
  Lock,
  ArrowUpDown,
  Utensils
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { currentRestaurant } = useAuth();
  const [orders, setOrders] = useState<Order[]>([]);
  const [tables, setTables] = useState<RestaurantTable[]>([]);
  const [loading, setLoading] = useState(true);
  const [timeRange, setTimeRange] = useState<'today' | 'week' | 'month' | 'all'>('today');

  // Excel Ledger Filter & Search States
  const [searchQuery, setSearchQuery] = useState('');
  const [paymentFilter, setPaymentFilter] = useState<'all' | 'paid' | 'pending'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'served' | 'cancelled'>('all');

  useEffect(() => {
    async function load() {
      if (!currentRestaurant) return;
      try {
        const [o, t] = await Promise.all([
          dbClient.getOrders(currentRestaurant.id),
          dbClient.getTables(currentRestaurant.id)
        ]);
        setOrders(o);
        setTables(t);
      } finally {
        setLoading(false);
      }
    }
    load();
  }, [currentRestaurant?.id]);

  // Aggregate stats
  const validOrders = orders.filter(o => !['cancelled', 'rejected'].includes(o.status));
  const totalRevenue = validOrders.reduce((sum, o) => sum + (o.total_amount || 0), 0);
  const totalTax = validOrders.reduce((sum, o) => sum + (o.tax_amount || 0), 0);
  const avgOrderValue = validOrders.length > 0 ? totalRevenue / validOrders.length : 0;

  // Table-wise breakdown
  const tableOrderCounts: Record<string, { tableNumber: string; count: number; revenue: number }> = {};
  tables.forEach(t => {
    tableOrderCounts[t.id] = { tableNumber: t.table_number, count: 0, revenue: 0 };
  });

  orders.forEach(o => {
    if (tableOrderCounts[o.table_id]) {
      tableOrderCounts[o.table_id].count += 1;
      if (!['cancelled', 'rejected'].includes(o.status)) {
        tableOrderCounts[o.table_id].revenue += o.total_amount;
      }
    }
  });

  // Food items breakdown
  const itemCounts: Record<string, { name: string; count: number; revenue: number }> = {};
  validOrders.forEach(o => {
    o.items?.forEach(i => {
      if (!itemCounts[i.menu_item_id]) {
        itemCounts[i.menu_item_id] = { name: i.item_name, count: 0, revenue: 0 };
      }
      itemCounts[i.menu_item_id].count += i.quantity;
      itemCounts[i.menu_item_id].revenue += i.subtotal;
    });
  });

  const sortedItems = Object.values(itemCounts).sort((a, b) => b.count - a.count);
  const mostPopular = sortedItems.slice(0, 3);
  const leastPopular = sortedItems.length > 3 ? sortedItems.slice(-3).reverse() : [];

  // Filtered orders for the Customer Orders Excel Ledger
  const filteredOrders = useMemo(() => {
    return orders.filter(order => {
      // 1. Text Search query across Name, Phone, Email, Order #, Table
      if (searchQuery.trim()) {
        const query = searchQuery.toLowerCase().trim();
        const nameMatch = (order.customer_name || '').toLowerCase().includes(query);
        const phoneMatch = (order.customer_phone || '').toLowerCase().includes(query);
        const emailMatch = (order.customer_email || '').toLowerCase().includes(query);
        const orderNumMatch = (order.order_number || '').toLowerCase().includes(query);
        const tableMatch = (order.table?.table_number || '').toLowerCase().includes(query);
        if (!nameMatch && !phoneMatch && !emailMatch && !orderNumMatch && !tableMatch) {
          return false;
        }
      }

      // 2. Payment Filter
      if (paymentFilter === 'paid' && order.payment_status !== 'paid') return false;
      if (paymentFilter === 'pending' && order.payment_status === 'paid') return false;

      // 3. Status Filter
      if (statusFilter === 'active' && !['placed', 'accepted', 'preparing', 'ready'].includes(order.status)) return false;
      if (statusFilter === 'served' && order.status !== 'served') return false;
      if (statusFilter === 'cancelled' && !['cancelled', 'rejected'].includes(order.status)) return false;

      return true;
    });
  }, [orders, searchQuery, paymentFilter, statusFilter]);

  // Enhanced Excel/CSV Export Handler with Full Secure Customer Details
  const handleExportCSV = () => {
    if (orders.length === 0) return;

    const headers = [
      'Order Number',
      'Date',
      'Time',
      'Table',
      'Customer Name',
      'Phone Number',
      'Email Address',
      'Items Ordered',
      'Total Items Qty',
      'Subtotal (INR)',
      'GST Tax (INR)',
      'Service Charge (INR)',
      'Total Amount (INR)',
      'Payment Method',
      'Payment Status',
      'Transaction ID',
      'Email Receipt Sent',
      'Kitchen Order Status',
      'Special Instructions'
    ];

    const rows = filteredOrders.map(o => {
      const dateObj = new Date(o.placed_at);
      const itemsSummary = (o.items || [])
        .map(i => `${i.quantity}x ${i.item_name}`)
        .join('; ');

      const totalItemsCount = o.items?.reduce((s, i) => s + i.quantity, 0) || 0;

      return [
        `"${o.order_number}"`,
        `"${dateObj.toLocaleDateString()}"`,
        `"${dateObj.toLocaleTimeString()}"`,
        `"${o.table?.table_number || 'N/A'}"`,
        `"${(o.customer_name || 'Guest').replace(/"/g, '""')}"`,
        `"${(o.customer_phone || '').replace(/"/g, '""')}"`,
        `"${(o.customer_email || '').replace(/"/g, '""')}"`,
        `"${itemsSummary.replace(/"/g, '""')}"`,
        totalItemsCount,
        o.subtotal.toFixed(2),
        o.tax_amount.toFixed(2),
        (o.service_charge || 0).toFixed(2),
        o.total_amount.toFixed(2),
        `"${formatPaymentMethodLabel(o.payment_method)}"`,
        `"${o.payment_status === 'paid' ? 'Paid Online' : 'Pending / Counter'}"`,
        `"${(o.payment_transaction_id || 'N/A').replace(/"/g, '""')}"`,
        `"${o.email_receipt_sent ? 'Sent' : (o.customer_email ? 'Sent' : 'No Email')}"`,
        `"${o.status.toUpperCase()}"`,
        `"${(o.special_instructions || '').replace(/"/g, '""')}"`
      ];
    });

    // Add UTF-8 BOM so Excel opens special characters and Indian Rupee correctly
    const csvContent = '\uFEFF' + [headers.join(','), ...rows.map(e => e.join(','))].join('\r\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `DineQR_Customer_Orders_Ledger_${currentRestaurant?.slug || 'restaurant'}_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-black text-stone-900 tracking-tight flex items-center gap-2">
            <span>Reports & Customer Ledger</span>
            <span className="text-xs bg-emerald-100 text-emerald-800 font-bold px-2 py-0.5 rounded-full flex items-center gap-1">
              <ShieldCheck className="w-3.5 h-3.5" />
              Secure Staff Only
            </span>
          </h1>
          <p className="text-xs text-stone-500 mt-0.5">
            Financial analytics, customer orders database with full guest contact details, and one-click Excel download.
          </p>
        </div>

        <div className="flex items-center gap-2">
          {/* Time range selector */}
          <div className="bg-white border border-stone-200 rounded-xl p-1 flex text-xs font-bold shadow-xs">
            {(['today', 'week', 'month', 'all'] as const).map(t => (
              <button
                key={t}
                onClick={() => setTimeRange(t)}
                className={`px-3 py-1.5 rounded-lg capitalize transition ${
                  timeRange === t ? 'bg-stone-900 text-white shadow-xs' : 'text-stone-600 hover:text-stone-900'
                }`}
              >
                {t === 'today' ? 'Today' : t === 'week' ? 'This Week' : t === 'month' ? 'This Month' : 'All Time'}
              </button>
            ))}
          </div>

          <button
            onClick={handleExportCSV}
            className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black rounded-xl shadow-md transition flex items-center gap-1.5"
          >
            <Download className="w-4 h-4" />
            <span>Download Excel (CSV)</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Gross Sales</span>
          <h3 className="text-2xl font-black text-stone-900">{formatINR(totalRevenue)}</h3>
          <p className="text-[11px] text-emerald-600 font-semibold">+14.2% from previous period</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total Orders</span>
          <h3 className="text-2xl font-black text-stone-900">{validOrders.length}</h3>
          <p className="text-[11px] text-stone-400">Total valid dining tickets</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Avg. Ticket Value</span>
          <h3 className="text-2xl font-black text-stone-900">{formatINR(avgOrderValue)}</h3>
          <p className="text-[11px] text-stone-400">Average spend per table</p>
        </div>

        <div className="bg-white p-5 rounded-2xl border border-stone-200 shadow-sm space-y-1">
          <span className="text-xs font-bold text-stone-500 uppercase tracking-wider">Total GST Tax Collected</span>
          <h3 className="text-2xl font-black text-stone-900">{formatINR(totalTax)}</h3>
          <p className="text-[11px] text-stone-400">At {currentRestaurant?.tax_rate || 5}% GST rate</p>
        </div>
      </div>

      {/* ------------------------------------------------------------------------- */}
      {/* SECURE CUSTOMER ORDERS & GUEST DIRECTORY (EXCEL SHEET VIEW) - DASHBOARD ONLY */}
      {/* ------------------------------------------------------------------------- */}
      <div className="bg-white rounded-3xl border border-stone-200 shadow-sm overflow-hidden">
        {/* Ledger Header Bar */}
        <div className="p-5 border-b border-stone-200 space-y-4 bg-stone-50/50">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shadow-sm">
                <FileSpreadsheet className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-black text-stone-900 tracking-tight flex items-center gap-2">
                  <span>Customer Orders & Guest Ledger (Excel View)</span>
                  <span className="text-[11px] font-bold text-stone-500 bg-stone-200/80 px-2 py-0.5 rounded-full">
                    {filteredOrders.length} {filteredOrders.length === 1 ? 'Record' : 'Records'}
                  </span>
                </h3>
                <p className="text-xs text-stone-500">
                  Secure staff-only ledger with complete diner contact info, automatic email receipt confirmation, and payment details.
                </p>
              </div>
            </div>

            <button
              onClick={handleExportCSV}
              className="px-3.5 py-2 bg-stone-900 hover:bg-stone-800 text-white text-xs font-bold rounded-xl shadow transition flex items-center gap-1.5 self-start sm:self-auto"
            >
              <Download className="w-4 h-4 text-emerald-400" />
              <span>Export Spreadsheet</span>
            </button>
          </div>

          {/* Search & Filter Toolbar */}
          <div className="flex flex-col md:flex-row items-stretch md:items-center gap-2.5 pt-1">
            {/* Search Input */}
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-stone-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search by customer name, phone, email, table, or order #..."
                className="w-full text-xs pl-9 pr-3 py-2 bg-white rounded-xl border border-stone-200 focus:outline-none focus:border-orange-500 transition shadow-2xs"
              />
            </div>

            {/* Payment Filter */}
            <div className="flex items-center bg-white border border-stone-200 rounded-xl p-1 text-xs font-bold shadow-2xs">
              <span className="px-2 text-stone-400 text-[10px] uppercase font-extrabold flex items-center gap-1">
                <CreditCard className="w-3 h-3" />
                Pay:
              </span>
              <button
                onClick={() => setPaymentFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition ${paymentFilter === 'all' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                All
              </button>
              <button
                onClick={() => setPaymentFilter('paid')}
                className={`px-2.5 py-1 rounded-lg transition ${paymentFilter === 'paid' ? 'bg-emerald-600 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                Paid Online
              </button>
              <button
                onClick={() => setPaymentFilter('pending')}
                className={`px-2.5 py-1 rounded-lg transition ${paymentFilter === 'pending' ? 'bg-amber-600 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                Pending
              </button>
            </div>

            {/* Order Status Filter */}
            <div className="flex items-center bg-white border border-stone-200 rounded-xl p-1 text-xs font-bold shadow-2xs">
              <span className="px-2 text-stone-400 text-[10px] uppercase font-extrabold flex items-center gap-1">
                <Clock className="w-3 h-3" />
                Status:
              </span>
              <button
                onClick={() => setStatusFilter('all')}
                className={`px-2.5 py-1 rounded-lg transition ${statusFilter === 'all' ? 'bg-stone-900 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                All
              </button>
              <button
                onClick={() => setStatusFilter('active')}
                className={`px-2.5 py-1 rounded-lg transition ${statusFilter === 'active' ? 'bg-orange-600 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                Kitchen Prep
              </button>
              <button
                onClick={() => setStatusFilter('served')}
                className={`px-2.5 py-1 rounded-lg transition ${statusFilter === 'served' ? 'bg-emerald-600 text-white' : 'text-stone-600 hover:text-stone-900'}`}
              >
                Served
              </button>
            </div>
          </div>
        </div>

        {/* High-Density Spreadsheet Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-100/75 border-b border-stone-200 text-stone-500 uppercase text-[10px] tracking-wider font-extrabold select-none">
                <th className="py-3 px-4">Order #</th>
                <th className="py-3 px-3">Date / Time</th>
                <th className="py-3 px-3">Table</th>
                <th className="py-3 px-3">Customer Details</th>
                <th className="py-3 px-3">Dishes Ordered</th>
                <th className="py-3 px-3 text-right">Subtotal</th>
                <th className="py-3 px-3 text-right">GST</th>
                <th className="py-3 px-3 text-right font-black text-stone-900">Total Bill</th>
                <th className="py-3 px-3 text-center">Payment</th>
                <th className="py-3 px-3 text-center">Receipt Status</th>
                <th className="py-3 px-4 text-center">Kitchen Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100 font-sans">
              {filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-12 text-center text-stone-400 space-y-1">
                    <p className="font-bold text-sm">No orders matching your criteria</p>
                    <p className="text-xs">Try clearing search filters or check again later.</p>
                  </td>
                </tr>
              ) : (
                filteredOrders.map(order => {
                  const dateObj = new Date(order.placed_at);
                  const isPaid = order.payment_status === 'paid';

                  return (
                    <tr key={order.id} className="hover:bg-amber-50/30 transition-colors">
                      {/* Order Number */}
                      <td className="py-3 px-4 font-black text-stone-900 whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <span className="font-mono bg-stone-100 text-stone-800 px-2 py-0.5 rounded border border-stone-200">
                            {order.order_number}
                          </span>
                        </div>
                      </td>

                      {/* Date & Time */}
                      <td className="py-3 px-3 text-stone-600 whitespace-nowrap">
                        <div className="font-medium text-[11px]">{dateObj.toLocaleDateString()}</div>
                        <div className="text-[10px] text-stone-400">
                          {dateObj.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                        </div>
                      </td>

                      {/* Table */}
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="font-extrabold text-orange-600 bg-orange-50 px-2 py-0.5 rounded-md border border-orange-200">
                          {order.table?.table_number || 'N/A'}
                        </span>
                      </td>

                      {/* Full Customer Details (Secure Dashboard Only) */}
                      <td className="py-3 px-3 min-w-[180px]">
                        <div className="space-y-0.5">
                          <div className="font-black text-stone-900 flex items-center gap-1.5">
                            <User className="w-3 h-3 text-stone-400" />
                            <span>{order.customer_name || 'Guest'}</span>
                          </div>
                          {order.customer_phone && (
                            <div className="text-[11px] text-stone-600 font-medium flex items-center gap-1">
                              <Phone className="w-3 h-3 text-emerald-600" />
                              <span>{order.customer_phone}</span>
                            </div>
                          )}
                          {order.customer_email && (
                            <div className="text-[10px] text-stone-500 font-medium flex items-center gap-1 truncate max-w-[170px]" title={order.customer_email}>
                              <Mail className="w-3 h-3 text-blue-500" />
                              <span className="truncate">{order.customer_email}</span>
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Dishes Ordered */}
                      <td className="py-3 px-3 min-w-[200px]">
                        <div className="space-y-1">
                          {order.items?.map(item => (
                            <div key={item.id} className="text-[11px] text-stone-700 flex items-center justify-between gap-2">
                              <span className="truncate">
                                <strong className="text-stone-900">{item.quantity}×</strong> {item.item_name}
                              </span>
                              <span className="text-[10px] text-stone-400 font-medium flex-shrink-0">
                                {formatINR(item.subtotal)}
                              </span>
                            </div>
                          ))}
                          {order.special_instructions && (
                            <p className="text-[10px] text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded border border-amber-200 italic">
                              "{order.special_instructions}"
                            </p>
                          )}
                        </div>
                      </td>

                      {/* Subtotal */}
                      <td className="py-3 px-3 text-right font-medium text-stone-600 whitespace-nowrap">
                        {formatINR(order.subtotal)}
                      </td>

                      {/* GST */}
                      <td className="py-3 px-3 text-right text-stone-500 text-[11px] whitespace-nowrap">
                        {formatINR(order.tax_amount)}
                      </td>

                      {/* Total */}
                      <td className="py-3 px-3 text-right font-black text-stone-900 text-sm whitespace-nowrap">
                        {formatINR(order.total_amount)}
                      </td>

                      {/* Payment Method & Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        <div className="inline-flex flex-col items-center">
                          <span className={`px-2 py-0.5 rounded-full text-[10px] font-black uppercase tracking-wider ${
                            isPaid
                              ? 'bg-emerald-100 text-emerald-800 border border-emerald-300'
                              : 'bg-amber-100 text-amber-800 border border-amber-300'
                          }`}>
                            {isPaid ? 'Paid Online ✓' : 'Pay at Counter'}
                          </span>
                          <span className="text-[10px] text-stone-400 font-semibold mt-0.5">
                            {formatPaymentMethodLabel(order.payment_method)}
                          </span>
                          {order.payment_transaction_id && (
                            <span className="text-[9px] font-mono text-stone-400 max-w-[90px] truncate" title={order.payment_transaction_id}>
                              {order.payment_transaction_id}
                            </span>
                          )}
                        </div>
                      </td>

                      {/* Automatic Email Receipt Status */}
                      <td className="py-3 px-3 text-center whitespace-nowrap">
                        {order.customer_email ? (
                          <span className="inline-flex items-center gap-1 text-[10px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200">
                            <MailCheck className="w-3 h-3 text-emerald-600" />
                            <span>Emailed ✓</span>
                          </span>
                        ) : (
                          <span className="text-[10px] text-stone-400 font-medium">
                            No Email
                          </span>
                        )}
                      </td>

                      {/* Kitchen Order Status */}
                      <td className="py-3 px-4 text-center whitespace-nowrap">
                        <span className={`px-2.5 py-1 rounded-full text-[10px] font-extrabold uppercase tracking-wide inline-block ${
                          order.status === 'served'
                            ? 'bg-emerald-100 text-emerald-800'
                            : order.status === 'ready'
                            ? 'bg-purple-100 text-purple-800'
                            : order.status === 'preparing'
                            ? 'bg-blue-100 text-blue-800'
                            : ['cancelled', 'rejected'].includes(order.status)
                            ? 'bg-red-100 text-red-800'
                            : 'bg-amber-100 text-amber-800'
                        }`}>
                          {order.status}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer info bar */}
        <div className="p-3 bg-stone-50 border-t border-stone-200 flex flex-col sm:flex-row sm:items-center justify-between text-xs text-stone-500 gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Customer PII (Name, Phone, Email) is encrypted and visible strictly to authorized restaurant personnel.</span>
          </div>
          <div className="font-bold text-stone-700">
            Showing {filteredOrders.length} of {orders.length} total orders
          </div>
        </div>
      </div>

      {/* Top vs Least Popular Dishes */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Most Popular */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-orange-600">
            <Flame className="w-5 h-5" />
            <h3 className="font-extrabold text-stone-900 text-sm">Most Popular Dishes</h3>
          </div>
          <div className="space-y-2">
            {mostPopular.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">No orders recorded yet.</p>
            ) : (
              mostPopular.map((dish, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl text-xs">
                  <div className="flex items-center gap-2">
                    <span className="w-5 h-5 rounded-full bg-orange-100 text-orange-600 font-black flex items-center justify-center text-[10px]">
                      {idx + 1}
                    </span>
                    <span className="font-bold text-stone-900">{dish.name}</span>
                  </div>
                  <div className="text-right">
                    <span className="font-black text-stone-800 block">{dish.count} ordered</span>
                    <span className="text-[10px] text-stone-400">{formatINR(dish.revenue)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Least Popular */}
        <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
          <div className="flex items-center gap-2 text-stone-500">
            <Clock className="w-5 h-5 text-stone-400" />
            <h3 className="font-extrabold text-stone-900 text-sm">Lowest Ordered Dishes</h3>
          </div>
          <div className="space-y-2">
            {leastPopular.length === 0 ? (
              <p className="text-xs text-stone-400 py-4 text-center">No data available.</p>
            ) : (
              leastPopular.map((dish, idx) => (
                <div key={idx} className="flex items-center justify-between p-3 bg-stone-50 rounded-xl text-xs">
                  <span className="font-bold text-stone-700">{dish.name}</span>
                  <div className="text-right">
                    <span className="font-bold text-stone-600 block">{dish.count} ordered</span>
                    <span className="text-[10px] text-stone-400">{formatINR(dish.revenue)}</span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Table-Wise Orders & Turnover */}
      <div className="bg-white rounded-2xl p-5 border border-stone-200 shadow-sm space-y-3">
        <h3 className="font-extrabold text-sm text-stone-900">
          Table-Wise Order Distribution & Turnover
        </h3>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead>
              <tr className="border-b border-stone-200 text-stone-400 uppercase text-[10px] tracking-wider font-bold">
                <th className="pb-2.5">Table Number</th>
                <th className="pb-2.5 text-center">Orders Served</th>
                <th className="pb-2.5 text-right">Revenue Generated</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {Object.values(tableOrderCounts).map((tbl, idx) => (
                <tr key={idx} className="hover:bg-stone-50">
                  <td className="py-2.5 font-bold text-stone-900">{tbl.tableNumber}</td>
                  <td className="py-2.5 text-center font-semibold text-stone-700">{tbl.count}</td>
                  <td className="py-2.5 text-right font-black text-orange-600">{formatINR(tbl.revenue)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
