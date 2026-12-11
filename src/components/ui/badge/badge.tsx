import { cn } from "@/utils/cn";
import { type VariantProps, cva } from "class-variance-authority";
import * as React from "react";

export type BadgeProps = React.ComponentPropsWithoutRef<"span"> &
  VariantProps<typeof badgeVariants>;

const badgeVariants = cva(
  "inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-xs font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground",
        neutral:
          "border-border bg-muted/70 text-muted-foreground",
        success:
          "border-success/25 bg-success/12 text-success",
        warning:
          "border-warning/30 bg-warning/12 text-warning",
        info:
          "border-info/25 bg-info/12 text-info",
        destructive:
          "border-destructive/25 bg-destructive/12 text-destructive",
        outline: "border-border text-foreground",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

export const Badge = ({ className, variant, ...props }: BadgeProps) => {
  return (
    <span
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
};
