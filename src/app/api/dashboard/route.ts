import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";
import { getBrazilDate } from "@/lib/billing/charge-status";

function paidAmount(charge: { base_amount_cents: number; amount_due_cents: number; due_date: string; paid_at: string | null }) {
  return charge.paid_at && charge.paid_at.slice(0, 10) < charge.due_date ? charge.amount_due_cents : charge.base_amount_cents;
}

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const today = getBrazilDate();
  const year = Number(today.slice(0, 4));
  const firstMonth = String(year) + "-01-01";
  const [studentResult, chargeResult] = await Promise.all([
    auth.supabase.from("students").select("id, full_name, email, monthly_amount_cents, due_day, created_at").eq("company_id", auth.companyId).eq("active", true).order("created_at", { ascending: false }),
    auth.supabase.from("monthly_charges").select("base_amount_cents, amount_due_cents, due_date, paid_at, reference_month").eq("company_id", auth.companyId).gte("reference_month", firstMonth).lte("reference_month", today.slice(0, 7) + "-01"),
  ]);
  if (studentResult.error || chargeResult.error) return NextResponse.json({ error: "Não foi possível carregar o dashboard." }, { status: 500 });
  const students = studentResult.data ?? [];
  const charges = chargeResult.data ?? [];
  const monthCharges = charges.filter((charge) => charge.reference_month === today.slice(0, 7) + "-01");
  const received = monthCharges.filter((charge) => charge.paid_at).reduce((sum, charge) => sum + paidAmount(charge), 0);
  const receivable = monthCharges.filter((charge) => !charge.paid_at && charge.due_date >= today)
    .reduce((sum, charge) => sum + (charge.due_date > today ? charge.amount_due_cents : charge.base_amount_cents), 0);
  const overdue = monthCharges.filter((charge) => !charge.paid_at && charge.due_date < today)
    .reduce((sum, charge) => sum + charge.base_amount_cents, 0);
  const revenue = Array.from({ length: 12 }, (_, index) => {
    const monthRef = String(year) + "-" + String(index + 1).padStart(2, "0") + "-01";
    return charges.filter((charge) => charge.reference_month === monthRef && charge.paid_at)
      .reduce((sum, charge) => sum + paidAmount(charge), 0) / 100;
  });
  return NextResponse.json({
    metrics: { activeStudents: students.length, receivedCents: received, receivableCents: receivable, overdueCents: overdue },
    revenue,
    students: students.slice(0, 6).map((student) => ({
      id: student.id, name: student.full_name, email: student.email ?? "", amount: student.monthly_amount_cents / 100,
    })),
  });
}
