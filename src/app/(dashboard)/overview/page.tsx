"use client";

import { useEffect, useState } from "react";
import { getMonthName } from "@/constants/date";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { Title } from "../components/layout/Title";
import { Card } from "./components/ui/Card";
import { RevenueChart } from "./components/RevenueChart";
import { UsersDataTable } from "./components/UsersDataTable";

type StudentRow = { id: string; name: string; email: string; amount: number };
type DashboardData = {
  metrics: {
    activeStudents: number;
    receivedCents: number;
    receivableCents: number;
    overdueCents: number;
  };
  revenue: number[];
  students: StudentRow[];
};
const money = (cents: number) =>
  new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(
    cents / 100,
  );

export default function OverviewPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [error, setError] = useState("");
  useEffect(() => {
    fetch("/api/dashboard")
      .then(async (response) => {
        const payload = await response.json();
        if (!response.ok)
          setError(payload.error ?? "Não foi possível carregar o dashboard.");
        else setData(payload as DashboardData);
      })
      .catch(() => setError("Não foi possível carregar o dashboard."));
  }, []);
  const currentMonth = getMonthName(new Date().getMonth());
  const metrics = [
    {
      title: "Alunos ativos",
      value: data ? String(data.metrics.activeStudents) : "—",
    },
    {
      title: "Recebido no mês",
      value: data ? money(data.metrics.receivedCents) : "—",
    },
    {
      title: "A receber",
      value: data ? money(data.metrics.receivableCents) : "—",
    },
    {
      title: "Em atraso",
      value: data ? money(data.metrics.overdueCents) : "—",
    },
  ];
  return (
    <>
      <div className="flex flex-col gap-9">
        <Breadcrumb />
        <Title
          title="Visão geral"
          subtitle={
            "Aqui está o resumo do seu negócio em " + currentMonth + "."
          }
        />
      </div>
      {error && (
        <p role="alert" className="text-destructive mt-4 text-sm">
          {error}
        </p>
      )}
      <section
        aria-label="Resumo financeiro"
        className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
      >
        {metrics.map((metric) => (
          <Card key={metric.title} title={metric.title} value={data ? metric.value : ""} loading={!data && !error} />
        ))}
      </section>
      <section aria-label="Receita mensal" className="mt-8 min-w-0">
        {data ? <RevenueChart data={data.revenue} /> : <div className="bg-card border-border skeleton mt-6 h-80 rounded-xl" aria-label="Carregando gráfico" aria-busy="true" />}
      </section>
      <section className="mt-8 min-w-0">
        <UsersDataTable
          students={data?.students ?? []}
          title="Alunos recentes"
          loading={!data && !error}
        />
      </section>
    </>
  );
}
