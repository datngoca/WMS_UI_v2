import { Compass, Home } from "lucide-react";
import { useNavigate } from "react-router-dom";

import { Button } from "@/components/ui/button";
import { paths } from "@/config/paths";

const NotFoundRoute = () => {
  const navigate = useNavigate();

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-background px-4 text-center">
      <div className="mb-4 flex size-16 items-center justify-center rounded-2xl border border-border bg-card text-primary shadow-2xs">
        <Compass className="size-8" aria-hidden="true" />
      </div>
      <p className="font-mono text-sm font-semibold uppercase tracking-widest text-primary">
        Lỗi 404
      </p>
      <h1 className="mt-1 font-display text-2xl sm:text-3xl font-bold text-foreground">
        Không tìm thấy trang yêu cầu
      </h1>
      <p className="mt-2 max-w-md text-sm text-muted-foreground">
        Đường dẫn bạn truy cập không tồn tại hoặc đã được di chuyển sang phân hệ khác.
      </p>
      <Button
        className="mt-6"
        icon={<Home className="size-4" />}
        onClick={() => navigate(paths.app.dashboard.getHref(), { replace: true })}
      >
        Về Bảng điều khiển
      </Button>
    </div>
  );
};

export default NotFoundRoute;
