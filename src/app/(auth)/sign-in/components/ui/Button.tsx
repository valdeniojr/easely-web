"use client";

import { ButtonHTMLAttributes, ReactNode } from "react";
import { CircleNotchIcon } from "@phosphor-icons/react";

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  isLoading?: boolean;
  icon?: ReactNode;
}

export function Button({
  label,
  isLoading = false,
  icon,
  type = "button",
  disabled,
  className,
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || isLoading}
      aria-busy={isLoading}
      className={`bg-primary text-primary-foreground hover:bg-primary/90 focus-visible:ring-ring ring-offset-background inline-flex h-14 w-full items-center justify-center gap-2 rounded-xl px-8 text-sm font-medium whitespace-nowrap transition-colors focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:size-4 [&_svg]:shrink-0 ${className ?? ""} `}
      {...props}
    >
      {isLoading ? (
        <>
          <CircleNotchIcon className="animate-spin" />
          <span>Carregando...</span>
        </>
      ) : (
        <>
          {icon}
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
