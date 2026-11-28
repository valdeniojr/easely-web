"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import Logo from "@/assets/logo.svg";
import { CaretUpDownIcon, CheckIcon, PlusIcon } from "@phosphor-icons/react";

type Company = { id: string; name: string; logo_path: string | null; logo_url: string | null; primary_color: string };

export function WorkspaceSwitcher() {
  const router = useRouter();
  const [companies, setCompanies] = useState<Company[]>([]);
  const [activeId, setActiveId] = useState("");
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const selected = companies.find((company) => company.id === activeId);

  async function loadCompanies() {
    try {
      const response = await fetch("/api/companies");
      const payload = await response.json();
      if (response.ok) {
        setCompanies(payload.companies ?? []);
        setActiveId(payload.activeCompanyId ?? payload.companies?.[0]?.id ?? "");
      } else setError(payload.error ?? "Não foi possível carregar as empresas.");
    } catch { setError("Não foi possível carregar as empresas."); }
    finally { setIsLoading(false); }
  }

  useEffect(() => {
    const timer = window.setTimeout(() => { void loadCompanies(); }, 0);
    return () => window.clearTimeout(timer);
  }, []);
  useEffect(() => {
    function outside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) setIsOpen(false);
    }
    document.addEventListener("mousedown", outside);
    return () => document.removeEventListener("mousedown", outside);
  }, []);

  async function selectCompany(company: Company) {
    setError("");
    const response = await fetch("/api/companies/active", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ companyId: company.id }) });
    if (!response.ok) { setError("Não foi possível trocar de empresa."); return; }
    setActiveId(company.id);
    setIsOpen(false);
    window.dispatchEvent(new Event("easely-company-changed"));
    router.refresh();
  }

  async function createCompany(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");
    const response = await fetch("/api/companies", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ name }) });
    const payload = await response.json();
    if (!response.ok) { setError(payload.error ?? "Não foi possível criar a empresa."); return; }
    setCompanies((current) => [...current, payload.company]);
    setActiveId(payload.company.id);
    setName("");
    setCreating(false);
    setIsOpen(false);
    window.dispatchEvent(new Event("easely-company-changed"));
    router.refresh();
  }

  return (
    <div ref={containerRef} className="relative">
      <button type="button" aria-haspopup="listbox" aria-expanded={isOpen} onClick={() => setIsOpen((value) => !value)} className="border-border bg-background hover:bg-accent flex min-w-48 items-center justify-between gap-4 rounded-lg border px-3 py-2.5 transition-colors duration-150">
        <span className="flex min-w-0 items-center gap-3">
          <span className="bg-accent flex size-8 shrink-0 items-center justify-center overflow-hidden rounded-md">
            {selected?.logo_url ? <Image src={selected.logo_url} width={32} height={32} alt="" unoptimized className="size-full object-contain" /> : <Image src={Logo} width={16} height={16} alt="" className="invert" />}
          </span>
          <span className="truncate text-sm font-medium">{isLoading ? "Carregando..." : selected?.name ?? "Criar empresa"}</span>
        </span>
        <CaretUpDownIcon size={18} className="text-muted-foreground shrink-0" weight="bold" />
      </button>
      {isOpen && <div className="bg-popover border-border absolute top-full left-0 z-30 mt-2 w-72 overflow-hidden rounded-xl border shadow-lg motion-safe:animate-[pop-in_140ms_ease-out]">
        {error && <p role="alert" className="text-destructive px-3 pt-3 text-xs">{error}</p>}
        <ul role="listbox" className="max-h-60 overflow-y-auto p-1">
          {companies.map((company) => <li key={company.id} role="option" aria-selected={company.id === activeId}>
            <button type="button" onClick={() => void selectCompany(company)} className={`text-popover-foreground hover:bg-accent flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-left text-sm transition-colors ${company.id === activeId ? "bg-accent font-medium" : ""}`}>
              <span className="truncate">{company.name}</span>{company.id === activeId && <CheckIcon size={18} weight="bold" className="text-primary" />}
            </button>
          </li>)}
        </ul>
        {creating ? <form onSubmit={createCompany} className="border-border flex flex-col gap-2 border-t p-3">
          <label htmlFor="new-company-name" className="text-muted-foreground text-xs">Nome da empresa</label>
          <input id="new-company-name" value={name} onChange={(event) => setName(event.target.value)} minLength={2} maxLength={120} required className="border-input bg-background text-foreground h-10 rounded-md border px-3 text-sm" autoFocus />
          <div className="flex justify-end gap-2"><button type="button" onClick={() => setCreating(false)} className="text-muted-foreground px-3 py-2 text-sm">Cancelar</button><button type="submit" className="bg-primary text-primary-foreground rounded-md px-3 py-2 text-sm">Criar</button></div>
        </form> : <button type="button" onClick={() => { setCreating(true); setError(""); }} className="text-primary border-border flex w-full items-center gap-2 border-t px-4 py-3 text-sm font-medium"><PlusIcon size={16} /> Nova empresa</button>}
      </div>}
    </div>
  );
}
