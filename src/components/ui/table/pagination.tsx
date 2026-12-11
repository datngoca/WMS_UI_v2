import { ChevronLeftIcon, ChevronRightIcon, EllipsisIcon } from "lucide-react";
import React from "react";

import { type ButtonProps, buttonVariants } from "@/components/ui/button";
import { cn } from "@/utils/cn";

import { Link } from "../link";

const Pagination = ({ className, ...props }: React.ComponentProps<"nav">) => (
  <nav
    role="navigation"
    aria-label="Phân trang danh sách"
    className={cn("flex w-full items-center justify-between gap-2", className)}
    {...props}
  />
);
Pagination.displayName = "Pagination";

const PaginationContent = ({
  className,
  ref,
  ...props
}: React.ComponentProps<"ul">) => (
  <ul
    ref={ref}
    className={cn("flex flex-row items-center gap-1", className)}
    {...props}
  />
);

const PaginationItem = ({
  className,
  ref,
  ...props
}: React.ComponentProps<"li">) => (
  <li ref={ref} className={cn("", className)} {...props} />
);
PaginationItem.displayName = "PaginationItem";

type PaginationLinkProps = {
  isActive?: boolean;
} & Pick<ButtonProps, "size"> &
  React.ComponentProps<"a">;

const PaginationLink = ({
  className,
  isActive,
  size = "sm",
  children,
  href,
  ...props
}: PaginationLinkProps) => (
  <Link
    to={href as string}
    aria-current={isActive ? "page" : undefined}
    className={cn(
      buttonVariants({ variant: isActive ? "default" : "ghost", size }),
      "h-8 min-w-8 px-2.5 font-mono text-xs tabular-nums no-underline",
      className,
    )}
    {...props}
  >
    {children}
  </Link>
);
PaginationLink.displayName = "PaginationLink";

const PaginationPrevious = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label="Trang trước"
    size="sm"
    className={cn("gap-1 px-2.5 font-sans", className)}
    {...props}
  >
    <ChevronLeftIcon className="size-3.5" />
    <span>Trước</span>
  </PaginationLink>
);
PaginationPrevious.displayName = "PaginationPrevious";

const PaginationNext = ({
  className,
  ...props
}: React.ComponentProps<typeof PaginationLink>) => (
  <PaginationLink
    aria-label="Trang tiếp"
    size="sm"
    className={cn("gap-1 px-2.5 font-sans", className)}
    {...props}
  >
    <span>Sau</span>
    <ChevronRightIcon className="size-3.5" />
  </PaginationLink>
);
PaginationNext.displayName = "PaginationNext";

const PaginationEllipsis = ({
  className,
  ...props
}: React.ComponentProps<"span">) => (
  <span
    aria-hidden
    className={cn("flex size-8 items-center justify-center text-muted-foreground", className)}
    {...props}
  >
    <EllipsisIcon className="size-4" />
    <span className="sr-only">Các trang khác</span>
  </span>
);
PaginationEllipsis.displayName = "PaginationEllipsis";

export {
  Pagination,
  PaginationContent,
  PaginationLink,
  PaginationItem,
  PaginationPrevious,
  PaginationNext,
  PaginationEllipsis,
};

export type TablePaginationProps = {
  totalPages: number;
  currentPage: number;
  rootUrl: string;
  totalItems?: number;
};

export const TablePagination = ({
  totalPages,
  currentPage,
  rootUrl,
  totalItems,
}: TablePaginationProps) => {
  const createHref = (page: number) => {
    const separator = rootUrl.includes("?") ? "&" : "?";
    return `${rootUrl}${separator}page=${page}`;
  };

  return (
    <Pagination>
      <div className="text-xs text-muted-foreground">
        Trang <span className="font-mono font-semibold text-foreground">{currentPage}</span> /{" "}
        <span className="font-mono font-semibold text-foreground">{totalPages}</span>
        {typeof totalItems === "number" && (
          <span>
            {" "}
            — Tổng <span className="font-mono font-semibold text-foreground">{totalItems}</span> bản ghi
          </span>
        )}
      </div>
      <PaginationContent>
        {currentPage > 1 && (
          <PaginationItem>
            <PaginationPrevious href={createHref(currentPage - 1)} />
          </PaginationItem>
        )}

        {currentPage > 2 && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}

        {currentPage > 1 && (
          <PaginationItem>
            <PaginationLink href={createHref(currentPage - 1)}>
              {currentPage - 1}
            </PaginationLink>
          </PaginationItem>
        )}

        <PaginationItem>
          <PaginationLink isActive href={createHref(currentPage)}>
            {currentPage}
          </PaginationLink>
        </PaginationItem>

        {totalPages > currentPage && (
          <PaginationItem>
            <PaginationLink href={createHref(currentPage + 1)}>
              {currentPage + 1}
            </PaginationLink>
          </PaginationItem>
        )}

        {totalPages > currentPage + 1 && (
          <PaginationItem>
            <PaginationEllipsis />
          </PaginationItem>
        )}

        {totalPages > currentPage && (
          <PaginationItem>
            <PaginationNext href={createHref(currentPage + 1)} />
          </PaginationItem>
        )}
      </PaginationContent>
    </Pagination>
  );
};
