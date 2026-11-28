import * as React from "react";
import { cn } from "@/lib/utils";

type SelectProps = React.ComponentProps<"select"> & { placeholder?: string };

function Select({ className, children, placeholder, ...props }: SelectProps) {
  return (
    <select
      data-slot="select"
      className={cn(
        "h-10 w-full rounded-lg border border-input bg-background text-foreground px-3 py-2 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive aria-invalid:ring-3 aria-invalid:ring-destructive/20 [&>option]:bg-background [&>option]:text-foreground",
        className,
      )}
      {...props}
    >
      {placeholder !== undefined && <option value="">{placeholder}</option>}
      {children}
    </select>
  );
}

export { Select };