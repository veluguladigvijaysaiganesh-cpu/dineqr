-- ==============================================================================
-- QR-BASED RESTAURANT & HOTEL FOOD ORDERING MANAGEMENT SYSTEM
-- Schema Migration 02: Functions, Stored Procedures, and Triggers
-- ==============================================================================

-- Sequence for human-readable sequential Order IDs
CREATE SEQUENCE IF NOT EXISTS public.order_number_seq START WITH 1001;

-- 1. Helper function: Update updated_at timestamp automatically
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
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


-- 2. DYNAMIC ESTIMATED PREPARATION TIME CALCULATOR
-- Concurrently cooks dishes up to kitchen capacity, plus queues for pending orders
CREATE OR REPLACE FUNCTION public.calculate_estimated_prep_time(
    p_restaurant_id UUID,
    p_item_ids UUID[]
)
RETURNS INT AS $$
DECLARE
    v_max_item_prep_time INT := 0;
    v_total_item_prep_time INT := 0;
    v_item_count INT := 0;
    v_kitchen_slots INT := 4;
    v_buffer_minutes INT := 5;
    v_active_orders_count INT := 0;
    v_estimated_prep_time INT := 15;
BEGIN
    -- Get restaurant settings
    SELECT 
        COALESCE(kitchen_concurrency_slots, 4),
        COALESCE(default_prep_buffer_minutes, 5)
    INTO v_kitchen_slots, v_buffer_minutes
    FROM public.restaurant_settings
    WHERE restaurant_id = p_restaurant_id;

    -- Calculate item prep times from the menu
    SELECT 
        COALESCE(MAX(preparation_time_minutes), 15),
        COALESCE(SUM(preparation_time_minutes), 15),
        COUNT(*)
    INTO v_max_item_prep_time, v_total_item_prep_time, v_item_count
    FROM public.menu_items
    WHERE id = ANY(p_item_ids) AND restaurant_id = p_restaurant_id;

    -- Count active orders in kitchen backlog (placed, accepted, preparing)
    SELECT COUNT(*)
    INTO v_active_orders_count
    FROM public.orders
    WHERE restaurant_id = p_restaurant_id
      AND status IN ('placed', 'accepted', 'preparing');

    -- Concurrency Formula:
    -- Kitchen can cook 'v_kitchen_slots' items in parallel.
    -- Base cook time is between max single item time and (total time / concurrency slots).
    -- Plus backlog delay: each active order adds estimated queue time (~3-5 mins depending on capacity).
    v_estimated_prep_time := GREATEST(
        v_max_item_prep_time,
        CEIL(v_total_item_prep_time::NUMERIC / GREATEST(v_kitchen_slots, 1)::NUMERIC)::INT
    ) + (v_active_orders_count * 3) + v_buffer_minutes;

    -- Enforce realistic restaurant bounds (minimum 10 mins, maximum 90 mins)
    IF v_estimated_prep_time < 10 THEN
        v_estimated_prep_time := 10;
    ELSIF v_estimated_prep_time > 90 THEN
        v_estimated_prep_time := 90;
    END IF;

    RETURN v_estimated_prep_time;
END;
$$ LANGUAGE plpgsql;


-- 3. ATOMIC SERVER-SIDE ORDER PLACEMENT PROCEDURE (RPC)
-- Validates table, validates items from DB, computes genuine prices, prevents tampering
CREATE OR REPLACE FUNCTION public.validate_and_place_order(
    p_restaurant_id UUID,
    p_table_id UUID,
    p_customer_name TEXT,
    p_customer_phone TEXT,
    p_special_instructions TEXT,
    p_items JSONB -- Array of { "menu_item_id": "...", "quantity": 2, "special_instructions": "..." }
)
RETURNS JSONB AS $$
DECLARE
    v_restaurant RECORD;
    v_table RECORD;
    v_item RECORD;
    v_order_id UUID;
    v_order_number VARCHAR(50);
    v_subtotal NUMERIC(10, 2) := 0.00;
    v_tax_amount NUMERIC(10, 2) := 0.00;
    v_service_charge NUMERIC(10, 2) := 0.00;
    v_total_amount NUMERIC(10, 2) := 0.00;
    v_estimated_prep_time INT := 20;
    v_estimated_ready_at TIMESTAMPTZ;
    v_item_elem JSONB;
    v_menu_item_id UUID;
    v_quantity INT;
    v_special_item_note TEXT;
    v_item_subtotal NUMERIC(10, 2);
    v_item_ids UUID[] := ARRAY[]::UUID[];
    v_result JSONB;
