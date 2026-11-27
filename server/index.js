// ==============================================================================
// DINEQR - SHARED BACKEND SERVER (Node.js)
// Connects Customer App and Admin Dashboard to ONE Shared Database & Realtime Bus
// ==============================================================================

const http = require('http');
const url = require('url');
const fs = require('fs');
const path = require('path');
const os = require('os');

const PORT = process.env.PORT || 5001;
const DATA_FILE = path.join(__dirname, 'data.json');

// Discover LAN IP addresses for mobile phone QR scanning
function getLocalIpAddresses() {
  const nets = os.networkInterfaces();
  const results = [];
  for (const name of Object.keys(nets)) {
    for (const net of nets[name]) {
      // Skip over non-IPv4 and internal (i.e. 127.0.0.1) addresses
      if (net.family === 'IPv4' && !net.internal) {
        results.push({ name, address: net.address });
      }
    }
  }
  return results;
}

function getPrimaryLanIp() {
  const ips = getLocalIpAddresses();
  // 1. Prefer Wi-Fi or Ethernet interfaces that are not virtual / hotspot / hyper-v
  const wifiOrEth = ips.find(i => 
    /wi-?fi|ethernet|wlan/i.test(i.name) && 
    !i.address.startsWith('192.168.137.') && 
    !i.address.startsWith('169.254.')
  );
  if (wifiOrEth) return wifiOrEth.address;
  // 2. Next, any address not 192.168.137.x or 169.254.x
  const nonHotspot = ips.find(i => !i.address.startsWith('192.168.137.') && !i.address.startsWith('169.254.'));
  if (nonHotspot) return nonHotspot.address;
  // 3. Fallback to first non-internal address
  if (ips.length > 0) return ips[0].address;
  return 'localhost';
}

// Initial seed data
const initialData = {
  restaurants: [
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
  ],
  tables: [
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
  ],
  categories: [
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
  ],
  menu_items: [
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
  ],
  orders: [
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
  ],
  settings: [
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
  ],
  order_seq: 1003
};

// Load or initialize DB
let db = initialData;
try {
  if (fs.existsSync(DATA_FILE)) {
    db = JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
  } else {
    fs.writeFileSync(DATA_FILE, JSON.stringify(initialData, null, 2), 'utf8');
  }
} catch (e) {
  console.error('Error reading data file, using defaults', e);
}

function saveDb() {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf8');
  } catch (e) {
    console.error('Error writing data file', e);
  }
}

// SSE Clients for Realtime broadcast
const sseClients = new Set();

function broadcastEvent(type, payload) {
  const eventString = `data: ${JSON.stringify({ type, payload, timestamp: Date.now() })}\n\n`;
  for (const client of sseClients) {
    try {
      client.write(eventString);
    } catch (e) {
      sseClients.delete(client);
    }
  }
}

// Helper: Parse JSON body
function getJsonBody(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', chunk => { body += chunk.toString(); });
    req.on('end', () => {
      if (!body) return resolve({});
      try {
        resolve(JSON.parse(body));
      } catch (err) {
        reject(new Error('Invalid JSON'));
      }
    });
  });
}

// Helper: Send JSON response
function sendJson(res, statusCode, data) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json',
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization'
  });
  res.end(JSON.stringify(data));
}

