import * as React from "react";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/common/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-semibold leading-5 whitespace-nowrap border",
  {
    variants: {
      variant: {
        brand: "bg-brand text-brand-ink border-brand-border",
        soft: "bg-brand-soft text-brand-ink border-brand-border/80",
        neutral: "bg-secondary text-secondary-foreground border-border",
        success: "bg-success-soft text-success border-success/20",
        warning: "bg-warning-soft text-warning border-warning/25",
        danger: "bg-danger-soft text-danger border-danger/20",
        info: "bg-info-soft text-info border-info/20",
      },
    },
    defaultVariants: {
      variant: "neutral",
    },
  }
);

function Badge({
  className,
  variant,
  ...props
}: React.ComponentProps<"span"> & VariantProps<typeof badgeVariants>) {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
