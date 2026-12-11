import { type LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/utils/cn";

export type StatCardProps = {
  label: string;
  value: React.ReactNode;
  hint?: React.ReactNode;
  icon: LucideIcon;
  tone?: "default" | "primary" | "warning" | "danger" | "info";
  className?: string;
};

const toneStyles: Record<NonNullable<StatCardProps["tone"]>, string> = {
  default: "bg-muted text-foreground",
  primary: "bg-primary/10 text-primary",
  warning: "bg-warning/15 text-warning",
  danger: "bg-destructive/15 text-destructive",
  info: "bg-info/15 text-info",
};

export const StatCard = ({
  label,
  value,
  hint,
  icon: Icon,
  tone = "default",
  className,
}: StatCardProps) => (
  <div
    data-slot="stat-card"
    className={cn(
      "group relative flex flex-col justify-between rounded-xl border border-border bg-card p-4 sm:p-5 shadow-2xs transition-colors hover:border-primary/30",
      className,
    )}
  >
    <div className="flex items-start justify-between gap-3">
      <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
        {label}
      </span>
      <div
        className={cn(
          "flex size-9 shrink-0 items-center justify-center rounded-lg",
          toneStyles[tone],
        )}
      >
        <Icon className="size-4" aria-hidden="true" />
      </div>
    </div>
    <div className="mt-3">
      <div className="font-mono text-2xl font-bold tracking-tight text-foreground tabular-nums">
        {value}
      </div>
      {hint && (
        <div className="mt-1 text-xs text-muted-foreground">{hint}</div>
      )}
    </div>
  </div>
);
