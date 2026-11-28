import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

export async function GET() {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { data, error } = await auth.supabase
    .from("companies")
    .select("id, name, logo_path, primary_color, early_discount_percent")
    .eq("owner_id", auth.ownerId)
    .order("created_at");
  if (error) return NextResponse.json({ error: "Não foi possível carregar as empresas." }, { status: 500 });
  const cookieStore = await cookies();
  const selectedId = cookieStore.get("easely-company-id")?.value;
  const activeCompanyId = (data ?? []).some((company) => company.id === selectedId) ? selectedId! : (data ?? [])[0]?.id ?? null;
  const companies = (data ?? []).map((company) => ({
    ...company,
    logo_url: company.logo_path ? auth.supabase.storage.from("company-logos").getPublicUrl(company.logo_path).data.publicUrl : null,
  }));
  return NextResponse.json({ companies, activeCompanyId });
}

export async function POST(request: Request) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  let name = "";
  try {
    const body = await request.json();
    name = typeof body.name === "string" ? body.name.trim() : "";
  } catch {
    return NextResponse.json({ error: "Requisição inválida." }, { status: 400 });
  }
  if (name.length < 2 || name.length > 120) return NextResponse.json({ error: "O nome deve ter entre 2 e 120 caracteres." }, { status: 400 });
  const { data, error } = await auth.supabase.from("companies").insert({ owner_id: auth.ownerId, name }).select("id, name, logo_path, primary_color, early_discount_percent").single();
  if (error) return NextResponse.json({ error: "Não foi possível criar a empresa." }, { status: 500 });
  const response = NextResponse.json({ company: data }, { status: 201 });
  response.cookies.set("easely-company-id", data.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}
