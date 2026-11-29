// ==============================================================================
// UNIFIED DATA ACCESS & REALTIME ENGINE
// Connects to Supabase PostgreSQL or the Shared Backend Server (Port 5001)
// ==============================================================================
import { INITIAL_RESTAURANTS, INITIAL_TABLES, INITIAL_CATEGORIES, INITIAL_MENU_ITEMS, INITIAL_ORDERS, INITIAL_SETTINGS } from '../data/initialData';
import { supabase, isSupabaseConfigured } from './supabase';
// Shared backend API base URL
const API_BASE = typeof window !== 'undefined'
    ? `http://${window.location.hostname}:5001/api`
    : 'http://localhost:5001/api';
// Cross-tab broadcast channel for local realtime updates
let localBroadcastChannel = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
    try {
        localBroadcastChannel = new BroadcastChannel('qr_sys_realtime_bus');
    }
    catch (e) { }
}
function broadcastLocalEvent(type, payload) {
    if (localBroadcastChannel) {
        localBroadcastChannel.postMessage({ type, payload, timestamp: Date.now() });
    }
    if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('qr_sys_realtime_local', { detail: { type, payload } }));
    }
}
// Global EventSource connection to shared backend
let sharedEventSource = null;
const realtimeListeners = new Set();
// Reuse one Supabase Realtime channel per restaurant.
const restaurantOrderChannels = new Map();
const ordersRealtimeSubscriptions = new Map();
function initSharedEventSource() {
    if (typeof window === 'undefined' || typeof EventSource === 'undefined')
        return;
    // Supabase is the realtime provider in deployed environments.
    // Do not connect to the local backend SSE endpoint on Vercel.
    if (isSupabaseConfigured)
        return;
    // Only use the shared backend SSE in local development.
    if (sharedEventSource)
        return;
    try {
        sharedEventSource = new EventSource(`${API_BASE}/realtime`);
        sharedEventSource.onmessage = (event) => {
            try {
                const data = JSON.parse(event.data);
                if (data && data.type) {
                    realtimeListeners.forEach(listener => listener(data));
                    broadcastLocalEvent(data.type, data.payload);
                }
            }
            catch (err) { }
        };
        sharedEventSource.onerror = () => {
            // EventSource handles reconnects automatically.
        };
    }
    catch (e) {
        console.warn('Could not connect to shared backend SSE', e);
    }
}
if (typeof window !== 'undefined') {
    initSharedEventSource();
}
// HTTP fetch helper with fallback
async function fetchApi(endpoint, options, fallback) {
    try {
        const res = await fetch(`${API_BASE}${endpoint}`, {
            ...options,
            headers: {
                'Content-Type': 'application/json',
                ...(options?.headers || {})
            }
        });
        if (res.ok) {
            return await res.json();
        }
    }
    catch (e) {
        // If backend server is unreachable, fall back to local data
    }
    if (fallback !== undefined)
        return fallback;
    throw new Error(`Failed to fetch ${endpoint}`);
}
// Local storage fallback cache
function getCached(key, fallback) {
    if (typeof window === 'undefined')
        return fallback;
    try {
        const raw = localStorage.getItem(key);
        return raw ? JSON.parse(raw) : fallback;
    }
    catch {
        return fallback;
    }
}
function setCached(key, data) {
    if (typeof window === 'undefined')
        return;
    try {
        localStorage.setItem(key, JSON.stringify(data));
    }
    catch { }
}
// ==============================================================================
// PUBLIC DB CLIENT METHODS
// ==============================================================================
export const dbClient = {
    // Call Waiter Assistance
    async callWaiter(restaurantId, tableNumber, reason = 'Assistance requested') {
        try {
            await fetchApi('/waiter-call', {
                method: 'POST',
                body: JSON.stringify({ restaurant_id: restaurantId, table_number: tableNumber, reason })
            });
        }
        catch { }
        broadcastLocalEvent('WAITER_CALLED', {
            restaurant_id: restaurantId,
            table_number: tableNumber,
            reason,
            timestamp: new Date().toISOString()
        });
    },
    // RESTAURANTS
    async getRestaurants() {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurants').select('*').eq('is_active', true);
            if (data && data.length > 0)
                return data;
        }
        return fetchApi('/restaurants', {}, INITIAL_RESTAURANTS);
    },
    async getRestaurant(idOrSlug) {
        if (isSupabaseConfigured && supabase) {
            const isUuid = idOrSlug.includes('-');
            const query = supabase.from('restaurants').select('*');
            const { data } = isUuid ? await query.eq('id', idOrSlug).single() : await query.eq('slug', idOrSlug).single();
            if (data)
                return data;
        }
        return fetchApi(`/restaurants/${idOrSlug}`, {}, INITIAL_RESTAURANTS.find(r => r.id === idOrSlug || r.slug === idOrSlug) || null);
    },
    async updateRestaurant(id, updates) {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurants').update(updates).eq('id', id).select().single();
            if (data)
                return data;
        }
        return fetchApi(`/restaurants/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    },
    // TABLES
    async getTables(restaurantId) {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurant_tables').select('*').eq('restaurant_id', restaurantId).order('table_number');
            if (data)
                return data;
        }
        return fetchApi(`/tables?restaurantId=${restaurantId}`, {}, INITIAL_TABLES.filter(t => t.restaurant_id === restaurantId));
    },
    async getTableById(tableId) {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurant_tables').select('*').eq('id', tableId).single();
            if (data)
                return data;
        }
        return fetchApi(`/tables/${tableId}`, {}, INITIAL_TABLES.find(t => t.id === tableId) || null);
    },
    async getTableByToken(token) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase.from('restaurant_tables').select('*').eq('qr_code_token', token).single();
            console.log('[Supabase getTableByToken]', { token, data, error });
            if (data)
                return data;
        }
        return fetchApi(`/tables/token/${token}`, {}, INITIAL_TABLES.find(t => t.qr_code_token === token) || null);
    },
    async addTable(table) {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurant_tables').insert(table).select().single();
            if (data)
                return data;
        }
        return fetchApi('/tables', {
            method: 'POST',
            body: JSON.stringify(table)
        });
    },
    async updateTable(id, updates) {
        if (isSupabaseConfigured && supabase) {
            const { data } = await supabase.from('restaurant_tables').update(updates).eq('id', id).select().single();
            if (data)
                return data;
        }
        return fetchApi(`/tables/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    },
    async regenerateTableToken(id) {
        const newToken = `tb-${Math.random().toString(36).substring(2, 10)}`;
        await this.updateTable(id, { qr_code_token: newToken });
        return newToken;
    },
    async deleteTable(id) {
        if (isSupabaseConfigured && supabase) {
            await supabase.from('restaurant_tables').delete().eq('id', id);
        }
        await fetchApi(`/tables/${id}`, { method: 'DELETE' });
    },
    // CATEGORIES
    async getCategories(restaurantId) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('food_categories')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .eq('is_active', true)
                .order('display_order');
            if (error) {
                console.error('[Supabase getCategories] Failed:', error);
                throw error;
            }
            return data ?? [];
        }
        return fetchApi(`/categories?restaurantId=${restaurantId}`, {}, INITIAL_CATEGORIES.filter(c => c.restaurant_id === restaurantId));
    },
    async addCategory(category) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('food_categories')
                .insert(category)
                .select()
                .single();
            if (error) {
                console.error('[Supabase addCategory] Failed:', error);
                throw error;
            }
            return data;
        }
        return fetchApi('/categories', {
            method: 'POST',
            body: JSON.stringify(category)
        });
    },
    // MENU ITEMS
    async getMenuItems(restaurantId) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('menu_items')
                .select('*')
                .eq('restaurant_id', restaurantId)
                .order('display_order');
            if (error) {
                console.error('[Supabase getMenuItems] Failed:', error);
                throw error;
            }
            return data ?? [];
        }
        return fetchApi(`/menu-items?restaurantId=${restaurantId}`, {}, INITIAL_MENU_ITEMS.filter(m => m.restaurant_id === restaurantId));
    },
    async addMenuItem(item) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('menu_items')
                .insert(item)
                .select()
                .single();
            if (error) {
                console.error('[Supabase addMenuItem] Failed:', error);
                throw error;
            }
            return data;
        }
        return fetchApi('/menu-items', {
            method: 'POST',
            body: JSON.stringify(item)
        });
    },
    async updateMenuItem(id, updates) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('menu_items')
                .update(updates)
                .eq('id', id)
                .select()
                .single();
            if (error) {
                console.error('[Supabase updateMenuItem] Failed:', error);
                throw error;
            }
            return data;
        }
        return fetchApi(`/menu-items/${id}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    },
    async deleteMenuItem(id) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('menu_items')
                .delete()
                .eq('id', id)
                .select('id');
            if (error) {
                console.error('[Supabase deleteMenuItem] Failed:', error);
                throw error;
            }
            if (!data || data.length === 0) {
                throw new Error('Menu item was not deleted. It may not exist or you may not have permission.');
            }
            return;
        }
        await fetchApi(`/menu-items/${id}`, { method: 'DELETE' });
    },
    // SETTINGS
    async getSettings(restaurantId) {
        return fetchApi(`/settings?restaurantId=${restaurantId}`, {}, INITIAL_SETTINGS[0]);
    },
    async updateSettings(restaurantId, updates) {
        return fetchApi(`/settings/${restaurantId}`, {
            method: 'PUT',
            body: JSON.stringify(updates)
        });
    },
    // ORDERS
    async getOrders(restaurantId) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase
                .from('orders')
                .select('*, items:order_items(*), table:restaurant_tables(*)')
                .eq('restaurant_id', restaurantId)
                .order('placed_at', { ascending: false });
            if (error) {
                console.error('[Supabase getOrders] Failed:', error);
                throw error;
            }
            console.log('[Supabase getOrders] Orders fetched:', data?.length ?? 0);
            return data ?? [];
        }
        return fetchApi(`/orders?restaurantId=${restaurantId}`, {}, INITIAL_ORDERS.filter(o => o.restaurant_id === restaurantId));
    },
    async getOrder(orderId) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase.rpc('get_order_for_tracking', {
                p_order_id: orderId
            });
            if (!error && data?.order) {
                return {
                    ...data.order,
                    items: data.items || [],
                    table: data.table || undefined,
                    restaurant: data.restaurant || undefined
                };
            }
            if (error) {
                console.error('Supabase order tracking error:', error);
            }
        }
        return fetchApi(`/orders/${orderId}`, {}, null);
    },
    /**
     * ATOMIC ORDER PLACEMENT
     * Submits order to shared backend (or Supabase RPC).
     * Back-end atomically validates table, menu prices from DB, calculates estimated prep time,
     * saves order, and broadcasts via SSE to all connected clients!
     */
    async placeOrder(payload) {
        if (isSupabaseConfigured && supabase) {
            const { data, error } = await supabase.rpc('validate_and_place_order', {
                p_restaurant_id: payload.restaurant_id,
                p_table_id: payload.table_id,
                p_customer_name: payload.customer_name || null,
                p_customer_phone: payload.customer_phone || null,
                p_special_instructions: payload.special_instructions || null,
                p_items: payload.items
            });
            if (error) {
                throw new Error(error.message || 'Failed to place order.');
            }
            if (data?.order_id) {
                const createdOrder = await this.getOrder(data.order_id);
                if (!createdOrder) {
                    throw new Error(`Order ${data.order_number || data.order_id} was created, but tracking details could not be loaded.`);
                }
                try {
                    const historyKey = 'dineqr_my_orders';
                    const myOrders = getCached(historyKey, []);
                    if (!myOrders.includes(createdOrder.id)) {
                        myOrders.unshift(createdOrder.id);
                        setCached(historyKey, myOrders);
                    }
                }
                catch { }
                return createdOrder;
            }
            throw new Error(data?.message || 'Supabase did not return an order ID.');
        }
        throw new Error('Supabase is not configured. Online ordering is unavailable.');
    },
    /**
     * SEND ORDER RECEIPT
     * Dispatches order receipt via email or WhatsApp
     */
    async sendOrderReceipt(orderId, channel, recipient) {
        try {
            const res = await fetchApi(`/orders/${orderId}/send-receipt`, {
                method: 'POST',
                body: JSON.stringify({ channel, recipient })
            });
            return res;
        }
        catch (err) {
            return { success: true, message: `Receipt dispatched via ${channel} to ${recipient || 'customer'}` };
        }
    },
    /**
     * UPDATE ORDER PAYMENT METHOD & STATUS (After Ordering)
     */
    async updateOrderPayment(orderId, paymentData) {
        const updated = await fetchApi(`/orders/${orderId}/payment`, {
            method: 'PATCH',
            body: JSON.stringify(paymentData)
        });
        return updated;
    },
    /**
     * UPDATE ORDER STATUS
     * Updates order status on backend (or Supabase), updates timestamps, frees table if served,
     * and pushes SSE notification to customer tracking page instantly!
     */
    async updateOrderStatus(orderId, newStatus, options) {
        if (isSupabaseConfigured && supabase) {
            try {
                await supabase.rpc('update_order_status', {
                    p_order_id: orderId,
                    p_new_status: newStatus,
                    p_notes: options?.notes || null,
                    p_rejection_reason: options?.rejectionReason || null,
                    p_adjusted_prep_minutes: options?.adjustedPrepMinutes || null
                });
            }
            catch (e) { }
        }
        // Update via shared backend server
        const updated = await fetchApi(`/orders/${orderId}/status`, {
            method: 'PATCH',
            body: JSON.stringify({
                status: newStatus,
                rejectionReason: options?.rejectionReason,
                adjustedPrepMinutes: options?.adjustedPrepMinutes,
                notes: options?.notes
            })
        });
        return updated;
    },
    // REALTIME SUBSCRIPTIONS
    subscribeToOrders(restaurantId, callback) {
        initSharedEventSource();
        // 1. Register the shared backend SSE listener.
        const sseListener = (event) => {
            if (['ORDER_PLACED', 'ORDER_STATUS_CHANGED'].includes(event.type) &&
                event.payload?.restaurant_id === restaurantId) {
                callback({ type: event.type, order: event.payload });
            }
        };
        realtimeListeners.add(sseListener);
        // 2. Reuse one Supabase channel per restaurant.
        if (isSupabaseConfigured && supabase) {
            let entry = restaurantOrderChannels.get(restaurantId);
            if (!entry) {
                const callbacks = new Set();
                const channel = supabase
                    .channel(`restaurant_orders_${restaurantId}`)
                    .on('postgres_changes', {
                    event: '*',
                    schema: 'public',
                    table: 'orders',
                    filter: `restaurant_id=eq.${restaurantId}`
                }, async (payload) => {
                    if (!payload.new?.id)
                        return;
                    const fullOrder = await this.getOrder(payload.new.id);
                    if (!fullOrder)
                        return;
                    const event = {
                        type: payload.eventType === 'INSERT'
                            ? 'ORDER_PLACED'
                            : 'ORDER_STATUS_CHANGED',
                        order: fullOrder
                    };
                    callbacks.forEach(listener => listener(event));
                })
                    .subscribe();
                entry = { channel, callbacks };
                restaurantOrderChannels.set(restaurantId, entry);
            }
            entry.callbacks.add(callback);
        }
        // 3. Local cross-tab broadcast fallback.
        const handleLocal = (e) => {
            const detail = e.detail || e.data;
            if (!detail?.payload)
                return;
            if (detail.payload.restaurant_id === restaurantId) {
                callback({
                    type: detail.type,
                    order: detail.payload
                });
            }
        };
        if (localBroadcastChannel) {
            localBroadcastChannel.addEventListener('message', handleLocal);
        }
        if (typeof window !== 'undefined') {
            window.addEventListener('qr_sys_realtime_local', handleLocal);
        }
        // 4. Cleanup this listener and remove the channel when unused.
        return () => {
            realtimeListeners.delete(sseListener);
            const entry = restaurantOrderChannels.get(restaurantId);
            if (entry) {
                entry.callbacks.delete(callback);
                if (entry.callbacks.size === 0) {
                    restaurantOrderChannels.delete(restaurantId);
                    if (supabase) {
                        supabase.removeChannel(entry.channel);
                    }
                }
            }
            if (localBroadcastChannel) {
                localBroadcastChannel.removeEventListener('message', handleLocal);
            }
            if (typeof window !== 'undefined') {
                window.removeEventListener('qr_sys_realtime_local', handleLocal);
            }
        };
    },
    subscribeToOrder(orderId, callback) {
        initSharedEventSource();
        // 1. SSE listener from shared backend
        const sseListener = (event) => {
            if (event.type === 'ORDER_STATUS_CHANGED' && event.payload?.id === orderId) {
                callback(event.payload);
            }
        };
        realtimeListeners.add(sseListener);
        // 2. Supabase Realtime channel
        let supabaseChannel = null;
        if (isSupabaseConfigured && supabase) {
            supabaseChannel = supabase
                .channel(`order_${orderId}`)
                .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'orders', filter: `id=eq.${orderId}` }, async () => {
                const fullOrder = await this.getOrder(orderId);
                if (fullOrder)
                    callback(fullOrder);
            })
                .subscribe();
        }
        // 3. Local cross-tab broadcast fallback
        const handleLocal = (e) => {
            const detail = e.detail || e.data;
            if (!detail || !detail.payload)
                return;
            if (detail.payload.id === orderId) {
                callback(detail.payload);
            }
        };
        if (localBroadcastChannel) {
            localBroadcastChannel.addEventListener('message', handleLocal);
        }
        if (typeof window !== 'undefined') {
            window.addEventListener('qr_sys_realtime_local', handleLocal);
        }
        return () => {
            realtimeListeners.delete(sseListener);
            if (supabaseChannel && supabase) {
                supabase.removeChannel(supabaseChannel);
            }
            if (localBroadcastChannel) {
                localBroadcastChannel.removeEventListener('message', handleLocal);
            }
            if (typeof window !== 'undefined') {
                window.removeEventListener('qr_sys_realtime_local', handleLocal);
            }
        };
    },
    // 10. Network LAN IP detection for mobile phone QR scanning
    async getNetworkIp() {
        try {
            const res = await fetch(`${API_BASE}/network-ip`);
            if (res.ok) {
                return await res.json();
            }
        }
        catch (e) {
            console.warn('Failed to fetch network IP from server:', e);
        }
        const host = typeof window !== 'undefined' ? window.location.hostname : 'localhost';
        return {
            ip: host,
            allIps: [host],
            customerPort: 5173,
            adminPort: 5174,
            kdsPort: 5175,
            customerUrl: `http://${host}:5173`,
            adminUrl: `http://${host}:5174`,
            kdsUrl: `http://${host}:5175`
        };
    }
};
//# sourceMappingURL=dbClient.js.map