import { Restaurant, RestaurantTable, FoodCategory, MenuItem, Order, OrderStatus, RestaurantSettings, PlaceOrderPayload } from '../types';
export declare const dbClient: {
    callWaiter(restaurantId: string, tableNumber: string, reason?: string): Promise<void>;
    getRestaurants(): Promise<Restaurant[]>;
    getRestaurant(idOrSlug: string): Promise<Restaurant | null>;
    updateRestaurant(id: string, updates: Partial<Restaurant>): Promise<Restaurant>;
    getTables(restaurantId: string): Promise<RestaurantTable[]>;
    getTableById(tableId: string): Promise<RestaurantTable | null>;
    getTableByToken(token: string): Promise<RestaurantTable | null>;
    addTable(table: Omit<RestaurantTable, "id" | "qr_code_token">): Promise<RestaurantTable>;
    updateTable(id: string, updates: Partial<RestaurantTable>): Promise<RestaurantTable>;
    regenerateTableToken(id: string): Promise<string>;
    deleteTable(id: string): Promise<void>;
    getCategories(restaurantId: string): Promise<FoodCategory[]>;
    addCategory(category: Omit<FoodCategory, "id">): Promise<FoodCategory>;
    getMenuItems(restaurantId: string): Promise<MenuItem[]>;
    addMenuItem(item: Omit<MenuItem, "id">): Promise<MenuItem>;
    updateMenuItem(id: string, updates: Partial<MenuItem>): Promise<MenuItem>;
    deleteMenuItem(id: string): Promise<void>;
    getSettings(restaurantId: string): Promise<RestaurantSettings>;
    updateSettings(restaurantId: string, updates: Partial<RestaurantSettings>): Promise<RestaurantSettings>;
    getOrders(restaurantId: string): Promise<Order[]>;
    getOrder(orderId: string): Promise<Order | null>;
    /**
     * ATOMIC ORDER PLACEMENT
     * Submits order to shared backend (or Supabase RPC).
     * Back-end atomically validates table, menu prices from DB, calculates estimated prep time,
     * saves order, and broadcasts via SSE to all connected clients!
     */
    placeOrder(payload: PlaceOrderPayload): Promise<Order>;
    /**
     * SEND ORDER RECEIPT
     * Dispatches order receipt via email or WhatsApp
     */
    sendOrderReceipt(orderId: string, channel: "email" | "whatsapp", recipient?: string): Promise<{
        success: boolean;
        message: string;
    }>;
    /**
     * UPDATE ORDER PAYMENT METHOD & STATUS (After Ordering)
     */
    updateOrderPayment(orderId: string, paymentData: {
        payment_method: "upi" | "card" | "netbanking" | "cash";
        payment_status: "paid" | "pending";
        payment_transaction_id?: string;
    }): Promise<Order>;
    /**
     * UPDATE ORDER STATUS
     * Updates order status on backend (or Supabase), updates timestamps, frees table if served,
     * and pushes SSE notification to customer tracking page instantly!
     */
    updateOrderStatus(orderId: string, newStatus: OrderStatus, options?: {
        notes?: string;
        rejectionReason?: string;
        adjustedPrepMinutes?: number;
    }): Promise<Order>;
    subscribeToOrders(restaurantId: string, callback: (event: {
        type: string;
        order: Order;
    }) => void): () => void;
    subscribeToOrder(orderId: string, callback: (order: Order) => void): () => void;
    getNetworkIp(): Promise<{
        ip: string;
        allIps: string[];
        customerPort: number;
        adminPort: number;
        kdsPort: number;
        customerUrl: string;
        adminUrl: string;
        kdsUrl: string;
    }>;
};
//# sourceMappingURL=dbClient.d.ts.map