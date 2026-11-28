"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { Input } from "@/app/(auth)/sign-in/components/ui/Input";

export default function ForgetPasswordForm({ hasInvalidLink }: { hasInvalidLink: boolean }) {
  const [email, setEmail] = useState("");
  const [showInvalidLink, setShowInvalidLink] = useState(hasInvalidLink);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setLoading(true);
    setError("");
    setMessage("");

    try {
      const appUrl = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/+$/, "") || window.location.origin;
      const redirectTo = new URL("/auth/callback", appUrl);
      redirectTo.searchParams.set("next", "/update-password");

      const supabase = createClient();
      const { error: resetError } = await supabase.auth.resetPasswordForEmail(email.trim(), {
        redirectTo: redirectTo.toString(),
      });

      if (resetError) {
        setError("Não foi possível solicitar a recuperação agora. Tente novamente mais tarde.");
        return;
      }

      setShowInvalidLink(false);
      setMessage("Se houver uma conta associada a esse e-mail, enviaremos instruções para redefinir sua senha. Verifique também a caixa de spam.");
    } catch {
      setError("Não foi possível solicitar a recuperação agora. Tente novamente mais tarde.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-background text-foreground flex min-h-screen w-full items-center justify-center px-4 py-10">
      <section className="bg-card border-border w-full max-w-md rounded-2xl border p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-foreground text-3xl font-bold">Recuperar senha</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Informe o e-mail da sua conta. Se ele estiver cadastrado, enviaremos um link para criar uma nova senha.
          </p>
        </div>

        {showInvalidLink && (
          <p role="alert" className="text-destructive mt-5 text-sm leading-relaxed">
            Este link expirou ou não é válido. Solicite um novo link de recuperação.
          </p>
        )}

        <form className="mt-8 flex flex-col gap-6" onSubmit={handleSubmit}>
          <Input
            label="E-mail"
            name="email"
            type="email"
            autoComplete="email"
            placeholder="seu@email.com"
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
          {message && <p role="status" className="text-success text-sm leading-relaxed">{message}</p>}
          <Button type="submit" label="Enviar link de recuperação" isLoading={loading} />
        </form>

        <p className="text-muted-foreground mt-6 text-center text-sm">
          <Link href="/sign-in" className="text-primary font-medium hover:underline">Voltar ao login</Link>
        </p>
      </section>
    </main>
  );
}
