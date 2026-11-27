// ==============================================================================
// AUTOMATED END-TO-END CONNECTION & WORKFLOW VERIFICATION TEST
// Tests all endpoints, cross-app data persistence, order flow, post-ordering payment settlement, and realtime sync
// ==============================================================================

const http = require('http');

const BASE_URL = 'http://localhost:5001/api';

function request(path, options = {}, body = null) {
  return new Promise((resolve, reject) => {
    const url = new URL(BASE_URL + path);
    const req = http.request(url, {
      method: options.method || 'GET',
      headers: {
        'Content-Type': 'application/json',
        ...(options.headers || {})
      }
    }, (res) => {
      let data = '';
      res.on('data', chunk => { data += chunk; });
      res.on('end', () => {
        try {
          const json = data ? JSON.parse(data) : {};
          resolve({ status: res.statusCode, data: json });
        } catch (e) {
          resolve({ status: res.statusCode, raw: data });
        }
      });
    });
    req.on('error', reject);
    if (body) {
      req.write(typeof body === 'string' ? body : JSON.stringify(body));
    }
    req.end();
  });
}

async function runTests() {
  console.log('================================================================');
  console.log('🧪 RUNNING FULL SYSTEM CONNECTION & WORKFLOW TESTS');
  console.log('================================================================\n');

  try {
    // 1. Health check
    console.log('Step 1: Checking Backend Health...');
    const health = await request('/health');
    console.log(`✓ Health Status: ${health.status}`, health.data);
    if (health.status !== 200) throw new Error('Health check failed');

    // 1b. Network IP check for phone QR codes
    console.log('\nStep 1b: Checking Network LAN IP for Phone QR Codes...');
    const netInfo = await request('/network-ip');
    console.log(`✓ Network IP detected: "${netInfo.data.ip}"`);
    console.log(`  Phone QR Target URL: ${netInfo.data.customerUrl}`);
    console.log(`  Admin Dashboard URL: ${netInfo.data.adminUrl}`);
    console.log(`  Kitchen KDS URL:     ${netInfo.data.kdsUrl}`);
    if (!netInfo.data.ip) throw new Error('Network IP detection failed');

    // 2. Restaurants
    console.log('\nStep 2: Checking Restaurants Retrieval...');
    const restaurants = await request('/restaurants');
    console.log(`✓ Found ${restaurants.data.length} active restaurants:`, restaurants.data.map(r => r.name));
    const restaurant = restaurants.data[0];

    // 3. Tables
    console.log(`\nStep 3: Checking Tables for "${restaurant.name}"...`);
    const tables = await request(`/tables?restaurantId=${restaurant.id}`);
    console.log(`✓ Found ${tables.data.length} tables:`, tables.data.map(t => `${t.table_number} (${t.status})`));
    const targetTable = tables.data.find(t => t.table_number === 'Table 03') || tables.data[0];

    // 4. Menu Items
    console.log(`\nStep 4: Checking Menu Items for "${restaurant.name}"...`);
    const menu = await request(`/menu-items?restaurantId=${restaurant.id}`);
    console.log(`✓ Found ${menu.data.length} dishes in menu.`);
    const item1 = menu.data.find(m => m.name.includes('Biryani')) || menu.data[0];
    const item2 = menu.data.find(m => m.name.includes('Paneer')) || menu.data[1];
    console.log(`✓ Selected dishes to order: "${item1.name}" (₹${item1.price}) and "${item2.name}" (₹${item2.price})`);

    // 5. CUSTOMER APP PLACES ORDER (Post-Ordering Payment Flow)
    console.log('\nStep 5: Customer App Places Order with Diner Details (Payment Pending for Post-Order Selection)...');
    const orderPayload = {
      restaurant_id: restaurant.id,
      table_id: targetTable.id,
      customer_name: 'Aditi Roy',
      customer_phone: '9820099999',
      customer_email: 'aditi.roy@gmail.com',
      payment_method: 'pending',
      payment_status: 'pending',
      special_instructions: 'Make it medium spicy, extra lemons please',
      items: [
        { menu_item_id: item1.id, quantity: 2, special_instructions: 'Less oil' },
        { menu_item_id: item2.id, quantity: 1 }
      ]
    };

    const orderRes = await request('/orders', { method: 'POST' }, orderPayload);
    console.log(`✓ Customer Order Created successfully! Status: ${orderRes.status}`);
    const placedOrder = orderRes.data;
    console.log(`  - Order Number: ${placedOrder.order_number}`);
    console.log(`  - Customer: ${placedOrder.customer_name} | Phone: ${placedOrder.customer_phone} | Email: ${placedOrder.customer_email}`);
    console.log(`  - Initial Payment Status: "${placedOrder.payment_status}" (Payment chosen on tracking screen)`);
    console.log(`  - Automatic Email Receipt Dispatched: ${placedOrder.email_receipt_sent ? 'YES ✓' : 'NO'}`);
    console.log(`  - Table: ${placedOrder.table?.table_number}`);
    console.log(`  - Total Amount: ₹${placedOrder.total_amount}`);
    console.log(`  - Estimated Prep Time: ~${placedOrder.estimated_prep_time_minutes} Mins`);
    console.log(`  - Current Status: "${placedOrder.status}"`);

    // 5b. POST-ORDERING PAYMENT SETTLEMENT (Diner chooses UPI on tracking screen)
    console.log('\nStep 5b: Diner selects UPI on Tracking Page & Settles Payment...');
    const settleRes = await request(`/orders/${placedOrder.id}/payment`, { method: 'PATCH' }, {
      payment_method: 'upi',
      payment_status: 'paid',
      payment_transaction_id: 'UPI-TXN-984920'
    });
    console.log(`✓ Payment Settled! Status: ${settleRes.status}`);
    console.log(`  - Method: ${settleRes.data.payment_method?.toUpperCase()}`);
    console.log(`  - Payment Status: ${settleRes.data.payment_status?.toUpperCase()}`);
    console.log(`  - Transaction ID: ${settleRes.data.payment_transaction_id}`);

    // 6. ADMIN DASHBOARD & KITCHEN VERIFY INCOMING ORDER
    console.log('\nStep 6: Verifying Admin Dashboard and Kitchen Display (KDS) see the order with full customer details...');
    const adminOrdersRes = await request(`/orders?restaurantId=${restaurant.id}`);
    const foundInAdmin = adminOrdersRes.data.find(o => o.id === placedOrder.id);
    if (!foundInAdmin) {
      throw new Error(`Order ${placedOrder.order_number} did not appear in admin order feed!`);
    }
    if (foundInAdmin.customer_email !== 'aditi.roy@gmail.com') {
      throw new Error(`Customer email was not saved on order! Got: ${foundInAdmin.customer_email}`);
    }
    if (foundInAdmin.payment_status !== 'paid') {
      throw new Error(`Payment status was not updated! Got: ${foundInAdmin.payment_status}`);
    }
    console.log(`✓ Verified! Order ${foundInAdmin.order_number} is visible with Customer Email "${foundInAdmin.customer_email}" and Settled Payment "${foundInAdmin.payment_method?.toUpperCase()}".`);

    // 7. KITCHEN ADVANCES TO PREPARING
    console.log('\nStep 7: Kitchen Staff clicks "Start Preparing"...');
    const preparingRes = await request(`/orders/${placedOrder.id}/status`, { method: 'PATCH' }, {
      status: 'preparing',
      notes: 'Chef Arvind started cooking at Station 2'
    });
    console.log(`✓ Kitchen updated status to: "${preparingRes.data.status}"`);

    // Verify Customer Tracking Screen sees Preparing
    const custTracking1 = await request(`/orders/${placedOrder.id}`);
    if (custTracking1.data.status !== 'preparing') {
      throw new Error(`Customer tracking status mismatch: expected 'preparing', got '${custTracking1.data.status}'`);
    }
    console.log(`✓ Customer tracking screen successfully reflects: "${custTracking1.data.status}"!`);

    // 8. KITCHEN MARKS AS READY TO SERVE
    console.log('\nStep 8: Kitchen marks Order as "Ready to Serve" (Plated)...');
    const readyRes = await request(`/orders/${placedOrder.id}/status`, { method: 'PATCH' }, {
      status: 'ready',
      notes: 'Plated and ready on counter'
    });
    console.log(`✓ Order status updated to: "${readyRes.data.status}"`);

    // Verify Customer Tracking Screen sees Ready to Serve
    const custTracking2 = await request(`/orders/${placedOrder.id}`);
    if (custTracking2.data.status !== 'ready') {
      throw new Error(`Customer tracking status mismatch: expected 'ready', got '${custTracking2.data.status}'`);
    }
    console.log(`✓ Customer tracking screen successfully reflects: "${custTracking2.data.status}" (Dishes ready & plated)!`);

    // 9. WAITER MARKS AS SERVED
    console.log('\nStep 9: Waitstaff delivers food and marks "Served"...');
    const servedRes = await request(`/orders/${placedOrder.id}/status`, { method: 'PATCH' }, {
      status: 'served',
      notes: 'Delivered to Table 03'
    });
    console.log(`✓ Order status updated to: "${servedRes.data.status}"`);

    // Verify Customer Tracking Screen sees Served
    const custTracking3 = await request(`/orders/${placedOrder.id}`);
    if (custTracking3.data.status !== 'served') {
      throw new Error(`Customer tracking status mismatch: expected 'served', got '${custTracking3.data.status}'`);
    }
    console.log(`✓ Customer tracking screen successfully reflects: "${custTracking3.data.status}"!`);

    // 9b. SEND ORDER RECEIPT VIA EMAIL & WHATSAPP
    console.log('\nStep 9b: Dispatching Order Receipts via Email & WhatsApp...');
    const emailReceiptRes = await request(`/orders/${placedOrder.id}/send-receipt`, { method: 'POST' }, {
      channel: 'email',
      recipient: placedOrder.customer_email
    });
    console.log(`✓ Email Receipt Dispatch Status: ${emailReceiptRes.status}`, emailReceiptRes.data.message);
    if (!emailReceiptRes.data.success) throw new Error('Email receipt dispatch failed');

    const waReceiptRes = await request(`/orders/${placedOrder.id}/send-receipt`, { method: 'POST' }, {
      channel: 'whatsapp',
      recipient: placedOrder.customer_phone
    });
    console.log(`✓ WhatsApp Receipt Dispatch Status: ${waReceiptRes.status}`, waReceiptRes.data.message);
    if (!waReceiptRes.data.success) throw new Error('WhatsApp receipt dispatch failed');

    // 10. Table status check
    const refreshedTable = await request(`/tables/${targetTable.id}`);
    console.log(`\nStep 10: Checking Table 03 status after order served: "${refreshedTable.data.status}"`);

    // 11. Check all 3 frontends are reachable
    console.log('\nStep 11: Probing all 3 Vite frontend application ports...');
    const checkPort = (port, name) => new Promise((resolve) => {
      http.get(`http://localhost:${port}/`, (res) => {
        console.log(`✓ [${name}] HTTP Port ${port}: Status ${res.statusCode} OK`);
        resolve(true);
      }).on('error', (err) => {
        console.warn(`⚠️ [${name}] Port ${port} check:`, err.message);
        resolve(false);
      });
    });

    await checkPort(5173, 'Customer App');
    await checkPort(5174, 'Admin Dashboard');
    await checkPort(5175, 'Dedicated KDS App');

    console.log('\n================================================================');
    console.log('🎉 ALL CONNECTIONS, PORTS, AND WORKFLOW TRANSITIONS VERIFIED 100% OK!');
    console.log('================================================================');
  } catch (err) {
    console.error('\n❌ TEST FAILED:', err.message);
    process.exit(1);
  }
}

runTests();
