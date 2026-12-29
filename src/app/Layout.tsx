import type { ReactNode } from "react";
import { NavLink, Outlet } from "react-router";
import { usePractice } from "@/features/practice/context";
import type { Health } from "@/shared/api";
import { DEMO } from "@/shared/demo";
import { gigabytes, seconds } from "@/shared/format";
import { Icon } from "@/shared/ui";

export function Logo() {
  return (
    <span className="flex items-center gap-2.5 text-lg font-bold">
      <img src={`${import.meta.env.BASE_URL}favicon.svg`} alt="" width={44} height={44} className="-my-2" />Fluye
    </span>
  );
}

const Pill = ({ children }: { children: ReactNode }) => (
  <span className="flex items-center gap-2 rounded-full border border-line bg-card px-4 py-2 text-sm text-soft">{children}</span>
);

const LINKS = [
  { to: "/", icon: "mic", label: "Practicar" },
  { to: "/historial", icon: "history", label: "Historial" },
  { to: "/progreso", icon: "progress", label: "Progreso" },
  { to: "/ajustes", icon: "settings", label: "Ajustes" },
] as const;

export function Layout({ health, offline }: { health: Health | null; offline: boolean }) {
  const { state } = usePractice();
  const live = state.status !== "idle";
  const memory = health?.gpu_memory_mb;
  return (
    <div className="mx-auto min-h-dvh max-w-7xl px-6 pt-5 pb-32">
      <header className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <div className="flex flex-wrap gap-2">
          <Pill>
            <span className={`size-2 rounded-full ${offline ? "bg-coral" : DEMO ? "bg-amber" : "bg-mint"}`} />
            {offline ? "Sin conexión con el motor" : DEMO ? "Demo · datos de ejemplo" : "Todo local"}
          </Pill>
          {live && memory && (
            <Pill>GPU <span className="font-mono text-text">{gigabytes(memory.used)} / {gigabytes(memory.total)} GB</span></Pill>
          )}
          {live && state.responseMs !== null && (
            <Pill>Respuesta <span className="font-mono text-text">{seconds(state.responseMs)}</span></Pill>
          )}
        </div>
      </header>
      <main><Outlet /></main>
      <nav
        aria-label="Principal"
        className="fixed bottom-5 left-1/2 flex -translate-x-1/2 gap-1 rounded-full border border-line bg-card p-1.5 shadow-2xl shadow-black"
      >
        {LINKS.map(({ to, icon, label }) => (
          <NavLink
            key={to} to={to} end={to === "/"}
            className="flex items-center gap-2 rounded-full px-4 py-3 text-soft hover:text-text aria-[current=page]:bg-mint aria-[current=page]:font-semibold aria-[current=page]:text-on-mint"
          >
            <Icon name={icon} />
            <span className="max-sm:sr-only">{label}</span>
            {to === "/" && live && <span className="size-2 rounded-full bg-coral" role="img" aria-label="Sesión en curso" />}
          </NavLink>
        ))}
      </nav>
    </div>
  );
}
