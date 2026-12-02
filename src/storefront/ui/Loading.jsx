function SkeletonCard() {
  return (
    <div className="bg-popover ring-line flex animate-pulse flex-col overflow-hidden rounded-[1.75rem] ring-1">
      <div className="bg-surface m-2 aspect-4/5 rounded-[1.4rem]" />
      <div className="flex flex-col space-y-3 px-5 pt-3 pb-5">
        <div className="bg-surface h-5 w-3/4 rounded-full" />
        <div className="bg-canvas h-3 w-full rounded-full" />
        <div className="bg-canvas h-3 w-5/6 rounded-full" />
        <div className="border-line mt-3 flex justify-between border-t pt-4">
          <div className="bg-surface h-4 w-16 rounded-full" />
          <div className="bg-canvas h-4 w-20 rounded-full" />
        </div>
      </div>
    </div>
  );
}

/** Skeleton placeholder. `count > 1` renders a responsive product grid. */
function Loading({ count = 1 }) {
  if (count <= 1) return <SkeletonCard />;
  return (
    <div
      aria-busy="true"
      className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
    >
      {Array.from({ length: count }, (_, i) => (
        <SkeletonCard key={i} />
      ))}
    </div>
  );
}

export default Loading;
