"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { useI18n } from "@/lib/i18n/client";

/**
 * Calendario propio: la semana empieza siempre en lunes y los nombres salen en el idioma de la app
 * (el del navegador/sistema no se puede cambiar en el <input type="date"> nativo).
 */
const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m + 1)}-${pad(d)}`;

export function CalendarPicker({
  value,
  min,
  max,
  onSelect,
  onClose,
  align = "center",
}: {
  value?: string;
  min?: string | null;
  max?: string | null;
  onSelect: (v: string) => void;
  onClose: () => void;
  align?: "center" | "left";
}) {
  const { t, locale } = useI18n();
  const today = useMemo(() => {
    const d = new Date();
    return iso(d.getFullYear(), d.getMonth(), d.getDate());
  }, []);
  const start = value || today;
  const [y, setY] = useState(Number(start.slice(0, 4)));
  const [m, setM] = useState(Number(start.slice(5, 7)) - 1);
  const ref = useRef<HTMLDivElement>(null);

  // Cerrar con Escape o al tocar fuera
  useEffect(() => {
    const key = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    const down = (e: PointerEvent) => ref.current && !ref.current.contains(e.target as Node) && onClose();
    document.addEventListener("keydown", key);
    document.addEventListener("pointerdown", down);
    return () => {
      document.removeEventListener("keydown", key);
      document.removeEventListener("pointerdown", down);
    };
  }, [onClose]);

  // Lunes primero: nombres cortos de los días en el idioma de la app (2 de enero de 2023 fue lunes)
  const weekdays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => new Date(Date.UTC(2023, 0, 2 + i)).toLocaleDateString(locale, { weekday: "short", timeZone: "UTC" }).replace(".", "")),
    [locale],
  );
  const months = useMemo(
    () => Array.from({ length: 12 }, (_, i) => new Date(Date.UTC(2023, i, 15)).toLocaleDateString(locale, { month: "long", timeZone: "UTC" })),
    [locale],
  );

  const first = new Date(Date.UTC(y, m, 1)).getUTCDay(); // 0 = domingo
  const lead = (first + 6) % 7; // huecos antes del día 1 empezando en lunes
  const days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const cells: (number | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => i + 1)];
  while (cells.length % 7) cells.push(null);

  const minY = min ? Number(min.slice(0, 4)) : 1930;
  const maxY = max ? Number(max.slice(0, 4)) : Number(today.slice(0, 4)) + 3;
  const years = Array.from({ length: maxY - minY + 1 }, (_, i) => maxY - i);
  const go = (delta: number) => {
    const d = new Date(Date.UTC(y, m + delta, 1));
    setY(d.getUTCFullYear());
    setM(d.getUTCMonth());
  };
  const canPrev = !min || iso(y, m, 1) > min.slice(0, 8) + "01";
  const canNext = !max || iso(y, m, days) < max;

  return (
    <div
      ref={ref}
      role="dialog"
      aria-label={t("Elegir fecha")}
      className={`absolute top-full z-50 mt-2 w-[19rem] rounded-xl border border-line bg-card p-3 shadow-2xl ${align === "center" ? "left-1/2 -translate-x-1/2" : "left-0"}`}
    >
      <div className="mb-2 flex items-center gap-1">
        <button type="button" disabled={!canPrev} onClick={() => go(-1)} className="btn-ghost h-9 w-9 text-lg disabled:opacity-20" aria-label={t("Mes anterior")}>‹</button>
        <select value={m} onChange={(e) => setM(Number(e.target.value))} className="input flex-1 py-1.5 text-sm capitalize">
          {months.map((name, i) => (
            <option key={i} value={i}>{name}</option>
          ))}
        </select>
        <select value={y} onChange={(e) => setY(Number(e.target.value))} className="input w-24 py-1.5 text-sm">
          {years.map((yy) => (
            <option key={yy} value={yy}>{yy}</option>
          ))}
        </select>
        <button type="button" disabled={!canNext} onClick={() => go(1)} className="btn-ghost h-9 w-9 text-lg disabled:opacity-20" aria-label={t("Mes siguiente")}>›</button>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-[11px] font-semibold uppercase text-muted">
        {weekdays.map((w) => (
          <div key={w} className="py-1">{w}</div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-1">
        {cells.map((d, i) => {
          if (!d) return <div key={i} />;
          const v = iso(y, m, d);
          const off = (!!min && v < min) || (!!max && v > max);
          const sel = v === value;
          const isToday = v === today;
          return (
            <button
              key={i}
              type="button"
              disabled={off}
              onClick={() => onSelect(v)}
              className={`h-9 rounded-lg text-sm font-semibold transition ${sel ? "bg-accent text-accent-fg" : isToday ? "border border-accent text-accent" : "hover:bg-line"} disabled:opacity-20 disabled:hover:bg-transparent`}
            >
              {d}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex justify-between text-sm">
        <button type="button" onClick={onClose} className="px-2 py-1 text-muted">{t("Cerrar")}</button>
        {(!min || today >= min) && (!max || today <= max) && (
          <button type="button" onClick={() => onSelect(today)} className="px-2 py-1 font-semibold text-accent">{t("Hoy")}</button>
        )}
      </div>
    </div>
  );
}
