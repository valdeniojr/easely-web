import { createClient } from "@/lib/supabase/server";
import { cookies } from "next/headers";

export async function getAuthenticatedSupabase() {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  const ownerId = data?.claims?.sub;
  if (error || typeof ownerId !== "string") return null;
  const { data: profile } = await supabase.from("profiles").select("id").eq("id", ownerId).maybeSingle();
  if (!profile) {
    const { error: profileError } = await supabase.from("profiles").insert({ id: ownerId, full_name: "Administrador" });
    if (profileError && profileError.code !== "23505") return null;
  }
  const cookieStore = await cookies();
  const selectedCompanyId = cookieStore.get("easely-company-id")?.value;
  let companyId: string | null = null;
  if (selectedCompanyId) {
    const { data } = await supabase.from("companies").select("id").eq("owner_id", ownerId).eq("id", selectedCompanyId).maybeSingle();
    companyId = data?.id ?? null;
  }
  if (!companyId) {
    const { data } = await supabase.from("companies").select("id").eq("owner_id", ownerId).order("created_at").limit(1).maybeSingle();
    companyId = data?.id ?? null;
  }

  return { supabase, ownerId, companyId };
}
