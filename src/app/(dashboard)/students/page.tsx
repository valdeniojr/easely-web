"use client";

import { useEffect, useState, type FormEvent } from "react";
import { getMonthName } from "@/constants/date";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { Input } from "@/app/(auth)/sign-in/components/ui/Input";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { Title } from "../components/layout/Title";
import { Modal } from "../components/ui/Modal";
import { Search } from "../components/ui/Search";
import { StudentsTable } from "./components/ui/StudentsTable";
import type { Student } from "./data";

type StudentRow = {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  monthly_amount_cents: number;
  due_day: number;
};

export default function Students() {
  const [open, setOpen] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [students, setStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [error, setError] = useState("");

  async function loadStudents() {
    const response = await fetch("/api/students");
    const payload = await response.json();
    if (!response.ok) setError(payload.error ?? "Não foi possível carregar os alunos.");
    else setStudents((payload.students as StudentRow[]).map((row) => ({
      id: row.id, name: row.full_name, email: row.email ?? "", phone: row.phone,
      amount: row.monthly_amount_cents / 100, dueDay: row.due_day, status: "pending",
    })));
    setLoading(false);
  }

  useEffect(() => {
    let active = true;
    fetch("/api/students")
      .then(async (response) => {
        const payload = await response.json();
        if (!active) return;
        if (!response.ok) setError(payload.error ?? "Não foi possível carregar os alunos.");
        else setStudents((payload.students as StudentRow[]).map((row) => ({
          id: row.id, name: row.full_name, email: row.email ?? "", phone: row.phone,
          amount: row.monthly_amount_cents / 100, dueDay: row.due_day, status: "pending",
        })));
      })
      .catch(() => {
        if (active) setError("Não foi possível carregar os alunos.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setSaving(true);
    const form = event.currentTarget;
    const values = new FormData(form);
    try {
      const response = await fetch(editingStudent ? `/api/students/${editingStudent.id}` : "/api/students", {
        method: editingStudent ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: values.get("email"),
          name: values.get("name"),
          phone: values.get("phone"),
          monthlyAmountCents: Math.round(Number(values.get("monthlyAmount")) * 100),
          dueDay: Number(values.get("dueDay")),
        }),
      });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "Não foi possível salvar os dados do aluno."); return; }
      form.reset();
      setEditingStudent(null);
      setOpen(false);
      await loadStudents();
    } catch {
      setError("Não foi possível salvar os dados do aluno. Tente novamente.");
    } finally {
      setSaving(false);
    }
  }

  const visibleStudents = students.filter((student) =>
    (student.name + " " + student.email).toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR")),
  );

  return (
    <>
      <header>
        <div className="flex flex-col gap-8">
          <Breadcrumb />
          <Title title="Alunos" subtitle={"Aqui está a gestão de alunos em " + getMonthName(new Date().getMonth()) + "."} />
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Search placeholder="Buscar aluno..." wrapperClassName="w-full lg:min-w-0 lg:flex-1" value={search} onChange={setSearch} />
          <Button label="Novo aluno" onClick={() => { setEditingStudent(null); setError(""); setOpen(true); }} className="w-full whitespace-nowrap lg:w-auto" />
        </div>
      </header>
      {error && !open && <p role="alert" className="text-destructive mt-4 text-sm">{error}</p>}
      <section aria-label="Lista de alunos" className="mt-8 min-w-0">
        {loading ? <p className="text-muted-foreground py-8 text-center text-sm">Carregando alunos...</p> : <StudentsTable students={visibleStudents} onEdit={(student) => { setEditingStudent(student); setError(""); setOpen(true); }} />}
      </section>
      <Modal isOpen={open} onClose={() => { setOpen(false); setEditingStudent(null); }}>
        <div className="flex flex-col gap-1">
          <h2 className="text-foreground text-lg font-semibold tracking-tight">{editingStudent ? "Editar aluno" : "Novo aluno"}</h2>
          <p className="text-muted-foreground text-sm leading-relaxed">{editingStudent ? "Atualize os dados cadastrais e financeiros do aluno." : "Informe os dados, a mensalidade individual e o dia de vencimento."}</p>
        </div>
        <form className="mt-6" onSubmit={handleSubmit}>
          <div className="flex flex-col gap-4">
            <Input label="Nome" name="name" autoComplete="name" placeholder="Nome do aluno" minLength={2} maxLength={160} defaultValue={editingStudent?.name ?? ""} required />
            <Input label="E-mail" name="email" type="email" autoComplete="email" placeholder="aluno@exemplo.com" defaultValue={editingStudent?.email ?? ""} maxLength={254} required />
            {!editingStudent && <Input label="Número de telefone (opcional)" name="phone" type="tel" inputMode="tel" autoComplete="tel" placeholder="+55 83 9 0000-0000" minLength={8} maxLength={32} />}
            <Input label="Valor da mensalidade (R$)" name="monthlyAmount" type="number" inputMode="decimal" min="0.01" step="0.01" placeholder="0,00" defaultValue={editingStudent?.amount.toFixed(2) ?? ""} required />
            <Input label="Dia do vencimento" name="dueDay" type="number" inputMode="numeric" min="1" max="31" step="1" placeholder="5" defaultValue={editingStudent?.dueDay ?? ""} required />
          </div>
          {error && <p role="alert" className="text-destructive mt-4 text-sm">{error}</p>}
          <div className="mt-6"><Button type="submit" label={editingStudent ? "Salvar alterações" : "Cadastrar aluno"} isLoading={saving} /></div>
        </form>
      </Modal>
    </>
  );
}