BEGIN
    -- 1. Validate Restaurant
    SELECT * INTO v_restaurant
    FROM public.restaurants
    WHERE id = p_restaurant_id AND is_active = TRUE;
    
    IF NOT FOUND THEN
        RAISE EXCEPTION 'Restaurant not found or is currently closed.';
    END IF;

    -- 2. Validate Table and association with restaurant
    SELECT * INTO v_table
    FROM public.restaurant_tables
    WHERE id = p_table_id AND restaurant_id = p_restaurant_id AND is_active = TRUE;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Invalid table or table does not belong to this restaurant.';
    END IF;

    -- 3. Validate Cart is not empty
    IF p_items IS NULL OR jsonb_array_length(p_items) = 0 THEN
        RAISE EXCEPTION 'Cart is empty. Please add items to place an order.';
    END IF;

    -- 4. Calculate genuine pricing and validate item availability
    FOR v_item_elem IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_menu_item_id := (v_item_elem->>'menu_item_id')::UUID;
        v_quantity := COALESCE((v_item_elem->>'quantity')::INT, 1);
        v_special_item_note := v_item_elem->>'special_instructions';

        IF v_quantity <= 0 THEN
            RAISE EXCEPTION 'Item quantity must be greater than zero.';
        END IF;

        -- Fetch menu item securely from database
        SELECT * INTO v_item
        FROM public.menu_items
        WHERE id = v_menu_item_id AND restaurant_id = p_restaurant_id;

        IF NOT FOUND THEN
            RAISE EXCEPTION 'Item not found in restaurant menu.';
        END IF;

        IF v_item.is_available = FALSE THEN
            RAISE EXCEPTION 'Item "%" is currently out of stock.', v_item.name;
        END IF;

        -- Calculate discounted price if applicable
        IF v_item.discount_percent > 0 THEN
            v_item_subtotal := ROUND((v_item.price * (1.0 - (v_item.discount_percent / 100.0))) * v_quantity, 2);
        ELSE
            v_item_subtotal := ROUND(v_item.price * v_quantity, 2);
        END IF;

        v_subtotal := v_subtotal + v_item_subtotal;
        v_item_ids := array_append(v_item_ids, v_menu_item_id);
    END LOOP;

    -- 5. Calculate Taxes and Service Charges based on restaurant configuration
    v_tax_amount := ROUND(v_subtotal * (COALESCE(v_restaurant.tax_rate, 5.0) / 100.0), 2);
    v_service_charge := ROUND(v_subtotal * (COALESCE(v_restaurant.service_charge_rate, 0.0) / 100.0), 2);
    v_total_amount := v_subtotal + v_tax_amount + v_service_charge;

    -- 6. Dynamic Preparation Time Calculation
    v_estimated_prep_time := public.calculate_estimated_prep_time(p_restaurant_id, v_item_ids);
    v_estimated_ready_at := NOW() + (v_estimated_prep_time * INTERVAL '1 minute');

    -- 7. Generate Sequential Order Number (ORD-1025)
    v_order_number := 'ORD-' || nextval('public.order_number_seq')::TEXT;

    -- 8. Insert Order
    INSERT INTO public.orders (
        order_number,
        restaurant_id,
        table_id,
        customer_name,
        customer_phone,
        special_instructions,
        subtotal,
        tax_amount,
        service_charge,
        total_amount,
        status,
        estimated_prep_time_minutes,
        estimated_ready_at,
        placed_at
    ) VALUES (
        v_order_number,
        p_restaurant_id,
        p_table_id,
        p_customer_name,
        p_customer_phone,
        p_special_instructions,
        v_subtotal,
        v_tax_amount,
        v_service_charge,
        v_total_amount,
        'placed',
        v_estimated_prep_time,
        v_estimated_ready_at,
        NOW()
    ) RETURNING id INTO v_order_id;

    -- 9. Insert Order Items
    FOR v_item_elem IN SELECT * FROM jsonb_array_elements(p_items)
    LOOP
        v_menu_item_id := (v_item_elem->>'menu_item_id')::UUID;
        v_quantity := COALESCE((v_item_elem->>'quantity')::INT, 1);
        v_special_item_note := v_item_elem->>'special_instructions';

        SELECT * INTO v_item
        FROM public.menu_items
        WHERE id = v_menu_item_id;

        IF v_item.discount_percent > 0 THEN
            v_item_subtotal := ROUND((v_item.price * (1.0 - (v_item.discount_percent / 100.0))) * v_quantity, 2);
        ELSE
            v_item_subtotal := ROUND(v_item.price * v_quantity, 2);
        END IF;

        INSERT INTO public.order_items (
            order_id,
            menu_item_id,
            item_name,
            item_price,
            quantity,
            subtotal,
            special_instructions
        ) VALUES (
            v_order_id,
            v_menu_item_id,
            v_item.name,
            v_item.price,
            v_quantity,
            v_item_subtotal,
            v_special_item_note
        );
    END LOOP;

    -- 10. Audit History Entry
    INSERT INTO public.order_status_history (
        order_id,
        old_status,
        new_status,
        notes
    ) VALUES (
        v_order_id,
        NULL,
        'placed',
        'Customer placed order from table ' || v_table.table_number
    );

    -- 11. Update Table Status to 'occupied'
    UPDATE public.restaurant_tables
    SET status = 'occupied'
    WHERE id = p_table_id;

    -- Return JSON payload of placed order
    SELECT jsonb_build_object(
        'success', TRUE,
        'order_id', v_order_id,
        'order_number', v_order_number,
        'restaurant_name', v_restaurant.name,
        'table_number', v_table.table_number,
        'subtotal', v_subtotal,
        'tax_amount', v_tax_amount,
        'service_charge', v_service_charge,
        'total_amount', v_total_amount,
        'estimated_prep_time_minutes', v_estimated_prep_time,
        'estimated_ready_at', v_estimated_ready_at,
        'placed_at', NOW()
    ) INTO v_result;

    RETURN v_result;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;


