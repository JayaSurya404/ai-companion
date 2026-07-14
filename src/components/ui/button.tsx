import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";

import { cn } from "@/lib/utils";

export const buttonVariants = cva(
  [
    "inline-flex items-center justify-center gap-2",
    "whitespace-nowrap rounded-xl",
    "text-sm font-semibold",
    "transition-all duration-200",
    "focus-visible:outline-none",
    "focus-visible:ring-2",
    "focus-visible:ring-violet-400",
    "focus-visible:ring-offset-2",
    "focus-visible:ring-offset-slate-950",
    "disabled:pointer-events-none",
    "disabled:opacity-50",
  ].join(" "),
  {
    variants: {
      variant: {
        primary:
          "bg-gradient-to-r from-violet-600 via-fuchsia-600 to-cyan-500 text-white shadow-[0_12px_40px_rgba(139,92,246,0.35)] hover:-translate-y-0.5 hover:shadow-[0_18px_55px_rgba(139,92,246,0.5)]",

        secondary:
          "border border-white/15 bg-white/5 text-white backdrop-blur-xl hover:-translate-y-0.5 hover:border-violet-400/50 hover:bg-white/10",

        ghost:
          "text-slate-300 hover:bg-white/10 hover:text-white",

        danger:
          "bg-red-500 text-white hover:bg-red-400",
      },

      size: {
        sm: "h-9 px-4",
        md: "h-11 px-5",
        lg: "h-12 px-7 text-base",
        icon: "size-11 p-0",
      },
    },

    defaultVariants: {
      variant: "primary",
      size: "md",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

export function Button({
  className,
  variant,
  size,
  type = "button",
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}