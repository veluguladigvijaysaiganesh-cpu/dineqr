-- ============================================================
-- DineQR - Secure Migration 03
-- Row Level Security and Realtime
-- ============================================================

-- 1. Enable RLS
ALTER TABLE public.restaurants ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_tables ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.food_categories ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.order_status_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.restaurant_settings ENABLE ROW LEVEL SECURITY;

-- 2. Security helper functions

CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.profiles
        WHERE id = auth.uid()
          AND role = 'super_admin'
    );
$$;

CREATE OR REPLACE FUNCTION public.has_restaurant_access(
    p_restaurant_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.restaurant_members
            WHERE restaurant_id = p_restaurant_id
              AND profile_id = auth.uid()
              AND is_active = TRUE
        );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_owner(
    p_restaurant_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT
        public.is_super_admin()
        OR EXISTS (
            SELECT 1
            FROM public.restaurant_members
            WHERE restaurant_id = p_restaurant_id
              AND profile_id = auth.uid()
              AND is_active = TRUE
              AND role IN ('owner', 'super_admin')
        );
$$;

CREATE OR REPLACE FUNCTION public.is_restaurant_active(
    p_restaurant_id UUID
)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
    SELECT EXISTS (
        SELECT 1
        FROM public.restaurants
        WHERE id = p_restaurant_id
          AND is_active = TRUE
    );
$$;

-- 3. Remove existing policies to avoid duplicate/conflicting rules

DO $$
DECLARE
    p RECORD;
BEGIN
    FOR p IN
        SELECT schemaname, tablename, policyname
        FROM pg_policies
        WHERE schemaname = 'public'
          AND tablename IN (
              'restaurants',
              'profiles',
              'restaurant_members',
              'restaurant_tables',
              'food_categories',
              'menu_items',
              'orders',
              'order_items',
              'order_status_history',
              'restaurant_settings'
          )
    LOOP
        EXECUTE format(
            'DROP POLICY IF EXISTS %I ON %I.%I',
            p.policyname,
            p.schemaname,
            p.tablename
        );
    END LOOP;
END;
$$;

-- 4. RESTAURANTS

CREATE POLICY "Public read active restaurants"
ON public.restaurants
FOR SELECT
TO anon, authenticated
USING (is_active = TRUE);

CREATE POLICY "Staff update assigned restaurants"
ON public.restaurants
FOR UPDATE
TO authenticated
USING (public.has_restaurant_access(id))
WITH CHECK (public.has_restaurant_access(id));

CREATE POLICY "Super admins manage restaurants"
ON public.restaurants
FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- 5. PROFILES

CREATE POLICY "Users read own profile"
ON public.profiles
FOR SELECT
TO authenticated
USING (
    id = auth.uid()
    OR public.is_super_admin()
);

CREATE POLICY "Users update own profile"
ON public.profiles
FOR UPDATE
TO authenticated
USING (id = auth.uid())
WITH CHECK (id = auth.uid());

CREATE POLICY "Super admins manage profiles"
ON public.profiles
FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- Prevent users from changing protected profile columns
REVOKE UPDATE ON public.profiles FROM anon, authenticated;

GRANT UPDATE (full_name, phone, avatar_url)
ON public.profiles TO authenticated;

-- 6. RESTAURANT MEMBERS

CREATE POLICY "Staff read their restaurant members"
ON public.restaurant_members
FOR SELECT
TO authenticated
USING (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Owners manage restaurant members"
ON public.restaurant_members
FOR ALL
TO authenticated
USING (public.is_restaurant_owner(restaurant_id))
WITH CHECK (public.is_restaurant_owner(restaurant_id));

-- 7. RESTAURANT TABLES

CREATE POLICY "Staff manage restaurant tables"
ON public.restaurant_tables
FOR ALL
TO authenticated
USING (public.has_restaurant_access(restaurant_id))
WITH CHECK (public.has_restaurant_access(restaurant_id));

-- No anonymous direct table access.
-- QR table lookup should be handled through a controlled RPC.

-- 8. FOOD CATEGORIES

CREATE POLICY "Public read active categories"
ON public.food_categories
FOR SELECT
TO anon, authenticated
USING (
    is_active = TRUE
    AND public.is_restaurant_active(restaurant_id)
);

CREATE POLICY "Staff manage categories"
ON public.food_categories
FOR ALL
TO authenticated
USING (public.has_restaurant_access(restaurant_id))
WITH CHECK (public.has_restaurant_access(restaurant_id));

-- 9. MENU ITEMS

CREATE POLICY "Public read available menu items"
ON public.menu_items
FOR SELECT
TO anon, authenticated
USING (
    is_available = TRUE
    AND public.is_restaurant_active(restaurant_id)
);

CREATE POLICY "Staff manage menu items"
ON public.menu_items
FOR ALL
TO authenticated
USING (public.has_restaurant_access(restaurant_id))
WITH CHECK (public.has_restaurant_access(restaurant_id));

-- 10. ORDERS

CREATE POLICY "Staff read their restaurant orders"
ON public.orders
FOR SELECT
TO authenticated
USING (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Staff update their restaurant orders"
ON public.orders
FOR UPDATE
TO authenticated
USING (public.has_restaurant_access(restaurant_id))
WITH CHECK (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Staff insert restaurant orders"
ON public.orders
FOR INSERT
TO authenticated
WITH CHECK (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Super admins manage orders"
ON public.orders
FOR ALL
TO authenticated
USING (public.is_super_admin())
WITH CHECK (public.is_super_admin());

-- 11. ORDER ITEMS

CREATE POLICY "Staff read order items"
ON public.order_items
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id = order_id
          AND public.has_restaurant_access(o.restaurant_id)
    )
);

CREATE POLICY "Staff manage order items"
ON public.order_items
FOR ALL
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id = order_id
          AND public.has_restaurant_access(o.restaurant_id)
    )
)
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id = order_id
          AND public.has_restaurant_access(o.restaurant_id)
    )
);

