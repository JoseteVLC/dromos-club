"use client";

import { useEffect, useState } from "react";
import { deleteWodsByIds, deleteWodsRange } from "@/app/actions";
import { useI18n } from "@/lib/i18n/client";

/** Coach: borrar de golpe todas las partes de un día o de una semana (pide confirmación). */
export function DeleteDays({ date, monday, sunday, dayCount, weekCount }: { date: string; monday: string; sunday: string; dayCount: number; weekCount: number }) {
  const { t } = useI18n();
  const [ask, setAsk] = useState<"day" | "week" | null>(null);
  if (!dayCount && !weekCount) return null;
  const n = ask === "week" ? weekCount : dayCount;

  return (
    <div className="card space-y-3 border-red-500/30 p-4" data-noswipe>
      {ask ? (
        <form action={deleteWodsRange} className="space-y-3">
          <input type="hidden" name="from" value={ask === "week" ? monday : date} />
          <input type="hidden" name="to" value={ask === "week" ? sunday : date} />
          <input type="hidden" name="back" value={`/dia/${date}`} />
          <p className="text-sm">
            {ask === "week"
              ? t("¿Borrar toda la semana? Se borran {n} partes y los resultados que haya apuntados. No se puede deshacer.", { n })
              : t("¿Borrar todo el día? Se borran {n} partes y los resultados que haya apuntados. No se puede deshacer.", { n })}
          </p>
          <div className="flex gap-2">
            <button className="btn flex-1 bg-red-600 text-white">{t("Sí, borrar")}</button>
            <button type="button" onClick={() => setAsk(null)} className="btn-ghost flex-1">
              {t("Cancelar")}
            </button>
          </div>
        </form>
      ) : (
        <div className="flex gap-2">
          <button type="button" disabled={!dayCount} onClick={() => setAsk("day")} className="btn-ghost flex-1 text-sm text-red-400 disabled:opacity-30">
            {t("Borrar este día")}
          </button>
          <button type="button" disabled={!weekCount} onClick={() => setAsk("week")} className="btn-ghost flex-1 text-sm text-red-400 disabled:opacity-30">
            {t("Borrar esta semana")}
          </button>
        </div>
      )}
    </div>
  );
}

/**
 * Coach, en la vista Semana: tres formas de borrar —las partes marcadas (casillas de cada parte), un día o la semana entera—.
 * Siempre pide confirmación.
 */
export function DeleteWeek({ monday, sunday, count, days }: { monday: string; sunday: string; count: number; days: { date: string; label: string; n: number }[] }) {
  const { t } = useI18n();
  const [ask, setAsk] = useState<"sel" | "day" | "week" | null>(null);
  const [sel, setSel] = useState(0);
  const [day, setDay] = useState(days.find((d) => d.n)?.date ?? monday);
  const back = `/semana?d=${monday}`;

  // Cuenta las casillas marcadas en las tarjetas (van con form="wk-del")
  useEffect(() => {
    const read = () => setSel(document.querySelectorAll('input[form="wk-del"][name="ids"]:checked').length);
    read();
    document.addEventListener("change", read);
    return () => document.removeEventListener("change", read);
  }, []);
  if (!count) return null;
  const dayInfo = days.find((d) => d.date === day);

  return (
    <div className="card space-y-3 border-red-500/30 p-4" data-noswipe>
      {/* Formulario de las casillas: siempre en la página para que las tarjetas lo encuentren */}
      <form id="wk-del" action={deleteWodsByIds} className={ask === "sel" ? "space-y-3" : "hidden"}>
        <input type="hidden" name="back" value={back} />
        <p className="text-sm">{t("¿Borrar las {n} partes seleccionadas? Se borran también sus resultados. No se puede deshacer.", { n: sel })}</p>
        <div className="flex gap-2">
          <button className="btn flex-1 bg-red-600 text-white">{t("Sí, borrar")}</button>
          <button type="button" onClick={() => setAsk(null)} className="btn-ghost flex-1">{t("Cancelar")}</button>
        </div>
      </form>
      {(ask === "day" || ask === "week") && (
        <form action={deleteWodsRange} className="space-y-3">
          <input type="hidden" name="from" value={ask === "week" ? monday : day} />
          <input type="hidden" name="to" value={ask === "week" ? sunday : day} />
          <input type="hidden" name="back" value={back} />
          <p className="text-sm">
            {ask === "week"
              ? t("¿Borrar toda la semana? Se borran {n} partes y los resultados que haya apuntados. No se puede deshacer.", { n: count })
              : t("¿Borrar el {day}? Se borran {n} partes y los resultados que haya apuntados. No se puede deshacer.", { day: dayInfo?.label ?? day, n: dayInfo?.n ?? 0 })}
          </p>
          <div className="flex gap-2">
            <button className="btn flex-1 bg-red-600 text-white">{t("Sí, borrar")}</button>
            <button type="button" onClick={() => setAsk(null)} className="btn-ghost flex-1">{t("Cancelar")}</button>
          </div>
        </form>
      )}
      {!ask && (
        <div className="flex flex-wrap items-center gap-2 text-sm">
          <span className="mr-auto text-muted">{t("Borrar")}</span>
          <button type="button" disabled={!sel} onClick={() => setAsk("sel")} className="btn-ghost text-red-400 disabled:opacity-30">
            {sel ? t("Seleccionadas ({n})", { n: sel }) : t("Seleccionadas (marca las casillas)")}
          </button>
          <span className="inline-flex items-center gap-1">
            <select value={day} onChange={(e) => setDay(e.target.value)} className="input w-auto py-1.5 text-sm">
              {days.filter((d) => d.n).map((d) => (
                <option key={d.date} value={d.date}>{d.label} ({d.n})</option>
              ))}
            </select>
            <button type="button" onClick={() => setAsk("day")} className="btn-ghost text-red-400">{t("Este día")}</button>
          </span>
          <button type="button" onClick={() => setAsk("week")} className="btn-ghost text-red-400">{t("Toda la semana")}</button>
        </div>
      )}
    </div>
  );
}
