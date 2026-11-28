"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import Link from "next/link";
import { formatAmount } from "../../students/data";

export type StudentRow = { id: string; name: string; email: string; amount: number };
type UsersDataTableProps = { title?: string; students?: StudentRow[]; preview?: boolean; loading?: boolean };

export function UsersDataTable({ title = "Alunos", students = [], preview = false, loading = false }: UsersDataTableProps) {
  const visibleStudents = preview ? students.slice(0, 4) : students;
  return (
    <div className="bg-card border-border overflow-hidden rounded-xl border">
      <div className="px-4 pt-6 pb-6 sm:px-6 md:pt-8 md:pb-8"><h2 className="text-card-foreground text-base font-semibold md:text-lg">{title}</h2></div>
      {loading ? <div className="space-y-4 px-4 pb-6 sm:px-6" aria-label="Carregando alunos" aria-busy="true">{[1, 2, 3, 4].map((item) => <div key={item} className="flex items-center gap-4 py-3"><div className="skeleton size-10 rounded-full" /><div className="flex-1 space-y-2"><div className="skeleton h-3 w-1/3 rounded" /><div className="skeleton h-3 w-1/2 rounded" /></div><div className="skeleton h-4 w-16 rounded" /></div>)}</div> : visibleStudents.length === 0 ? <p className="text-muted-foreground px-6 pb-6 text-sm">Nenhum aluno cadastrado.</p> : (
        <>
          <ul className="divide-border flex flex-col divide-y md:hidden">
            {visibleStudents.map((student) => <li key={student.id} className="flex items-center gap-4 px-4 py-4 transition-colors hover:bg-accent/50">
              <div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full"><span className="text-primary-foreground text-sm font-semibold">{student.name.slice(0, 2).toUpperCase()}</span></div>
              <div className="flex min-w-0 flex-1 flex-col gap-0.5"><Link href={`/students/${student.id}`} className="text-foreground truncate text-sm font-medium hover:text-primary focus-visible:outline-primary">{student.name}</Link><span className="text-muted-foreground truncate text-xs">{student.email || "E-mail não informado"}</span></div>
              <span className="text-foreground shrink-0 text-sm font-medium">{formatAmount(student.amount)}</span>
              <Link href={`/students/${student.id}`} aria-label={`Abrir perfil de ${student.name}`} className="text-muted-foreground hover:text-primary"><ArrowUpRightIcon size={18} weight="bold" /></Link>
            </li>)}
          </ul>
          <div className="hidden overflow-x-auto md:block">
            <table className="w-full min-w-160"><tbody className="divide-border divide-y">
              {visibleStudents.map((student) => <tr key={student.id} className="hover:bg-accent/50 transition-colors">
                <td className="px-6 py-5"><div className="flex items-center gap-4"><div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full"><span className="text-primary-foreground text-sm font-semibold">{student.name.slice(0, 2).toUpperCase()}</span></div><Link href={`/students/${student.id}`} className="text-foreground text-sm font-medium hover:text-primary">{student.name}</Link></div></td>
                <td className="text-muted-foreground px-6 py-5 text-sm">{student.email || "E-mail não informado"}</td>
                <td className="text-foreground px-6 py-5 text-sm font-medium">{formatAmount(student.amount)}</td>
                <td className="px-6 py-5 text-right"><Link href={`/students/${student.id}`} aria-label={`Abrir perfil de ${student.name}`} className="text-muted-foreground hover:text-primary"><ArrowUpRightIcon size={18} weight="bold" /></Link></td>
              </tr>)}
            </tbody></table>
          </div>
        </>
      )}
    </div>
  );
}
