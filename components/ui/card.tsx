import * as React from "react";
import { cn } from "@/lib/utils";

/** Surface card with 1px neutral border, 12px corners, and no drop shadow. */
export function Card({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[12px] border border-[#E5E5E0] bg-white p-6",
        className,
      )}
      {...props}
    />
  );
}

/** Card header slot with vertical spacing. */
export function CardHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("flex flex-col gap-1.5 pb-4", className)} {...props} />;
}

/** Card title at 18px semibold. */
export function CardTitle({
  className,
  ...props
}: React.HTMLAttributes<HTMLHeadingElement>) {
  return (
    <h2
      className={cn("text-[18px] font-semibold leading-snug text-[#1A1A1A]", className)}
      {...props}
    />
  );
}

/** Card body slot at 16px. */
export function CardContent({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("text-base text-[#1A1A1A]", className)} {...props} />;
}
