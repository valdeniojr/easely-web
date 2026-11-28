"use client";

import { createClient } from "@/lib/supabase/client";
import { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";

import { CaretDownIcon, GearSixIcon, SignOutIcon } from "@phosphor-icons/react";

interface MenuOption {
  label: string;
  icon: React.ElementType;
  onClick?: () => void | Promise<void>;
  danger?: boolean;
}

export function UserMenu() {
  const [name, setName] = useState("Administrador");
  const initials = name.slice(0, 2).toUpperCase();
  const router = useRouter();
  const [isOpen, setIsOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  function handleNavigate(path: string) {
    router.push(path);
  }

  const optionsMenu: MenuOption[] = [
    {
      label: "Configurações",
      icon: GearSixIcon,
      onClick: () => handleNavigate("/settings"),
    },
    {
      label: "Sair",
      icon: SignOutIcon,
      danger: true,
      onClick: async () => {
        const supabase = createClient();
        const { error } = await supabase.auth.signOut();

        if (!error) {
          router.replace("/sign-in");
          router.refresh();
        }
      },
    },
  ];

  useEffect(() => {
    const supabase = createClient();
    void supabase
      .from("profiles")
      .select("full_name")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.full_name) setName(data.full_name);
      });

    function handleClickOutside(event: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setIsOpen(false);
      }
    }

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  async function handleOptionClick(option: MenuOption) {
    await option.onClick?.();
    setIsOpen(false);
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        className="hover:bg-accent flex items-center gap-3 rounded-xl px-3 py-2 transition-colors"
      >
        <div className="bg-primary flex size-9 shrink-0 items-center justify-center rounded-full">
          <span className="text-primary-foreground text-xs font-semibold">
            {initials}
          </span>
        </div>

        <span className="text-foreground hidden text-sm font-medium sm:block">
          {name}
        </span>

        <CaretDownIcon
          size={16}
          weight="bold"
          className={
            isOpen
              ? "text-muted-foreground transition-transform duration-200 rotate-180"
              : "text-muted-foreground transition-transform duration-200"
          }
        />
      </button>

      {isOpen && (
        <div className="bg-popover border-border absolute top-full right-0 z-50 mt-2 min-w-56 overflow-hidden rounded-xl border p-1 shadow-lg">
          <ul role="menu">
            {optionsMenu.map((option) => {
              const Icon = option.icon;

              return (
                <li key={option.label} role="none">
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleOptionClick(option)}
                    className={
                      option.danger
                        ? "text-destructive hover:bg-destructive/10 flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors"
                        : "text-muted-foreground hover:bg-accent flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left text-sm font-medium transition-colors"
                    }
                  >
                    <Icon size={18} weight="bold" className="shrink-0" />
                    <span>{option.label}</span>
                  </button>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
