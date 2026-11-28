"use client";

import { InputHTMLAttributes, useId, useState } from "react";
import { EyeIcon, EyeClosedIcon } from "@phosphor-icons/react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
}

export function Input({
  label,
  type = "text",
  id,
  className,
  ...props
}: InputProps) {
  const generatedId = useId();
  const inputId = id ?? generatedId;

  const isPassword = type === "password";
  const [showPassword, setShowPassword] = useState(false);

  return (
    <div className="flex flex-col gap-2">
      {label && (
        <label
          htmlFor={inputId}
          className="text-foreground text-sm font-medium"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <input
          id={inputId}
          type={isPassword && showPassword ? "text" : type}
          className={`border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary/10 flex h-14 w-full rounded-xl border px-4 py-3 text-sm transition-colors outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${isPassword ? "pr-12" : ""} ${className ?? ""} `}
          {...props}
        />

        {isPassword && (
          <button
            type="button"
            onClick={() => setShowPassword((prev) => !prev)}
            aria-label={showPassword ? "Ocultar senha" : "Mostrar senha"}
            aria-pressed={showPassword}
            className="text-muted-foreground hover:text-foreground focus-visible:text-primary absolute top-1/2 right-4 -translate-y-1/2 transition-colors focus-visible:outline-none"
          >
            {showPassword ? <EyeIcon size={20} /> : <EyeClosedIcon size={20} />}
          </button>
        )}
      </div>
    </div>
  );
}
