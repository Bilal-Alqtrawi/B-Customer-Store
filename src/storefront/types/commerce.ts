import type { ProductOption, Variant, VariantRow } from "@/storefront/lib/variants";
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
  phone_number?: string | null;
  full_name?: string | null;
  avatar_url?: string | null;
  role: UserRole;
  address_street?: string | null;
  address_city?: string | null;
  address_state?: string | null;
  address_zip?: string | null;
  address_country?: string | null;
  created_at: string;
  updated_at: string;
}

export interface Category {
  id: string;
  name: string;
  title_en?: string | null;
  title_ar?: string | null;
  slug: string;
  description?: string | null;
  image_url?: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Product {
  id: string;
  name: string;
  name_ar?: string | null;
  slug: string;
  description?: string | null;
  description_ar?: string | null;
  long_description?: string | null;
  long_description_ar?: string | null;
  price: number;
  cost_price?: number | null;
  sku?: string | null;
  category_id?: string | null;
  image_urls: string[];
  stock: number;
  reserved_stock: number;
  is_active: boolean;
  is_featured: boolean;
  rating: number;
  review_count: number;
  meta_description?: string | null;
  meta_keywords?: string[] | null;
  created_at: string;
  updated_at: string;
  categories?: Pick<Category, "id" | "name" | "slug" | "title_en" | "title_ar"> | null;
  /** Migration 013: the merchant's options (sizes, colours...) and their combinations. */
  options?: unknown;
  product_variants?: VariantRow[] | null;
}

/** Normalized product shape for UI components */
export interface ProductView {
  id: string;
  /** English title. Read texts through productName/productSummary/productDetails (lib/utils). */
  name: string;
  nameAr?: string | null;
  slug: string;
  /** Short description (EN). */
  description?: string | null;
  descriptionAr?: string | null;
  /** Full description (EN). */
  longDescription?: string | null;
  longDescriptionAr?: string | null;
  price: number;
  /** Cover = images[0]. */
  image: string;
  /** Gallery, max 4. */
  images: string[];
  stock: number;
  rating: number;
  reviewCount: number;
  /** English category title. */
  categoryName?: string;
  /** Arabic category title (falls back to categoryName). */
  categoryNameAr?: string;
  categorySlug?: string;
  isFeatured: boolean;
  /** Empty for products without sizes/colours. */
  options: ProductOption[];
  variants: Variant[];
  /** True when the customer must pick options before adding to the cart. */
  hasVariants: boolean;
}

export interface CartItem {
  /** Line id: product id, or "productId:variantId" for a variant. */
  id: string;
  cart_id: string;
  product_id: string;
  variant_id?: string | null;
  /** Chosen value ids; label = variantLabel(product.options, variant_values, lang). */
  variant_values?: string[] | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  product?: ProductView;
}

export interface Cart {
  id: string | null;
  user_id?: string;
  total_items: number;
  total_price: number;
  currency: string;
  cart_items: CartItem[];
  created_at?: string;
  updated_at?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  product_id: string;
  variant_id?: string | null;
  /** Snapshot at order time: { en: "M / Black", ar: "M / أسود" }. */
  variant_label?: { en?: string; ar?: string } | null;
  quantity: number;
  unit_price: number;
  subtotal: number;
  product?: Pick<Product, "id" | "name" | "image_urls">;
}

export interface Order {
  id: string;
  user_id: string;
  status: OrderStatus;
  total_amount: number;
  shipping_amount: number;
  tax_amount: number;
  discount_amount: number;
  currency: string;
  shipping_address: ShippingAddress;
  /** Snapshot of the delivery zone at order time (migration 013). */
  delivery_zone_name?: { en?: string; ar?: string } | null;
  delivery_zone_id?: string | null;
  billing_address?: ShippingAddress;
  notes?: string | null;
  admin_notes?: string | null;
  tracking_number?: string | null;
  shipping_method?: string | null;
  created_at: string;
  updated_at: string;
  shipped_at?: string | null;
  delivered_at?: string | null;
  user?: Pick<User, "id" | "full_name" | "email">;
  order_items?: OrderItem[];
  payments?: Payment[];
}

export interface Payment {
  id: string;
  order_id: string;
  amount: number;
  currency: string;
  method: PaymentMethod;
  status: PaymentStatus;
  transaction_id?: string | null;
  payment_data?: Record<string, unknown>;
  created_at: string;
  updated_at: string;
}

export interface WishlistItem {
  id: string;
  user_id: string;
  product_id: string;
  created_at: string;
  product?: ProductView;
}

export interface ShippingAddress {
  first_name: string;
  last_name: string;
  email: string;
  address: string;
  city: string;
  zip_code: string;
  country: string;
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

export interface CartSummary {
  itemCount: number;
  subtotal: number;
  tax: number;
  shipping: number;
  total: number;
}

export interface ProductFilters {
  categorySlug?: string;
  search?: string;
  minPrice?: number;
  maxPrice?: number;
  sortBy?: "newest" | "price_asc" | "price_desc" | "rating" | "name";
  inStockOnly?: boolean;
}

export interface PaginatedResult<T> {
  data: T[];
  total: number;
  page: number;
  pageSize: number;
  totalPages: number;
}

export interface CustomerRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  ordersCount: number;
  createdAt: string;
}

export interface DashboardStats {
  totalRevenue: number;
  totalOrders: number;
  totalCustomers: number;
  totalProducts: number;
  recentOrders: Order[];
  salesOverTime: { date: string; revenue: number }[];
  ordersPerDay: { day: string; orders: number }[];
}
