import { NextResponse, type NextRequest } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

export async function PUT(request: NextRequest) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  let companyId: unknown;
  try { companyId = (await request.json()).companyId; } catch { return NextResponse.json({ error: "Requisição inválida." }, { status: 400 }); }
  if (typeof companyId !== "string") return NextResponse.json({ error: "Empresa inválida." }, { status: 400 });
  const { data } = await auth.supabase.from("companies").select("id").eq("id", companyId).eq("owner_id", auth.ownerId).maybeSingle();
  if (!data) return NextResponse.json({ error: "Empresa não encontrada." }, { status: 404 });
  const response = NextResponse.json({ activeCompanyId: data.id });
  response.cookies.set("easely-company-id", data.id, { httpOnly: true, sameSite: "lax", secure: process.env.NODE_ENV === "production", path: "/", maxAge: 60 * 60 * 24 * 365 });
  return response;
}
