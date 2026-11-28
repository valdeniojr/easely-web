"use client";

import { useEffect, useState } from "react";

import { Header } from "./components/layout/Header";
import { Sidebar } from "./components/layout/Sidebar";

interface DashboardLayoutProps {
  children: React.ReactNode;
}

export default function DashboardLayout({ children }: DashboardLayoutProps) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);

  useEffect(() => {
    let active = true;
    async function loadBrand() {
      const response = await fetch("/api/settings").catch(() => null);
      if (!response?.ok) return;
      const payload = await response.json();
      if (!active || !payload.settings?.primary_color) return;
      document.documentElement.style.setProperty("--primary", payload.settings.primary_color);
      document.documentElement.style.setProperty("--ring", payload.settings.primary_color);
      document.documentElement.style.setProperty("--brand", payload.settings.primary_color);
    }
    void loadBrand();
    window.addEventListener("easely-company-changed", loadBrand);
    return () => { active = false; window.removeEventListener("easely-company-changed", loadBrand); };
  }, []);

  return (
    <div className="bg-background text-foreground min-h-screen md:flex">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="min-w-0 flex-1">
        <div className="mx-auto w-full max-w-[1600px] px-4 py-6 sm:px-6 md:px-8 md:py-10 lg:px-12">
          <Header onOpenSidebar={() => setIsSidebarOpen(true)} />

          <main className="mt-10">{children}</main>
        </div>
      </div>
    </div>
  );
}
