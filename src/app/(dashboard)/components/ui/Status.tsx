import type { Student } from "@/app/(dashboard)/students/data";

type StatusVariant = Student["status"];

interface StatusProps {
  variant: StatusVariant;
}

const variants = {
  paid: {
    label: "Pago",
    container: "bg-success-subtle",
    indicator: "bg-success",
    text: "text-success",
  },
  pending: {
    label: "Pendente",
    container: "bg-warning-subtle",
    indicator: "bg-warning",
    text: "text-warning",
  },
  overdue: {
    label: "Atrasado",
    container: "bg-destructive-subtle",
    indicator: "bg-destructive",
    text: "text-destructive",
  },
} satisfies Record<
  StatusVariant,
  {
    label: string;
    container: string;
    indicator: string;
    text: string;
  }
>;

export function Status({ variant }: StatusProps) {
  const status = variants[variant];

  return (
    <span
      className={`inline-flex w-fit items-center gap-2 rounded-full px-4 py-2 ${status.container}`}
    >
      <span
        className={`size-2 shrink-0 rounded-full ${status.indicator}`}
        aria-hidden="true"
      />

      <span className={`text-sm font-medium ${status.text}`}>
        {status.label}
      </span>
    </span>
  );
}
