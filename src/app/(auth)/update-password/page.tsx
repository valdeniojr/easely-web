"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { Input } from "@/app/(auth)/sign-in/components/ui/Input";

export default function UpdatePasswordPage() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [confirmation, setConfirmation] = useState("");
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  function clearRecoveryMarker() {
    document.cookie = "password-recovery=; Max-Age=0; Path=/update-password; SameSite=Lax";
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    setMessage("");

    if (password.length < 8) {
      setError("A senha precisa ter pelo menos 8 caracteres.");
      return;
    }
    if (password !== confirmation) {
      setError("As senhas não coincidem.");
      return;
    }

    setLoading(true);
    try {
      const supabase = createClient();
      const { error: updateError } = await supabase.auth.updateUser({ password });

      if (updateError) {
        if (updateError.status === 401 || updateError.status === 403) {
          clearRecoveryMarker();
          router.replace("/forget-password?error=recovery-link");
          return;
        }
        setError("Não foi possível atualizar sua senha. Tente novamente.");
        return;
      }

      const { error: signOutError } = await supabase.auth.signOut({ scope: "local" });
      if (signOutError) {
        clearRecoveryMarker();
        setMessage("Sua senha foi atualizada. Não foi possível encerrar a sessão automaticamente.");
        return;
      }

      clearRecoveryMarker();
      router.replace("/sign-in");
      router.refresh();
    } catch {
      setError("Não foi possível atualizar sua senha. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-background text-foreground flex min-h-screen w-full items-center justify-center px-4 py-10">
      <section className="bg-card border-border w-full max-w-md rounded-2xl border p-6 shadow-sm sm:p-8">
        <div className="flex flex-col gap-2">
          <h1 className="text-foreground text-3xl font-bold">Criar nova senha</h1>
          <p className="text-muted-foreground text-sm leading-relaxed">
            Escolha uma senha com pelo menos 8 caracteres.
          </p>
        </div>

        <form className="mt-8 flex flex-col gap-5" onSubmit={handleSubmit}>
          <Input
            label="Nova senha"
            name="password"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            required
          />
          <Input
            label="Confirmar nova senha"
            name="confirmation"
            type="password"
            autoComplete="new-password"
            minLength={8}
            value={confirmation}
            onChange={(event) => setConfirmation(event.target.value)}
            required
          />
          {error && <p role="alert" className="text-destructive text-sm">{error}</p>}
          {message && (
            <p role="status" className="text-success text-sm leading-relaxed">
              {message} <Link href="/sign-in" className="font-medium underline">Voltar ao login</Link>
            </p>
          )}
          <Button type="submit" label="Salvar nova senha" isLoading={loading} />
        </form>

        <p className="text-muted-foreground mt-6 text-center text-sm">
          <Link href="/forget-password" className="text-primary font-medium hover:underline">Solicitar outro link</Link>
        </p>
      </section>
    </main>
  );
}
