import Link from "next/link";
import { dayHref, fullDayHref } from "@/lib/dates";
import { formatScore, formatTime } from "@/lib/scoring";
import { SCORE_TYPES, type Result, type Wod } from "@/lib/types";
import { toggleDone } from "@/app/actions";
import { Icon } from "@/components/icon";

type T = (k: string, v?: Record<string, string | number>) => string;

/** Los 7 días de la semana en columnas (ordenador) o uno debajo de otro (móvil), con todas sus partes */
export function WeekGrid({
  days,
  wods,
  myResult,
  counts,
  isCoach,
  today,
  monday,
  since,
  horizon,
  t,
  locale,
}: {
  days: string[];
  wods: Wod[];
  myResult: Map<string, Result>;
  counts: Map<string, number>;
  isCoach: boolean;
  today: string;
  monday: string;
  since: string | null;
  horizon: string | null;
  t: T;
  locale: string;
}) {
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + "T12:00:00Z").toLocaleDateString(locale, { ...o, timeZone: "UTC" });
  // Ordenador: 7 columnas (con scroll lateral si no caben). Móvil: un día debajo de otro
  return (
    <div className="flex flex-col gap-4 lg:grid lg:auto-cols-[minmax(150px,1fr)] lg:grid-flow-col lg:items-start lg:gap-3 lg:overflow-x-auto lg:pb-3">
      {days.map((d) => {
        const list = wods.filter((w) => w.wod_date === d);
        const hidden = (since && d < since) || (horizon && d > horizon);
        const isToday = d === today;
        const nextPart = String.fromCharCode(65 + list.length);
        return (
          <section key={d} className={`flex flex-col gap-2 rounded-xl ${isToday ? "lg:bg-accent/5 lg:ring-1 lg:ring-accent/40" : ""} lg:p-2`}>
            <Link href={fullDayHref(d)} className="flex items-baseline justify-between px-1">
              <span className={`font-display text-lg font-bold capitalize ${isToday ? "text-accent" : ""}`}>{fmt(d, { weekday: "long" })}</span>
              <span className="text-sm text-muted">{fmt(d, { day: "numeric", month: "short" })}</span>
            </Link>
            {hidden ? (
              <p className="rounded-lg border border-dashed border-line p-3 text-center text-xs text-muted">—</p>
            ) : list.length === 0 ? (
              <p className="rounded-lg border border-dashed border-line p-3 text-center text-xs text-muted">{t("Día sin WOD")}</p>
            ) : (
              list.map((w) => {
                const r = myResult.get(w.id);
                const isCheck = w.score_type === "check";
                const canLog = d <= today;
                return (
                  <article key={w.id} className={`card overflow-hidden ${r ? "border-emerald-500/40" : ""} ${!w.published ? "border-dashed border-yellow-500/50" : ""}`}>
                    <Link href={dayHref(d, { w: w.id })} className="block p-3">
                      <div className="flex flex-wrap items-center gap-x-1.5 text-[11px] uppercase tracking-wider text-muted">
                        <span className="rounded bg-accent px-1.5 font-display text-xs font-bold text-accent-fg">{w.part}</span>
                        <span className="text-accent">{t(SCORE_TYPES[w.score_type].label)}</span>
                        {w.time_cap_seconds ? <span>· Cap {formatTime(w.time_cap_seconds)}</span> : null}
                        {w.is_benchmark && <span>★</span>}
                        {!w.published && <span className="text-yellow-400">· {t("Borrador")}</span>}
                      </div>
                      <h2 className="mt-1 font-display text-base font-bold leading-tight">{w.title}</h2>
                      {w.description && <p className="mt-1.5 whitespace-pre-wrap text-[13px] leading-snug text-fg/85">{w.description}</p>}
                    </Link>
                    <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1 whitespace-nowrap border-t border-line px-3 py-2 text-xs">
                      {isCoach ? (
                        <>
                          <label className="inline-flex cursor-pointer items-center gap-1.5 text-muted">
                            {/* Selección para «Borrar seleccionados» (formulario de la barra de abajo) */}
                            <input type="checkbox" name="ids" value={w.id} form="wk-del" className="size-4 accent-[var(--accent)]" />
                            {(counts.get(w.id) ?? 0) === 1 ? t("1 resultado") : t("{n} resultados", { n: counts.get(w.id) ?? 0 })}
                          </label>
                          <Link href={`/coach/${w.id}?back=${encodeURIComponent(`/semana?d=${monday}`)}`} className="inline-flex items-center gap-1 font-semibold text-accent">
                            <Icon name="pencil" size={12} /> {t("Editar")}
                          </Link>
                        </>
                      ) : (
                        <>
                          {r ? (
                            <span className="font-semibold text-emerald-400">✓ {isCheck || r.division === "scaled" ? t("Hecho") : formatScore(w, r)}</span>
                          ) : (
                            <span className="text-muted">{t("Sin hacer")}</span>
                          )}
                          {isCheck && canLog ? (
                            <form action={toggleDone}>
                              <input type="hidden" name="wod_id" value={w.id} />
                              <input type="hidden" name="back" value={`/semana?d=${monday}`} />
                              <button className="font-semibold text-accent">{r ? t("Desmarcar") : t("Marcar hecho")}</button>
                            </form>
                          ) : (
                            <Link href={dayHref(d, { w: w.id })} className="font-semibold text-accent">
                              {r ? t("Ranking ›") : canLog ? t("Apuntar ›") : t("Ver ›")}
                            </Link>
                          )}
                        </>
                      )}
                    </div>
                  </article>
                );
              })
            )}
            {isCoach && (
              <Link href={`/coach?date=${d}&part=${nextPart}&back=${encodeURIComponent(`/semana?d=${monday}`)}`} className="rounded-lg border border-dashed border-line p-2 text-center text-xs font-semibold text-muted hover:border-accent hover:text-accent">
                + {t("Añadir parte")}
              </Link>
            )}
          </section>
        );
      })}
    </div>
  );
}
