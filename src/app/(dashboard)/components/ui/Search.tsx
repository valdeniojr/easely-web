"use client";

import { InputHTMLAttributes, useId, useState } from "react";
import { MagnifyingGlassIcon, XIcon } from "@phosphor-icons/react";

interface SearchProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "onChange" | "value"
> {
  label?: string;
  value?: string;
  onChange?: (value: string) => void;
  wrapperClassName?: string;
}

export function Search({
  label,
  value,
  onChange,
  id,
  className,
  wrapperClassName,
  placeholder = "Buscar...",
  ...props
}: SearchProps) {
  const generatedId = useId();
  const searchId = id ?? generatedId;

  const [internalValue, setInternalValue] = useState("");
  const currentValue = value ?? internalValue;

  function updateValue(nextValue: string) {
    if (value === undefined) setInternalValue(nextValue);
    onChange?.(nextValue);
  }

  return (
    <div className={`flex flex-col gap-2 ${wrapperClassName ?? ""}`}>
      {label && (
        <label
          htmlFor={searchId}
          className="text-foreground text-sm font-medium"
        >
          {label}
        </label>
      )}

      <div className="relative">
        <MagnifyingGlassIcon
          size={20}
          className="text-muted-foreground pointer-events-none absolute top-1/2 left-4 -translate-y-1/2"
        />

        <input
          id={searchId}
          type="search"
          placeholder={placeholder}
          value={currentValue}
          onChange={(e) => updateValue(e.target.value)}
          className={`border-input bg-background text-foreground placeholder:text-muted-foreground focus:border-primary focus:ring-primary/10 h-14 w-full rounded-xl border py-3 pr-12 pl-12 text-sm transition-colors outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50 ${className ?? ""} `}
          {...props}
        />

        {currentValue && (
          <button
            type="button"
            onClick={() => updateValue("")}
            aria-label="Limpar busca"
            className="text-muted-foreground hover:text-foreground focus-visible:text-primary absolute top-1/2 right-4 -translate-y-1/2 transition-colors focus-visible:outline-none"
          >
            <XIcon size={18} />
          </button>
        )}
      </div>
    </div>
  );
}
