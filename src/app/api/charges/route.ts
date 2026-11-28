import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

function brazilDate(date = new Date()) {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Sao_Paulo",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const part = (type: string) =>
    parts.find((item) => item.type === type)?.value ?? "";
  return part("year") + "-" + part("month") + "-" + part("day");
}

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const today = brazilDate();
  const referenceMonth = today.slice(0, 7) + "-01";
  const [chargeResult, studentResult] = await Promise.all([
    auth.supabase
      .from("monthly_charges")
      .select(
        "id, student_id, reference_month, base_amount_cents, due_date, early_discount_percent, discount_amount_cents, amount_due_cents, paid_at, payment_method",
      )
      .eq("company_id", auth.companyId)
      .eq("reference_month", referenceMonth)
      .order("due_date"),
    auth.supabase
      .from("students")
      .select("id, full_name, email")
      .eq("company_id", auth.companyId)
      .eq("active", true),
  ]);
  if (chargeResult.error || studentResult.error)
    return NextResponse.json(
      { error: "Não foi possível carregar as cobranças." },
      { status: 500 },
    );
  const byId = new Map(
    (studentResult.data ?? []).map((student) => [student.id, student]),
  );
  const charges = (chargeResult.data ?? []).map((charge) => ({
    ...charge,
    status: charge.paid_at
      ? "paid"
      : charge.due_date < today
        ? "overdue"
        : "pending",
    student: byId.get(charge.student_id) ?? null,
  }));
  return NextResponse.json({ charges });
}

export async function POST() {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const today = brazilDate();
  const year = Number(today.slice(0, 4));
  const monthIndex = Number(today.slice(5, 7)) - 1;
  const referenceMonth = today.slice(0, 7) + "-01";
  const [studentResult, profileResult] = await Promise.all([
    auth.supabase
      .from("students")
      .select("id, monthly_amount_cents, due_day")
      .eq("company_id", auth.companyId)
      .eq("active", true),
    auth.supabase.from("companies").select("early_discount_percent").eq("id", auth.companyId).single(),
  ]);
  if (studentResult.error || profileResult.error)
    return NextResponse.json(
      { error: "Não foi possível preparar as cobranças." },
      { status: 500 },
    );
  const students = studentResult.data ?? [];
  if (!students.length)
    return NextResponse.json({
      created: 0,
      message: "Cadastre alunos ativos primeiro.",
    });
  const percent = Number(profileResult.data.early_discount_percent);
  const rows = students.map((student) => {
    const lastDay = new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
    const day = String(Math.min(student.due_day, lastDay)).padStart(2, "0");
    const dueDate = referenceMonth.slice(0, 8) + day;
    const discount =
      dueDate > today
        ? Math.round((student.monthly_amount_cents * percent) / 100)
        : 0;
    return {
      owner_id: auth.ownerId,
      company_id: auth.companyId,
      student_id: student.id,
      reference_month: referenceMonth,
      base_amount_cents: student.monthly_amount_cents,
      due_date: dueDate,
      early_discount_percent: percent,
      discount_amount_cents: discount,
      amount_due_cents: student.monthly_amount_cents - discount,
    };
  });
  const { data, error } = await auth.supabase
    .from("monthly_charges")
    .upsert(rows, {
      onConflict: "student_id,reference_month",
      ignoreDuplicates: true,
    })
    .select("id");
  if (error)
    return NextResponse.json(
      { error: "Não foi possível gerar as cobranças." },
      { status: 500 },
    );
  return NextResponse.json({ created: data?.length ?? 0, referenceMonth });
}
