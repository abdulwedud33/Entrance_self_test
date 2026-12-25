"use client";

import * as React from "react";
import { Eye, EyeOff } from "lucide-react";
import { cn } from "@/lib/utils";
import { useI18n } from "@/hooks/use-i18n";

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {}

/** Password fields get a button that shows what was typed. */
const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    const { t } = useI18n();
    const [visible, setVisible] = React.useState(false);
    const password = type === "password";
    const field = (
      <input
        type={password && visible ? "text" : type}
        className={cn(
          "tap flex h-10 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm ring-offset-background transition-[border-color,box-shadow] duration-200 file:border-0 file:bg-transparent file:text-sm file:font-medium placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50",
          className,
          password && "pr-11 [&::-ms-reveal]:hidden"
        )}
        ref={ref}
        {...(password && { autoCapitalize: "none", autoCorrect: "off", spellCheck: false })}
        {...props}
      />
    );
    if (!password) return field;

    const label = t(visible ? "Hide password" : "Show password");
    return (
      <div className="relative">
        {field}
        <button
          type="button" aria-label={label} title={label}
          onPointerDown={(e) => e.preventDefault()} onMouseDown={(e) => e.preventDefault()} // Keeps the phone keyboard open
          onClick={() => setVisible(!visible)}
          className="absolute inset-y-0 right-0 flex w-11 items-center justify-center rounded-md text-current opacity-80 hover:opacity-100 focus-visible:opacity-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {visible ? <EyeOff className="h-5 w-5" aria-hidden /> : <Eye className="h-5 w-5" aria-hidden />}
        </button>
      </div>
    );
  }
);
Input.displayName = "Input";

export { Input };
