import { PackageOpen, SearchX, type LucideIcon } from "lucide-react";
import * as React from "react";

import { cn } from "@/utils/cn";
import { Button } from "../button";

export type EmptyStateProps = {
  icon?: LucideIcon;
  title: string;
  description?: string;
  action?: React.ReactNode;
  isFiltered?: boolean;
  onResetFilter?: () => void;
  className?: string;
};

export const EmptyState = ({
  icon,
  title,
  description,
  action,
  isFiltered = false,
  onResetFilter,
  className,
}: EmptyStateProps) => {
  const Icon = icon ?? (isFiltered ? SearchX : PackageOpen);

  return (
    <div
      data-slot="empty-state"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-card/60 px-6 py-14 text-center",
        className,
      )}
    >
      <div className="mb-3.5 flex size-12 items-center justify-center rounded-xl bg-muted text-muted-foreground">
        <Icon className="size-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-foreground">
        {title}
      </h3>
      {description && (
        <p className="mt-1 max-w-md text-sm text-muted-foreground leading-relaxed">
          {description}
        </p>
      )}
      <div className="mt-4 flex flex-wrap items-center justify-center gap-2">
        {isFiltered && onResetFilter && (
          <Button variant="outline" size="sm" onClick={onResetFilter}>
            Xóa bộ lọc tìm kiếm
          </Button>
        )}
        {action}
      </div>
    </div>
  );
};
