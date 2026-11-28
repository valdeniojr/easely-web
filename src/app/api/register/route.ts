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
      emailRedirectTo: new URL("/auth/callback", appUrl).toString(),
    },
  });

  if (error) {
    const code = error.code ?? "";
    const failures: Record<string, [number, string]> = {
      weak_password: [400, "Escolha uma senha mais forte."],
      email_address_invalid: [400, "Confira o endereço de e-mail informado."],
      over_email_send_rate_limit: [429, "Aguarde alguns minutos antes de solicitar outro e-mail de confirmação."],
      over_request_rate_limit: [429, "Muitas tentativas. Aguarde alguns minutos e tente novamente."],
      email_address_not_authorized: [503, "O envio de confirmações para este endereço está indisponível. Entre em contato com o administrador."],
      signup_disabled: [403, "O cadastro está desativado no momento."],
      user_already_exists: [400, "Confira sua caixa de entrada. Se já tiver uma conta, entre ou recupere sua senha."],
    };
    const [status, message] = failures[code] ?? [503, "O serviço de cadastro está indisponível. Tente novamente em alguns minutos."];
    console.error("Falha no cadastro Supabase", { code, status: error.status });
    return NextResponse.json({ error: message }, { status });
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
