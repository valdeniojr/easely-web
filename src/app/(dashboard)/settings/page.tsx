"use client";

import { useEffect, useState, type FormEvent } from "react";
import Image from "next/image";
import { Breadcrumb } from "../components/layout/Breadcrumb";
import { Title } from "../components/layout/Title";
import { Input } from "@/app/(auth)/sign-in/components/ui/Input";
import { Button } from "@/app/(auth)/sign-in/components/ui/Button";
import { useTheme } from "@/app/providers";

type Company = { id: string; name: string; logo_path: string | null; logo_url: string | null; primary_color: string; early_discount_percent: number };

export default function SettingsPage() {
  const { theme, setTheme } = useTheme();
  const [company, setCompany] = useState<Company | null>(null);
  const [percent, setPercent] = useState("0");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    fetch("/api/settings").then(async (response) => {
      const payload = await response.json();
      if (response.ok) { setCompany(payload.settings); setPercent(String(payload.settings.early_discount_percent)); }
      else setError(payload.error ?? "Não foi possível carregar as configurações.");
    }).catch(() => setError("Não foi possível carregar as configurações.")).finally(() => setLoading(false));
  }, []);

  async function saveCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!company) return;
    const form = new FormData(event.currentTarget);
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/companies/" + company.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name: form.get("companyName"), primaryColor: form.get("primaryColor") }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "Não foi possível salvar a empresa."); return; }
      setCompany((current) => current ? { ...current, ...payload.company } : current);
      document.documentElement.style.setProperty("--primary", payload.company.primary_color);
      document.documentElement.style.setProperty("--ring", payload.company.primary_color);
      window.dispatchEvent(new Event("easely-company-changed"));
      setMessage("Identidade da empresa salva.");
    } catch { setError("Não foi possível salvar a empresa."); }
    finally { setSaving(false); }
  }

  async function uploadLogo(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!company) return;
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const file = form.get("logo");
    if (!(file instanceof File) || file.size === 0) { setError("Selecione uma imagem."); return; }
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/companies/" + company.id, { method: "POST", body: form });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "Não foi possível enviar a imagem."); return; }
      setCompany((current) => current ? { ...current, ...payload.company } : current);
      setMessage("Logo atualizado.");
      formElement.reset();
    } catch { setError("Não foi possível enviar a imagem."); }
    finally { setSaving(false); }
  }

  async function removeLogo() {
    if (!company) return;
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/companies/" + company.id, { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ logoPath: null }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "Não foi possível remover o logo."); return; }
      setCompany((current) => current ? { ...current, ...payload.company, logo_url: null } : current);
      setMessage("Logo removido.");
    } catch { setError("Não foi possível remover o logo."); }
    finally { setSaving(false); }
  }

  async function saveDiscount(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSaving(true); setError(""); setMessage("");
    try {
      const response = await fetch("/api/settings", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ earlyDiscountPercent: Number(percent) }) });
      const payload = await response.json();
      if (!response.ok) { setError(payload.error ?? "Não foi possível salvar."); return; }
      setPercent(String(payload.settings.early_discount_percent));
      setMessage("Desconto salvo. A regra será registrada em cada nova cobrança.");
    } catch { setError("Não foi possível salvar o desconto."); }
    finally { setSaving(false); }
  }

  return <>
    <div className="flex flex-col gap-8"><Breadcrumb /><Title title="Configurações" subtitle="Gerencie a identidade e as regras do seu negócio." /></div>
    {loading ? <div className="mt-8 space-y-5" aria-label="Carregando configurações" aria-busy="true"><div className="skeleton h-64 max-w-2xl rounded-xl" /><div className="skeleton h-48 max-w-2xl rounded-xl" /></div> : <>
      {company && <section className="bg-card border-border mt-8 max-w-2xl rounded-xl border p-6 sm:p-8">
        <h2 className="text-card-foreground text-base font-semibold">Identidade da empresa</h2>
        <p className="text-muted-foreground mt-2 text-sm">Nome, marca e cor exibidos no espaço atual.</p>
        <form className="mt-6 flex flex-col gap-5" onSubmit={saveCompany}>
          <Input label="Nome da empresa" name="companyName" minLength={2} maxLength={120} defaultValue={company.name} required />
          <label className="text-foreground flex items-center justify-between gap-4 text-sm font-medium">Cor principal<input aria-label="Cor principal" type="color" name="primaryColor" defaultValue={company.primary_color} className="border-border size-11 cursor-pointer rounded-lg border bg-transparent p-1" /></label>
          <div className="flex items-center gap-3">{company.logo_url ? <Image src={company.logo_url} alt={"Logo " + company.name} width={48} height={48} unoptimized className="size-12 rounded-lg object-contain" /> : <div className="bg-accent text-primary flex size-12 items-center justify-center rounded-lg text-xs font-semibold">{company.name.slice(0, 2).toUpperCase()}</div>}<span className="text-muted-foreground text-xs">PNG, JPG, WebP ou SVG · até 5 MB</span>{company.logo_path && <button type="button" onClick={() => void removeLogo()} disabled={saving} className="text-destructive ml-auto text-sm">Remover</button>}</div>
          {error && <p role="alert" className="text-destructive text-sm">{error}</p>}{message && <p role="status" className="text-success text-sm">{message}</p>}
          <Button type="submit" label="Salvar identidade" isLoading={saving} className="sm:max-w-64" />
        </form>
        <form onSubmit={uploadLogo} className="border-border mt-5 flex flex-col gap-3 border-t pt-5 sm:flex-row sm:items-end"><label className="text-muted-foreground flex-1 text-sm">Enviar logo<input type="file" name="logo" accept="image/png,image/jpeg,image/webp,image/svg+xml" className="border-input bg-background text-foreground mt-2 block w-full rounded-lg border p-2 text-sm" /></label><Button type="submit" label="Enviar imagem" isLoading={saving} className="sm:max-w-44" /></form>
      </section>}
      <section className="bg-card border-border mt-6 flex max-w-2xl items-center justify-between gap-6 rounded-xl border p-6"><div><h2 className="text-card-foreground text-base font-semibold">Modo escuro</h2><p className="text-muted-foreground mt-2 text-sm">Use uma aparência escura em todas as telas neste navegador.</p></div><button type="button" role="switch" aria-label="Modo escuro" aria-checked={theme === "dark"} onClick={() => setTheme(theme === "dark" ? "light" : "dark")} className={"relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors " + (theme === "dark" ? "bg-primary" : "bg-muted-foreground/40")}><span className={"inline-block size-5 transform rounded-full bg-white shadow transition-transform " + (theme === "dark" ? "translate-x-6" : "translate-x-1")} /></button></section>
      <section className="bg-card border-border mt-6 max-w-2xl rounded-xl border p-6 sm:p-8"><h2 className="text-card-foreground text-base font-semibold">Desconto por pagamento antecipado</h2><p className="text-muted-foreground mt-2 text-sm">O desconto vale quando o pagamento for registrado antes do vencimento.</p><form className="mt-6 flex flex-col gap-4" onSubmit={saveDiscount}><Input label="Desconto padrão (%)" name="earlyDiscountPercent" type="number" min="0" max="99.99" step="0.01" value={percent} onChange={(event) => setPercent(event.target.value)} disabled={loading} />{error && <p role="alert" className="text-destructive text-sm">{error}</p>}{message && <p role="status" className="text-success text-sm">{message}</p>}<Button type="submit" label="Salvar configuração" isLoading={saving} disabled={loading} className="sm:max-w-64" /></form></section>
    </>}
  </>;
}
