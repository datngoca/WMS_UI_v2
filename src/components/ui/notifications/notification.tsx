import { useEffect } from "react";
import { Info, CircleAlert, CircleX, CircleCheck, X } from "lucide-react";

const icons = {
  info: <Info className="size-5 text-info" aria-hidden="true" />,
  success: <CircleCheck className="size-5 text-success" aria-hidden="true" />,
  warning: <CircleAlert className="size-5 text-warning" aria-hidden="true" />,
  error: <CircleX className="size-5 text-destructive" aria-hidden="true" />,
};

export type NotificationProps = {
  notification: {
    id: string;
    type: keyof typeof icons;
    title: string;
    message?: string;
  };
  onDismiss: (id: string) => void;
};

export const Notification = ({
  notification: { id, type, title, message },
  onDismiss,
}: NotificationProps) => {
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(id), 4500);
    return () => clearTimeout(timer);
  }, [id, onDismiss]);

  return (
    <div className="pointer-events-auto w-full max-w-sm overflow-hidden rounded-xl border border-border bg-card shadow-lg">
      <div className="p-3.5" role="alert" aria-label={title}>
        <div className="flex items-start gap-3">
          <div className="mt-0.5 shrink-0">{icons[type]}</div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold text-foreground">{title}</p>
            {message && (
              <p className="mt-0.5 text-xs text-muted-foreground leading-relaxed">
                {message}
              </p>
            )}
          </div>
          <button
            type="button"
            className="inline-flex cursor-pointer rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            onClick={() => onDismiss(id)}
            aria-label="Đóng thông báo"
          >
            <X className="size-4" aria-hidden="true" />
          </button>
        </div>
      </div>
    </div>
  );
};
