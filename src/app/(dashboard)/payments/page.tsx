"use client";

import { useCallback, useEffect, useState } from "react";
import { CheckIcon } from "@phosphor-icons/react";
import { getMonthName } from "@/constants/date";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { Title } from "../components/layout/Title";
import { Search } from "../components/ui/Search";
import { Select } from "../components/ui/Select";
import { DataTable, type DataTableAction, type DataTableColumn } from "../components/ui/DataTable";
import { Status } from "../components/ui/Status";
import { formatAmount, dueDateLabel } from "../students/data";

type Charge = {
  id: string;
  base_amount_cents: number;
  amount_due_cents: number;
  due_date: string;
  paid_at: string | null;
  status: "paid" | "pending" | "overdue";
  student: { full_name: string; email: string | null } | null;
};

const statusOptions = [
  { label: "Em atraso", value: "overdue" },
  { label: "Pendente", value: "pending" },
  { label: "Pago", value: "paid" },
];

export default function Payments() {
  const [charges, setCharges] = useState<Charge[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [message, setMessage] = useState("");

  const loadCharges = useCallback(async () => {
    const response = await fetch("/api/charges");
    const payload = await response.json();
    if (!response.ok) setMessage(payload.error ?? "Não foi possível carregar as cobranças.");
    else setCharges(payload.charges as Charge[]);
    setLoading(false);
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/charges")
      .then(async (response) => {
        const payload = await response.json();
        if (!active) return;
        if (!response.ok) setMessage(payload.error ?? "Não foi possível carregar as cobranças.");
        else setCharges(payload.charges as Charge[]);
      })
      .catch(() => {
        if (active) setMessage("Não foi possível carregar as cobranças.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => { active = false; };
  }, []);

  async function generateCharges() {
    setSaving(true);
    setMessage("");
    const response = await fetch("/api/charges", { method: "POST" });
    const payload = await response.json();
    setMessage(response.ok
      ? (payload.created ? String(payload.created) + " cobrança(s) nova(s) gerada(s)." : payload.message ?? "As cobranças do mês já estavam geradas.")
      : payload.error ?? "Não foi possível gerar as cobranças.");
    setSaving(false);
    if (response.ok) await loadCharges();
  }

  async function markPaid(id: string) {
    const response = await fetch("/api/charges/" + id + "/payment", { method: "POST" });
    const payload = await response.json();
    if (!response.ok) { setMessage(payload.error ?? "Não foi possível registrar o pagamento."); return; }
    setMessage("Pagamento registrado.");
    await loadCharges();
  }

  const filtered = charges.filter((charge) => {
    const matchesText = (charge.student?.full_name + " " + charge.student?.email).toLocaleLowerCase("pt-BR").includes(search.toLocaleLowerCase("pt-BR"));
    return matchesText && (!statusFilter || charge.status === statusFilter);
  });

  const columns: DataTableColumn<Charge>[] = [
    { key: "student", header: "Aluno", render: (charge) => <span className="text-foreground font-medium">{charge.student?.full_name ?? "Aluno removido"}</span> },
    { key: "email", header: "E-mail", className: "text-muted-foreground whitespace-nowrap", render: (charge) => charge.student?.email ?? "—" },
    { key: "due", header: "Vencimento", className: "whitespace-nowrap", render: (charge) => dueDateLabel(charge.due_date) },
    { key: "amount", header: "Valor", className: "font-medium whitespace-nowrap", render: (charge) => {
      const chargeAmount = charge.status === "overdue" || (charge.status === "paid" && charge.paid_at && charge.paid_at.slice(0, 10) >= charge.due_date)
        ? charge.base_amount_cents : charge.amount_due_cents;
      return formatAmount(chargeAmount / 100);
    }},
    { key: "status", header: "Status", render: (charge) => <Status variant={charge.status} /> },
  ];
  const actions: DataTableAction<Charge>[] = [{
    label: "Marcar como pago",
    icon: <CheckIcon size={18} weight="bold" />,
    disabled: (charge) => charge.status === "paid",
    onClick: (charge) => { if (charge.status !== "paid") void markPaid(charge.id); },
    className: "border-border text-muted-foreground hover:bg-accent inline-flex size-9 items-center justify-center rounded-md border transition-colors disabled:opacity-40",
  }];

  return (
    <>
      <header>
        <div className="flex flex-col gap-8">
          <Breadcrumb />
          <Title title="Pagamentos" subtitle={"Cobranças de " + getMonthName(new Date().getMonth()) + "."} />
        </div>
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <Search placeholder="Buscar aluno..." wrapperClassName="w-full lg:min-w-0 lg:flex-1" value={search} onChange={setSearch} />
          <Select placeholder="Todos os status" options={statusOptions} className="w-full lg:w-52 lg:flex-none" value={statusFilter} onChange={setStatusFilter} />
          <Button label="Gerar cobranças do mês" isLoading={saving} onClick={() => void generateCharges()} className="w-full whitespace-nowrap lg:w-auto" />
        </div>
      </header>
      {message && <p role="status" className="text-muted-foreground mt-4 text-sm">{message}</p>}
      <section aria-label="Cobranças do mês" className="mt-8 min-w-0">
        {loading ? <p className="text-muted-foreground py-8 text-center text-sm">Carregando cobranças...</p> : <DataTable
          data={filtered} columns={columns} getRowId={(charge) => charge.id} actions={actions}
          mobile={{
            title: (charge) => charge.student?.full_name ?? "Aluno",
            subtitle: (charge) => dueDateLabel(charge.due_date),
            value: (charge) => formatAmount(
              (charge.status === "overdue" || (charge.status === "paid" && charge.paid_at && charge.paid_at.slice(0, 10) >= charge.due_date)
                ? charge.base_amount_cents
                : charge.amount_due_cents) / 100,
            ),
          }}
          emptyMessage="Nenhuma cobrança neste mês. Gere as cobranças para começar."
        />}
      </section>
    </>
  );
}
