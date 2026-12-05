import { supabase } from "@/lib/supabase";
import { handleSupabaseError } from "@/lib/api";
import type { Order, OrderStatus, PaymentStatus } from "@/types/commerce";

const ORDER_SELECT = `
  *,
  user:users ( id, full_name, email, phone_number ),
  order_items (
    id, order_id, product_id, variant_id, variant_label, quantity, unit_price, subtotal,
    product:products ( id, name, image_urls )
  ),
  payments ( * )
`;

function normalize(order: Order): Order {
  return {
    ...order,
    total_amount: Number(order.total_amount),
    shipping_amount: Number(order.shipping_amount),
    tax_amount: Number(order.tax_amount),
    discount_amount: Number(order.discount_amount),
    order_items: order.order_items?.map((i) => ({
      ...i,
      unit_price: Number(i.unit_price),
      subtotal: Number(i.subtotal),
    })),
    payments: order.payments
      ?.map((p) => ({ ...p, amount: Number(p.amount) }))
      .sort((a, b) => b.created_at.localeCompare(a.created_at)),
  };
}

export async function getOrders(): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .order("created_at", { ascending: false });

  if (error) handleSupabaseError(error, "Failed to fetch orders");
  return ((data ?? []) as unknown as Order[]).map(normalize);
}

export async function getOrder(id: string): Promise<Order | null> {
  const { data, error } = await supabase.from("orders").select(ORDER_SELECT).eq("id", id).maybeSingle();
  if (error) handleSupabaseError(error, "Failed to fetch order");
  return data ? normalize(data as unknown as Order) : null;
}

export async function getOrdersByEmail(email: string): Promise<Order[]> {
  const { data, error } = await supabase
    .from("orders")
    .select(ORDER_SELECT)
    .eq("customer_email", email.toLowerCase()) // stored lowercase by place_guest_order
    .order("created_at", { ascending: false });

  if (error) handleSupabaseError(error, "Failed to fetch customer orders");
  return ((data ?? []) as unknown as Order[]).map(normalize);
}

/** Status workflow is enforced by the admin_set_order_status RPC (migration 004). */
export async function setOrderStatus(input: {
  id: string;
  status: OrderStatus;
  trackingNumber?: string;
}): Promise<void> {
  const { error } = await supabase.rpc("admin_set_order_status", {
    p_order_id: input.id,
    p_status: input.status,
    p_tracking_number: input.trackingNumber ?? null,
  });
  if (error) handleSupabaseError(error, "Failed to update order status");
}

export async function setPaymentStatus(input: {
  paymentId: string;
  status: PaymentStatus;
}): Promise<void> {
  const { error } = await supabase.rpc("admin_set_payment_status", {
    p_payment_id: input.paymentId,
    p_status: input.status,
  });
  if (error) handleSupabaseError(error, "Failed to update payment status");
}

export async function updateOrderNotes(input: {
  id: string;
  admin_notes: string | null;
}): Promise<void> {
  const { error } = await supabase
    .from("orders")
    .update({ admin_notes: input.admin_notes })
    .eq("id", input.id);
  if (error) handleSupabaseError(error, "Failed to save notes");
}

/** Only for cancelled/refunded orders (stock was already returned on cancel). */
export async function deleteOrder(id: string): Promise<void> {
  const { error } = await supabase.from("orders").delete().eq("id", id);
  if (error) handleSupabaseError(error, "Failed to delete order");
}

/** Admin: short-lived link to a transfer receipt in the private `receipts` bucket. */
export async function getReceiptUrl(path: string): Promise<string> {
  const { data, error } = await supabase.storage.from("receipts").createSignedUrl(path, 60 * 10);
  if (error || !data) throw new Error(error?.message ?? "Receipt not found");
  return data.signedUrl;
}
