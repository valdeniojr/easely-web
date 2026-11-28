"use client";

import { useCallback, useEffect, useState } from "react";
import { EnvelopeSimpleIcon } from "@phosphor-icons/react";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { Title } from "../components/layout/Title";
import { formatAmount, dueDateLabel } from "../students/data";

type Reminder = {
  id: string;
  due_date: string;
  status: "pending" | "overdue";
  reminder_amount_cents: number;
  student: { full_name: string; email: string } | null;
  reminder: {
    status: "sending" | "sent" | "failed";
    attempted_at: string;
  } | null;
};

export default function Reminders() {
  const [reminders, setReminders] = useState<Reminder[]>([]);
  const [configured, setConfigured] = useState(false);
  const [loading, setLoading] = useState(true);
  const [sendingId, setSendingId] = useState<string | null>(null);
  const [message, setMessage] = useState("");

  const loadReminders = useCallback(async () => {
    try {
      const response = await fetch("/api/reminders");
      const payload = await response.json();
      if (!response.ok) {
        setMessage(payload.error ?? "Não foi possível carregar as pendências.");
        return;
      }
      setReminders(payload.charges as Reminder[]);
      setConfigured(Boolean(payload.configured));
    } catch {
      setMessage("Não foi possível carregar as pendências.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    fetch("/api/reminders")
      .then(async (response) => {
        const payload = await response.json();
        if (!active) return;
        if (!response.ok) {
          setMessage(payload.error ?? "Não foi possível carregar as pendências.");
          return;
        }
        setReminders(payload.charges as Reminder[]);
        setConfigured(Boolean(payload.configured));
      })
      .catch(() => {
        if (active) setMessage("Não foi possível carregar as pendências.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  async function sendReminder(chargeId: string) {
    setSendingId(chargeId);
    setMessage("");
    try {
      const response = await fetch("/api/reminders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ chargeId }),
      });
      const payload = await response.json();
      setMessage(
        response.ok
          ? "Lembrete enviado por e-mail."
          : payload.error ?? "Não foi possível enviar o lembrete.",
      );
      if (response.ok || response.status === 409 || response.status === 502)
        await loadReminders();
    } catch {
      setMessage("Não foi possível confirmar o envio. Atualize a lista antes de tentar novamente.");
      await loadReminders();
    } finally {
      setSendingId(null);
    }
  }

  return (
    <>
      <header>
        <div className="flex flex-col gap-8">
          <Breadcrumb />
          <Title
            title="Lembretes"
            subtitle="Envie e-mails individuais para cobranças pendentes."
          />
        </div>
      </header>

      {!configured && (
        <section className="bg-accent border-border text-muted-foreground mt-6 rounded-xl border p-4 text-sm">
          <p className="text-foreground font-medium">Envio de e-mail não configurado</p>
          <p className="mt-1">
            Adicione as credenciais do provedor de e-mail no ambiente do servidor
            para habilitar os envios.
          </p>
        </section>
      )}

      {message && <p role="status" className="text-muted-foreground mt-4 text-sm">{message}</p>}

      <section aria-label="Cobranças pendentes" className="mt-8">
        {loading ? (
          <p className="text-muted-foreground py-8 text-center text-sm">Carregando pendências...</p>
        ) : reminders.length === 0 ? (
          <div className="bg-card border-border rounded-xl border px-6 py-12 text-center">
            <p className="text-muted-foreground text-sm">Não há cobranças pendentes com e-mail cadastrado.</p>
          </div>
        ) : (
          <ul className="flex flex-col gap-3">
            {reminders.map((item) => {
              const alreadyAttempted = Boolean(item.reminder);
              const reminderState = item.reminder?.status;
              const canRetry = reminderState === "failed";
              const stateLabel = reminderState === "sent"
                ? "Enviado hoje"
                : reminderState === "sending"
                  ? "Envio em confirmação"
                  : reminderState === "failed"
                    ? "Falhou hoje"
                    : null;

              return (
                <li key={item.id} className="bg-card border-border flex flex-col gap-4 rounded-xl border p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                  <div className="min-w-0">
                    <p className="text-foreground truncate text-sm font-semibold">
                      {item.student?.full_name ?? "Aluno"}
                    </p>
                    <p className="text-muted-foreground mt-1 text-sm">
                      {item.student?.email} · {item.status === "overdue" ? "Vencida" : "Vence"} em {dueDateLabel(item.due_date)}
                    </p>
                    <p className="text-foreground mt-2 text-sm font-medium">
                      {formatAmount(item.reminder_amount_cents / 100)}
                    </p>
                    {stateLabel && (
                      <p className="text-muted-foreground mt-1 text-xs" role="status">{stateLabel}</p>
                    )}
                  </div>
                  <Button
                    label={reminderState === "failed" ? "Tentar novamente" : "Enviar e-mail"}
                    icon={<EnvelopeSimpleIcon size={18} weight="bold" />}
                    isLoading={sendingId === item.id}
                    disabled={!configured || (alreadyAttempted && !canRetry) || sendingId !== null}
                    onClick={() => void sendReminder(item.id)}
                    className="w-full whitespace-nowrap sm:w-auto"
                  />
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </>
  );
}
