import { OrderSlip } from "@/features/orders/components/OrderSlip";

export const metadata = { robots: { index: false, follow: false } };

/** Courier slip for one order (opened from the order sheet). */
export default async function OrderSlipPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <OrderSlip id={id} />;
}
