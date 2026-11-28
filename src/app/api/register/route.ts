import { createClient } from "@/lib/supabase/server";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  let body: { name?: string; email?: string; password?: string };

  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Requisição inválida" }, { status: 400 });
  }

  const name = body.name?.trim();
  const email = body.email?.trim();
  const password = body.password;

  if (!name || name.length < 2 || name.length > 120 || !email || !password || password.length < 8) {
    return NextResponse.json(
      { error: "Informe seu nome, um e-mail válido e uma senha com pelo menos 8 caracteres." },
      { status: 400 },
    );
  }

  const supabase = await createClient();
  const appUrl =
    process.env.NEXT_PUBLIC_APP_URL ?? new URL(request.url).origin;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: name },
      emailRedirectTo: appUrl + "/auth/callback",
    },
  });

  if (error) {
    return NextResponse.json(
      { error: "Não foi possível criar a conta com esses dados." },
      { status: 400 },
    );
  }

  return NextResponse.json(
    {
      id: data.user?.id,
      email: data.user?.email,
      confirmationRequired: !data.session,
    },
    { status: 201 },
  );
}
