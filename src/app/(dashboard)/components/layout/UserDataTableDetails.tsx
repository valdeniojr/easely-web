"use client";

import { ArrowUpRightIcon } from "@phosphor-icons/react";
import { initialStudents, formatAmount, type Student } from "../../students/data";
import { Status } from "../ui/Status";

export type StudentRow = Student;

type UserDataTableDetailsProps = {
  students?: StudentRow[];
  preview?: boolean;
};

export function UserDataTableDetails({
  students = initialStudents,
  preview = false,
}: UserDataTableDetailsProps) {
  const visibleStudents = preview ? students.slice(0, 4) : students;

  return (
    <div className="bg-card border-border overflow-hidden rounded-xl border">
      <ul className="divide-border flex flex-col divide-y md:hidden">
        {visibleStudents.map((student) => (
          <li key={student.id} className="flex items-center gap-4 px-4 py-4">
            <div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full">
              <span className="text-primary-foreground text-sm font-semibold">
                {student.name.slice(0, 2).toUpperCase()}
              </span>
            </div>

            <div className="flex min-w-0 flex-1 flex-col gap-0.5">
              <span className="text-foreground truncate text-sm font-medium">
                {student.name}
              </span>

              <span className="text-muted-foreground truncate text-xs">
                {student.email || "E-mail não informado"}
              </span>
            </div>

            <div className="flex shrink-0 items-center gap-3">
              <span className="text-foreground text-sm font-medium">
                {formatAmount(student.amount)}
              </span>

              <button
                type="button"
                aria-label={`Ações de ${student.name}`}
                className="border-border text-muted-foreground hover:bg-accent-foreground hover:text-primary-foreground flex size-8 items-center justify-center rounded-lg border transition-colors"
              >
                <ArrowUpRightIcon size={18} weight="bold" />
              </button>
            </div>
          </li>
        ))}
      </ul>

      <div className="hidden overflow-x-auto md:block">
        <table className="w-full min-w-160">
          <thead className="border-border border-b">
            <tr>
              <th
                scope="col"
                className="text-muted-foreground px-6 py-7 text-left text-sm font-medium whitespace-nowrap"
              >
                Nome
              </th>
              <th
                scope="col"
                className="text-muted-foreground px-6 py-5 text-left text-sm font-medium whitespace-nowrap"
              >
                E-mail
              </th>
              <th
                scope="col"
                className="text-muted-foreground px-6 py-5 text-left text-sm font-medium whitespace-nowrap"
              >
                Valor
              </th>
              <th
                scope="col"
                className="text-muted-foreground px-6 py-5 text-left text-sm font-medium whitespace-nowrap"
              >
                Status
              </th>
              <th
                scope="col"
                className="text-muted-foreground px-6 py-5 text-center text-sm font-medium whitespace-nowrap"
              >
                Ações
              </th>
            </tr>
          </thead>

          <tbody className="divide-border divide-y">
            {visibleStudents.map((student) => (
              <tr
                key={student.id}
                className="hover:bg-accent/50 transition-colors"
              >
                <td className="px-6 py-5">
                  <div className="flex items-center gap-4">
                    <div className="bg-primary flex size-10 shrink-0 items-center justify-center rounded-full">
                      <span className="text-primary-foreground text-sm font-semibold">
                        {student.name.slice(0, 2).toUpperCase()}
                      </span>
                    </div>

                    <span className="text-foreground text-sm font-medium">
                      {student.name}
                    </span>
                  </div>
                </td>

                <td className="text-muted-foreground px-6 py-5 text-sm whitespace-nowrap">
                  {student.email || "E-mail não informado"}
                </td>

                <td className="text-foreground px-6 py-5 text-sm font-medium whitespace-nowrap">
                  {formatAmount(student.amount)}
                </td>

                <td className="text-foreground px-6 py-5 text-sm font-medium whitespace-nowrap">
                  <Status variant={student.status}/>
                </td>

                <td className="px-6 py-5 text-center">
                  <button
                    type="button"
                    aria-label={`Ações de ${student.name}`}
                    className="border-border text-muted-foreground hover:bg-accent-foreground hover:text-primary-foreground inline-flex size-9 items-center justify-center rounded-md border transition-colors"
                  >
                    <ArrowUpRightIcon size={18} weight="bold" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
