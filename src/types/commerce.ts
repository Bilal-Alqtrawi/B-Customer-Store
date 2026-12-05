export type UserRole = "customer" | "admin" | "staff";
export type OrderStatus =
  | "pending"
  | "processing"
  | "shipped"
  | "delivered"
  | "completed"
  | "cancelled"
  | "refunded";
export type PaymentStatus = "pending" | "paid" | "failed" | "refunded";
export type PaymentMethod = "credit_card" | "paypal" | "cash_on_delivery" | "bank_transfer";

export interface User {
  id: string;
  email: string;
  phone_number?: string;
  full_name?: string;
  avatar_url?: string;
  role: UserRole;
  address_street?: string;
  address_city?: string;
  address_state?: string;
  address_zip?: string;
  address_country?: string;
  address_is_default?: boolean;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  /** English title (kept equal to `name`). */
  title_en?: string | null;
  /** Arabic title shown on the /ar store. */
  title_ar?: string | null;
  slug: string;
  description?: string;
  image_url?: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  /** English title (canonical). */
  name: string;
  name_ar?: string | null;
  slug: string;
  /** Short description (EN). */
  description?: string;
  description_ar?: string | null;
  /** Full description (EN). */
  long_description?: string | null;
  long_description_ar?: string | null;
  price: number;
  cost_price?: number;
  sku?: string;
  category_id: string | null;
  /** Gallery, max PRODUCT_MAX_IMAGES; the first one is the cover. */
  image_urls: string[];
  stock: number;
  reserved_stock: number;
  is_active: boolean;
  is_featured: boolean;
  rating: number;
  review_count: number;
  meta_description?: string;
  meta_keywords?: string[];
  created_at: string;
  updated_at: string;
  /** Migration 013: the merchant's options (free names/values) and their combinations. */
  options?: unknown;
  product_variants?: import("@/storefront/lib/variants").VariantRow[] | null;
}

/** Address JSON saved by the store checkout (place_order). */
export interface OrderAddress {
  first_name?: string;
  last_name?: string;
  email?: string;
  phone?: string;
  address?: string;
  city?: string;
  zip_code?: string;
  country?: string;
  [key: string]: unknown;
}

/** Mirrors public.orders (+ optional joins). */
export interface Order {
  id: string;
  /** Human-friendly number shown to customers, e.g. BC-100001 (migration 007). */
  order_number: string;
  /** null for guest orders (Phase 10: customers have no accounts). */
  user_id: string | null;
  customer_name: string | null;
  customer_email: string | null;
  customer_phone: string | null;
  /** Store language at checkout (migration 011). */
  locale?: "en" | "ar";
  status: OrderStatus;
  total_amount: number;
  shipping_amount: number;
  tax_amount: number;
  discount_amount: number;
  currency: string;
  shipping_address: OrderAddress;
  /** Delivery zone snapshot (migration 013). */
  delivery_zone_name?: { en?: string; ar?: string } | null;
  billing_address: OrderAddress;
  notes: string | null;
  admin_notes: string | null;
  tracking_number: string | null;
  shipping_method: string | null;
  shipped_at: string | null;
  delivered_at: string | null;
  created_at: string;
  updated_at: string;
  user?: Pick<User, "id" | "full_name" | "email" | "phone_number"> | null;
  order_items?: OrderItem[];
  payments?: Payment[];
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  product?: Pick<Product, "id" | "name" | "image_urls"> | null;
  /** Size/colour snapshot: { en: "M / Black", ar: "M / أسود" } (migration 013). */
  variant_label?: { en?: string; ar?: string } | null;
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transaction_id?: string;
  payment_data?: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

export interface Cart {
  id: string;
  user_id: string;
  total_items: number;
  total_price: number;
  currency: string;
  created_at: string;
  updated_at: string;
}

export interface CartItem {
  id: string;
  cart_id: string;
  product_id: string;
  quantity: number;
  unit_price: number;
  subtotal: number;
  created_at: string;
  updated_at: string;
}

// Legacy interfaces for compatibility
export interface OrderRow {
  id: string;
  customer: string;
  email: string;
  amount: number;
  status: OrderStatus;
  date: string;
}

export interface AuditLog {
  id: string;
  user_id?: string | null;
  action: string;
  entity_type: string;
  entity_id?: string | null;
  metadata?: Record<string, unknown>;
  ip_address?: string | null;
  created_at: string;
  user?: Pick<User, "id" | "full_name" | "email">;
}

/** Mirrors public.users (+ order count for the admin list). */
/** A guest customer, grouped from orders by email (admin_customers RPC, migration 007). */
export interface GuestCustomer {
  email: string;
  name: string | null;
  phone: string | null;
  orders_count: number;
  total_spent: number;
  first_order: string;
  last_order: string;
  last_address: OrderAddress | null;
}

export interface CustomerRow {
  id: string;
  email: string;
  phone_number: string | null;
  full_name: string | null;
  avatar_url: string | null;
  role: UserRole;
  address_street?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
  address_country?: string | null;
  ordersCount: number;
  created_at: string;
  updated_at: string;
}
