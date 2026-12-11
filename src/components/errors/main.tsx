import { AlertOctagon, RefreshCw } from "lucide-react";
import { Button } from "../ui/button";

export const MainErrorFallback = () => {
  return (
    <div
      className="flex h-screen flex-col items-center justify-center bg-background px-4 text-center"
      role="alert"
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-destructive/15 text-destructive">
        <AlertOctagon className="size-7" aria-hidden="true" />
      </div>
      <h2 className="font-display text-xl font-bold text-foreground">
        Đã xảy ra sự cố ngoài ý muốn
      </h2>
      <p className="mt-1.5 max-w-md text-sm text-muted-foreground">
        Ứng dụng gặp lỗi không mong muốn trong quá trình hiển thị. Vui lòng tải lại trang để tiếp tục làm việc.
      </p>
      <Button
        className="mt-5"
        icon={<RefreshCw className="size-4" />}
        onClick={() => window.location.assign(window.location.origin)}
      >
        Tải lại ứng dụng
      </Button>
    </div>
  );
};
