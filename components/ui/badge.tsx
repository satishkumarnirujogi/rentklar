import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-[8px] border px-2.5 py-1 text-sm font-medium",
  {
    variants: {
      variant: {
        neutral: "border-[#E5E5E0] bg-[#FAFAF7] text-[#6B6B6B]",
        fine: "border-[#1E8E5A]/30 bg-[#EDF7F2] text-[#1E8E5A]",
        check: "border-[#C98A00]/30 bg-[#FDF6E6] text-[#C98A00]",
        likely_error: "border-[#C93B3B]/30 bg-[#FDEEEE] text-[#C93B3B]",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  },
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {}

/** Pill badge reserving green/amber/red strictly for check statuses. */
export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />;
}
