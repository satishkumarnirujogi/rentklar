import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-[8px] text-base font-medium fade-transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1F4FD8] disabled:pointer-events-none disabled:opacity-50 cursor-pointer",
  {
    variants: {
      variant: {
        primary:
          "bg-[#1F4FD8] text-white hover:bg-[#183FA8] border border-transparent",
        secondary:
          "bg-white text-[#1A1A1A] border border-[#E5E5E0] hover:bg-[#FAFAF7]",
        ghost:
          "bg-transparent text-[#6B6B6B] hover:text-[#1A1A1A] hover:bg-white border border-transparent",
      },
      size: {
        default: "h-11 px-5 py-2.5",
        sm: "h-9 px-3.5 text-sm",
        lg: "h-12 px-6",
      },
    },
    defaultVariants: {
      variant: "primary",
      size: "default",
    },
  },
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {}

/** Spec-aligned button with 8px corners, zero drop shadows, and 150ms fade. */
export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, ...props }, ref) => (
    <button
      ref={ref}
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  ),
);
Button.displayName = "Button";
