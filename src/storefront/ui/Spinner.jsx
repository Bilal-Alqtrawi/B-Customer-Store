import { BrandMark } from "./Logo";
import { cn } from "@/storefront/lib/cn";

/** Brand loader: the mark breathes inside an ink disc with a turning gold ring. */
function Spinner({ fullPage = false, className = "" }) {
  const bubble = (
    <div role="status" className={cn("bg-ink relative flex size-24 items-center justify-center rounded-full shadow-2xl", className)}>
      <span className="border-gold/15 border-t-gold absolute inset-1.5 animate-spin rounded-full border-2" />
      <BrandMark className="page-loader-mark w-8" />
      <span className="sr-only">Loading</span>
    </div>
  );

  if (fullPage) {
    return (
      <div className="bg-background/70 fixed inset-0 z-50 flex items-center justify-center backdrop-blur-sm">
        {bubble}
      </div>
    );
  }

  return <div className="relative flex w-full items-center justify-center py-10">{bubble}</div>;
}

export default Spinner;
