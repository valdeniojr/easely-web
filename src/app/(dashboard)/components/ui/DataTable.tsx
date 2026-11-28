"use client";

import type { ReactNode } from "react";

export type DataTableColumn<T> = {
  key: string;
  header: string;
  render: (row: T) => ReactNode;
  className?: string;
  headerClassName?: string;
};

export type DataTableAction<T> = {
  label: string;
  icon: ReactNode;
  onClick: (row: T) => void;
  disabled?: (row: T) => boolean;
  className?: string;
};

export type DataTableMobile<T> = {
  title: (row: T) => ReactNode;
  subtitle?: (row: T) => ReactNode;
  value?: (row: T) => ReactNode;
  avatar?: (row: T) => ReactNode;
};

type DataTableProps<T> = {
  data: T[];
  columns: DataTableColumn<T>[];
  getRowId: (row: T) => string | number;
  actions?: DataTableAction<T>[];
  mobile?: DataTableMobile<T>;
  preview?: boolean;
  previewCount?: number;
  emptyMessage?: string;
};

export function DataTable<T>({
  data,
  columns,
  getRowId,
  actions = [],
  mobile,
  preview = false,
  previewCount = 4,
  emptyMessage = "Nenhum registro encontrado.",
}: DataTableProps<T>) {
  const rows = preview ? data.slice(0, previewCount) : data;

  if (rows.length === 0) {
    return (
      <div className="bg-card border-border rounded-xl border px-6 py-12 text-center">
        <p className="text-muted-foreground text-sm">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-card border-border overflow-hidden rounded-xl border">
      {mobile && (
        <ul className="divide-border flex flex-col divide-y md:hidden">
          {rows.map((row) => (
            <li
              key={getRowId(row)}
              className="flex items-center gap-3 px-4 py-4"
            >
              {mobile.avatar && (
                <div className="shrink-0">{mobile.avatar(row)}</div>
              )}

              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <span className="text-foreground truncate text-sm font-medium">
                  {mobile.title(row)}
                </span>

                {mobile.subtitle && (
                  <span className="text-muted-foreground truncate text-xs">
                    {mobile.subtitle(row)}
                  </span>
                )}
              </div>

              {mobile.value && (
                <div className="text-foreground shrink-0 text-sm font-medium">
                  {mobile.value(row)}
                </div>
              )}

              {actions.length > 0 && (
                <div className="flex shrink-0 items-center gap-1">
                  {actions.map((action, index) => (
                    <button
                      key={`${action.label}-${index}`}
                      type="button"
                      aria-label={action.label}
                      title={action.label}
                      disabled={action.disabled?.(row)}
                      onClick={() => action.onClick(row)}
                      className={
                        action.className ??
                        "border-border text-muted-foreground hover:bg-accent hover:text-foreground inline-flex size-8 items-center justify-center rounded-lg border transition-colors"
                      }
                    >
                      {action.icon}
                    </button>
                  ))}
                </div>
              )}
            </li>
          ))}
        </ul>
      )}

      <div className={`${mobile ? "hidden md:block" : ""} overflow-x-auto`}>
        <table className="w-full min-w-max">
          <thead className="border-border border-b">
            <tr>
              {columns.map((column) => (
                <th
                  key={column.key}
                  scope="col"
                  className={`text-muted-foreground px-6 py-7 text-left text-sm font-medium whitespace-nowrap ${
                    column.headerClassName ?? ""
                  }`}
                >
                  {column.header}
                </th>
              ))}

              {actions.length > 0 && (
                <th
                  scope="col"
                  className="text-muted-foreground px-6 py-7 text-center text-sm font-medium whitespace-nowrap"
                >
                  Ações
                </th>
              )}
            </tr>
          </thead>

          <tbody className="divide-border divide-y">
            {rows.map((row) => (
              <tr
                key={getRowId(row)}
                className="hover:bg-accent/50 transition-colors"
              >
                {columns.map((column) => (
                  <td
                    key={column.key}
                    className={`px-6 py-5 text-sm ${column.className ?? ""}`}
                  >
                    {column.render(row)}
                  </td>
                ))}

                {actions.length > 0 && (
                  <td className="px-6 py-5">
                    <div className="flex items-center justify-center gap-2">
                      {actions.map((action, index) => (
                        <button
                          key={`${action.label}-${index}`}
                          type="button"
                          aria-label={action.label}
                          title={action.label}
                          disabled={action.disabled?.(row)}
                          onClick={() => action.onClick(row)}
                          className={
                            action.className ??
                            "border-border text-muted-foreground hover:bg-accent-foreground hover:text-primary-foreground inline-flex size-9 items-center justify-center rounded-md border transition-colors"
                          }
                        >
                          {action.icon}
                        </button>
                      ))}
                    </div>
                  </td>
                )}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
