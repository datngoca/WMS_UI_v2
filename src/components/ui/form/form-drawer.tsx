import * as React from "react";

import { useDisclosure } from "@/hooks/use-disclosure";
import { cn } from "@/utils/cn";

import { Button } from "../button";
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from "../drawer";

type FormDrawerProps = {
  isDone: boolean;
  triggerButton: React.ReactElement;
  submitButton: React.ReactElement;
  title: string;
  description?: string;
  size?: "default" | "lg" | "xl";
  children: React.ReactNode;
};

const sizeClassMap: Record<NonNullable<FormDrawerProps["size"]>, string> = {
  default: "w-full sm:max-w-[500px]",
  lg: "w-full sm:max-w-[680px]",
  xl: "w-full sm:max-w-[860px]",
};

export const FormDrawer = ({
  title,
  description,
  children,
  isDone,
  triggerButton,
  submitButton,
  size = "default",
}: FormDrawerProps) => {
  const { close, open, isOpen } = useDisclosure();

  React.useEffect(() => {
    if (isDone) {
      close();
    }
  }, [isDone, close]);

  return (
    <Drawer
      open={isOpen}
      onOpenChange={(nextOpen) => {
        if (!nextOpen) {
          close();
        } else {
          open();
        }
      }}
    >
      <DrawerTrigger asChild>{triggerButton}</DrawerTrigger>
      <DrawerContent
        className={cn(
          "flex h-full max-w-full flex-col justify-between overflow-x-hidden p-0",
          sizeClassMap[size],
        )}
      >
        <DrawerHeader className="border-b border-border px-4 py-4 text-left sm:px-6">
          <DrawerTitle className="font-display text-lg font-bold">
            {title}
          </DrawerTitle>
          <DrawerDescription className={cn(!description && "sr-only")}>
            {description || title}
          </DrawerDescription>
        </DrawerHeader>

        <div className="min-w-0 flex-1 overflow-y-auto overflow-x-hidden px-4 py-4 sm:px-6 sm:py-5">
          {children}
        </div>

        <DrawerFooter className="border-t border-border bg-muted/30 px-4 py-3.5 sm:px-6">
          <DrawerClose asChild>
            <Button variant="outline" size="sm" type="button">
              Đóng
            </Button>
          </DrawerClose>
          {submitButton}
        </DrawerFooter>
      </DrawerContent>
    </Drawer>
  );
};
