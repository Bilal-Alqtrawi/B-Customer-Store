import Loading from "@/storefront/ui/Loading";

export default function ProductsLoading() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-32 sm:px-6 lg:px-8">
      <Loading count={8} />
    </div>
  );
}