-- 4. UPDATE ORDER STATUS PROCEDURE (With Realtime audit history & timestamps)
CREATE OR REPLACE FUNCTION public.update_order_status(
    p_order_id UUID,
    p_new_status public.order_status,
    p_changed_by UUID DEFAULT NULL,
    p_notes TEXT DEFAULT NULL,
    p_rejection_reason TEXT DEFAULT NULL,
    p_adjusted_prep_minutes INT DEFAULT NULL
)
RETURNS JSONB AS $$
DECLARE
    v_order RECORD;
    v_table_id UUID;
    v_active_orders_on_table INT;
BEGIN
    SELECT * INTO v_order
    FROM public.orders
    WHERE id = p_order_id;

    IF NOT FOUND THEN
        RAISE EXCEPTION 'Order not found.';
    END IF;

    -- Update Order based on new status
    UPDATE public.orders
    SET 
        status = p_new_status,
        rejection_reason = COALESCE(p_rejection_reason, rejection_reason),
        accepted_at = CASE WHEN p_new_status = 'accepted' AND accepted_at IS NULL THEN NOW() ELSE accepted_at END,
        preparing_at = CASE WHEN p_new_status = 'preparing' AND preparing_at IS NULL THEN NOW() ELSE preparing_at END,
        ready_at = CASE WHEN p_new_status = 'ready' AND ready_at IS NULL THEN NOW() ELSE ready_at END,
        served_at = CASE WHEN p_new_status = 'served' AND served_at IS NULL THEN NOW() ELSE served_at END,
        cancelled_at = CASE WHEN p_new_status IN ('rejected', 'cancelled') AND cancelled_at IS NULL THEN NOW() ELSE cancelled_at END,
        estimated_prep_time_minutes = COALESCE(p_adjusted_prep_minutes, estimated_prep_time_minutes),
        estimated_ready_at = CASE 
            WHEN p_adjusted_prep_minutes IS NOT NULL THEN NOW() + (p_adjusted_prep_minutes * INTERVAL '1 minute')
            ELSE estimated_ready_at
        END,
        updated_at = NOW()
    WHERE id = p_order_id;

    -- Add History Record
    INSERT INTO public.order_status_history (
        order_id,
        old_status,
        new_status,
        changed_by,
        notes
    ) VALUES (
        p_order_id,
        v_order.status,
        p_new_status,
        p_changed_by,
        COALESCE(p_notes, 'Status changed to ' || p_new_status::TEXT)
    );

    -- If served or cancelled/rejected, check if table can be freed back to available
    IF p_new_status IN ('served', 'cancelled', 'rejected') THEN
        v_table_id := v_order.table_id;
        SELECT COUNT(*) INTO v_active_orders_on_table
        FROM public.orders
        WHERE table_id = v_table_id 
          AND status IN ('placed', 'accepted', 'preparing', 'ready')
          AND id != p_order_id;

        IF v_active_orders_on_table = 0 THEN
            UPDATE public.restaurant_tables
            SET status = 'available'
            WHERE id = v_table_id;
        END IF;
    END IF;

    RETURN jsonb_build_object(
        'success', TRUE,
        'order_id', p_order_id,
        'old_status', v_order.status,
        'new_status', p_new_status
    );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

