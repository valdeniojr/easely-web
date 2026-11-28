import { NextResponse } from "next/server";
import { getAuthenticatedSupabase } from "@/lib/supabase/authenticated";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, { params }: Context) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const { data, error } = await auth.supabase.from("companies").select("id, name, logo_path, primary_color, early_discount_percent").eq("id", id).eq("owner_id", auth.ownerId).maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Empresa não encontrada." }, { status: 404 });
  const logoUrl = data.logo_path ? auth.supabase.storage.from("company-logos").getPublicUrl(data.logo_path).data.publicUrl : null;
  return NextResponse.json({ company: { ...data, logo_url: logoUrl } });
}

export async function PATCH(request: Request, { params }: Context) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  let body: Record<string, unknown>;
  try { body = await request.json(); } catch { return NextResponse.json({ error: "Requisição inválida." }, { status: 400 }); }
  const updates: Record<string, string | number | null> = {};
  if ("name" in body) {
    if (typeof body.name !== "string" || body.name.trim().length < 2 || body.name.trim().length > 120) return NextResponse.json({ error: "O nome deve ter entre 2 e 120 caracteres." }, { status: 400 });
    updates.name = body.name.trim();
  }
  if ("primaryColor" in body) {
    if (typeof body.primaryColor !== "string" || !/^#[0-9a-f]{6}$/i.test(body.primaryColor)) return NextResponse.json({ error: "Informe uma cor hexadecimal válida." }, { status: 400 });
    updates.primary_color = body.primaryColor;
  }
  if ("logoPath" in body) {
    if (body.logoPath !== null && (typeof body.logoPath !== "string" || !body.logoPath.startsWith(`${id}/`))) return NextResponse.json({ error: "Caminho de logo inválido." }, { status: 400 });
    updates.logo_path = body.logoPath as string | null;
  }
  if (!Object.keys(updates).length) return NextResponse.json({ error: "Nenhuma alteração informada." }, { status: 400 });
  const { data, error } = await auth.supabase.from("companies").update(updates).eq("id", id).eq("owner_id", auth.ownerId).select("id, name, logo_path, primary_color, early_discount_percent").maybeSingle();
  if (error || !data) return NextResponse.json({ error: "Não foi possível salvar a empresa." }, { status: error ? 500 : 404 });
  const logoUrl = data.logo_path ? auth.supabase.storage.from("company-logos").getPublicUrl(data.logo_path).data.publicUrl : null;
  return NextResponse.json({ company: { ...data, logo_url: logoUrl } });
}

export async function POST(request: Request, { params }: Context) {
  const auth = await getAuthenticatedSupabase();
  if (!auth) return NextResponse.json({ error: "Não autenticado" }, { status: 401 });
  const { id } = await params;
  const { data: company } = await auth.supabase.from("companies").select("id").eq("id", id).eq("owner_id", auth.ownerId).maybeSingle();
  if (!company) return NextResponse.json({ error: "Empresa não encontrada." }, { status: 404 });
  const form = await request.formData();
  const file = form.get("logo");
  if (!(file instanceof File) || file.size === 0) return NextResponse.json({ error: "Selecione uma imagem." }, { status: 400 });
  const allowed = new Map([["image/png", "png"], ["image/jpeg", "jpg"], ["image/webp", "webp"], ["image/svg+xml", "svg"]]);
  const extension = allowed.get(file.type);
  if (!extension) return NextResponse.json({ error: "Use uma imagem PNG, JPG, WebP ou SVG." }, { status: 415 });
  if (file.size > 5 * 1024 * 1024) return NextResponse.json({ error: "A imagem deve ter no máximo 5 MB." }, { status: 413 });
  const path = `${id}/${crypto.randomUUID()}.${extension}`;
  const { error: uploadError } = await auth.supabase.storage.from("company-logos").upload(path, file, { contentType: file.type, upsert: false });
  if (uploadError) return NextResponse.json({ error: "Não foi possível enviar a imagem." }, { status: 500 });
  const { data, error } = await auth.supabase.from("companies").update({ logo_path: path }).eq("id", id).eq("owner_id", auth.ownerId).select("id, name, logo_path, primary_color, early_discount_percent").single();
  if (error) {
    await auth.supabase.storage.from("company-logos").remove([path]);
    return NextResponse.json({ error: "Não foi possível salvar a imagem." }, { status: 500 });
  }
  const logoUrl = auth.supabase.storage.from("company-logos").getPublicUrl(path).data.publicUrl;
  return NextResponse.json({ company: { ...data, logo_url: logoUrl } });
}
