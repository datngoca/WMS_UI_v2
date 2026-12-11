import { Boxes, CheckCircle2, ShieldCheck } from "lucide-react";
import * as React from "react";

import { Head } from "@/components/seo";
import { Link } from "@/components/ui/link";
import { paths } from "@/config/paths";

type AuthLayoutProps = {
  title: string;
  subtitle: string;
  children: React.ReactNode;
};

export const AuthLayout = ({ title, subtitle, children }: AuthLayoutProps) => {
  return (
    <>
      <Head title={title} />
      <div className="grid min-h-screen w-full bg-background lg:grid-cols-12">
        {/* Brand / Telemetry Side */}
        <aside className="relative hidden flex-col justify-between overflow-hidden border-r border-border bg-card p-10 lg:col-span-5 lg:flex">
          <div className="flex items-center gap-3">
            <div className="flex size-10 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
              <Boxes className="size-5" aria-hidden="true" />
            </div>
            <div>
              <span className="font-display text-lg font-extrabold tracking-tight text-foreground">
                WMS Ledger
              </span>
              <p className="font-mono text-[11px] uppercase tracking-wider text-muted-foreground">
                Warehouse Management v2
              </p>
            </div>
          </div>

          <div className="my-auto max-w-md space-y-6">
            <div className="inline-flex items-center gap-2 rounded-md border border-primary/20 bg-primary/10 px-3 py-1 font-mono text-xs font-medium text-primary">
              <ShieldCheck className="size-3.5" aria-hidden="true" />
              <span>Hệ thống kiểm soát tồn kho thời gian thực</span>
            </div>

            <h2 className="font-display text-3xl font-bold tracking-tight text-foreground leading-tight">
              Điều phối danh mục, tồn kho và đơn xuất bán trên một sổ cái chuẩn xác.
            </h2>

            <ul className="space-y-3 text-sm text-muted-foreground">
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Tự động sinh mã <code className="font-mono text-foreground">SKU</code>, quản lý đa đơn vị tính và quy đổi giá bán.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Ghi nhận phiếu nhập/xuất kho và tự động hoàn tồn khi hủy đơn hàng.</span>
              </li>
              <li className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-primary" aria-hidden="true" />
                <span>Cảnh báo ngưỡng tồn kho thấp giúp bổ sung hàng hóa kịp thời.</span>
              </li>
            </ul>
          </div>

          <div className="flex items-center justify-between border-t border-border pt-5 text-xs text-muted-foreground">
            <span>WMS Enterprise Logistics</span>
            <Link
              to={paths.shop.getHref()}
              className="font-medium text-primary hover:underline"
            >
              Xem gian hàng sản phẩm →
            </Link>
          </div>
        </aside>

        {/* Form Side */}
        <main className="flex flex-col items-center justify-center px-4 py-10 sm:px-8 lg:col-span-7">
          <div className="w-full max-w-md space-y-6">
            <div className="flex items-center gap-2.5 lg:hidden">
              <div className="flex size-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
                <Boxes className="size-4.5" aria-hidden="true" />
              </div>
              <span className="font-display text-base font-bold text-foreground">
                WMS Ledger
              </span>
            </div>

            <div className="rounded-2xl border border-border bg-card p-6 sm:p-8 shadow-2xs">
              <div className="mb-6 space-y-1">
                <h1 className="font-display text-2xl font-bold tracking-tight text-foreground">
                  {title}
                </h1>
                <p className="text-sm text-muted-foreground">{subtitle}</p>
              </div>
              {children}
            </div>
          </div>
        </main>
      </div>
    </>
  );
};
