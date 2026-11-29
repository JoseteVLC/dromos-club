"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useI18n } from "@/lib/i18n/client";
import { Icon, type IconName } from "@/components/icon";

/** Icono de cada pestaña: a color cuando está activa, en gris cuando no */
const ICONS = { hoy: "wod", semana: "calendar", dia: "list", feed: "activity", ranking: "trophy", historial: "chart", coach: "clipboard", importar: "plus", panel: "users", admin: "shield", perfil: "user" } as const satisfies Record<string, IconName>;
type Item = { href: string; key: keyof typeof ICONS; label: string; active: boolean };

function useItems(isCoach: boolean, competition: boolean): Item[] {
  const path = usePathname();
  const { t } = useI18n();
  return [
    { href: "/", key: "hoy", label: t("WODs"), active: path === "/" || path.startsWith("/d/") },
    { href: "/dia", key: "dia", label: t("Día"), active: path.startsWith("/dia") },
    { href: "/feed", key: "feed", label: t("Feed"), active: path.startsWith("/feed") },
    ...(competition ? [] : [{ href: "/ranking", key: "ranking" as const, label: t("Ranking"), active: path.startsWith("/ranking") || path.startsWith("/medallas") }]),
    { href: "/historial", key: "historial", label: t("Historial"), active: path.startsWith("/historial") || path.startsWith("/marcas") },
    ...(isCoach ? [{ href: "/coach", key: "coach" as const, label: t("Coach"), active: path.startsWith("/coach") }] : []),
    { href: "/perfil", key: "perfil", label: t("Perfil"), active: path.startsWith("/perfil") },
  ];
}

/** Menú de abajo (móvil y tablet). En el ordenador se usa el lateral. */
export function BottomNav({ isCoach, competition = false }: { isCoach: boolean; competition?: boolean }) {
  const items = useItems(isCoach, competition);
  return (
    // Va debajo del contenido (no flota): la pantalla de la app es fija y solo hace scroll el contenido
    <nav className="z-20 shrink-0 border-t border-line bg-bg pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="mx-auto flex max-w-2xl">
        {items.map((it) => (
          <Link
            key={it.key}
            href={it.href}
            className={`flex min-w-0 flex-1 flex-col items-center gap-1 py-2 font-semibold uppercase ${items.length > 6 ? "text-[9.5px] tracking-normal" : "text-[11px] tracking-wide"} ${
              it.active ? "text-accent" : "text-muted"
            }`}
          >
            {it.active ? <Icon name={ICONS[it.key]} size={24} /> : <Icon name={ICONS[it.key]} size={24} mono />}
            {it.label}
          </Link>
        ))}
      </div>
    </nav>
  );
}

/** Menú lateral del ordenador: las mismas secciones, más la semana y los atajos del equipo */
export function SideNav({ isCoach, isAdmin, competition = false, boxName, logo }: { isCoach: boolean; isAdmin: boolean; competition?: boolean; boxName: string; logo: string }) {
  const path = usePathname();
  const { t } = useI18n();
  const base = useItems(isCoach, competition);
  const items: Item[] = [
    base[0],
    { href: "/semana", key: "semana", label: t("Semana"), active: path.startsWith("/semana") },
    ...base.slice(1).filter((i) => i.key !== "coach" && i.key !== "perfil"),
  ];
  const staff: Item[] = isCoach
    ? [
        { href: "/coach", key: "coach", label: t("Coach"), active: path === "/coach" || /^\/coach\/[0-9a-f-]{36}/.test(path) },
        { href: "/coach/semana", key: "importar", label: t("Importar WODs"), active: path.startsWith("/coach/semana") },
        { href: "/coach/panel", key: "panel", label: t("Panel del box"), active: path.startsWith("/coach/panel") },
        ...(isAdmin ? [{ href: "/admin", key: "admin" as const, label: "Admin", active: path.startsWith("/admin") }] : []),
      ]
    : [];
  const link = (it: Item) => (
    <Link
      key={it.key}
      href={it.href}
      className={`flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold ${it.active ? "bg-accent/15 text-accent" : "text-muted hover:bg-line/60 hover:text-fg"}`}
    >
      {it.active ? <Icon name={ICONS[it.key]} size={20} /> : <Icon name={ICONS[it.key]} size={20} mono />}
      {it.label}
    </Link>
  );
  return (
    <nav className="hidden w-60 shrink-0 flex-col gap-1 overflow-y-auto border-r border-line px-3 py-5 lg:flex">
      <Link href="/" className="mb-6 flex min-w-0 items-center gap-2.5 px-3" aria-label={boxName}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logo} alt="" className="h-8 w-8 shrink-0 rounded-lg object-contain" />
        <span className="truncate font-display text-base font-bold uppercase tracking-wide">{boxName}</span>
      </Link>
      {items.map(link)}
      {staff.length > 0 && <p className="mt-5 px-3 pb-1 text-[11px] font-semibold uppercase tracking-wider text-muted">{t("Equipo")}</p>}
      {staff.map(link)}
      <div className="mt-auto pt-4">{link(base.find((i) => i.key === "perfil")!)}</div>
    </nav>
  );
}
