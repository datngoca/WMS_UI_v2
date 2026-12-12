// @refresh reset
import { QueryClient } from "@tanstack/react-query";
import * as React from "react";
import {
  createBrowserRouter,
  Navigate,
  useRouteError,
} from "react-router-dom";

import { paths } from "@/config/paths";
import AppRoot, {
  ErrorBoundary as AppRootErrorBoundary,
} from "./routes/app/root";

const CHUNK_RELOAD_KEY = "wms_chunk_reload_at";

const isChunkLoadError = (err: unknown): boolean => {
  const msg =
    err instanceof Error ? err.message : typeof err === "string" ? err : "";
  return (
    msg.includes("Failed to fetch dynamically imported module") ||
    msg.includes("Importing a module script failed") ||
    msg.includes("Loading chunk") ||
    msg.includes("ChunkLoadError")
  );
};

// Tự động reload 1 lần khi bản build mới trên server vừa thay đổi hash chunk JS
const lazyImport = <T,>(importer: () => Promise<T>): Promise<T> =>
  importer().catch((err) => {
    if (typeof window !== "undefined" && isChunkLoadError(err)) {
      const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
        return new Promise<T>(() => {});
      }
    }
    throw err;
  });

export const HydrateFallback = () => (
  <div className="flex h-screen w-full items-center justify-center bg-background">
    <div className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
  </div>
);

export const GlobalRouteErrorBoundary = () => {
  const error = useRouteError();
  const isChunkErr = isChunkLoadError(error);

  React.useEffect(() => {
    if (isChunkErr && typeof window !== "undefined") {
      const last = Number(sessionStorage.getItem(CHUNK_RELOAD_KEY) || "0");
      if (Date.now() - last > 10_000) {
        sessionStorage.setItem(CHUNK_RELOAD_KEY, String(Date.now()));
        window.location.reload();
      }
    }
  }, [isChunkErr]);

  return (
    <div className="flex h-dvh w-full flex-col items-center justify-center bg-background px-6 text-center text-foreground">
      <div className="w-full max-w-sm space-y-4 rounded-2xl border border-border bg-card p-6 shadow-sm">
        <h1 className="font-display text-lg font-bold">
          {isChunkErr ? "Đã có phiên bản mới" : "Không thể tải trang"}
        </h1>
        <p className="text-xs leading-relaxed text-muted-foreground">
          {isChunkErr
            ? "Ứng dụng vừa được cập nhật phiên bản mới. Vui lòng tải lại để tiếp tục sử dụng mượt mà."
            : "Đã xảy ra sự cố khi tải dữ liệu. Vui lòng kiểm tra kết nối mạng và thử lại."}
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="inline-flex h-10 w-full cursor-pointer items-center justify-center rounded-lg bg-primary px-4 text-sm font-semibold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Tải lại ứng dụng
        </button>
      </div>
    </div>
  );
};

// eslint-disable-next-line react-refresh/only-export-components
export const convert =
  (queryClient: QueryClient) =>
  (m: {
    clientLoader?: (qc: QueryClient) => unknown;
    clientAction?: (qc: QueryClient) => unknown;
    default: React.ComponentType;
    [key: string]: unknown;
  }) => {
    const { clientLoader, clientAction, default: Component, ...rest } = m;
    return {
      ...rest,
      loader: clientLoader?.(queryClient) as never,
      action: clientAction?.(queryClient) as never,
      Component,
    };
  };

// eslint-disable-next-line react-refresh/only-export-components
export const createAppRouter = (queryClient: QueryClient) =>
  createBrowserRouter([
    {
      path: paths.home.path,
      errorElement: <GlobalRouteErrorBoundary />,
      element: <Navigate to={paths.shop.getHref()} replace />,
    },
    {
      path: paths.shop.path,
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/shop")).then(convert(queryClient)),
    },
    {
      path: paths.shopCategory.path,
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/shop")).then(convert(queryClient)),
    },
    {
      path: paths.shopProduct.path,
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/shop-product")).then(
          convert(queryClient),
        ),
    },
    {
      path: paths.auth.register.path,
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/auth/register")).then(
          convert(queryClient),
        ),
    },
    {
      path: paths.auth.login.path,
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/auth/login")).then(
          convert(queryClient),
        ),
    },
    {
      path: paths.app.root.path,
      element: <AppRoot />,
      errorElement: <AppRootErrorBoundary />,
      HydrateFallback,
      children: [
        {
          index: true,
          element: <Navigate to={paths.app.dashboard.getHref()} replace />,
        },
        {
          path: paths.app.dashboard.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/dashboard")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.account.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/account")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.product.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/product")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.inventory.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/inventory")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.order.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/order")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.pos.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/pos")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.customer.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/customer")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.category.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/category")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.unit.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/unit")).then(
              convert(queryClient),
            ),
        },
        {
          path: paths.app.profile.path,
          lazy: () =>
            lazyImport(() => import("./routes/app/profile")).then(
              convert(queryClient),
            ),
        },
      ],
    },
    {
      path: "*",
      errorElement: <GlobalRouteErrorBoundary />,
      lazy: () =>
        lazyImport(() => import("./routes/not-found")).then(
          convert(queryClient),
        ),
    },
  ]);
