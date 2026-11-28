import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { data, error } = await auth.supabase
    .from("students")
    .select(
      "id, full_name, email, phone, monthly_amount_cents, due_day, active, created_at",
    )
    .eq("company_id", auth.companyId)
    .order("full_name");
  if (error)
    return NextResponse.json(
      { error: "Não foi possível carregar os alunos." },
      { status: 500 },
    );
  return NextResponse.json({ students: data });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedSupabase();
  if (!auth)
    return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  let body: {
    name?: unknown;
    email?: unknown;
    phone?: unknown;
    monthlyAmountCents?: unknown;
    dueDay?: unknown;
  };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: "Requisição inválida." },
      { status: 400 },
    );
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const email = typeof body.email === "string" ? body.email.trim().toLowerCase() : "";
  const rawPhone = typeof body.phone === "string" ? body.phone.trim() : "";
  const phone = rawPhone || null;
  const amount = Number(body.monthlyAmountCents);
  const dueDay = Number(body.dueDay);
  if (
    name.length < 2 ||
    name.length > 160 ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
    email.length > 254 ||
    (phone !== null && (phone.length < 8 || phone.length > 32)) ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    !Number.isInteger(dueDay) ||
    dueDay < 1 ||
    dueDay > 31
  ) {
    return NextResponse.json(
      { error: "Confira nome, e-mail, mensalidade e dia de vencimento." },
      { status: 400 },
    );
  }
  const { data, error } = await auth.supabase
    .from("students")
    .insert({
      owner_id: auth.ownerId,
      company_id: auth.companyId,
      full_name: name,
      email,
      phone,
      monthly_amount_cents: amount,
      due_day: dueDay,
    })
    .select(
      "id, full_name, email, phone, monthly_amount_cents, due_day, active, created_at",
    )
    .single();
  if (error)
    return NextResponse.json(
      { error: "Não foi possível cadastrar o aluno." },
      { status: 500 },
    );
  return NextResponse.json({ student: data }, { status: 201 });
}
