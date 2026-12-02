import { Suspense } from "react";
import { OrdersView } from "@/features/orders/components/OrdersView";
import OrdersSkeleton from "@/features/orders/components/OrdersSkeleton";

// OrdersView reads `?q=` with useSearchParams, which needs a Suspense boundary for the build.
export default function OrdersPage() {
  return (
    <Suspense fallback={<OrdersSkeleton />}>
      <OrdersView />
    </Suspense>
  );
}
