import { cva, type VariantProps } from "class-variance-authority";
import * as React from "react";
import { cn } from "@/lib/utils";

const badgeVariants = cva("inline-flex items-center gap-1 rounded-xs px-2 py-0.5 text-[13px] font-semibold leading-5", {
  variants: {
    variant: {
      default: "bg-link-soft text-link-deep",
      secondary: "bg-secondary text-body",
      success: "bg-success-soft text-success-deep",
      warning: "bg-warning-soft text-warning-deep",
    },
  },
  defaultVariants: {
    variant: "default",
  },
});

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant, className }))} {...props} />;
}
