import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

export async function POST(_request: Request, context: { params: Promise<{ id: string }> }) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await context.params;
  const { data, error } = await auth.supabase.from("monthly_charges").update({ paid_at: new Date().toISOString(), payment_method: "manual" }).eq("id", id).eq("company_id", auth.companyId).is("paid_at", null).select("id").maybeSingle();
  if (error) return NextResponse.json({ error: "Não foi possível registrar o pagamento." }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Cobrança não encontrada ou já paga." }, { status: 409 });
  return NextResponse.json({ paid: true });
}
