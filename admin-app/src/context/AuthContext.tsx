import React, { createContext, useContext, useState, useEffect } from 'react';
import { UserRole, Restaurant, Profile, dbClient } from 'shared';

export interface AuthUser {
  id: string;
  email: string;
  name: string;
  role: UserRole;
  restaurant_id: string;
}

interface AuthContextType {
  user: AuthUser | null;
  currentRestaurant: Restaurant | null;
  restaurants: Restaurant[];
  switchRestaurant: (restaurantId: string) => void;
  switchRole: (role: UserRole) => void;
  loginAs: (role: UserRole, restaurantId?: string) => void;
  logout: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const DEMO_USERS: Record<UserRole, { name: string; email: string }> = {
  super_admin: { name: 'Aditya Verma (Platform Admin)', email: 'admin@dineqr.com' },
  owner: { name: 'Vikramaditya Rao (Owner)', email: 'vikram@royalspiceheritage.com' },
  manager: { name: 'Sanjay Deshmukh (General Manager)', email: 'manager@royalspiceheritage.com' },
  kitchen_staff: { name: 'Chef Arvind Kapoor (Head Chef)', email: 'kitchen@royalspiceheritage.com' }
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [restaurants, setRestaurants] = useState<Restaurant[]>([]);
  const [currentRestaurant, setCurrentRestaurant] = useState<Restaurant | null>(null);
  
  // Default to Owner role for immediate demo experience
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const saved = localStorage.getItem('dineadmin_user');
      return saved ? JSON.parse(saved) : {
        id: 'user-owner-001',
        email: DEMO_USERS.owner.email,
        name: DEMO_USERS.owner.name,
        role: 'owner',
        restaurant_id: '11111111-1111-1111-1111-111111111111'
      };
    } catch {
      return null;
    }
  });

  useEffect(() => {
    async function load() {
      const list = await dbClient.getRestaurants();
      setRestaurants(list);
      if (list.length > 0) {
        const targetId = user?.restaurant_id || list[0].id;
        const found = list.find(r => r.id === targetId) || list[0];
        setCurrentRestaurant(found);
      }
    }
    load();
  }, [user?.restaurant_id]);

  useEffect(() => {
    if (user) {
      localStorage.setItem('dineadmin_user', JSON.stringify(user));
    } else {
      localStorage.removeItem('dineadmin_user');
    }
  }, [user]);

  const switchRestaurant = async (restaurantId: string) => {
    const found = restaurants.find(r => r.id === restaurantId);
    if (found) {
      setCurrentRestaurant(found);
      if (user) {
        setUser({ ...user, restaurant_id: restaurantId });
      }
    }
  };

  const switchRole = (role: UserRole) => {
    if (!user) return;
    const demo = DEMO_USERS[role];
    setUser({
      ...user,
      role,
      name: demo.name,
      email: demo.email
    });
  };

  const loginAs = (role: UserRole, restaurantId?: string) => {
    const demo = DEMO_USERS[role];
    const rId = restaurantId || currentRestaurant?.id || '11111111-1111-1111-1111-111111111111';
    setUser({
      id: `user-${role}-${Date.now()}`,
      email: demo.email,
      name: demo.name,
      role,
      restaurant_id: rId
    });
  };

  const logout = () => {
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        currentRestaurant,
        restaurants,
        switchRestaurant,
        switchRole,
        loginAs,
        logout
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
};

