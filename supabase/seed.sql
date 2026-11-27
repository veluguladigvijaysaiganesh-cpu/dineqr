-- ==============================================================================
-- QR-BASED RESTAURANT & HOTEL FOOD ORDERING MANAGEMENT SYSTEM
-- Seed Data: Sample Restaurants, Tables, Menus, Settings, and Orders
-- ==============================================================================

-- 1. SEED RESTAURANTS
INSERT INTO public.restaurants (
    id, slug, name, tagline, description, logo_url, cover_image_url,
    address, city, phone, email, currency, currency_symbol, tax_rate, service_charge_rate, is_active
) VALUES 
(
    '11111111-1111-1111-1111-111111111111',
    'royal-spice',
    'Royal Spice Heritage',
    'Authentic Royal Dining & Mughlai Delicacies',
    'Experience rich heritage flavors crafted with traditional clay ovens and authentic spices.',
    'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop&q=80',
    'Level 2, Phoenix Heritage Mall, Lower Parel',
    'Mumbai',
    '+91 98200 12345',
    'manager@royalspiceheritage.com',
    'INR',
    '₹',
    5.00,
    0.00,
    TRUE
),
(
    '22222222-2222-2222-2222-222222222222',
    'urban-bistro',
    'Urban Bistro & Cafe',
    'Artisanal Coffee & Gourmet Comfort Food',
    'A contemporary cafe experience serving hand-crafted continental delights and specialty roasts.',
    'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=200&auto=format&fit=crop&q=80',
    'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=1200&auto=format&fit=crop&q=80',
    '100 Feet Road, Indiranagar',
    'Bengaluru',
    '+91 80412 67890',
    'contact@urbanbistro.in',
    'INR',
    '₹',
    5.00,
    5.00,
    TRUE
)
ON CONFLICT (id) DO NOTHING;


-- 2. SEED RESTAURANT SETTINGS
INSERT INTO public.restaurant_settings (
    restaurant_id, sound_notification_enabled, auto_accept_orders,
    kitchen_concurrency_slots, default_prep_buffer_minutes, theme_color
) VALUES 
(
    '11111111-1111-1111-1111-111111111111',
    TRUE,
    FALSE,
    4,
    5,
    '#EA580C'
),
(
    '22222222-2222-2222-2222-222222222222',
    TRUE,
    FALSE,
    3,
    4,
    '#059669'
)
ON CONFLICT (restaurant_id) DO NOTHING;


