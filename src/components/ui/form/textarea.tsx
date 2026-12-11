import * as React from "react";
import { type UseFormRegisterReturn } from "react-hook-form";

import { cn } from "@/utils/cn";

import {
  FieldWrapper,
  type FieldWrapperPassThroughProps,
} from "./field-wrapper";

export type TextareaProps =
  React.TextareaHTMLAttributes<HTMLTextAreaElement> &
    FieldWrapperPassThroughProps & {
      className?: string;
      registration?: Partial<UseFormRegisterReturn>;
    };

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  (
    {
      className,
      label,
      error,
      info,
      description,
      registration,
      id: propId,
      ...props
    },
    ref,
  ) => {
    const generatedId = React.useId();
    const textareaId = propId || generatedId;

    return (
      <FieldWrapper
        id={textareaId}
        label={label}
        error={error}
        info={info}
        description={description}
      >
        <textarea
          id={textareaId}
          aria-invalid={!!error}
          className={cn(
            "flex min-h-[72px] w-full rounded-md border border-input bg-card px-3 py-2 text-sm text-foreground shadow-2xs transition-colors placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
            error && "border-destructive focus-visible:ring-destructive",
            className,
          )}
          ref={ref}
          {...registration}
          {...props}
        />
      </FieldWrapper>
    );
  },
);
Textarea.displayName = "Textarea";

export { Textarea };
