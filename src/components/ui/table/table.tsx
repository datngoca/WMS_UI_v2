import * as React from "react";

import { cn } from "@/utils/cn";
import { EmptyState, type EmptyStateProps } from "../empty-state";
import { Skeleton, TableSkeleton } from "../skeleton";
import { TablePagination, type TablePaginationProps } from "./pagination";

const TableElement = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"table">) => (
  <div className="relative w-full overflow-x-auto">
    <table
      ref={ref}
      className={cn("w-full caption-bottom text-sm", className)}
      {...props}
    />
  </div>
);
TableElement.displayName = "Table";

const TableHeader = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"thead">) => (
  <thead
    ref={ref}
    className={cn(
      "border-b border-border bg-muted/40 [&_tr]:border-b",
      className,
    )}
    {...props}
  />
);
TableHeader.displayName = "TableHeader";

const TableBody = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"tbody">) => (
  <tbody
    ref={ref}
    className={cn("divide-y divide-border [&_tr:last-child]:border-0", className)}
    {...props}
  />
);
TableBody.displayName = "TableBody";

const TableFooter = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"tfoot">) => (
  <tfoot
    ref={ref}
    className={cn(
      "border-t bg-muted/50 font-medium [&>tr]:last:border-b-0",
      className,
    )}
    {...props}
  />
);
TableFooter.displayName = "TableFooter";

const TableRow = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"tr">) => (
  <tr
    ref={ref}
    className={cn(
      "border-b border-border transition-colors hover:bg-muted/35 data-[state=selected]:bg-muted",
      className,
    )}
    {...props}
  />
);
TableRow.displayName = "TableRow";

const TableHead = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"th">) => (
  <th
    ref={ref}
    className={cn(
      "h-10 px-4 text-left align-middle text-[11px] font-semibold uppercase tracking-wider text-muted-foreground whitespace-nowrap has-[[role=checkbox]]:pr-0 *:[[role=checkbox]]:translate-y-0.5",
      className,
    )}
    {...props}
  />
);
TableHead.displayName = "TableHead";

const TableCell = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"td">) => (
  <td
    ref={ref}
    className={cn(
      "px-4 py-3 align-middle text-foreground has-[role=checkbox]:pr-0 *:[[role=checkbox]]:translate-y-0.5",
      className,
    )}
    {...props}
  />
);
TableCell.displayName = "TableCell";

const TableCaption = ({
  className,
  ref,
  ...props
}: React.ComponentPropsWithRef<"caption">) => (
  <caption
    ref={ref}
    className={cn("mt-4 text-sm text-muted-foreground", className)}
    {...props}
  />
);
TableCaption.displayName = "TableCaption";

export type TableColumn<Entry> = {
  title: string;
  field: keyof Entry;
  className?: string;
  Cell?({ entry }: { entry: Entry }): React.ReactElement;
};

export type TableProps<Entry> = {
  data: Entry[];
  columns: TableColumn<Entry>[];
  pagination?: TablePaginationProps;
  isLoading?: boolean;
  emptyState?: Partial<EmptyStateProps>;
  /** Mặc định tự chuyển sang lưới thẻ trực quan trên điện thoại (< md); chọn "table" để giữ bảng */
  mobileLayout?: "cards" | "table";
};

const isActionColumn = (title: string) => {
  const normalized = title.trim().toLowerCase();
  return (
    normalized === "" ||
    normalized === "thao tác" ||
    normalized === "hành động" ||
    normalized === "actions"
  );
};

