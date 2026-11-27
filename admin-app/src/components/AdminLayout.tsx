import React, { useState, useEffect } from 'react';
import { Link, useLocation, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { dbClient, soundAlert, UserRole } from 'shared';
import {
  LayoutDashboard,
  ClipboardList,
  ChefHat,
  UtensilsCrossed,
  QrCode,
  BarChart3,
  Settings,
  Volume2,
  VolumeX,
  LogOut,
  Menu,
  X,
  Store,
  UserCheck,
  ChevronDown,
  Bell
} from 'lucide-react';

export const AdminLayout: React.FC = () => {
  const { user, currentRestaurant, restaurants, switchRestaurant, switchRole, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [newOrderAlert, setNewOrderAlert] = useState<string | null>(null);

  // Monitor active orders count for live badge
  useEffect(() => {
    if (!currentRestaurant) return;

    let unsubscribe: (() => void) | null = null;

    async function loadInitial() {
      if (!currentRestaurant) return;
      const orders = await dbClient.getOrders(currentRestaurant.id);
      const pending = orders.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status));
      setActiveOrdersCount(pending.length);

      // Subscribe to realtime orders
      unsubscribe = dbClient.subscribeToOrders(currentRestaurant.id, (event) => {
        if (event.type === 'ORDER_PLACED') {
          // Play synthesized audio chime!
          soundAlert.playNewOrderChime();
          setNewOrderAlert(`New Order ${event.order.order_number} from Table ${event.order.table?.table_number || ''}!`);
          setTimeout(() => setNewOrderAlert(null), 6000);
        }
        // Refresh active count
        dbClient.getOrders(currentRestaurant.id).then(all => {
          setActiveOrdersCount(all.filter(o => ['placed', 'accepted', 'preparing'].includes(o.status)).length);
        });
      });
    }

    loadInitial();

    return () => {
      if (unsubscribe) unsubscribe();
    };
  }, [currentRestaurant?.id]);

  const toggleSound = () => {
    const nextState = !soundEnabled;
    setSoundEnabled(nextState);
    soundAlert.setEnabled(nextState);
    if (nextState) {
      soundAlert.playStatusBeep();
    }
  };

  const navItems = [
    { path: '/admin', label: 'Overview', icon: LayoutDashboard, roles: ['super_admin', 'owner', 'manager'] },
    { path: '/admin/orders', label: 'Live Orders', icon: ClipboardList, badge: activeOrdersCount, roles: ['super_admin', 'owner', 'manager', 'kitchen_staff'] },
    { path: '/admin/kds', label: 'Kitchen Display (KDS)', icon: ChefHat, roles: ['super_admin', 'owner', 'manager', 'kitchen_staff'] },
    { path: '/admin/menu', label: 'Menu Management', icon: UtensilsCrossed, roles: ['super_admin', 'owner', 'manager'] },
    { path: '/admin/tables', label: 'Tables & QR Codes', icon: QrCode, roles: ['super_admin', 'owner', 'manager'] },
    { path: '/admin/reports', label: 'Reports & Analytics', icon: BarChart3, roles: ['super_admin', 'owner', 'manager'] },
    { path: '/admin/settings', label: 'Settings', icon: Settings, roles: ['super_admin', 'owner'] },
  ];

  const allowedNav = navItems.filter(item => !user || item.roles.includes(user.role));

  return (
    <div className="min-h-screen bg-stone-100 flex flex-col md:flex-row">
      {/* Mobile Top Navbar */}
      <div className="md:hidden bg-stone-900 text-white px-4 py-3 flex items-center justify-between sticky top-0 z-40 border-b border-stone-800">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-1.5 rounded-lg bg-stone-800 text-stone-300"
          >
            {sidebarOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
          <span className="font-extrabold text-base tracking-tight text-white flex items-center gap-1.5">
            <span className="text-orange-500">Dine</span>Admin
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={toggleSound}
            className={`p-1.5 rounded-lg border ${
              soundEnabled ? 'bg-orange-600/20 text-orange-400 border-orange-500/30' : 'bg-stone-800 text-stone-500 border-stone-700'
            }`}
            title={soundEnabled ? 'Sound alerts enabled' : 'Sound alerts muted'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Sidebar Navigation */}
      <aside
        className={`fixed md:sticky top-0 left-0 bottom-0 z-40 w-64 bg-stone-900 text-stone-300 flex flex-col justify-between transition-transform duration-200 ease-in-out md:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="p-5 space-y-6">
          {/* Brand Header */}
          <div className="flex items-center justify-between pb-3 border-b border-stone-800">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-orange-600 flex items-center justify-center font-black text-white shadow-lg shadow-orange-600/30">
                <Store className="w-5 h-5" />
              </div>
              <div>
                <h1 className="font-black text-base tracking-tight text-white leading-none">
                  <span className="text-orange-500">Dine</span>Admin
                </h1>
                <span className="text-[10px] text-stone-500 font-semibold tracking-wider uppercase">
                  Restaurant Hub
                </span>
              </div>
            </div>

            <button
              onClick={() => setSidebarOpen(false)}
              className="md:hidden text-stone-400 hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Current Restaurant Selector */}
          <div className="bg-stone-800/80 rounded-2xl p-3 border border-stone-700/60 space-y-1.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-stone-400 block">
              Active Restaurant
            </span>
            <select
              value={currentRestaurant?.id || ''}
              onChange={(e) => switchRestaurant(e.target.value)}
              className="w-full bg-stone-900 text-white text-xs font-bold rounded-xl p-2 border border-stone-700 focus:outline-none focus:border-orange-500"
            >
              {restaurants.map(r => (
                <option key={r.id} value={r.id}>
                  {r.name}
                </option>
              ))}
            </select>
          </div>

          {/* Navigation Items */}
          <nav className="space-y-1">
            {allowedNav.map(item => {
              const Icon = item.icon;
              const isActive = location.pathname === item.path;

              return (
                <Link
                  key={item.path}
                  to={item.path}
                  onClick={() => setSidebarOpen(false)}
                  className={`flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-all ${
                    isActive
                      ? 'bg-orange-600 text-white shadow-md shadow-orange-600/20'
                      : 'text-stone-400 hover:bg-stone-800 hover:text-stone-200'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    <span>{item.label}</span>
                  </div>

                  {typeof item.badge === 'number' && item.badge > 0 && (
                    <span className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
                      isActive ? 'bg-white text-orange-600' : 'bg-orange-600 text-white'
                    }`}>
                      {item.badge}
                    </span>
                  )}
                </Link>
              );
            })}
          </nav>
        </div>

        {/* User Profile & Demo Role Switcher at bottom */}
        <div className="p-4 border-t border-stone-800 space-y-3 bg-stone-950/40">
          {/* Quick Role Switcher */}
          <div className="space-y-1">
            <span className="text-[10px] font-bold uppercase text-stone-500 block">
              Test Roles (Click to Switch):
            </span>
            <div className="grid grid-cols-2 gap-1 text-[10px]">
              {(['owner', 'kitchen_staff', 'manager', 'super_admin'] as UserRole[]).map(r => (
                <button
                  key={r}
                  onClick={() => switchRole(r)}
                  className={`p-1.5 rounded-lg border text-center font-bold capitalize transition ${
                    user?.role === r
                      ? 'bg-orange-600/30 border-orange-500 text-orange-300'
                      : 'bg-stone-800 border-stone-700/60 text-stone-400 hover:text-white'
                  }`}
                >
                  {r === 'kitchen_staff' ? 'Kitchen' : r.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* User Info Bar */}
          <div className="flex items-center justify-between pt-1">
            <div className="truncate">
              <p className="text-xs font-bold text-white truncate">
                {user?.name || 'Administrator'}
              </p>
              <p className="text-[10px] text-orange-400 font-semibold capitalize">
                {user?.role?.replace('_', ' ') || 'Staff'}
              </p>
            </div>

            <button
              onClick={() => {
                logout();
                navigate('/login');
              }}
              title="Sign Out"
              className="text-stone-500 hover:text-red-400 p-1.5 rounded-lg hover:bg-stone-800"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Top Header Bar for Desktop */}
        <header className="hidden md:flex bg-white border-b border-stone-200 px-6 py-3.5 items-center justify-between sticky top-0 z-30 shadow-xs">
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 animate-pulse"></span>
              <span className="text-xs font-bold text-stone-700">
                {currentRestaurant?.name || 'Restaurant Dashboard'}
              </span>
            </div>
            <span className="text-stone-300">|</span>
            <span className="text-xs text-stone-500 font-medium">
              Role: <strong className="text-stone-900 font-bold capitalize">{user?.role?.replace('_', ' ')}</strong>
            </span>
          </div>

          <div className="flex items-center gap-3">
            {/* Audio Toggle */}
            <button
              onClick={toggleSound}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
                soundEnabled
                  ? 'bg-orange-50 text-orange-700 border-orange-200 hover:bg-orange-100'
                  : 'bg-stone-100 text-stone-400 border-stone-200'
              }`}
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-orange-600" /> : <VolumeX className="w-4 h-4" />}
              <span>{soundEnabled ? 'Sound Chime ON' : 'Muted'}</span>
            </button>

            {/* Test Customer View Link */}
            <a
              href="http://localhost:5173"
              target="_blank"
              rel="noreferrer"
              className="px-3 py-1.5 bg-stone-900 hover:bg-stone-800 text-white rounded-xl text-xs font-bold transition shadow-sm"
            >
              Open Customer App ↗
            </a>
          </div>
        </header>

        {/* Incoming Order Flash Toast Alert */}
        {newOrderAlert && (
          <div className="bg-orange-600 text-white px-6 py-3 font-bold text-xs flex items-center justify-between shadow-lg animate-bounce">
            <div className="flex items-center gap-2">
              <Bell className="w-4 h-4 text-amber-200" />
              <span>{newOrderAlert}</span>
            </div>
            <Link
              to="/admin/orders"
              className="bg-white text-orange-600 px-3 py-1 rounded-lg text-xs font-black uppercase tracking-wider shadow"
            >
              View Order Feed
            </Link>
          </div>
        )}

        {/* Page Content Viewport */}
        <main className="flex-1 p-4 sm:p-6 lg:p-8">
          <Outlet />
        </main>
      </div>
    </div>
  );
};

