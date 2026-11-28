"use client";

import type { Icon } from "@phosphor-icons/react";

export type CardProps = {
  title: string;
  value: string;
  information?: string;
  icon?: Icon;
  loading?: boolean;
};

export function Card({ title, value, information, icon: Icon, loading = false }: CardProps) {
  return (
    <div className="border-border text-card-foreground flex flex-col rounded-xl border p-4 sm:p-6">
      <div className="flex items-center justify-between">
        <p className="text-muted-foreground mb-1 text-xs font-medium sm:mb-2 sm:text-sm">
          {title}
        </p>

        {Icon && <Icon className="text-accent-foreground" weight="bold" size={18} />}
      </div>

      <div className="flex items-baseline gap-3">
        <h2 aria-label={loading ? "Carregando" : undefined} className={loading ? "skeleton mt-2 h-8 w-28 rounded-md sm:h-10" : "text-foreground truncate text-2xl font-semibold tabular-nums sm:text-3xl lg:text-4xl"}>
          {value}
        </h2>
        {information && (
          <p className="text-muted-foreground text-sm font-medium">
            {information}
          </p>
        )}
      </div>
    </div>
  );
}
