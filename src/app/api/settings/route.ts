import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { data, error } = await auth.supabase.from("companies").select("id, name, logo_path, primary_color, early_discount_percent").eq("id", auth.companyId).single();
  if (error) return NextResponse.json({ error: "Não foi possível carregar as configurações." }, { status: 500 });
  const logoUrl = data.logo_path ? auth.supabase.storage.from("company-logos").getPublicUrl(data.logo_path).data.publicUrl : null;
  return NextResponse.json({ settings: { ...data, logo_url: logoUrl } });
}

export async function PATCH(request: Request) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  let body: { earlyDiscountPercent?: unknown };
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requisição inválida." }, { status: 400 }); }
  const percent = Number(body.earlyDiscountPercent);
  if (!Number.isFinite(percent) || percent < 0 || percent >= 100 || Math.round(percent * 100) / 100 !== percent) {
    return NextResponse.json({ error: "Informe um desconto entre 0% e 99,99%, com até duas casas decimais." }, { status: 400 });
  }
  const { data, error } = await auth.supabase.from("companies").update({ early_discount_percent: percent, updated_at: new Date().toISOString() }).eq("id", auth.companyId).select("early_discount_percent").single();
  if (error) return NextResponse.json({ error: "Não foi possível salvar o desconto." }, { status: 500 });
  return NextResponse.json({ settings: data });
}
