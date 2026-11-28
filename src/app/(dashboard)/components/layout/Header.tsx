"use client";

import { ListIcon } from "@phosphor-icons/react";

import { WorkspaceSwitcher } from "../ui/WorkspaceSwitcher";
import { UserMenu } from "../ui/UserMenu";

interface HeaderProps {
  onOpenSidebar: () => void;
}

export function Header({ onOpenSidebar }: HeaderProps) {
  return (
    <header className="border-border border-b pb-4">
      <div className="flex items-center justify-between gap-6">
        <div className="flex min-w-0 items-center gap-3">
          <button
            type="button"
            onClick={onOpenSidebar}
            aria-label="Abrir menu"
            className="text-muted-foreground hover:bg-accent hover:text-foreground flex size-9 shrink-0 items-center justify-center rounded-lg transition-colors md:hidden"
          >
            <ListIcon size={20} weight="bold" />
          </button>

          <WorkspaceSwitcher />
        </div>

        <UserMenu />
      </div>
    </header>
  );
}
