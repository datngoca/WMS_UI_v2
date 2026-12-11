import { CircleAlert, Info } from "lucide-react";
import * as React from "react";
import { useEffect } from "react";

import { Button } from "@/components/ui/button";
import { useDisclosure } from "@/hooks/use-disclosure";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "../dialog";

export type ConfirmationDialogProps = {
  triggerButton: React.ReactElement;
  confirmButton: React.ReactElement;
  title: string;
  body?: string;
  cancelButtonText?: string;
  icon?: "danger" | "info";
  isDone?: boolean;
};

export const ConfirmationDialog = ({
  triggerButton,
  confirmButton,
  title,
  body = "",
  cancelButtonText = "Hủy bỏ",
  icon = "danger",
  isDone = false,
}: ConfirmationDialogProps) => {
  const { close, open, isOpen } = useDisclosure();
  const cancelButtonRef = React.useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isDone) {
      close();
    }
  }, [isDone, close]);

  return (
    <Dialog
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          close();
        } else {
          open();
        }
      }}
    >
      <DialogTrigger asChild>{triggerButton}</DialogTrigger>
      <DialogContent className="sm:max-w-[440px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2.5 font-display text-base font-bold">
            {icon === "danger" && (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-destructive/12 text-destructive">
                <CircleAlert className="size-4.5" aria-hidden="true" />
              </span>
            )}
            {icon === "info" && (
              <span className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-info/12 text-info">
                <Info className="size-4.5" aria-hidden="true" />
              </span>
            )}
            <span>{title}</span>
          </DialogTitle>
          <DialogDescription className={body ? "pt-2 text-sm text-muted-foreground leading-relaxed" : "sr-only"}>
            {body || title}
          </DialogDescription>
        </DialogHeader>

        <DialogFooter className="mt-2 gap-2 sm:justify-end">
          <Button
            ref={cancelButtonRef}
            variant="outline"
            size="sm"
            type="button"
            onClick={close}
          >
            {cancelButtonText}
          </Button>
          {confirmButton}
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
};
