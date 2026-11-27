// ==============================================================================
// QR-BASED RESTAURANT & HOTEL FOOD ORDERING MANAGEMENT SYSTEM
// Shared Data Types and Contracts
// ==============================================================================

export type UserRole = 'super_admin' | 'owner' | 'manager' | 'kitchen_staff';

export type TableStatus = 'available' | 'occupied' | 'reserved';

export type OrderStatus = 
  | 'placed'
  | 'accepted'
  | 'preparing'
  | 'ready'
  | 'served'
  | 'rejected'
  | 'cancelled';

export interface Restaurant {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  description?: string;
  logo_url?: string;
  cover_image_url?: string;
  address: string;
  city?: string;
  phone: string;
  email: string;
  currency: string;
  currency_symbol: string;
  tax_rate: number; // e.g. 5.0 for 5% GST
  service_charge_rate: number; // e.g. 0.0 or 5.0
  is_active: boolean;
  opening_time?: string;
  closing_time?: string;
  created_at?: string;
  updated_at?: string;
}

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  phone?: string;
  avatar_url?: string;
  created_at?: string;
}

export interface RestaurantMember {
  id: string;
  restaurant_id: string;
  profile_id: string;
  role: UserRole;
  is_active: boolean;
}

export interface RestaurantTable {
  id: string;
  restaurant_id: string;
  table_number: string;
  section_name?: string;
  capacity: number;
  qr_code_token: string;
  status: TableStatus;
  is_active: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface FoodCategory {
  id: string;
  restaurant_id: string;
  name: string;
  slug: string;
  description?: string;
  display_order: number;
  is_active: boolean;
  created_at?: string;
}

export interface MenuItem {
  id: string;
  restaurant_id: string;
  category_id: string;
  name: string;
  description: string;
  price: number;
  image_url: string;
  is_veg: boolean;
  is_available: boolean;
  preparation_time_minutes: number;
  discount_percent?: number;
  is_featured?: boolean;
  spiciness_level?: 'mild' | 'medium' | 'spicy';
  display_order?: number;
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  menu_item_id: string;
  item_name: string;
  item_price: number;
  quantity: number;
  subtotal: number;
  special_instructions?: string;
  is_veg?: boolean;
  created_at?: string;
}

export interface Order {
  id: string;
  order_number: string; // e.g. 'ORD-1025'
  restaurant_id: string;
  table_id: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  payment_method?: 'upi' | 'card' | 'netbanking' | 'cash';
  payment_status?: 'paid' | 'pending';
  payment_transaction_id?: string;
  email_receipt_sent?: boolean;
  email_receipt_sent_at?: string;
  special_instructions?: string;
  subtotal: number;
  tax_amount: number;
  service_charge: number;
  total_amount: number;
  status: OrderStatus;
  estimated_prep_time_minutes: number;
  estimated_ready_at?: string;
  placed_at: string;
  accepted_at?: string;
  preparing_at?: string;
  ready_at?: string;
  served_at?: string;
  cancelled_at?: string;
  rejection_reason?: string;
  created_at?: string;
  updated_at?: string;
  items?: OrderItem[];
  table?: RestaurantTable;
  restaurant?: Restaurant;
}

export interface OrderStatusHistory {
  id: string;
  order_id: string;
  old_status?: OrderStatus;
  new_status: OrderStatus;
  changed_by?: string;
  notes?: string;
  created_at: string;
}

export interface RestaurantSettings {
  id?: string;
  restaurant_id: string;
  sound_notification_enabled: boolean;
  auto_accept_orders: boolean;
  kitchen_concurrency_slots: number;
  default_prep_buffer_minutes: number;
  theme_color: string;
  enable_table_calling?: boolean;
  created_at?: string;
  updated_at?: string;
}

export interface CartItem {
  menuItem: MenuItem;
  quantity: number;
  special_instructions?: string;
}

export interface PlaceOrderPayload {
  restaurant_id: string;
  table_id: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  payment_method?: 'upi' | 'card' | 'netbanking' | 'cash';
  payment_status?: 'paid' | 'pending';
  payment_transaction_id?: string;
  email_receipt_sent?: boolean;
  email_receipt_sent_at?: string;
  special_instructions?: string;
  items: Array<{
    menu_item_id: string;
    quantity: number;
    special_instructions?: string;
  }>;
}

