 
import React, {
  createContext,
  useContext,
  useEffect,
  useState
} from 'react';

import {
  Restaurant,
  UserRole,
  supabase,
  isSupabaseConfigured
} from 'shared';

interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  restaurant_id: string;
}

interface Membership {
  restaurant_id: string;
  role: UserRole;
  is_active: boolean;
}

interface AuthContextType {
  user: AuthUser | null;
  currentRestaurant: Restaurant | null;
  restaurants: Restaurant[];
  loading: boolean;
  login: (email: string, password: string) => Promise<void>;
  switchRestaurant: (restaurantId: string) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({
  children
}) => {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [currentRestaurant, setCurrentRestaurant] =
    useState<Restaurant | null>(null);
  const [memberships, setMemberships] = useState<Membership[]>([]);
  const [loading, setLoading] = useState(true);

  const loadUser = async (authUser: {
    id: string;
    email?: string;
  }) => {
    if (!supabase) {
      throw new Error('Supabase is not configured.');
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, email, full_name, role')
      .eq('id', authUser.id)
      .single();

    if (profileError || !profile) {
      throw new Error(
        'Your account profile was not found. Please contact your administrator.'
      );
    }

    let allowedRestaurants: Restaurant[] = [];
    let userMemberships: Membership[] = [];

    if (profile.role === 'super_admin') {
      const { data, error } = await supabase
        .from('restaurants')
        .select('*')
        .eq('is_active', true);

      if (error) throw error;

      allowedRestaurants = (data || []) as Restaurant[];
      userMemberships = allowedRestaurants.map(restaurant => ({
        restaurant_id: restaurant.id,
        role: 'super_admin',
        is_active: true
      }));
    } else {
      const { data: memberData, error: memberError } = await supabase
        .from('restaurant_members')
        .select('restaurant_id, role, is_active')
        .eq('profile_id', authUser.id)
        .eq('is_active', true);

      if (memberError) throw memberError;

      userMemberships = (memberData || []) as Membership[];

      if (userMemberships.length === 0) {
        throw new Error(
          'You do not have active restaurant access. Contact your administrator.'
        );
      }

      const restaurantIds = userMemberships.map(
        membership => membership.restaurant_id
      );

      const { data: restaurantData, error: restaurantError } =
        await supabase
          .from('restaurants')
          .select('*')
          .in('id', restaurantIds)
          .eq('is_active', true);

      if (restaurantError) throw restaurantError;

      allowedRestaurants = (restaurantData || []) as Restaurant[];

      userMemberships = userMemberships.filter(membership =>
        allowedRestaurants.some(
          restaurant => restaurant.id === membership.restaurant_id
        )
      );
    }

    if (allowedRestaurants.length === 0 || userMemberships.length === 0) {
      throw new Error('No active restaurant access was found.');
    }

    const firstRestaurant = allowedRestaurants[0];
    const firstMembership = userMemberships.find(
      membership => membership.restaurant_id === firstRestaurant.id
    );

    if (!firstMembership) {
      throw new Error('Restaurant membership could not be verified.');
    }

    setRestaurants(allowedRestaurants);
    setMemberships(userMemberships);
    setCurrentRestaurant(firstRestaurant);

    setUser({
      id: authUser.id,
      email: profile.email || authUser.email || '',
      name: profile.full_name || 'DineQR User',
      role: firstMembership.role,
      restaurant_id: firstRestaurant.id
    });
  };

  useEffect(() => {
    if (!isSupabaseConfigured || !supabase) {
      setLoading(false);
      return;
    }

    let active = true;

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) return;

      if (session?.user) {
        setLoading(true);

        setTimeout(() => {
          if (!active) return;

          loadUser(session.user)
            .catch(async error => {
              console.error('Authentication profile error:', error);
              setUser(null);
              setRestaurants([]);
              setMemberships([]);
              setCurrentRestaurant(null);
              await supabase?.auth.signOut();
            })
            .finally(() => {
              if (active) setLoading(false);
            });
        }, 0);
      } else {
        setUser(null);
        setRestaurants([]);
        setMemberships([]);
        setCurrentRestaurant(null);
        setLoading(false);
      }
    });

    supabase.auth.getSession().then(({ data, error }) => {
      if (!active) return;

      if (error || !data.session) {
        setLoading(false);
        return;
      }

      loadUser(data.session.user)
        .catch(async error => {
          console.error('Session restore error:', error);
          setUser(null);
          await supabase?.auth.signOut();
        })
        .finally(() => {
          if (active) setLoading(false);
        });
    });

    return () => {
      active = false;
      subscription.unsubscribe();
    };
  }, []);

const login = async (email: string, password: string) => {
  if (!supabase || !isSupabaseConfigured) {
    throw new Error('Supabase is not configured correctly.');
  }

  const { data, error } = await supabase.auth.signInWithPassword({
    email: email.trim(),
    password
  });

  if (error) {
    console.error('[Login Diagnostic] Login failed:', error.message);
    throw error;
  }

  console.log('[Login Diagnostic] Sign-in response:', {
    userId: data.user?.id ?? null,
    hasSession: !!data.session,
    sessionUserId: data.session?.user?.id ?? null
  });

  const { data: verifyData, error: verifyError } =
    await supabase.auth.getSession();

  console.log('[Login Diagnostic] Session immediately after login:', {
    userId: verifyData.session?.user?.id ?? null,
    hasSession: !!verifyData.session,
    error: verifyError?.message ?? null
  });
};

  const switchRestaurant = (restaurantId: string) => {
    const restaurant = restaurants.find(item => item.id === restaurantId);
    const membership = memberships.find(
      item => item.restaurant_id === restaurantId
    );

    if (!restaurant || !membership || !user) return;

    setCurrentRestaurant(restaurant);
    setUser({
      ...user,
      role: membership.role,
      restaurant_id: restaurantId
    });
  };

  const logout = async () => {
    if (!supabase) return;

    const { error } = await supabase.auth.signOut();

    if (error) throw error;

    setUser(null);
    setRestaurants([]);
    setMemberships([]);
    setCurrentRestaurant(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentRestaurant,
        restaurants,
        loading,
        login,
        switchRestaurant,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);

  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }

  return context;
};
