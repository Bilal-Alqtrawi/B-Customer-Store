import * as React from "react";

import { cn } from "@/lib/utils";

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "border-input placeholder:text-muted-foreground focus-visible:ring-ring/40 flex min-h-[100px] w-full rounded-xl border bg-transparent px-3 py-2 text-base shadow-xs transition-[box-shadow,border-color,transform] duration-200 outline-none focus-visible:border-ring focus-visible:ring-[3px] disabled:cursor-not-allowed disabled:opacity-50 md:text-sm",
        "dark:bg-input/25",
        className
      )}
      {...props}
    />
  );
}

export { Textarea };
