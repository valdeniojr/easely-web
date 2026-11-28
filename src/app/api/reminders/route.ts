import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";
import { getBrazilDate } from "@/lib/billing/charge-status";

type ReminderLog = {
  id: string;
  charge_id: string;
  reminder_date: string;
  status: "sending" | "sent" | "failed";
  provider_message_id: string | null;
  attempted_at: string;
};

type ResendResponse = {
  id?: string;
  name?: string;
  message?: string;
};

function formatMoney(cents: number) {
  return new Intl.NumberFormat("pt-BR", {
    style: "currency",
    currency: "BRL",
  }).format(cents / 100);
}

function formatDueDate(date: string) {
  return new Intl.DateTimeFormat("pt-BR", { timeZone: "UTC" }).format(
    new Date(`${date}T12:00:00Z`),
  );
}

function getEmailConfig() {
  const apiKey = process.env.RESEND_API_KEY;
  const from = process.env.RESEND_FROM_EMAIL;
  return {
    configured: Boolean(apiKey && from),
    apiKey: apiKey ?? "",
    from: from ?? "",
  };
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[char];
  });
}

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const today = getBrazilDate();
  const [chargeResult, studentResult, logResult] = await Promise.all([
    auth.supabase
      .from("monthly_charges")
      .select(
        "id, student_id, reference_month, base_amount_cents, amount_due_cents, due_date, paid_at",
      )
      .eq("company_id", auth.companyId)
      .is("paid_at", null)
      .order("due_date"),
    auth.supabase.from("students").select("id, full_name, email").eq("company_id", auth.companyId),
    auth.supabase
      .from("email_reminder_logs")
      .select("id, charge_id, reminder_date, status, provider_message_id, attempted_at")
      .eq("company_id", auth.companyId)
      .eq("reminder_date", today),
  ]);

  if (chargeResult.error || studentResult.error || logResult.error)
    return NextResponse.json(
      { error: "Não foi possível carregar os lembretes." },
      { status: 500 },
    );

  const studentsById = new Map(
    (studentResult.data ?? []).map((student) => [student.id, student]),
  );
  const logsByCharge = new Map(
    ((logResult.data as ReminderLog[] | null) ?? []).map((log) => [
      log.charge_id,
      log,
    ]),
  );
  const charges = (chargeResult.data ?? [])
    .map((charge) => {
      const student = studentsById.get(charge.student_id) ?? null;
      const status = charge.due_date < today ? "overdue" : "pending";
      return {
        ...charge,
        status,
        reminder_amount_cents:
          status === "overdue" ? charge.base_amount_cents : charge.amount_due_cents,
        student,
        reminder: logsByCharge.get(charge.id) ?? null,
      };
    })
    .filter((charge) => charge.student?.email);

  return NextResponse.json({
    charges,
    configured: getEmailConfig().configured,
    reminderDate: today,
  });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  const config = getEmailConfig();
  if (!config.configured)
    return NextResponse.json(
      { error: "Integração de e-mail ainda não configurada no servidor." },
      { status: 503 },
    );

  let chargeId: unknown;
  try {
    chargeId = (await request.json()).chargeId;
  } catch {
    return NextResponse.json({ error: "Solicitação inválida." }, { status: 400 });
  }
  if (typeof chargeId !== "string" || !/^[0-9a-f-]{36}$/i.test(chargeId))
    return NextResponse.json({ error: "Cobrança inválida." }, { status: 400 });

  const { data: charge } = await auth.supabase
    .from("monthly_charges")
    .select(
      "id, student_id, base_amount_cents, amount_due_cents, due_date, paid_at",
    )
    .eq("id", chargeId)
    .eq("company_id", auth.companyId)
    .eq("owner_id", auth.ownerId)
    .maybeSingle();
  if (!charge)
    return NextResponse.json({ error: "Cobrança não encontrada." }, { status: 404 });
  if (charge.paid_at)
    return NextResponse.json(
      { error: "Esta cobrança já está paga." },
      { status: 409 },
    );

  const { data: student } = await auth.supabase
    .from("students")
    .select("full_name, email")
    .eq("id", charge.student_id)
    .eq("company_id", auth.companyId)
    .eq("owner_id", auth.ownerId)
    .maybeSingle();
  if (!student)
    return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
  if (!student.email)
    return NextResponse.json(
      { error: "Cadastre um e-mail para este aluno antes de enviar o lembrete." },
      { status: 422 },
    );

  const today = getBrazilDate();
  const { data: reminder, error: claimError } = await auth.supabase
    .from("email_reminder_logs")
    .insert({
      owner_id: auth.ownerId,
      company_id: auth.companyId,
      charge_id: charge.id,
      reminder_date: today,
      status: "sending",
    })
    .select("id, attempted_at")
    .single();

  let reminderId = reminder?.id;
  let attemptAt = reminder?.attempted_at ?? new Date().toISOString();
  if (claimError?.code === "23505") {
    const { data: retry, error: retryError } = await auth.supabase
      .from("email_reminder_logs")
      .update({
        status: "sending",
        error_code: null,
        attempted_at: new Date().toISOString(),
      })
      .eq("charge_id", charge.id)
      .eq("company_id", auth.companyId)
      .eq("owner_id", auth.ownerId)
      .eq("reminder_date", today)
      .eq("status", "failed")
      .select("id, attempted_at")
      .maybeSingle();
    if (retryError || !retry)
      return NextResponse.json(
        { error: "Já existe uma tentativa de lembrete para esta cobrança hoje." },
        { status: 409 },
      );
    reminderId = retry.id;
    attemptAt = retry.attempted_at;
  } else if (claimError || !reminderId) {
    return NextResponse.json(
      { error: "Não foi possível registrar a tentativa de envio." },
      { status: 500 },
    );
  }

  const amount =
    charge.due_date < today
      ? charge.base_amount_cents
      : charge.amount_due_cents;
  const amountLabel = formatMoney(amount);
  const dueDateLabel = formatDueDate(charge.due_date);
  const safeName = escapeHtml(student.full_name);
  const requestBody = {
    from: config.from,
    to: [student.email],
    subject: "Lembrete de mensalidade pendente",
    text: `Olá, ${student.full_name}! Há uma mensalidade pendente de ${amountLabel}, com vencimento em ${dueDateLabel}. Se já realizou o pagamento, desconsidere esta mensagem.`,
    html: `<p>Olá, ${safeName}!</p><p>Há uma mensalidade pendente de <strong>${amountLabel}</strong>, com vencimento em <strong>${dueDateLabel}</strong>.</p><p>Se já realizou o pagamento, desconsidere esta mensagem.</p>`,
  };

  let response: Response;
  try {
    response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: `Bearer ${config.apiKey}`,
        "Content-Type": "application/json",
        "Idempotency-Key": `easely-reminder/${charge.id}/${attemptAt}`,
      },
      body: JSON.stringify(requestBody),
      signal: AbortSignal.timeout(20_000),
    });
  } catch {
    // Mantém a tentativa protegida: uma falha de rede pode ocorrer após o aceite do e-mail.
    return NextResponse.json(
      { error: "Não foi possível confirmar o envio. Consulte o histórico antes de tentar novamente." },
      { status: 502 },
    );
  }

  const result = (await response.json().catch(() => ({}))) as ResendResponse;
  if (!response.ok) {
    const providerCode = result.name ?? `http_${response.status}`;
    await auth.supabase
      .from("email_reminder_logs")
      .update({ status: "failed", error_code: providerCode })
      .eq("id", reminderId)
      .eq("company_id", auth.companyId)
      .eq("owner_id", auth.ownerId);
    return NextResponse.json(
      { error: "O provedor não aceitou o e-mail. Código: " + providerCode + "." },
      { status: 502 },
    );
  }

  const { error: saveError } = await auth.supabase
    .from("email_reminder_logs")
    .update({
      status: "sent",
      provider_message_id: result.id ?? null,
      sent_at: new Date().toISOString(),
    })
    .eq("id", reminderId)
    .eq("company_id", auth.companyId)
    .eq("owner_id", auth.ownerId);
  if (saveError)
    return NextResponse.json(
      { error: "E-mail aceito pelo provedor, mas não foi possível atualizar o histórico." },
      { status: 500 },
    );

  return NextResponse.json({ sent: true, messageId: result.id ?? null });
}
