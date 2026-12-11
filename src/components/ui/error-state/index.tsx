import { AlertTriangle, RefreshCw } from "lucide-react";

import { cn } from "@/utils/cn";
import { Button } from "../button";

export type ErrorStateProps = {
  title?: string;
  message?: string;
  onRetry?: () => void;
  isRetrying?: boolean;
  className?: string;
};

export const ErrorState = ({
  title = "Không thể tải dữ liệu",
  message = "Đã xảy ra sự cố khi kết nối đến máy chủ kho. Vui lòng kiểm tra kết nối mạng hoặc dịch vụ Backend và thử lại.",
  onRetry,
  isRetrying = false,
  className,
}: ErrorStateProps) => {
  return (
    <div
      role="alert"
      data-slot="error-state"
      className={cn(
        "flex flex-col items-center justify-center rounded-xl border border-destructive/30 bg-destructive/5 px-6 py-12 text-center",
        className,
      )}
    >
      <div className="mb-3 flex size-12 items-center justify-center rounded-xl bg-destructive/15 text-destructive">
        <AlertTriangle className="size-6" aria-hidden="true" />
      </div>
      <h3 className="font-display text-base font-semibold text-foreground">
        {title}
      </h3>
      <p className="mt-1 max-w-md text-sm text-muted-foreground leading-relaxed">
        {message}
      </p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={onRetry}
          isLoading={isRetrying}
          icon={<RefreshCw className="size-4" />}
        >
          Thử lại
        </Button>
      )}
    </div>
  );
};
