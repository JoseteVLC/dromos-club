import { getI18n } from "@/lib/i18n/server";
import { requireCoach } from "@/lib/supabase/server";
import { addDays, todayISO } from "@/lib/dates";
import { mondayOf } from "@/lib/week-parser";
import { WeekImport } from "@/components/week-import";
import { BackLink } from "@/components/back-link";

// La lectura de fotos con IA puede tardar unos segundos
export const maxDuration = 120;

export default async function SemanaPage() {
  await requireCoach();
  const { t } = await getI18n();
  // Por defecto, la semana que viene (lo normal es subir la plani antes de que empiece)
  const nextMonday = addDays(mondayOf(todayISO()), 7);
  return (
    <div className="wide space-y-4">
      <BackLink href="/coach" className="lg:hidden">Coach</BackLink>
      <h1 className="h-title text-5xl">{t("Importar WODs")}</h1>
      <WeekImport defaultMonday={nextMonday} today={todayISO()} />
    </div>
  );
}
