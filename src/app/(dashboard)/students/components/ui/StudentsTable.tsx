"use client";

import { DataTable, type DataTableAction, type DataTableColumn } from "@/app/(dashboard)/components/ui/DataTable";
import { PencilSimpleIcon } from "@phosphor-icons/react";
import { formatAmount, type Student } from "../../data";

type StudentsTableProps = {
  students: Student[];
  onEdit: (student: Student) => void;
};

export function StudentsTable({ students, onEdit }: StudentsTableProps) {
  const columns: DataTableColumn<Student>[] = [
    {
      key: "name",
      header: "Nome",
      render: (student) => (
        <div className="flex items-center gap-4">
          <div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full">
            <span className="text-primary-foreground text-sm font-semibold">{student.name.slice(0, 2).toUpperCase()}</span>
          </div>
          <span className="text-foreground font-medium">{student.name}</span>
        </div>
      ),
    },
    { key: "email", header: "E-mail", render: (student) => <span className="text-muted-foreground">{student.email || "Não informado"}</span> },
    { key: "amount", header: "Mensalidade", render: (student) => <span className="text-foreground font-medium">{formatAmount(student.amount)}</span> },
    { key: "due", header: "Vencimento", render: (student) => "Todo dia " + student.dueDay },
  ];
  const actions: DataTableAction<Student>[] = [{
    label: "Editar aluno",
    icon: <PencilSimpleIcon size={18} weight="bold" />,
    onClick: onEdit,
  }];
  return <DataTable data={students} columns={columns} getRowId={(student) => student.id} actions={actions}
    mobile={{ title: (student) => student.name, subtitle: (student) => student.email || "E-mail não informado", value: (student) => formatAmount(student.amount) }}
    emptyMessage="Nenhum aluno cadastrado." />;
}
