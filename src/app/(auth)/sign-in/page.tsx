"use client";

import { createClient } from "@/lib/supabase/client";
import { Input } from "./components/ui/Input";
import { Button } from "./components/ui/Button";
import { useRouter } from "next/navigation";
import { useState } from "react";

export default function SignIn() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const [name, setName] = useState("");
  const [isSignUp, setIsSignUp] = useState(false);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setMessage("");
    setLoading(true);

    try {
      if (isSignUp) {
        const response = await fetch("/api/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ name, email, password }),
        });
        const payload = await response.json();
        if (!response.ok) {
          setError(payload.error ?? "Não foi possível criar sua conta.");
          return;
        }
        setIsSignUp(false);
        if (payload.confirmationRequired) {
          setMessage("Conta criada. Confira seu e-mail para confirmar o cadastro e depois entre.");
          return;
        }
        router.replace("/overview");
        router.refresh();
        return;
      }

      const supabase = createClient();
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email,
        password,
      });

      if (signInError) {
        setError("E-mail ou senha inválidos");
        return;
      }

      router.replace("/overview");
      router.refresh();
    } catch {
      setError("Não foi possível conectar ao serviço de autenticação.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <main className="bg-background text-foreground flex min-h-screen w-full">
      <div className="flex w-full lg:flex-1 lg:p-16">
        <div className="mx-auto flex w-full max-w-md flex-1 flex-col justify-center gap-12 px-4 py-10 md:gap-10">
          <div className="flex flex-col gap-10 md:gap-8">
            <div className="flex flex-col gap-2">
              <h1 className="text-foreground text-4xl font-bold">
                {isSignUp ? "Crie sua conta" : "Bem-vindo de volta!"}
              </h1>
              <p className="text-muted-foreground text-sm md:text-base">
                {isSignUp
                  ? "Cadastre o administrador do seu negócio para começar."
                  : "Informe seus dados para acessar sua conta."}
              </p>
            </div>

            <form className="flex flex-col gap-6" onSubmit={handleSubmit}>
              <div className="w-full space-y-4">
                {isSignUp && (
                  <Input
                    id="name"
                    name="name"
                    placeholder="Seu nome"
                    autoComplete="name"
                    label="Nome"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    minLength={2}
                    maxLength={120}
                    required
                  />
                )}
                <Input
                  id="email"
                  name="email"
                  placeholder="seu@email.com"
                  autoComplete="email"
                  type="email"
                  label="E-mail"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  required
                />

                <div className="flex flex-col gap-2">
                  <Input
                    id="password"
                    name="password"
                    placeholder="Digite sua senha"
                    type="password"
                    label="Senha"
                    autoComplete={isSignUp ? "new-password" : "current-password"}
                    minLength={isSignUp ? 8 : undefined}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                  />
                  <p className="text-sm">
                    {!isSignUp && <a
                      href="/forget-password"
                      className="text-muted-foreground hover:text-primary transition-colors"
                    >
                      Esqueceu a senha?
                    </a>}
                  </p>
                </div>

                {error && <p className="text-destructive text-sm">{error}</p>}
                {message && <p role="status" className="text-success text-sm">{message}</p>}
              </div>

              <hr className="border-border" />

              <div className="flex flex-col gap-4">
                <Button type="submit" label={isSignUp ? "Criar conta" : "Continuar"} isLoading={loading} />
                <p className="text-muted-foreground text-center text-sm">
                  Ao continuar, você concorda com os{" "}
                  <a
                    href="/terms"
                    className="text-foreground hover:text-primary underline underline-offset-4 transition-colors"
                  >
                    Termos de uso
                  </a>
                  .
                </p>
                <p className="text-muted-foreground text-center text-sm">
                  {isSignUp ? "Já tem uma conta?" : "Ainda não tem uma conta?"}{" "}
                  <button
                    type="button"
                    className="text-primary font-medium hover:underline"
                    onClick={() => {
                      setIsSignUp((current) => !current);
                      setError("");
                      setMessage("");
                    }}
                  >
                    {isSignUp ? "Entrar" : "Criar conta"}
                  </button>
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="bg-primary relative m-3 hidden overflow-hidden rounded-3xl lg:block lg:w-[45%]"
      />
    </main>
  );
}