// HTTP Server
const server = http.createServer(async (req, res) => {
  // CORS Preflight
  if (req.method === 'OPTIONS') {
    res.writeHead(204, {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, Authorization',
      'Access-Control-Max-Age': '86400'
    });
    return res.end();
  }

  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // 1. SSE Realtime Stream
  if (pathname === '/api/realtime') {
    res.writeHead(200, {
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      'Connection': 'keep-alive',
      'Access-Control-Allow-Origin': '*'
    });
    res.write(': connected\n\n');
    sseClients.add(res);

    req.on('close', () => {
      sseClients.delete(res);
    });
    return;
  }

  // 2. Health check
  if (pathname === '/api/health') {
    return sendJson(res, 200, { status: 'ok', uptime: process.uptime(), sseConnections: sseClients.size });
  }

  // 2b. Network IP endpoint for QR codes and Mobile Phone scanning
  if (pathname === '/api/network-ip' && method === 'GET') {
    const lanIp = getPrimaryLanIp();
    const allInterfaces = getLocalIpAddresses();
    return sendJson(res, 200, {
      ip: lanIp,
      allIps: allInterfaces.map(i => i.address),
      customerPort: 5173,
      adminPort: 5174,
      kdsPort: 5175,
      customerUrl: `http://${lanIp}:5173`,
      adminUrl: `http://${lanIp}:5174`,
      kdsUrl: `http://${lanIp}:5175`
    });
  }

  // 3. Restaurants
  if (pathname === '/api/restaurants' && method === 'GET') {
    return sendJson(res, 200, db.restaurants);
  }

  if (pathname.startsWith('/api/restaurants/') && method === 'GET') {
    const idOrSlug = pathname.replace('/api/restaurants/', '');
    const found = db.restaurants.find(r => r.id === idOrSlug || r.slug === idOrSlug);
    if (!found) return sendJson(res, 404, { error: 'Restaurant not found' });
    return sendJson(res, 200, found);
  }

  if (pathname.startsWith('/api/restaurants/') && method === 'PUT') {
    const id = pathname.replace('/api/restaurants/', '');
    const updates = await getJsonBody(req);
    const idx = db.restaurants.findIndex(r => r.id === id);
    if (idx < 0) return sendJson(res, 404, { error: 'Restaurant not found' });
    db.restaurants[idx] = { ...db.restaurants[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    broadcastEvent('RESTAURANT_UPDATED', db.restaurants[idx]);
    return sendJson(res, 200, db.restaurants[idx]);
  }

  // 4. Tables
  if (pathname === '/api/tables' && method === 'GET') {
    const restaurantId = parsedUrl.query.restaurantId;
    const list = restaurantId ? db.tables.filter(t => t.restaurant_id === restaurantId) : db.tables;
    return sendJson(res, 200, list);
  }

  if (pathname.startsWith('/api/tables/token/') && method === 'GET') {
    const token = pathname.replace('/api/tables/token/', '');
    const found = db.tables.find(t => t.qr_code_token === token);
    if (!found) return sendJson(res, 404, { error: 'Table not found' });
    return sendJson(res, 200, found);
  }

  if (pathname.startsWith('/api/tables/') && method === 'GET') {
    const id = pathname.replace('/api/tables/', '');
    const found = db.tables.find(t => t.id === id);
    if (!found) return sendJson(res, 404, { error: 'Table not found' });
    return sendJson(res, 200, found);
  }

  if (pathname === '/api/tables' && method === 'POST') {
    const payload = await getJsonBody(req);
    const newTable = {
      ...payload,
      id: `t-${Date.now()}`,
      qr_code_token: `tb-${Math.random().toString(36).substring(2, 8)}`,
      status: 'available',
      is_active: true,
      created_at: new Date().toISOString()
    };
    db.tables.push(newTable);
    saveDb();
    broadcastEvent('TABLE_UPDATED', newTable);
    return sendJson(res, 201, newTable);
  }

  if (pathname.startsWith('/api/tables/') && method === 'PUT') {
    const id = pathname.replace('/api/tables/', '');
    const updates = await getJsonBody(req);
    const idx = db.tables.findIndex(t => t.id === id);
    if (idx < 0) return sendJson(res, 404, { error: 'Table not found' });
    db.tables[idx] = { ...db.tables[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    broadcastEvent('TABLE_UPDATED', db.tables[idx]);
    return sendJson(res, 200, db.tables[idx]);
  }

  if (pathname.startsWith('/api/tables/') && method === 'DELETE') {
    const id = pathname.replace('/api/tables/', '');
    db.tables = db.tables.filter(t => t.id !== id);
    saveDb();
    broadcastEvent('TABLE_DELETED', { id });
    return sendJson(res, 200, { success: true });
  }

  // 5. Categories
  if (pathname === '/api/categories' && method === 'GET') {
    const restaurantId = parsedUrl.query.restaurantId;
    const list = restaurantId ? db.categories.filter(c => c.restaurant_id === restaurantId) : db.categories;
    return sendJson(res, 200, list.sort((a, b) => a.display_order - b.display_order));
  }

  if (pathname === '/api/categories' && method === 'POST') {
    const payload = await getJsonBody(req);
    const newCat = {
      ...payload,
      id: `c-${Date.now()}`,
      created_at: new Date().toISOString()
    };
    db.categories.push(newCat);
    saveDb();
    broadcastEvent('CATEGORY_UPDATED', newCat);
    return sendJson(res, 201, newCat);
  }

  // 6. Menu Items
  if (pathname === '/api/menu-items' && method === 'GET') {
    const restaurantId = parsedUrl.query.restaurantId;
    const list = restaurantId ? db.menu_items.filter(m => m.restaurant_id === restaurantId) : db.menu_items;
    return sendJson(res, 200, list.sort((a, b) => (a.display_order || 0) - (b.display_order || 0)));
  }

  if (pathname === '/api/menu-items' && method === 'POST') {
    const payload = await getJsonBody(req);
    const newItem = {
      ...payload,
      id: `m-${Date.now()}`,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    db.menu_items.push(newItem);
    saveDb();
    broadcastEvent('MENU_UPDATED', newItem);
    return sendJson(res, 201, newItem);
  }

  if (pathname.startsWith('/api/menu-items/') && method === 'PUT') {
    const id = pathname.replace('/api/menu-items/', '');
    const updates = await getJsonBody(req);
    const idx = db.menu_items.findIndex(m => m.id === id);
    if (idx < 0) return sendJson(res, 404, { error: 'Menu item not found' });
    db.menu_items[idx] = { ...db.menu_items[idx], ...updates, updated_at: new Date().toISOString() };
    saveDb();
    broadcastEvent('MENU_UPDATED', db.menu_items[idx]);
    return sendJson(res, 200, db.menu_items[idx]);
  }

  if (pathname.startsWith('/api/menu-items/') && method === 'DELETE') {
    const id = pathname.replace('/api/menu-items/', '');
    db.menu_items = db.menu_items.filter(m => m.id !== id);
    saveDb();
    broadcastEvent('MENU_DELETED', { id });
    return sendJson(res, 200, { success: true });
  }

  // 7. Orders
  if (pathname === '/api/orders' && method === 'GET') {
    const restaurantId = parsedUrl.query.restaurantId;
    let list = restaurantId ? db.orders.filter(o => o.restaurant_id === restaurantId) : db.orders;
    list = list.map(o => ({
      ...o,
      table: db.tables.find(t => t.id === o.table_id),
      restaurant: db.restaurants.find(r => r.id === o.restaurant_id)
    }));
    return sendJson(res, 200, list.sort((a, b) => new Date(b.placed_at).getTime() - new Date(a.placed_at).getTime()));
  }

  if (pathname.startsWith('/api/orders/') && !pathname.includes('/status') && method === 'GET') {
    const orderId = pathname.replace('/api/orders/', '');
    const order = db.orders.find(o => o.id === orderId);
    if (!order) return sendJson(res, 404, { error: 'Order not found' });
    return sendJson(res, 200, {
      ...order,
      table: db.tables.find(t => t.id === order.table_id),
      restaurant: db.restaurants.find(r => r.id === order.restaurant_id)
    });
  }

  // ATOMIC ORDER PLACEMENT
  if (pathname === '/api/orders' && method === 'POST') {
    const payload = await getJsonBody(req);
    const restaurant = db.restaurants.find(r => r.id === payload.restaurant_id && r.is_active);
    if (!restaurant) {
      return sendJson(res, 400, { error: 'Restaurant not found or currently closed.' });
    }

    const table = db.tables.find(t => t.id === payload.table_id && t.restaurant_id === payload.restaurant_id && t.is_active);
    if (!table) {
      return sendJson(res, 400, { error: 'Invalid table identifier.' });
    }

    if (!payload.items || payload.items.length === 0) {
      return sendJson(res, 400, { error: 'Cart is empty.' });
    }

    const orderId = `ord-${Date.now()}`;
    const orderItems = [];
    const itemPrepTimes = [];
    let subtotal = 0;

    for (const itemPayload of payload.items) {
      const dbItem = db.menu_items.find(m => m.id === itemPayload.menu_item_id && m.restaurant_id === payload.restaurant_id);
      if (!dbItem) return sendJson(res, 400, { error: 'Item not found in menu.' });
      if (!dbItem.is_available) return sendJson(res, 400, { error: `Item ${dbItem.name} is currently sold out.` });

      const qty = Math.max(1, itemPayload.quantity || 1);
      const discount = dbItem.discount_percent || 0;
      const unitPrice = discount > 0 ? dbItem.price * (1 - discount / 100) : dbItem.price;
      const itemSubtotal = Math.round((unitPrice * qty + Number.EPSILON) * 100) / 100;

      subtotal += itemSubtotal;
      for (let i = 0; i < qty; i++) {
        itemPrepTimes.push(dbItem.preparation_time_minutes || 15);
      }

      orderItems.push({
        id: `oi-${Date.now()}-${Math.random().toString(36).substring(2, 6)}`,
        order_id: orderId,
        menu_item_id: dbItem.id,
        item_name: dbItem.name,
        item_price: dbItem.price,
        quantity: qty,
        subtotal: itemSubtotal,
        is_veg: dbItem.is_veg,
        special_instructions: itemPayload.special_instructions
      });
    }

    subtotal = Math.round((subtotal + Number.EPSILON) * 100) / 100;
    const taxRate = restaurant.tax_rate ?? 5.0;
    const serviceChargeRate = restaurant.service_charge_rate ?? 0.0;
    const taxAmount = Math.round((subtotal * (taxRate / 100) + Number.EPSILON) * 100) / 100;
    const serviceCharge = Math.round((subtotal * (serviceChargeRate / 100) + Number.EPSILON) * 100) / 100;
    const totalAmount = Math.round((subtotal + taxAmount + serviceCharge + Number.EPSILON) * 100) / 100;

    // Kitchen backlog
    const activeBacklog = db.orders.filter(
      o => o.restaurant_id === payload.restaurant_id && ['placed', 'accepted', 'preparing'].includes(o.status)
    ).length;

    const maxItemTime = itemPrepTimes.length > 0 ? Math.max(...itemPrepTimes) : 15;
    const totalTime = itemPrepTimes.reduce((a, b) => a + b, 0);
    const slots = 4;
    const basePrepTime = Math.max(maxItemTime, Math.ceil(totalTime / slots));
    const estimatedMinutes = Math.max(10, Math.min(90, basePrepTime + (activeBacklog * 3) + 5));

    const orderNumber = `ORD-${db.order_seq || 1003}`;
    db.order_seq = (db.order_seq || 1003) + 1;

    const paymentMethod = payload.payment_method || 'pending';
    const paymentStatus = payload.payment_status || 'pending';
    const paymentTxnId = payload.payment_transaction_id || null;

    const newOrder = {
      id: orderId,
      order_number: orderNumber,
      restaurant_id: payload.restaurant_id,
      table_id: payload.table_id,
      customer_name: payload.customer_name || 'Guest',
      customer_phone: payload.customer_phone,
      customer_email: payload.customer_email,
      payment_method: paymentMethod,
      payment_status: paymentStatus,
      payment_transaction_id: paymentTxnId,
      email_receipt_sent: !!payload.customer_email,
      email_receipt_sent_at: payload.customer_email ? new Date().toISOString() : null,
      special_instructions: payload.special_instructions,
      subtotal,
      tax_amount: taxAmount,
      service_charge: serviceCharge,
      total_amount: totalAmount,
      status: 'placed',
      estimated_prep_time_minutes: estimatedMinutes,
      estimated_ready_at: new Date(Date.now() + estimatedMinutes * 60 * 1000).toISOString(),
      placed_at: new Date().toISOString(),
      items: orderItems,
      table,
      restaurant
    };

    if (payload.customer_email) {
      console.log(`[AUTOMATIC EMAIL RECEIPT] Digital order receipt for #${orderNumber} automatically sent to ${payload.customer_email}`);
    }

    db.orders.unshift(newOrder);

    // Mark table occupied
    const tIdx = db.tables.findIndex(t => t.id === payload.table_id);
    if (tIdx >= 0) {
      db.tables[tIdx].status = 'occupied';
    }

    saveDb();

    // Broadcast Realtime SSE immediately!
    broadcastEvent('ORDER_PLACED', newOrder);

    return sendJson(res, 201, newOrder);
  }

  // SEND ORDER RECEIPT (WhatsApp / Email)
  if (pathname.includes('/api/orders/') && pathname.endsWith('/send-receipt') && method === 'POST') {
    const parts = pathname.split('/');
    const orderId = parts[3];
    const { channel, recipient } = await getJsonBody(req);

    const order = db.orders.find(o => o.id === orderId);
    if (!order) return sendJson(res, 404, { error: 'Order not found' });

    const target = recipient || (channel === 'email' ? order.customer_email : order.customer_phone);
    console.log(`[RECEIPT DISPATCH] Sending ${channel ? channel.toUpperCase() : 'RECEIPT'} for #${order.order_number} to ${target || 'Customer'}`);

    return sendJson(res, 200, {
      success: true,
      channel: channel || 'email',
      recipient: target,
      message: `Order receipt successfully sent via ${channel === 'whatsapp' ? 'WhatsApp' : 'Email'} to ${target || 'your contact'}`
    });
  }

  // UPDATE ORDER PAYMENT (Choose payment method after ordering)
  if (pathname.includes('/api/orders/') && pathname.endsWith('/payment') && method === 'PATCH') {
    const parts = pathname.split('/');
    const orderId = parts[3];
    const { payment_method, payment_status, payment_transaction_id } = await getJsonBody(req);

    const idx = db.orders.findIndex(o => o.id === orderId);
    if (idx < 0) return sendJson(res, 404, { error: 'Order not found' });

    const txnId = payment_transaction_id || `${(payment_method || 'UPI').toUpperCase()}-TXN-${Date.now().toString(36).toUpperCase()}`;
    db.orders[idx].payment_method = payment_method;
    db.orders[idx].payment_status = payment_status || 'paid';
    db.orders[idx].payment_transaction_id = txnId;
    db.orders[idx].updated_at = new Date().toISOString();

    saveDb();

    console.log(`[PAYMENT SETTLED] Order #${db.orders[idx].order_number} marked as ${db.orders[idx].payment_status.toUpperCase()} via ${(payment_method || '').toUpperCase()} (Txn: ${txnId})`);

    // Broadcast SSE so customer and staff see paid state immediately!
    broadcastEvent('ORDER_STATUS_CHANGED', db.orders[idx]);

    return sendJson(res, 200, db.orders[idx]);
  }

  // ORDER STATUS UPDATE
  if (pathname.includes('/api/orders/') && pathname.endsWith('/status') && method === 'PATCH') {
    const parts = pathname.split('/');
    const orderId = parts[3];
    const { status, rejectionReason, adjustedPrepMinutes, notes } = await getJsonBody(req);

    const idx = db.orders.findIndex(o => o.id === orderId);
    if (idx < 0) return sendJson(res, 404, { error: 'Order not found' });

    const now = new Date().toISOString();
    const current = db.orders[idx];
    const updates = {
      status,
      updated_at: now
    };

    if (status === 'accepted' && !current.accepted_at) updates.accepted_at = now;
    if (status === 'preparing' && !current.preparing_at) updates.preparing_at = now;
    if (status === 'ready' && !current.ready_at) updates.ready_at = now;
    if (status === 'served' && !current.served_at) updates.served_at = now;
    if (['rejected', 'cancelled'].includes(status) && !current.cancelled_at) {
      updates.cancelled_at = now;
      if (rejectionReason) updates.rejection_reason = rejectionReason;
    }

    if (adjustedPrepMinutes) {
      updates.estimated_prep_time_minutes = adjustedPrepMinutes;
      updates.estimated_ready_at = new Date(Date.now() + adjustedPrepMinutes * 60 * 1000).toISOString();
    }

    db.orders[idx] = {
      ...current,
      ...updates,
      table: db.tables.find(t => t.id === current.table_id),
      restaurant: db.restaurants.find(r => r.id === current.restaurant_id)
    };

    // Free table if served/cancelled and no other active orders on table
    if (['served', 'rejected', 'cancelled'].includes(status)) {
      const activeOnTable = db.orders.filter(
        o => o.table_id === current.table_id && ['placed', 'accepted', 'preparing', 'ready'].includes(o.status) && o.id !== orderId
      );
      if (activeOnTable.length === 0) {
        const tIdx = db.tables.findIndex(t => t.id === current.table_id);
        if (tIdx >= 0) db.tables[tIdx].status = 'available';
      }
    }

    saveDb();

    // Broadcast Realtime SSE immediately!
    broadcastEvent('ORDER_STATUS_CHANGED', db.orders[idx]);

    return sendJson(res, 200, db.orders[idx]);
  }

  // 8. Call Waiter Endpoint
  if (pathname === '/api/waiter-call' && method === 'POST') {
    const payload = await getJsonBody(req);
    broadcastEvent('WAITER_CALLED', {
      restaurant_id: payload.restaurant_id,
      table_number: payload.table_number,
      reason: payload.reason || 'Assistance requested',
      timestamp: new Date().toISOString()
    });
    return sendJson(res, 200, { success: true });
  }

  // 9. Settings
  if (pathname.startsWith('/api/settings') && method === 'GET') {
    const restaurantId = parsedUrl.query.restaurantId;
    const found = db.settings.find(s => s.restaurant_id === restaurantId);
    return sendJson(res, 200, found || db.settings[0]);
  }

  if (pathname.startsWith('/api/settings/') && method === 'PUT') {
    const restaurantId = pathname.replace('/api/settings/', '');
    const updates = await getJsonBody(req);
    const idx = db.settings.findIndex(s => s.restaurant_id === restaurantId);
    if (idx >= 0) {
      db.settings[idx] = { ...db.settings[idx], ...updates, updated_at: new Date().toISOString() };
    } else {
      db.settings.push({ restaurant_id: restaurantId, ...updates });
    }
    saveDb();
    broadcastEvent('SETTINGS_UPDATED', db.settings[idx]);
    return sendJson(res, 200, db.settings[idx]);
  }

  // 404 Fallback
  return sendJson(res, 404, { error: 'Not found' });
});

// Periodic heartbeat for SSE
setInterval(() => {
  for (const client of sseClients) {
    try {
      client.write(': heartbeat\n\n');
    } catch (e) {
      sseClients.delete(client);
    }
  }
}, 20000);

server.listen(PORT, '0.0.0.0', () => {
  const lanIp = getPrimaryLanIp();
  console.log(`================================================================`);
  console.log(`🍽️  DINEQR SHARED BACKEND SERVER RUNNING ON PORT ${PORT}`);
  console.log(`   Local API:       http://localhost:${PORT}/api`);
  console.log(`   Network LAN API: http://${lanIp}:${PORT}/api`);
  console.log(`   Customer App:    http://${lanIp}:5173  (Scan with Phone)`);
  console.log(`   Admin App:       http://${lanIp}:5174`);
  console.log(`   KDS App:         http://${lanIp}:5175  (Kitchen Display)`);
  console.log(`================================================================`);
});

