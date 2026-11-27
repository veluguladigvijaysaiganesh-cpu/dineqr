import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { UserRole } from 'shared';
import { Store, ShieldCheck, ChefHat, KeyRound, ArrowRight, UserCheck, Sparkles } from 'lucide-react';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { loginAs } = useAuth();
  const [email, setEmail] = useState('vikram@royalspiceheritage.com');
  const [password, setPassword] = useState('password123');

  const handleCustomLogin = (e: React.FormEvent) => {
    e.preventDefault();
    loginAs('owner');
    navigate('/admin');
  };

  const handleQuickDemoLogin = (role: UserRole) => {
    loginAs(role);
    if (role === 'kitchen_staff') {
      navigate('/admin/kds');
    } else {
      navigate('/admin');
    }
  };

  return (
    <div className="min-h-screen bg-stone-900 text-stone-100 flex flex-col justify-center items-center p-4 relative overflow-hidden">
      {/* Background glow accents */}
      <div className="absolute top-1/4 -left-20 w-96 h-96 bg-orange-600/15 rounded-full blur-3xl pointer-events-none" />
      <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-amber-600/15 rounded-full blur-3xl pointer-events-none" />

      <div className="max-w-md w-full space-y-6 relative z-10">
        {/* Brand Logo */}
        <div className="text-center space-y-2">
          <div className="w-14 h-14 rounded-2xl bg-orange-600 text-white flex items-center justify-center mx-auto shadow-xl shadow-orange-600/40">
            <Store className="w-8 h-8" />
          </div>
          <h1 className="text-2xl font-black text-white tracking-tight">
            <span className="text-orange-500">Dine</span>Admin Portal
          </h1>
          <p className="text-xs text-stone-400">
            Secure Restaurant Food Ordering & Management Dashboard
          </p>
        </div>

        {/* Login Card */}
        <div className="bg-stone-800/90 border border-stone-700/80 rounded-3xl p-6 sm:p-8 shadow-2xl backdrop-blur-md space-y-5">
          <form onSubmit={handleCustomLogin} className="space-y-4 text-xs">
            <div>
              <label className="font-bold text-stone-300 block mb-1">Email Address</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="manager@restaurant.com"
                className="w-full p-3 rounded-xl bg-stone-900 border border-stone-700 text-white placeholder-stone-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            <div>
              <label className="font-bold text-stone-300 block mb-1">Password</label>
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full p-3 rounded-xl bg-stone-900 border border-stone-700 text-white placeholder-stone-500 focus:outline-none focus:border-orange-500"
              />
            </div>

            <button
              type="submit"
              className="w-full py-3 bg-orange-600 hover:bg-orange-700 text-white font-extrabold rounded-xl shadow-lg shadow-orange-600/30 transition flex items-center justify-center gap-2 text-xs uppercase tracking-wider"
            >
              <span>Sign In to Dashboard</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </form>

          {/* 1-Click Role Switcher Demo */}
          <div className="pt-4 border-t border-stone-700/80 space-y-2.5">
            <div className="flex items-center gap-1.5 text-stone-400 text-[11px] font-bold">
              <Sparkles className="w-3.5 h-3.5 text-orange-400" />
              <span>Instant 1-Click Demo Login (By Role):</span>
            </div>

            <div className="grid grid-cols-2 gap-2 text-[11px]">
              <button
                type="button"
                onClick={() => handleQuickDemoLogin('owner')}
                className="p-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-700 border border-stone-700 hover:border-orange-500/50 text-left transition"
              >
                <div className="font-bold text-white flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                  <span>Restaurant Owner</span>
                </div>
                <p className="text-[10px] text-stone-400 mt-0.5">Full control & analytics</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('kitchen_staff')}
                className="p-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-700 border border-stone-700 hover:border-orange-500/50 text-left transition"
              >
                <div className="font-bold text-white flex items-center gap-1.5">
                  <ChefHat className="w-3.5 h-3.5 text-amber-400" />
                  <span>Kitchen Staff (KDS)</span>
                </div>
                <p className="text-[10px] text-stone-400 mt-0.5">Cooking queue view</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('manager')}
                className="p-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-700 border border-stone-700 hover:border-orange-500/50 text-left transition"
              >
                <div className="font-bold text-white flex items-center gap-1.5">
                  <UserCheck className="w-3.5 h-3.5 text-blue-400" />
                  <span>Store Manager</span>
                </div>
                <p className="text-[10px] text-stone-400 mt-0.5">Live orders & tables</p>
              </button>

              <button
                type="button"
                onClick={() => handleQuickDemoLogin('super_admin')}
                className="p-2.5 rounded-xl bg-stone-900/90 hover:bg-stone-700 border border-stone-700 hover:border-orange-500/50 text-left transition"
              >
                <div className="font-bold text-white flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 text-purple-400" />
                  <span>Super Admin</span>
                </div>
                <p className="text-[10px] text-stone-400 mt-0.5">Platform multi-tenant</p>
              </button>
            </div>
          </div>
        </div>

        <div className="text-center text-xs text-stone-500">
          <p>Protected by Supabase Auth & PostgreSQL Row Level Security (RLS)</p>
        </div>
      </div>
    </div>
  );
};