-- 3. SEED TABLES FOR ROYAL SPICE
INSERT INTO public.restaurant_tables (
    id, restaurant_id, table_number, section_name, capacity, qr_code_token, status, is_active
) VALUES 
('t0011111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Table 01', 'Indoor Dining', 2, 'tb-rs-001', 'available', TRUE),
('t0011111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Table 02', 'Indoor Dining', 4, 'tb-rs-002', 'occupied', TRUE),
('t0011111-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Table 03', 'Terrace Garden', 4, 'tb-rs-003', 'available', TRUE),
('t0011111-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Table 04', 'Terrace Garden', 6, 'tb-rs-004', 'available', TRUE),
('t0011111-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'VIP 01', 'Private Lounge', 8, 'tb-rs-vip1', 'reserved', TRUE)
ON CONFLICT (id) DO NOTHING;


-- 4. SEED FOOD CATEGORIES FOR ROYAL SPICE
INSERT INTO public.food_categories (
    id, restaurant_id, name, slug, description, display_order, is_active
) VALUES 
('c0011111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'Starters', 'starters', 'Tandoori & sizzler appetisers', 1, TRUE),
('c0011111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'Main Course', 'main-course', 'Rich curries and gravies', 2, TRUE),
('c0011111-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'Biryani', 'biryani', 'Aromatic dum-cooked basmati rice', 3, TRUE),
('c0011111-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'Chinese', 'chinese', 'Wok-tossed noodles and manchurian', 4, TRUE),
('c0011111-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'Indian Bread', 'indian-bread', 'Freshly baked tandoori breads', 5, TRUE),
('c0011111-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'Desserts', 'desserts', 'Traditional sweets and ice creams', 6, TRUE),
('c0011111-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'Beverages', 'beverages', 'Refreshing drinks and mocktails', 7, TRUE)
ON CONFLICT (id) DO NOTHING;


-- 5. SEED MENU ITEMS FOR ROYAL SPICE
INSERT INTO public.menu_items (
    id, restaurant_id, category_id, name, description, price, image_url,
    is_veg, is_available, preparation_time_minutes, discount_percent, is_featured, spiciness_level, display_order
) VALUES 
-- Starters
('m0011111-0000-0000-0000-000000000001', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000001',
 'Paneer Tikka Angara', 'Cubes of fresh cottage cheese marinated in spiced yogurt and grilled in traditional clay tandoor.', 290.00,
 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 15, 0, TRUE, 'medium', 1),

('m0011111-0000-0000-0000-000000000002', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000001',
 'Murgh Malai Tikka', 'Tender boneless chicken steeped in rich cream, cashew paste, and gentle green cardamom.', 360.00,
 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
 FALSE, TRUE, 18, 10, TRUE, 'mild', 2),

('m0011111-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000001',
 'Crispy Corn Salt & Pepper', 'Golden fried American sweet corn tossed with bell peppers, spring onions, and cracked pepper.', 240.00,
 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 12, 0, FALSE, 'medium', 3),

-- Biryani
('m0011111-0000-0000-0000-000000000004', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000003',
 'Hyderabadi Chicken Dum Biryani', 'Long grain aged basmati cooked on sealed dum with marinated chicken, saffron, and fried onions. Served with mirchi ka salan and burani raita.', 360.00,
 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80',
 FALSE, TRUE, 22, 10, TRUE, 'spicy', 1),

('m0011111-0000-0000-0000-000000000005', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000003',
 'Shahi Veg Dum Biryani', 'Melange of fresh garden vegetables, paneer cubes, and basmati rice infused with fragrant kewra and saffron.', 280.00,
 'https://images.unsplash.com/photo-1642821373181-696a54913e9a?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 18, 0, FALSE, 'medium', 2),

-- Main Course
('m0011111-0000-0000-0000-000000000006', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000002',
 'Classic Butter Chicken', 'Tandoori chicken simmered in velvety satin tomato gravy, butter, and dried kasuri methi.', 380.00,
 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500&auto=format&fit=crop&q=80',
 FALSE, TRUE, 16, 0, TRUE, 'mild', 1),

('m0011111-0000-0000-0000-000000000007', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000002',
 'Paneer Butter Masala', 'Fresh soft cottage cheese chunks in a creamy, buttery tomato sauce finished with fresh cream.', 320.00,
 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 14, 0, TRUE, 'mild', 2),

('m0011111-0000-0000-0000-000000000008', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000002',
 'Dal Makhani Heritage', 'Slow cooked overnight black lentils with tomatoes, garlic, white butter, and gentle cream.', 260.00,
 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 12, 0, FALSE, 'mild', 3),

-- Chinese
('m0011111-0000-0000-0000-000000000009', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000004',
 'Veg Hakka Noodles', 'Wok tossed noodles with shredded crunchy vegetables, light soy, and aromatic white pepper.', 220.00,
 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 10, 0, FALSE, 'mild', 1),

('m0011111-0000-0000-0000-000000000010', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000004',
 'Chilli Chicken Gravy', 'Crispy batter-fried chicken cubes tossed with onions, green chilies, and dark garlic-soya glaze.', 310.00,
 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=500&auto=format&fit=crop&q=80',
 FALSE, TRUE, 14, 0, FALSE, 'spicy', 2),

-- Indian Bread
('m0011111-0000-0000-0000-000000000011', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000005',
 'Butter Naan', 'Traditional leavened flatbread brushed with molten butter, baked in tandoor.', 60.00,
 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 6, 0, FALSE, 'mild', 1),

('m0011111-0000-0000-0000-000000000012', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000005',
 'Garlic Naan', 'Tandoori naan infused with minced roasted garlic and fresh coriander.', 75.00,
 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 7, 0, FALSE, 'mild', 2),

-- Desserts
('m0011111-0000-0000-0000-000000000013', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000006',
 'Gulab Jamun with Rabdi', 'Warm khoya dumplings dipped in saffron syrup, served on chilled thickened rabdi.', 140.00,
 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 5, 0, TRUE, 'mild', 1),

-- Beverages
('m0011111-0000-0000-0000-000000000014', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000007',
 'Mango Lassi', 'Chilled creamy yogurt smoothie made with authentic Alphonso mango pulp.', 120.00,
 'https://images.unsplash.com/photo-1571006682858-a53d3b73059d?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 5, 0, FALSE, 'mild', 1),

('m0011111-0000-0000-0000-000000000015', '11111111-1111-1111-1111-111111111111', 'c0011111-0000-0000-0000-000000000007',
 'Fresh Mint Lime Soda', 'Muddled mint leaves, freshly squeezed key limes, soda, and Himalayan black salt.', 90.00,
 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
 TRUE, TRUE, 4, 0, FALSE, 'mild', 2)
ON CONFLICT (id) DO NOTHING;


-- 6. SEED SAMPLE ORDERS
INSERT INTO public.orders (
    id, order_number, restaurant_id, table_id, customer_name, customer_phone,
    special_instructions, subtotal, tax_amount, service_charge, total_amount,
    status, estimated_prep_time_minutes, estimated_ready_at, placed_at, accepted_at, preparing_at
) VALUES 
(
    '00000000-0000-0000-0000-000000001001',
    'ORD-1001',
    '11111111-1111-1111-1111-111111111111',
    't0011111-0000-0000-0000-000000000002',
    'Rahul Sharma',
    '+91 98201 11223',
    'Please make it less spicy, extra lemon on the side.',
    644.00,
    32.20,
    0.00,
    676.20,
    'preparing',
    25,
    NOW() + INTERVAL '12 minute',
    NOW() - INTERVAL '13 minute',
    NOW() - INTERVAL '10 minute',
    NOW() - INTERVAL '8 minute'
),
(
    '00000000-0000-0000-0000-000000001002',
    'ORD-1002',
    '11111111-1111-1111-1111-111111111111',
    't0011111-0000-0000-0000-000000000001',
    'Pooja Mehta',
    '+91 97654 32100',
    'Need quick service if possible.',
    410.00,
    20.50,
    0.00,
    430.50,
    'placed',
    20,
    NOW() + INTERVAL '18 minute',
    NOW() - INTERVAL '2 minute',
    NULL,
    NULL
)
ON CONFLICT (id) DO NOTHING;

-- Order items for sample order 1
INSERT INTO public.order_items (
    id, order_id, menu_item_id, item_name, item_price, quantity, subtotal, special_instructions
) VALUES 
('oi000001-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001001', 'm0011111-0000-0000-0000-000000000004', 'Hyderabadi Chicken Dum Biryani', 324.00, 1, 324.00, 'Less spicy'),
('oi000001-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000001001', 'm0011111-0000-0000-0000-000000000001', 'Paneer Tikka Angara', 290.00, 1, 290.00, NULL),
('oi000001-0000-0000-0000-000000000003', '00000000-0000-0000-0000-000000001001', 'm0011111-0000-0000-0000-000000000011', 'Butter Naan', 60.00, 1, 60.00, NULL)
ON CONFLICT (id) DO NOTHING;

-- Order items for sample order 2
INSERT INTO public.order_items (
    id, order_id, menu_item_id, item_name, item_price, quantity, subtotal, special_instructions
) VALUES 
('oi000002-0000-0000-0000-000000000001', '00000000-0000-0000-0000-000000001002', 'm0011111-0000-0000-0000-000000000007', 'Paneer Butter Masala', 320.00, 1, 320.00, NULL),
('oi000002-0000-0000-0000-000000000002', '00000000-0000-0000-0000-000000001002', 'm0011111-0000-0000-0000-000000000015', 'Fresh Mint Lime Soda', 90.00, 1, 90.00, NULL)
ON CONFLICT (id) DO NOTHING;

