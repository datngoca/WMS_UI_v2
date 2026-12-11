import * as React from "react";

import { cn } from "@/utils/cn";

import { Head } from "../seo";

type ContentLayoutProps = {
  children: React.ReactNode;
  title: string;
  description?: string;
  actions?: React.ReactNode;
  /** Ẩn tiêu đề trên màn hình nhỏ (dùng cho các màn hình nghiệp vụ toàn màn hình). */
  hideTitleOnMobile?: boolean;
  /** Bỏ padding/khung max-width để nội dung chiếm trọn chiều cao (ví dụ: POS, sơ đồ kho). */
  noPadding?: boolean;
  className?: string;
};

export const ContentLayout = ({
  children,
  title,
  description,
  actions,
  hideTitleOnMobile = false,
  noPadding = false,
  className,
}: ContentLayoutProps) => {
  return (
    <div className={cn("flex w-full flex-col", noPadding && "h-full min-h-0 flex-1")}>
      <Head title={title} />
      <div
        className={cn(
          "w-full shrink-0",
          !noPadding && "mx-auto max-w-7xl",
          hideTitleOnMobile && "hidden sm:block",
        )}
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="font-display text-xl font-bold leading-snug tracking-tight text-foreground sm:text-2xl">
              {title}
            </h1>
            {description && (
              <p className="mt-0.5 text-sm text-muted-foreground">
                {description}
              </p>
            )}
          </div>
          {actions && (
            <div className="flex shrink-0 flex-wrap items-center gap-2">
              {actions}
            </div>
          )}
        </div>
      </div>
      <div
        className={cn(
          noPadding
            ? "mt-1 flex min-h-0 w-full flex-1 flex-col sm:mt-2"
            : "mx-auto mt-5 w-full max-w-7xl",
          className,
        )}
      >
        {children}
      </div>
    </div>
  );
};
