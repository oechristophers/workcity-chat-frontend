import * as React from "react";
import { cn } from "@/lib/utils";

export interface InputProps
  extends React.InputHTMLAttributes<HTMLInputElement> {}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, ...props }, ref) => {
    return (
      <input
        ref={ref}
        className={cn(
          // base
          // Always show a solid dark background in dark mode (previously transparent)
          "flex h-9 w-full rounded-md border border-input bg-background/70 dark:bg-neutral-900 px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground",
          // focus & disabled states
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 ring-offset-background disabled:cursor-not-allowed disabled:opacity-50",
          // dark mode text & border subtle tweak
          "dark:text-foreground dark:placeholder:text-muted-foreground",
          className
        )}
        {...props}
      />
    );
  }
);
Input.displayName = "Input";
