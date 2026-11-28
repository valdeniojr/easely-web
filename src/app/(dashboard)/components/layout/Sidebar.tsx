"use client";

import Image from "next/image";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { createClient } from "@/lib/supabase/client";

import {
  BellRingingIcon,
  GearSixIcon,
  HouseIcon,
  ReceiptIcon,
  UserIcon,
  XIcon,
} from "@phosphor-icons/react";

import Logo from "@/assets/logo.svg";

const tabs = [
  {
    id: 1,
    icon: HouseIcon,
    label: "Overview",
    href: "/overview",
  },
  {
    id: 2,
    icon: UserIcon,
    label: "Alunos",
    href: "/students",
  },
  {
    id: 3,
    icon: ReceiptIcon,
    label: "Pagamentos",
    href: "/payments",
  },
  {
    id: 4,
    icon: BellRingingIcon,
    label: "Lembretes",
    href: "/reminders",
  },
  {
    id: 5,
    icon: GearSixIcon,
    label: "Configurações",
    href: "/settings",
  },
];

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();
  const [name, setName] = useState("Administrador");
  const initials = name.slice(0, 2).toUpperCase();

  useEffect(() => {
    const supabase = createClient();
    void supabase
      .from("profiles")
      .select("full_name")
      .maybeSingle()
      .then(({ data }) => {
        if (data?.full_name) setName(data.full_name);
      });
  }, []);

  return (
    <>
      {/* Overlay mobile */}
      <div
        aria-hidden="true"
        onClick={onClose}
        className={`fixed inset-0 z-40 bg-black/30 backdrop-blur-sm transition-opacity duration-300 md:hidden ${
          isOpen
            ? "pointer-events-auto opacity-100"
            : "pointer-events-none opacity-0"
        }`}
      />

      <aside
        className={`border-border bg-sidebar-background fixed inset-y-0 left-0 z-50 w-72 border-r shadow-xl shadow-black/10 transition-transform duration-300 ease-out md:sticky md:top-0 md:h-screen md:w-fit md:translate-x-0 md:shadow-none ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex h-full flex-col px-5 py-6 md:items-center md:px-8 md:py-9">
          <div className="border-border flex items-center justify-between border-b pb-5 md:block md:pb-0 md:border-hidden">
            <Image src={Logo} alt="Easely" priority />

            <button
              type="button"
              onClick={onClose}
              aria-label="Fechar menu"
              className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-9 items-center justify-center rounded-lg transition-colors md:hidden"
            >
              <XIcon size={18} weight="bold" />
            </button>
          </div>

          <nav className="mt-10 flex-1 md:mt-0 md:flex md:items-center">
            <ul className="flex flex-col gap-2 md:gap-10 lg:gap-12">
              {tabs.map((tab) => {
                const Icon = tab.icon;
                const isActive = pathname === tab.href;

                return (
                  <li key={tab.id} className="group relative">
                    <Link
                      href={tab.href}
                      onClick={onClose}
                      aria-current={isActive ? "page" : undefined}
                      className={`relative flex items-center gap-3 rounded-lg p-3 transition-colors md:justify-center md:rounded-lg md:p-2 md:hover:bg-transparent ${
                        isActive
                          ? "bg-accent text-primary md:bg-transparent"
                          : "text-muted-foreground hover:bg-accent/60 hover:text-foreground md:hover:text-primary"
                      }`}
                    >
                      <span
                        className={`bg-primary absolute top-1/2 left-0 hidden h-5 w-0.5 -translate-y-1/2 rounded-full transition-transform duration-300 md:-left-8.5 md:block ${
                          isActive
                            ? "scale-100"
                            : "scale-0 group-hover:scale-100"
                        }`}
                      />

                      <Icon size={20} weight="bold" className="shrink-0" />

                      <span className="text-sm font-medium md:hidden">
                        {tab.label}
                      </span>

                      <span className="bg-popover text-popover-foreground border-border pointer-events-none absolute left-full z-50 ml-3 hidden rounded-md border px-3 py-2 text-sm font-medium whitespace-nowrap opacity-0 shadow-sm transition-opacity duration-200 group-hover:opacity-100 md:block">
                        {tab.label}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="border-border mt-auto flex items-center gap-3 border-t pt-5 md:border-none md:pt-0">
            <div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full">
              <span className="text-primary-foreground text-sm font-medium">
                {initials}
              </span>
            </div>

            <div className="min-w-0 md:hidden">
              <p className="text-foreground truncate text-sm font-medium">
                {name}
              </p>

              <p className="text-muted-foreground text-xs">Minha conta</p>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
