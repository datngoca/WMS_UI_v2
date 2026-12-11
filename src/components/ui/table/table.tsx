import * as React from "react";

import { cn } from "@/utils/cn";
import { EmptyState, type EmptyStateProps } from "../empty-state";
import { TableSkeleton } from "../skeleton";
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
    className={cn("border-b border-border bg-muted/40 [&_tr]:border-b", className)}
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
};

export const Table = <Entry extends { id?: number | string }>({
  data,
  columns,
  pagination,
  isLoading = false,
  emptyState,
}: TableProps<Entry>) => {
  if (isLoading) {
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

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-2xs">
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
  );
};
