-- ============================================================
-- DineQR - Secure Migration 02 (Working Version)
-- Functions and Triggers
-- ============================================================

-- 1. Timestamp helper
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SET search_path = ''
AS $$
BEGIN
    NEW.updated_at = pg_catalog.now();
    RETURN NEW;
END;
$$;

-- 2. Timestamp triggers
DROP TRIGGER IF EXISTS trg_restaurants_updated_at ON public.restaurants;
CREATE TRIGGER trg_restaurants_updated_at
BEFORE UPDATE ON public.restaurants
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_restaurant_tables_updated_at ON public.restaurant_tables;
CREATE TRIGGER trg_restaurant_tables_updated_at
BEFORE UPDATE ON public.restaurant_tables
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_menu_items_updated_at ON public.menu_items;
CREATE TRIGGER trg_menu_items_updated_at
BEFORE UPDATE ON public.menu_items
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_orders_updated_at ON public.orders;
CREATE TRIGGER trg_orders_updated_at
BEFORE UPDATE ON public.orders
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

DROP TRIGGER IF EXISTS trg_restaurant_settings_updated_at ON public.restaurant_settings;
CREATE TRIGGER trg_restaurant_settings_updated_at
BEFORE UPDATE ON public.restaurant_settings
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ============================================================
-- 3. Secure estimated preparation time calculator
-- ============================================================

CREATE OR REPLACE FUNCTION public.calculate_estimated_prep_time(
    p_restaurant_id UUID,
    p_item_ids UUID[]
)
RETURNS INT
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
    v_max_item_prep_time INT := 0;
    v_total_item_prep_time INT := 0;
    v_kitchen_slots INT := 4;
    v_buffer_minutes INT := 5;
    v_active_orders_count INT := 0;
    v_estimated_prep_time INT := 15;
BEGIN
    IF p_restaurant_id IS NULL OR p_item_ids IS NULL
       OR pg_catalog.array_length(p_item_ids, 1) IS NULL THEN
        RETURN 15;
    END IF;

    SELECT
        COALESCE(s.kitchen_concurrency_slots, 4),
        COALESCE(s.default_prep_buffer_minutes, 5)
    INTO v_kitchen_slots, v_buffer_minutes
    FROM public.restaurant_settings AS s
    WHERE s.restaurant_id = p_restaurant_id;

    v_kitchen_slots := GREATEST(COALESCE(v_kitchen_slots, 4), 1);
    v_buffer_minutes := GREATEST(COALESCE(v_buffer_minutes, 5), 0);

    SELECT
        COALESCE(MAX(m.preparation_time_minutes), 15),
        COALESCE(SUM(m.preparation_time_minutes), 15)
    INTO v_max_item_prep_time, v_total_item_prep_time
    FROM public.menu_items AS m
    WHERE m.id = ANY(p_item_ids)
      AND m.restaurant_id = p_restaurant_id
      AND m.is_available = TRUE;

    SELECT COUNT(*)
    INTO v_active_orders_count
    FROM public.orders AS o
    WHERE o.restaurant_id = p_restaurant_id
      AND o.status IN ('placed', 'accepted', 'preparing');

    v_estimated_prep_time :=
        GREATEST(
            v_max_item_prep_time,
            CEIL(
                v_total_item_prep_time::NUMERIC
                / v_kitchen_slots::NUMERIC
            )::INT
        )
        + (v_active_orders_count * 3)
        + v_buffer_minutes;

    RETURN GREATEST(10, LEAST(v_estimated_prep_time, 90));
END;
$$;