"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeftIcon, CalendarDotsIcon, EnvelopeSimpleIcon, PhoneIcon, WalletIcon } from "@phosphor-icons/react";
import { Breadcrumb } from "../../components/layout/Breadcrumb";

type Charge = { id: string; reference_month: string; due_date: string; base_amount_cents: number; amount_due_cents: number; paid_amount_cents: number; paid_at: string | null; status: "paid" | "overdue" | "due_today" | "upcoming" };
type Profile = { id: string; full_name: string; email: string | null; phone: string | null; monthly_amount_cents: number; due_day: number };
type Payload = { student: Profile; charges: Charge[] };

const statusLabels = { paid: "Pago", overdue: "Atrasado", due_today: "Vence hoje", upcoming: "A vencer" };
const statusClasses = { paid: "bg-success-subtle text-success", overdue: "bg-destructive-subtle text-destructive", due_today: "bg-warning-subtle text-warning", upcoming: "bg-muted text-muted-foreground" };
const money = (cents: number) => new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(cents / 100);
const dateLabel = (value: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", dateStyle: "long" }).format(new Date(`${value}T12:00:00Z`));
const monthLabel = (value: string) => new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC", month: "long", year: "numeric" }).format(new Date(`${value}T12:00:00Z`));

function Skeleton() {
  return <div aria-label="Carregando perfil do aluno" className="mt-8 space-y-6" aria-busy="true">
    <div className="skeleton h-36 rounded-2xl" />
    <div className="skeleton h-12 w-52 rounded-lg" />
    <div className="space-y-3">{[1, 2, 3].map((item) => <div key={item} className="skeleton h-20 rounded-xl" />)}</div>
  </div>;
}

export default function StudentProfilePage() {
  const { id } = useParams<{ id: string }>();
  const [data, setData] = useState<Payload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch(`/api/students/${id}`).then(async (response) => {
      const payload = await response.json();
      if (!response.ok) setError(payload.error ?? "Aluno não encontrado.");
      else setData(payload as Payload);
    }).catch(() => setError("Não foi possível carregar o perfil do aluno."))
      .finally(() => setLoading(false));
  }, [id]);

  return <>
    <Breadcrumb />
    <div className="mt-6"><Link href="/overview" className="text-muted-foreground hover:text-primary inline-flex items-center gap-2 text-sm"><ArrowLeftIcon size={16} />Voltar à visão geral</Link></div>
    {loading ? <Skeleton /> : error || !data ? <div role="alert" className="border-border bg-card mt-8 rounded-xl border p-8 text-center"><h1 className="text-foreground text-xl font-semibold">Perfil indisponível</h1><p className="text-muted-foreground mt-2">{error || "Aluno não encontrado."}</p></div> : <div className="mt-8 space-y-8 motion-safe:animate-[pop-in_180ms_ease-out]">
      <section className="border-border bg-card rounded-2xl border p-6 sm:p-8">
        <div className="flex flex-col gap-6 sm:flex-row sm:items-center">
          <div className="bg-primary text-primary-foreground flex size-16 shrink-0 items-center justify-center rounded-2xl text-xl font-semibold">{data.student.full_name.slice(0, 2).toUpperCase()}</div>
          <div className="min-w-0 flex-1"><h1 className="text-foreground text-2xl font-semibold tracking-tight">{data.student.full_name}</h1>
            <div className="text-muted-foreground mt-3 flex flex-wrap gap-x-5 gap-y-2 text-sm">
              <span className="inline-flex items-center gap-2"><EnvelopeSimpleIcon size={16} />{data.student.email || "E-mail não informado"}</span>
              <span className="inline-flex items-center gap-2"><PhoneIcon size={16} />{data.student.phone || "Telefone não informado"}</span>
            </div>
          </div>
        </div>
        <div className="border-border mt-7 grid grid-cols-1 gap-4 border-t pt-6 sm:grid-cols-2">
          <div><p className="text-muted-foreground text-sm">Mensalidade</p><p className="text-foreground mt-1 text-xl font-semibold tabular-nums">{money(data.student.monthly_amount_cents)}</p></div>
          <div><p className="text-muted-foreground text-sm">Dia do vencimento</p><p className="text-foreground mt-1 inline-flex items-center gap-2 text-xl font-semibold"><CalendarDotsIcon size={20} className="text-primary" />Dia {data.student.due_day}</p></div>
        </div>
      </section>

      <section aria-label="Histórico de mensalidades">
        <div className="mb-4 flex items-center gap-3"><WalletIcon size={20} className="text-primary" /><h2 className="text-foreground text-lg font-semibold">Histórico de mensalidades</h2></div>
        {data.charges.length === 0 ? <div className="border-border bg-card rounded-xl border border-dashed p-8 text-center"><p className="text-foreground font-medium">Nenhuma mensalidade registrada</p><p className="text-muted-foreground mt-1 text-sm">As cobranças deste aluno aparecerão aqui.</p></div> : <ol className="border-border ml-2 space-y-3 border-l pl-5">
          {data.charges.map((charge) => <li key={charge.id} className="relative"><span className={`absolute top-5 -left-[1.55rem] size-3 rounded-full ring-4 ring-background ${charge.status === "paid" ? "bg-success" : charge.status === "overdue" ? "bg-destructive" : charge.status === "due_today" ? "bg-warning" : "bg-primary"}`} />
            <article className="border-border bg-card flex flex-col gap-3 rounded-xl border p-4 transition-colors hover:border-primary/30 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div><h3 className="text-foreground font-medium capitalize">{monthLabel(charge.reference_month)}</h3><p className="text-muted-foreground mt-1 text-sm">Vencimento: {dateLabel(charge.due_date)}{charge.paid_at ? ` · Pago em ${dateLabel(charge.paid_at.slice(0, 10))}` : ""}</p></div>
              <div className="flex items-center justify-between gap-4 sm:justify-end"><span className="text-foreground font-semibold tabular-nums">{money(charge.status === "paid" ? charge.paid_amount_cents : charge.status === "overdue" ? charge.base_amount_cents : charge.amount_due_cents)}</span><span className={`rounded-full px-3 py-1.5 text-xs font-medium ${statusClasses[charge.status]}`}>{statusLabels[charge.status]}</span></div>
            </article>
          </li>)}
        </ol>}
      </section>
    </div>}
  </>;
}