-- 12. ORDER STATUS HISTORY

CREATE POLICY "Staff read order history"
ON public.order_status_history
FOR SELECT
TO authenticated
USING (
    EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id = order_id
          AND public.has_restaurant_access(o.restaurant_id)
    )
);

CREATE POLICY "Staff insert order history"
ON public.order_status_history
FOR INSERT
TO authenticated
WITH CHECK (
    EXISTS (
        SELECT 1
        FROM public.orders o
        WHERE o.id = order_id
          AND public.has_restaurant_access(o.restaurant_id)
    )
);

-- 13. RESTAURANT SETTINGS

CREATE POLICY "Staff read restaurant settings"
ON public.restaurant_settings
FOR SELECT
TO authenticated
USING (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Staff manage restaurant settings"
ON public.restaurant_settings
FOR ALL
TO authenticated
USING (public.has_restaurant_access(restaurant_id))
WITH CHECK (public.has_restaurant_access(restaurant_id));

-- 14. RPC permissions

-- Order placement must be handled by the validated RPC.
-- Do not expose direct order table insertion to anonymous users.

REVOKE INSERT, UPDATE, DELETE
ON public.orders
FROM anon;

REVOKE INSERT, UPDATE, DELETE
ON public.order_items
FROM anon;

REVOKE INSERT, UPDATE, DELETE
ON public.order_status_history
FROM anon;

-- Keep status-changing RPC restricted until its authorization
-- checks have been reviewed and secured.
REVOKE EXECUTE ON FUNCTION public.update_order_status(
    UUID,
    public.order_status,
    UUID,
    TEXT,
    TEXT,
    INT
) FROM PUBLIC, anon, authenticated;

-- 15. Realtime publication

DO $$
BEGIN
    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'orders'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'order_items'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'order_status_history'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.order_status_history;
    END IF;

    IF NOT EXISTS (
        SELECT 1
        FROM pg_publication_tables
        WHERE pubname = 'supabase_realtime'
          AND schemaname = 'public'
          AND tablename = 'restaurant_tables'
    ) THEN
        ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables;
    END IF;
END;
$$;