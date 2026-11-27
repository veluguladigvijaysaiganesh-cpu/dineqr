// ==============================================================================
// INITIAL SEED DATA FOR LOCAL ENGINE & DEMO
// ==============================================================================
export const INITIAL_RESTAURANTS = [
    {
        id: '11111111-1111-1111-1111-111111111111',
        slug: 'royal-spice',
        name: 'Royal Spice Heritage',
        tagline: 'Authentic Royal Dining & Mughlai Delicacies',
        description: 'Experience rich heritage flavors crafted with traditional clay ovens, slow-cooked gravies, and fragrant royal spices.',
        logo_url: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?w=200&auto=format&fit=crop&q=80',
        cover_image_url: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?w=1200&auto=format&fit=crop&q=80',
        address: 'Level 2, Phoenix Heritage Mall, Lower Parel',
        city: 'Mumbai',
        phone: '+91 98200 12345',
        email: 'manager@royalspiceheritage.com',
        currency: 'INR',
        currency_symbol: '₹',
        tax_rate: 5.0,
        service_charge_rate: 0.0,
        is_active: true,
        opening_time: '11:00:00',
        closing_time: '23:30:00'
    },
    {
        id: '22222222-2222-2222-2222-222222222222',
        slug: 'urban-bistro',
        name: 'Urban Bistro & Cafe',
        tagline: 'Artisanal Coffee & Gourmet Comfort Food',
        description: 'A contemporary cafe experience serving hand-crafted continental delights, artisanal sourdough, and specialty roasts.',
        logo_url: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?w=200&auto=format&fit=crop&q=80',
        cover_image_url: 'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?w=1200&auto=format&fit=crop&q=80',
        address: '100 Feet Road, Indiranagar',
        city: 'Bengaluru',
        phone: '+91 80412 67890',
        email: 'contact@urbanbistro.in',
        currency: 'INR',
        currency_symbol: '₹',
        tax_rate: 5.0,
        service_charge_rate: 5.0,
        is_active: true,
        opening_time: '09:00:00',
        closing_time: '23:00:00'
    }
];
export const INITIAL_SETTINGS = [
    {
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        sound_notification_enabled: true,
        auto_accept_orders: false,
        kitchen_concurrency_slots: 4,
        default_prep_buffer_minutes: 5,
        theme_color: '#EA580C',
        enable_table_calling: true
    },
    {
        restaurant_id: '22222222-2222-2222-2222-222222222222',
        sound_notification_enabled: true,
        auto_accept_orders: false,
        kitchen_concurrency_slots: 3,
        default_prep_buffer_minutes: 4,
        theme_color: '#059669',
        enable_table_calling: true
    }
];
export const INITIAL_TABLES = [
    {
        id: 't0011111-0000-0000-0000-000000000001',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_number: 'Table 01',
        section_name: 'Indoor Dining',
        capacity: 2,
        qr_code_token: 'tb-rs-001',
        status: 'available',
        is_active: true
    },
    {
        id: 't0011111-0000-0000-0000-000000000002',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_number: 'Table 02',
        section_name: 'Indoor Dining',
        capacity: 4,
        qr_code_token: 'tb-rs-002',
        status: 'occupied',
        is_active: true
    },
    {
        id: 't0011111-0000-0000-0000-000000000003',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_number: 'Table 03',
        section_name: 'Terrace Garden',
        capacity: 4,
        qr_code_token: 'tb-rs-003',
        status: 'available',
        is_active: true
    },
    {
        id: 't0011111-0000-0000-0000-000000000004',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_number: 'Table 04',
        section_name: 'Terrace Garden',
        capacity: 6,
        qr_code_token: 'tb-rs-004',
        status: 'available',
        is_active: true
    },
    {
        id: 't0011111-0000-0000-0000-000000000005',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_number: 'VIP 01',
        section_name: 'Private Lounge',
        capacity: 8,
        qr_code_token: 'tb-rs-vip1',
        status: 'reserved',
        is_active: true
    }
];
export const INITIAL_CATEGORIES = [
    {
        id: 'c0011111-0000-0000-0000-000000000001',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Starters',
        slug: 'starters',
        description: 'Tandoori sizzlers and crunchy appetizers',
        display_order: 1,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000002',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Main Course',
        slug: 'main-course',
        description: 'Rich slow-simmered gravies and curries',
        display_order: 2,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000003',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Biryani',
        slug: 'biryani',
        description: 'Aromatic dum-cooked royal basmati rice',
        display_order: 3,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000004',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Chinese',
        slug: 'chinese',
        description: 'Wok tossed noodles, fried rice and manchurian',
        display_order: 4,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000005',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Indian Bread',
        slug: 'indian-bread',
        description: 'Tandoori flatbreads, naans, and rotis',
        display_order: 5,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000006',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Desserts',
        slug: 'desserts',
        description: 'Traditional sweets, rabdi and hot brownies',
        display_order: 6,
        is_active: true
    },
    {
        id: 'c0011111-0000-0000-0000-000000000007',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        name: 'Beverages',
        slug: 'beverages',
        description: 'Refreshing lassi, coolers and spiced sodas',
        display_order: 7,
        is_active: true
    }
];
export const INITIAL_MENU_ITEMS = [
    // Starters
    {
        id: 'm0011111-0000-0000-0000-000000000001',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000001',
        name: 'Paneer Tikka Angara',
        description: 'Cubes of fresh cottage cheese marinated in spiced yogurt and grilled in traditional clay tandoor.',
        price: 290,
        image_url: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 15,
        discount_percent: 0,
        is_featured: true,
        spiciness_level: 'medium',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000002',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000001',
        name: 'Murgh Malai Tikka',
        description: 'Tender boneless chicken steeped in rich cream, cashew paste, and gentle green cardamom.',
        price: 360,
        image_url: 'https://images.unsplash.com/photo-1599488615731-7e5c2823ff28?w=500&auto=format&fit=crop&q=80',
        is_veg: false,
        is_available: true,
        preparation_time_minutes: 18,
        discount_percent: 10,
        is_featured: true,
        spiciness_level: 'mild',
        display_order: 2
    },
    {
        id: 'm0011111-0000-0000-0000-000000000003',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000001',
        name: 'Crispy Corn Salt & Pepper',
        description: 'Golden fried American sweet corn tossed with bell peppers, spring onions, and cracked pepper.',
        price: 240,
        image_url: 'https://images.unsplash.com/photo-1589302168068-964664d93dc0?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 12,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'medium',
        display_order: 3
    },
    // Biryani
    {
        id: 'm0011111-0000-0000-0000-000000000004',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000003',
        name: 'Hyderabadi Chicken Dum Biryani',
        description: 'Long grain aged basmati cooked on sealed dum with marinated chicken, saffron, and fried onions. Served with mirchi ka salan and burani raita.',
        price: 360,
        image_url: 'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?w=500&auto=format&fit=crop&q=80',
        is_veg: false,
        is_available: true,
        preparation_time_minutes: 22,
        discount_percent: 10,
        is_featured: true,
        spiciness_level: 'spicy',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000005',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000003',
        name: 'Shahi Veg Dum Biryani',
        description: 'Melange of fresh garden vegetables, paneer cubes, and basmati rice infused with fragrant kewra and saffron.',
        price: 280,
        image_url: 'https://images.unsplash.com/photo-1642821373181-696a54913e9a?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 18,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'medium',
        display_order: 2
    },
    // Main Course
    {
        id: 'm0011111-0000-0000-0000-000000000006',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000002',
        name: 'Classic Butter Chicken',
        description: 'Tandoori chicken simmered in velvety satin tomato gravy, butter, and dried kasuri methi.',
        price: 380,
        image_url: 'https://images.unsplash.com/photo-1588166524941-3bf61a9c41db?w=500&auto=format&fit=crop&q=80',
        is_veg: false,
        is_available: true,
        preparation_time_minutes: 16,
        discount_percent: 0,
        is_featured: true,
        spiciness_level: 'mild',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000007',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000002',
        name: 'Paneer Butter Masala',
        description: 'Fresh soft cottage cheese chunks in a creamy, buttery tomato sauce finished with fresh cream.',
        price: 320,
        image_url: 'https://images.unsplash.com/photo-1631452180519-c014fe946bc7?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 14,
        discount_percent: 0,
        is_featured: true,
        spiciness_level: 'mild',
        display_order: 2
    },
    {
        id: 'm0011111-0000-0000-0000-000000000008',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000002',
        name: 'Dal Makhani Heritage',
        description: 'Slow cooked overnight black lentils with tomatoes, garlic, white butter, and gentle cream.',
        price: 260,
        image_url: 'https://images.unsplash.com/photo-1546833999-b9f581a1996d?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 12,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 3
    },
    // Chinese
    {
        id: 'm0011111-0000-0000-0000-000000000009',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000004',
        name: 'Veg Hakka Noodles',
        description: 'Wok tossed noodles with shredded crunchy vegetables, light soy, and aromatic white pepper.',
        price: 220,
        image_url: 'https://images.unsplash.com/photo-1612927601601-6638404737ce?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 10,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000010',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000004',
        name: 'Chilli Chicken Gravy',
        description: 'Crispy batter-fried chicken cubes tossed with onions, green chilies, and dark garlic-soya glaze.',
        price: 310,
        image_url: 'https://images.unsplash.com/photo-1525755662778-989d0524087e?w=500&auto=format&fit=crop&q=80',
        is_veg: false,
        is_available: true,
        preparation_time_minutes: 14,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'spicy',
        display_order: 2
    },
    // Indian Bread
    {
        id: 'm0011111-0000-0000-0000-000000000011',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000005',
        name: 'Butter Naan',
        description: 'Traditional leavened flatbread brushed with molten butter, baked in tandoor.',
        price: 60,
        image_url: 'https://images.unsplash.com/photo-1601050690597-df0568f70950?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 6,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000012',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000005',
        name: 'Garlic Naan',
        description: 'Tandoori naan infused with minced roasted garlic and fresh coriander.',
        price: 75,
        image_url: 'https://images.unsplash.com/photo-1533473359331-0135ef1b58bf?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 7,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 2
    },
    // Desserts
    {
        id: 'm0011111-0000-0000-0000-000000000013',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000006',
        name: 'Gulab Jamun with Rabdi',
        description: 'Warm khoya dumplings dipped in saffron syrup, served on chilled thickened rabdi.',
        price: 140,
        image_url: 'https://images.unsplash.com/photo-1596797038530-2c107229654b?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 5,
        discount_percent: 0,
        is_featured: true,
        spiciness_level: 'mild',
        display_order: 1
    },
    // Beverages
    {
        id: 'm0011111-0000-0000-0000-000000000014',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000007',
        name: 'Mango Lassi',
        description: 'Chilled creamy yogurt smoothie made with authentic Alphonso mango pulp.',
        price: 120,
        image_url: 'https://images.unsplash.com/photo-1571006682858-a53d3b73059d?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 5,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 1
    },
    {
        id: 'm0011111-0000-0000-0000-000000000015',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        category_id: 'c0011111-0000-0000-0000-000000000007',
        name: 'Fresh Mint Lime Soda',
        description: 'Muddled mint leaves, freshly squeezed key limes, soda, and Himalayan black salt.',
        price: 90,
        image_url: 'https://images.unsplash.com/photo-1513558161293-cdaf765ed2fd?w=500&auto=format&fit=crop&q=80',
        is_veg: true,
        is_available: true,
        preparation_time_minutes: 4,
        discount_percent: 0,
        is_featured: false,
        spiciness_level: 'mild',
        display_order: 2
    }
];
export const INITIAL_ORDERS = [
    {
        id: '00000000-0000-0000-0000-000000001001',
        order_number: 'ORD-1001',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_id: 't0011111-0000-0000-0000-000000000002',
        customer_name: 'Rahul Sharma',
        customer_phone: '+91 98201 11223',
        special_instructions: 'Please make it less spicy, extra lemon on the side.',
        subtotal: 674,
        tax_amount: 33.70,
        service_charge: 0,
        total_amount: 707.70,
        status: 'preparing',
        estimated_prep_time_minutes: 25,
        estimated_ready_at: new Date(Date.now() + 12 * 60 * 1000).toISOString(),
        placed_at: new Date(Date.now() - 13 * 60 * 1000).toISOString(),
        accepted_at: new Date(Date.now() - 10 * 60 * 1000).toISOString(),
        preparing_at: new Date(Date.now() - 8 * 60 * 1000).toISOString(),
        items: [
            {
                id: 'oi000001-0000-0000-0000-000000000001',
                order_id: '00000000-0000-0000-0000-000000001001',
                menu_item_id: 'm0011111-0000-0000-0000-000000000004',
                item_name: 'Hyderabadi Chicken Dum Biryani',
                item_price: 324,
                quantity: 1,
                subtotal: 324,
                is_veg: false,
                special_instructions: 'Less spicy'
            },
            {
                id: 'oi000001-0000-0000-0000-000000000002',
                order_id: '00000000-0000-0000-0000-000000001001',
                menu_item_id: 'm0011111-0000-0000-0000-000000000001',
                item_name: 'Paneer Tikka Angara',
                item_price: 290,
                quantity: 1,
                subtotal: 290,
                is_veg: true
            },
            {
                id: 'oi000001-0000-0000-0000-000000000003',
                order_id: '00000000-0000-0000-0000-000000001001',
                menu_item_id: 'm0011111-0000-0000-0000-000000000011',
                item_name: 'Butter Naan',
                item_price: 60,
                quantity: 1,
                subtotal: 60,
                is_veg: true
            }
        ]
    },
    {
        id: '00000000-0000-0000-0000-000000001002',
        order_number: 'ORD-1002',
        restaurant_id: '11111111-1111-1111-1111-111111111111',
        table_id: 't0011111-0000-0000-0000-000000000001',
        customer_name: 'Pooja Mehta',
        customer_phone: '+91 97654 32100',
        special_instructions: 'Need quick service if possible.',
        subtotal: 410,
        tax_amount: 20.50,
        service_charge: 0,
        total_amount: 430.50,
        status: 'placed',
        estimated_prep_time_minutes: 20,
        estimated_ready_at: new Date(Date.now() + 18 * 60 * 1000).toISOString(),
        placed_at: new Date(Date.now() - 2 * 60 * 1000).toISOString(),
        items: [
            {
                id: 'oi000002-0000-0000-0000-000000000001',
                order_id: '00000000-0000-0000-0000-000000001002',
                menu_item_id: 'm0011111-0000-0000-0000-000000000007',
                item_name: 'Paneer Butter Masala',
                item_price: 320,
                quantity: 1,
                subtotal: 320,
                is_veg: true
            },
            {
                id: 'oi000002-0000-0000-0000-000000000002',
                order_id: '00000000-0000-0000-0000-000000001002',
                menu_item_id: 'm0011111-0000-0000-0000-000000000015',
                item_name: 'Fresh Mint Lime Soda',
                item_price: 90,
                quantity: 1,
                subtotal: 90,
                is_veg: true
            }
        ]
    }
];
//# sourceMappingURL=initialData.js.map