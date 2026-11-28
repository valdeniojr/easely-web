"use client";

import { useEffect, useId, useRef, useState } from "react";
import { CaretDownIcon, CheckIcon } from "@phosphor-icons/react";

interface Option {
  label: string;
  value: string;
}

interface SelectProps {
  label?: string;
  name?: string;
  options: Option[];
  placeholder?: string;
  value?: string;
  onChange?: (value: string) => void;
  disabled?: boolean;
  className?: string;
}

export function Select({
  label,
  name,
  options,
  placeholder = "Selecione",
  value,
  onChange,
  disabled,
  className,
}: SelectProps) {
  const generatedId = useId();

  const [isOpen, setIsOpen] = useState(false);
  const [internalValue, setInternalValue] = useState(value ?? "");

  const containerRef = useRef<HTMLDivElement>(null);

  const currentValue = value ?? internalValue;
  const selected = options.find((option) => option.value === currentValue);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);

    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  function handleSelect(option: Option) {
    if (value === undefined) setInternalValue(option.value);
    onChange?.(option.value);
    setIsOpen(false);
  }

  return (
    <div
      ref={containerRef}
      className={`flex flex-col gap-2 ${className ?? ""}`}
    >
      {label && (
        <label
          htmlFor={generatedId}
          className="text-foreground text-sm font-medium"
        >
          {label}
        </label>
      )}

      <div className="relative">
        {name && <input type="hidden" name={name} value={currentValue} />}

        <button
          id={generatedId}
          type="button"
          disabled={disabled}
          aria-haspopup="listbox"
          aria-expanded={isOpen}
          onClick={() => setIsOpen((prev) => !prev)}
          className={`border-input bg-background focus:border-primary focus:ring-primary/10 flex h-14 w-full items-center justify-between rounded-xl border px-4 py-3 text-sm transition-colors outline-none focus:ring-4 disabled:cursor-not-allowed disabled:opacity-50`}
        >
          <span
            className={selected ? "text-foreground" : "text-muted-foreground"}
          >
            {selected ? selected.label : placeholder}
          </span>

          <CaretDownIcon
            size={20}
            className={`text-muted-foreground transition-transform duration-200 ${
              isOpen ? "rotate-180" : ""
            }`}
          />
        </button>

        {isOpen && (
          <div className="bg-popover border-border absolute z-20 mt-2 w-full overflow-hidden rounded-2xl border shadow-lg">
            <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
              {options.map((option) => {
                const isSelected = option.value === currentValue;

                return (
                  <li
                    key={option.value}
                    role="option"
                    aria-selected={isSelected}
                  >
                    <button
                      type="button"
                      onClick={() => handleSelect(option)}
                      className={`text-popover-foreground hover:bg-accent flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition-colors ${
                        isSelected ? "bg-accent font-medium" : ""
                      } `}
                    >
                      <span>{option.label}</span>

                      {isSelected && (
                        <CheckIcon
                          size={18}
                          weight="bold"
                          className="text-primary"
                        />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
        )}
      </div>
    </div>
  );
}
