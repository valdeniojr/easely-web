import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";
import { getBrazilDate, getChargeStatus } from "@/lib/billing/charge-status";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const { data: student, error } = await auth.supabase.from("students")
    .select("id, full_name, email, phone, monthly_amount_cents, due_day, active")
    .eq("id", id).eq("company_id", auth.companyId).maybeSingle();
  if (error || !student) return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
  const { data: charges, error: chargesError } = await auth.supabase.from("monthly_charges")
    .select("id, reference_month, base_amount_cents, amount_due_cents, due_date, paid_at, payment_method")
    .eq("student_id", id).eq("company_id", auth.companyId).order("reference_month", { ascending: false });
  if (chargesError) return NextResponse.json({ error: "Não foi possível carregar o histórico de cobranças." }, { status: 500 });
  const today = getBrazilDate();
  return NextResponse.json({
    student,
    charges: (charges ?? []).map((charge) => ({
      ...charge,
      status: getChargeStatus(charge.paid_at, charge.due_date, today),
      paid_amount_cents: charge.paid_at && charge.paid_at.slice(0, 10) < charge.due_date ? charge.amount_due_cents : charge.base_amount_cents,
    })),
  });
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });

  let body: Record<string, unknown>;
  try {
    const parsed: unknown = await request.json();
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
    }
    body = parsed as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }

  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const monthlyAmountCents = Number(body.monthlyAmountCents);
  const dueDay = Number(body.dueDay);
  if (
    name.length < 2 ||
    name.length > 160 ||
    email.length > 254 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    !Number.isSafeInteger(monthlyAmountCents) ||
    monthlyAmountCents <= 0 ||
    !Number.isInteger(dueDay) ||
    dueDay < 1 ||
    dueDay > 31
  ) {
    return NextResponse.json(
      { error: "Confira nome, e-mail, mensalidade e dia de vencimento." },
      { status: 400 },
    );
  }

  const { id } = await params;
  const { data: scopedStudent } = await auth.supabase.from("students").select("id").eq("id", id).eq("company_id", auth.companyId).maybeSingle();
  if (!scopedStudent) return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
  const { data, error } = await auth.supabase.rpc("update_student_and_charges", {
    p_student_id: id,
    p_full_name: name,
    p_email: email,
    p_monthly_amount_cents: monthlyAmountCents,
    p_due_day: dueDay,
  });
  if (error?.code === "P0002")
    return NextResponse.json({ error: "Aluno não encontrado." }, { status: 404 });
  if (error)
    return NextResponse.json({ error: "Não foi possível atualizar o aluno e suas cobranças." }, { status: 500 });
  return NextResponse.json({ student: data });
}