export const Table = <Entry extends { id?: number | string }>({
  data,
  columns,
  pagination,
  isLoading = false,
  emptyState,
  mobileLayout = "cards",
}: TableProps<Entry>) => {
  const useMobileCards = mobileLayout === "cards" && columns.length >= 2;

  if (isLoading) {
    if (useMobileCards) {
      return (
        <>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:hidden">
            {Array.from({ length: 4 }).map((_, idx) => (
              <div
                key={idx}
                className="space-y-3 rounded-xl border border-border bg-card p-4"
              >
                <Skeleton className="h-5 w-2/3" />
                <div className="space-y-2">
                  <Skeleton className="h-4 w-full" />
                  <Skeleton className="h-4 w-4/5" />
                </div>
                <div className="flex justify-end gap-2 border-t border-border/60 pt-2.5">
                  <Skeleton className="h-8 w-16 rounded-md" />
                  <Skeleton className="h-8 w-8 rounded-md" />
                </div>
              </div>
            ))}
          </div>
          <div className="hidden md:block">
            <TableSkeleton columns={columns.length} rows={5} />
          </div>
        </>
      );
    }
    return <TableSkeleton columns={columns.length} rows={5} />;
  }

  if (!data.length) {
    return (
      <EmptyState
        title={emptyState?.title ?? "Chưa có dữ liệu"}
        description={
          emptyState?.description ??
          "Hiện chưa có bản ghi nào để hiển thị trong danh sách này."
        }
        icon={emptyState?.icon}
        action={emptyState?.action}
        isFiltered={emptyState?.isFiltered}
        onResetFilter={emptyState?.onResetFilter}
      />
    );
  }

  const primaryCol = columns[0];
  const lastCol = columns[columns.length - 1];
  const hasActionCol = columns.length > 1 && isActionColumn(lastCol.title);
  const detailCols = columns.slice(1, hasActionCol ? -1 : undefined);

  const renderCellValue = (col: TableColumn<Entry>, entry: Entry) => {
    const Cell = col.Cell;
    return Cell ? (
      <Cell entry={entry} />
    ) : (
      <span>{String(entry[col.field] ?? "—")}</span>
    );
  };

  return (
    <div className="space-y-3">
      {/* MOBILE VIEW: Lưới thẻ trực quan (< md) */}
      {useMobileCards && (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:hidden">
          {data.map((entry, entryIndex) => (
            <article
              key={entry?.id ?? entryIndex}
              className="flex min-w-0 flex-col justify-between overflow-hidden rounded-xl border border-border bg-card p-3.5 shadow-2xs transition-colors hover:border-primary/35"
            >
              {/* Header: Cột chính đầu tiên */}
              <div className="min-w-0 border-b border-border/60 pb-2.5">
                {primaryCol.title && (
                  <span className="mb-1 block text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                    {primaryCol.title}
                  </span>
                )}
                <div className="min-w-0 text-sm font-medium text-foreground">
                  {renderCellValue(primaryCol, entry)}
                </div>
              </div>

              {/* Body: Các trường thông tin còn lại */}
              {detailCols.length > 0 && (
                <dl className="divide-y divide-border/50 py-1 text-xs">
                  {detailCols.map((col, idx) => (
                    <div
                      key={col.title + idx}
                      className="flex items-start justify-between gap-3 py-2"
                    >
                      <dt className="shrink-0 text-[11px] font-medium text-muted-foreground">
                        {col.title}
                      </dt>
                      <dd className="min-w-0 text-right text-foreground">
                        {renderCellValue(col, entry)}
                      </dd>
                    </div>
                  ))}
                </dl>
              )}

              {/* Footer: Các nút thao tác (nếu có) */}
              {hasActionCol && (
                <div className="mt-auto flex items-center justify-end gap-1.5 border-t border-border/60 pt-2.5">
                  {renderCellValue(lastCol, entry)}
                </div>
              )}
            </article>
          ))}
        </div>
      )}

      {/* DESKTOP VIEW: Bảng chuẩn (md+ hoặc khi mobileLayout="table") */}
      <div
        className={cn(
          "overflow-hidden rounded-xl border border-border bg-card shadow-2xs",
          useMobileCards && "hidden md:block",
        )}
      >
        <TableElement>
          <TableHeader>
            <TableRow>
              {columns.map((column, index) => (
                <TableHead
                  key={column.title + index}
                  className={column.className}
                >
                  {column.title}
                </TableHead>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody>
            {data.map((entry, entryIndex) => (
              <TableRow key={entry?.id ?? entryIndex}>
                {columns.map(({ Cell, field, title, className }, columnIndex) => (
                  <TableCell key={title + columnIndex} className={className}>
                    {Cell ? (
                      <Cell entry={entry} />
                    ) : (
                      <span>{String(entry[field] ?? "—")}</span>
                    )}
                  </TableCell>
                ))}
              </TableRow>
            ))}
          </TableBody>
        </TableElement>

        {pagination && pagination.totalPages > 1 && (
          <div className="border-t border-border bg-muted/20 px-4 py-2.5">
            <TablePagination {...pagination} />
          </div>
        )}
      </div>

      {/* Pagination riêng cho Mobile Card Grid */}
      {useMobileCards && pagination && pagination.totalPages > 1 && (
        <div className="rounded-xl border border-border bg-card px-3.5 py-2.5 shadow-2xs md:hidden">
          <TablePagination {...pagination} />
        </div>
      )}
    </div>
  );
};
