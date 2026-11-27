-- ==============================================================================
-- QR-BASED RESTAURANT & HOTEL FOOD ORDERING MANAGEMENT SYSTEM
-- Schema Migration 03: Row Level Security (RLS) & Realtime Publication
-- ==============================================================================

-- Enable Row Level Security on all tables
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

-- Helper security functions
CREATE OR REPLACE FUNCTION public.is_super_admin()
RETURNS BOOLEAN AS $$
BEGIN
    RETURN EXISTS (
        SELECT 1 FROM public.profiles
        WHERE id = auth.uid() AND role = 'super_admin'
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

CREATE OR REPLACE FUNCTION public.has_restaurant_access(p_restaurant_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
    -- Super admins have platform-wide access
    IF public.is_super_admin() THEN
        RETURN TRUE;
    END IF;

    -- Check if user is an active member or owner of the restaurant
    RETURN EXISTS (
        SELECT 1 FROM public.restaurant_members
        WHERE restaurant_id = p_restaurant_id 
          AND profile_id = auth.uid() 
          AND is_active = TRUE
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 1. RESTAURANTS POLICIES
-- Anyone can view active restaurants (public customer menu)
CREATE POLICY "Public can view active restaurants"
ON public.restaurants FOR SELECT
USING (is_active = TRUE);

-- Staff with access can view and update their restaurant
CREATE POLICY "Staff can update assigned restaurant"
ON public.restaurants FOR UPDATE
USING (public.has_restaurant_access(id));

-- Super admin can insert and delete restaurants
CREATE POLICY "Super admin can manage all restaurants"
ON public.restaurants FOR ALL
USING (public.is_super_admin());


-- 2. PROFILES POLICIES
CREATE POLICY "Users can view their own profile"
ON public.profiles FOR SELECT
USING (id = auth.uid() OR public.is_super_admin());

CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
USING (id = auth.uid());


-- 3. RESTAURANT MEMBERS POLICIES
CREATE POLICY "Staff can view members in their restaurant"
ON public.restaurant_members FOR SELECT
USING (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Owners can manage members in their restaurant"
ON public.restaurant_members FOR ALL
USING (
    public.is_super_admin() OR 
    EXISTS (
        SELECT 1 FROM public.restaurant_members
        WHERE restaurant_id = restaurant_members.restaurant_id 
          AND profile_id = auth.uid() 
          AND role IN ('owner', 'super_admin')
    )
);


-- 4. RESTAURANT TABLES POLICIES
-- Anyone can view active tables (for QR token verification)
CREATE POLICY "Public can view active tables"
ON public.restaurant_tables FOR SELECT
USING (is_active = TRUE);

-- Staff can view all and manage tables for their restaurant
CREATE POLICY "Staff can manage tables in their restaurant"
ON public.restaurant_tables FOR ALL
USING (public.has_restaurant_access(restaurant_id));


-- 5. FOOD CATEGORIES POLICIES
-- Anyone can view active categories
CREATE POLICY "Public can view active categories"
ON public.food_categories FOR SELECT
USING (is_active = TRUE);

-- Staff can manage categories
CREATE POLICY "Staff can manage categories in their restaurant"
ON public.food_categories FOR ALL
USING (public.has_restaurant_access(restaurant_id));


-- 6. MENU ITEMS POLICIES
-- Anyone can view available menu items
CREATE POLICY "Public can view menu items"
ON public.menu_items FOR SELECT
USING (TRUE);

-- Staff can manage menu items
CREATE POLICY "Staff can manage menu items in their restaurant"
ON public.menu_items FOR ALL
USING (public.has_restaurant_access(restaurant_id));


-- 7. ORDERS POLICIES
-- Public can view specific orders (e.g. for customer order tracking page)
CREATE POLICY "Public can view individual order"
ON public.orders FOR SELECT
USING (TRUE);

-- Staff can view and manage all orders for their restaurant
CREATE POLICY "Staff can view orders for their restaurant"
ON public.orders FOR SELECT
USING (public.has_restaurant_access(restaurant_id));

CREATE POLICY "Staff can update orders for their restaurant"
ON public.orders FOR UPDATE
USING (public.has_restaurant_access(restaurant_id));

-- Direct insert is allowed or via validate_and_place_order
CREATE POLICY "Public can insert orders"
ON public.orders FOR INSERT
WITH CHECK (TRUE);


-- 8. ORDER ITEMS POLICIES
CREATE POLICY "Public can view order items"
ON public.order_items FOR SELECT
USING (TRUE);

CREATE POLICY "Staff can view order items for their restaurant"
ON public.order_items FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_items.order_id
          AND public.has_restaurant_access(orders.restaurant_id)
    )
);

CREATE POLICY "Public can insert order items"
ON public.order_items FOR INSERT
WITH CHECK (TRUE);


-- 9. ORDER STATUS HISTORY POLICIES
CREATE POLICY "Public can view order history"
ON public.order_status_history FOR SELECT
USING (TRUE);

CREATE POLICY "Staff can manage order history"
ON public.order_status_history FOR ALL
USING (
    EXISTS (
        SELECT 1 FROM public.orders
        WHERE orders.id = order_status_history.order_id
          AND public.has_restaurant_access(orders.restaurant_id)
    )
);


-- 10. RESTAURANT SETTINGS POLICIES
CREATE POLICY "Public can view settings"
ON public.restaurant_settings FOR SELECT
USING (TRUE);

CREATE POLICY "Staff can manage settings for their restaurant"
ON public.restaurant_settings FOR ALL
USING (public.has_restaurant_access(restaurant_id));


-- REALTIME REPLICATION CONFIGURATION
-- Ensure Supabase Realtime emits full row payloads for live order tracking and kitchen displays
ALTER PUBLICATION supabase_realtime ADD TABLE public.orders;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_items;
ALTER PUBLICATION supabase_realtime ADD TABLE public.order_status_history;
ALTER PUBLICATION supabase_realtime ADD TABLE public.restaurant_tables;

