import Link from "next/link";
import { isCoachProfile, memberSince, planHorizon, requireUser } from "@/lib/supabase/server";
import { addDays, isISODate, todayISO } from "@/lib/dates";
import type { Result, Wod } from "@/lib/types";
import { mondayOf } from "@/lib/week-parser";
import { getI18n } from "@/lib/i18n/server";
import { localizeWods } from "@/lib/wod-i18n";
import { Icon } from "@/components/icon";
import { WeekGrid } from "@/components/week-grid";
import { DeleteWeek } from "@/components/delete-days";

/**
 * La semana entera como un calendario: los 7 días en columnas (en el móvil, uno debajo de otro),
 * cada uno con todas sus partes y su enunciado. El atleta ve qué ha hecho y apunta desde aquí;
 * el coach ve cuántos resultados lleva cada parte y edita o añade partes sin salir de la semana.
 */
export default async function WeekPage({ searchParams }: PageProps<"/semana">) {
  const sp = await searchParams;
  const { supabase, user, profile } = await requireUser();
  const isCoach = isCoachProfile(profile);
  const { t, locale, lang } = await getI18n();
  const today = todayISO();
  const since = memberSince(profile);
  const horizon = planHorizon(profile, today);
  let monday = mondayOf(isISODate(String(sp.d)) ? String(sp.d) : today);
  if (since && addDays(monday, 6) < since) monday = mondayOf(since);
  if (horizon && monday > horizon) monday = mondayOf(horizon);
  const sunday = addDays(monday, 6);
  const prev = addDays(monday, -7);
  const next = addDays(monday, 7);
  const canPrev = !since || addDays(prev, 6) >= since;
  const canNext = !horizon || next <= horizon;

  let q = supabase.from("wods").select("*").gte("wod_date", monday).lte("wod_date", sunday);
  if (since) q = q.gte("wod_date", since);
  if (horizon) q = q.lte("wod_date", horizon);
  const { data: wodsData } = await q.order("wod_date").order("part").order("created_at").returns<Wod[]>();
  const wods = localizeWods(wodsData ?? [], lang);
  const ids = wods.map((w) => w.id);
  const [{ data: mine }, { data: all }] = await Promise.all([
    ids.length ? supabase.from("results").select("*").eq("user_id", user.id).in("wod_id", ids).returns<Result[]>() : Promise.resolve({ data: [] as Result[] }),
    isCoach && ids.length ? supabase.from("results").select("wod_id").in("wod_id", ids) : Promise.resolve({ data: [] as { wod_id: string }[] }),
  ]);
  const myResult = new Map((mine ?? []).map((r) => [r.wod_id, r]));
  const counts = new Map<string, number>();
  for (const r of all ?? []) counts.set(r.wod_id as string, (counts.get(r.wod_id as string) ?? 0) + 1);

  const days = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const fmt = (iso: string, o: Intl.DateTimeFormatOptions) => new Date(iso + "T12:00:00Z").toLocaleDateString(locale, { ...o, timeZone: "UTC" });
  const range = `${fmt(monday, { day: "numeric", month: "short" })} – ${fmt(sunday, { day: "numeric", month: "short", year: "numeric" })}`;
  const total = wods.filter((w) => !since || w.wod_date >= since).length;
  const done = wods.filter((w) => myResult.has(w.id)).length;

  return (
    <div className="wide space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="h-title text-4xl">{t("Semana")}</h1>
          <p className="text-sm text-muted">
            {range}
            {total > 0 && !isCoach && <> · {t("{done} de {total} hechas", { done, total })}</>}
          </p>
        </div>
        <div className="flex items-center gap-2">
          {canPrev ? (
            <Link href={`/semana?d=${prev}`} className="btn-ghost px-3 py-1.5" aria-label={t("Semana anterior")}>‹</Link>
          ) : (
            <span className="btn-ghost px-3 py-1.5 opacity-30">‹</span>
          )}
          <Link href="/semana" className="btn-ghost px-3 py-1.5 text-sm">{t("Esta semana")}</Link>
          {canNext ? (
            <Link href={`/semana?d=${next}`} className="btn-ghost px-3 py-1.5" aria-label={t("Semana siguiente")}>›</Link>
          ) : (
            <span className="btn-ghost px-3 py-1.5 opacity-30">›</span>
          )}
          {isCoach && (
            <Link href={`/coach/semana`} className="btn px-3 py-1.5 text-sm">
              <span className="inline-flex items-center gap-1.5"><Icon name="plus" size={14} /> {t("Importar WODs")}</span>
            </Link>
          )}
        </div>
      </div>

      <WeekGrid days={days} wods={wods} myResult={myResult} counts={counts} isCoach={isCoach} today={today} monday={monday} since={since} horizon={horizon} t={t} locale={locale} />
      {isCoach && (
        <DeleteWeek
          monday={monday}
          sunday={days[6]}
          count={wods.length}
          days={days.map((d) => ({ date: d, label: fmt(d, { weekday: "long", day: "numeric" }), n: wods.filter((w) => w.wod_date === d).length }))}
        />
      )}
    </div>
  );
}
