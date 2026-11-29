
import React, { useEffect, useState } from 'react';
import { supabase, isSupabaseConfigured } from 'shared';
import { ChefHat, Loader2, LockKeyhole } from 'lucide-react';

interface KDSAuthProps {
  children: React.ReactNode;
}

const KDSAuth: React.FC<KDSAuthProps> = ({ children }) => {
  const [loading, setLoading] = useState(true);
  const [authorized, setAuthorized] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');

  const verifyUser = async (userId: string): Promise<boolean> => {
    if (!supabase) return false;

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, role')
      .eq('id', userId)
      .single();

    if (profileError || !profile) {
      throw new Error('Account profile could not be verified.');
    }

    const { data: memberships, error: membershipError } = await supabase
      .from('restaurant_members')
      .select('role, is_active')
      .eq('profile_id', userId)
      .eq('is_active', true);

    if (membershipError) {
      throw new Error('Unable to verify kitchen access.');
    }

    const hasKitchenAccess = (memberships || []).some(
      (membership) =>
        membership.is_active &&
        ['kitchen_staff', 'owner', 'admin'].includes(membership.role)
    );

    if (!hasKitchenAccess) {
      throw new Error('Your account does not have active kitchen access.');
    }

    return true;
  };

  useEffect(() => {
    if (!supabase || !isSupabaseConfigured) {
      setError('Supabase is not configured.');
      setLoading(false);
      return;
    }

    let active = true;

    const checkSession = async () => {
      try {
        const { data, error: sessionError } = await supabase.auth.getSession();

        if (sessionError) throw sessionError;

        if (data.session?.user) {
          const valid = await verifyUser(data.session.user.id);
          if (active) setAuthorized(valid);
        }
      } catch (err: any) {
        if (active) {
          setAuthorized(false);
          setError(err.message || 'Session verification failed.');
        }
      } finally {
        if (active) setLoading(false);
      }
    };

    checkSession();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (event, session) => {
        if (event === 'SIGNED_OUT') {
          setAuthorized(false);
          setLoading(false);
        } else if (event === 'SIGNED_IN' && session?.user) {
          setLoading(true);
          setTimeout(() => {
            verifyUser(session.user.id)
              .then((valid) => {
                if (active) {
                  setAuthorized(valid);
                  setError('');
                }
              })
              .catch((err: any) => {
                if (active) {
                  setAuthorized(false);
                  setError(err.message || 'Access verification failed.');
                }
                supabase?.auth.signOut();
              })
              .finally(() => {
                if (active) setLoading(false);
              });
          }, 0);
        }
      }
    );

    return () => {
      active = false;
      authListener.subscription.unsubscribe();
    };
  }, []);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      if (!supabase || !isSupabaseConfigured) {
        throw new Error('Supabase is not configured.');
      }

      const { data, error: loginError } = await supabase.auth.signInWithPassword({
        email: email.trim(),
        password
      });

      if (loginError) throw loginError;
      if (!data.user) throw new Error('Login failed.');

      const valid = await verifyUser(data.user.id);

      if (!valid) {
        await supabase.auth.signOut();
        throw new Error('Kitchen access denied.');
      }

      setAuthorized(true);
      setError('');
    } catch (err: any) {
      setAuthorized(false);
      setError(err.message || 'Login failed. Please try again.');
      if (supabase) await supabase.auth.signOut();
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-stone-950 flex items-center justify-center text-white">
        <Loader2 className="w-8 h-8 animate-spin text-amber-500" />
      </div>
    );
  }

  if (authorized) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-stone-950 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-stone-900 border border-stone-800 rounded-2xl p-8 shadow-2xl">
        <div className="flex justify-center mb-6">
          <div className="bg-amber-500/10 p-4 rounded-2xl">
            <ChefHat className="w-10 h-10 text-amber-500" />
          </div>
        </div>

        <h1 className="text-2xl font-black text-white text-center">
          DineQR Kitchen
        </h1>
        <p className="text-stone-400 text-center mt-2 mb-8">
          Sign in to access the kitchen display
        </p>

        <form onSubmit={handleLogin} className="space-y-5">
          <div>
            <label className="block text-sm text-stone-300 mb-2">
              Email
            </label>
            <input
              type="email"
              autoComplete="username"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Kitchen staff email"
              className="w-full bg-stone-950 border border-stone-700 rounded-xl px-4 py-3 text-white outline-none focus:border-amber-500"
            />
          </div>

          <div>
            <label className="block text-sm text-stone-300 mb-2">
              Password
            </label>
            <input
              type="password"
              autoComplete="current-password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="w-full bg-stone-950 border border-stone-700 rounded-xl px-4 py-3 text-white outline-none focus:border-amber-500"
            />
          </div>

          {error && (
            <div className="bg-red-950/40 border border-red-900 rounded-xl p-3 text-sm text-red-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-amber-500 hover:bg-amber-400 text-stone-950 font-bold rounded-xl py-3 transition disabled:opacity-50 flex items-center justify-center gap-2"
          >
            {loading ? (
              <Loader2 className="w-5 h-5 animate-spin" />
            ) : (
              <LockKeyhole className="w-5 h-5" />
            )}
            Sign in to Kitchen
          </button>
        </form>

        <p className="text-xs text-stone-500 text-center mt-6">
          Authorized kitchen personnel only
        </p>
      </div>
    </div>
  );
};

export default KDSAuth;
