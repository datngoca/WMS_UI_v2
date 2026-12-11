// @refresh reset
import { QueryClient } from "@tanstack/react-query";
import * as React from "react";
import { createBrowserRouter, Navigate } from "react-router-dom";

import { paths } from "@/config/paths";
import AppRoot, { ErrorBoundary as AppRootErrorBoundary } from "./routes/app/root";

export const HydrateFallback = () => (
  <div className="flex h-screen w-full items-center justify-center bg-background">
    <div className="size-8 animate-spin rounded-full border-4 border-muted border-t-primary" />
  </div>
);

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
      element: <Navigate to={paths.shop.getHref()} replace />,
    },
    {
      path: paths.shop.path,
      lazy: () => import("./routes/shop").then(convert(queryClient)),
    },
    {
      path: paths.shopCategory.path,
      lazy: () => import("./routes/shop").then(convert(queryClient)),
    },
    {
      path: paths.shopProduct.path,
      lazy: () => import("./routes/shop-product").then(convert(queryClient)),
    },
    {
      path: paths.auth.register.path,
      lazy: () => import("./routes/auth/register").then(convert(queryClient)),
    },
    {
      path: paths.auth.login.path,
      lazy: () => import("./routes/auth/login").then(convert(queryClient)),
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
            import("./routes/app/dashboard").then(convert(queryClient)),
        },
        {
          path: paths.app.account.path,
          lazy: () => import("./routes/app/account").then(convert(queryClient)),
        },
        {
          path: paths.app.product.path,
          lazy: () => import("./routes/app/product").then(convert(queryClient)),
        },
        {
          path: paths.app.inventory.path,
          lazy: () =>
            import("./routes/app/inventory").then(convert(queryClient)),
        },
        {
          path: paths.app.order.path,
          lazy: () => import("./routes/app/order").then(convert(queryClient)),
        },
        {
          path: paths.app.pos.path,
          lazy: () => import("./routes/app/pos").then(convert(queryClient)),
        },
        {
          path: paths.app.customer.path,
          lazy: () =>
            import("./routes/app/customer").then(convert(queryClient)),
        },
        {
          path: paths.app.category.path,
          lazy: () =>
            import("./routes/app/category").then(convert(queryClient)),
        },
        {
          path: paths.app.unit.path,
          lazy: () => import("./routes/app/unit").then(convert(queryClient)),
        },
        {
          path: paths.app.profile.path,
          lazy: () => import("./routes/app/profile").then(convert(queryClient)),
        },
      ],
    },
    {
      path: "*",
      lazy: () => import("./routes/not-found").then(convert(queryClient)),
    },
  ]);
