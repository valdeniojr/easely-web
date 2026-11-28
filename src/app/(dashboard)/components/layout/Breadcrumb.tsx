"use client";

import { usePathname } from "next/navigation";

const routeLabels: Record<string, string> = {
  overview: "Visão geral",
  students: "Alunos",
  payments: "Pagamentos",
  reminders: "Lembretes",
  settings: "Configurações",
  "my-account": "Minha conta",
};

function formatSegment(segment: string) {
  return (
    routeLabels[segment] ??
    segment.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase())
  );
}

export function Breadcrumb() {
  const pathname = usePathname();

  const segments = pathname.split("/").filter(Boolean).map(formatSegment);

  return (
    <div className="flex items-center gap-2 text-sm">
      <span className="text-muted-foreground">Dashboard</span>

      {segments.map((segment, index) => (
        <div key={`${segment}-${index}`} className="flex items-center gap-2">
          <span className="text-muted-foreground/60">/</span>

          <span
            className={
              index === segments.length - 1
                ? "text-foreground font-medium"
                : "text-muted-foreground"
            }
          >
            {segment}
          </span>
        </div>
      ))}
    </div>
  );
}
