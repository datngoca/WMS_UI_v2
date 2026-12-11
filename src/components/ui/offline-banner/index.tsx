import { WifiOff } from "lucide-react";
import * as React from "react";

export const OfflineBanner = () => {
  const [isOffline, setIsOffline] = React.useState<boolean>(() =>
    typeof navigator !== "undefined" ? !navigator.onLine : false,
  );

  React.useEffect(() => {
    const handleOnline = () => setIsOffline(false);
    const handleOffline = () => setIsOffline(true);

    window.addEventListener("online", handleOnline);
    window.addEventListener("offline", handleOffline);
    return () => {
      window.removeEventListener("online", handleOnline);
      window.removeEventListener("offline", handleOffline);
    };
  }, []);

  if (!isOffline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="flex items-center justify-center gap-2 bg-warning px-4 py-2 text-xs font-medium text-warning-foreground"
    >
      <WifiOff className="size-3.5 shrink-0" aria-hidden="true" />
      <span>
        Mất kết nối mạng — Đang hiển thị dữ liệu đã lưu tạm. Hệ thống sẽ tự đồng bộ lại khi có kết nối.
      </span>
    </div>
  );
};
