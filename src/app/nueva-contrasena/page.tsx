import { NewPasswordForm } from "@/components/reset-forms";
import { getI18n } from "@/lib/i18n/server";
import { BRAND } from "@/lib/brand";

export default async function NuevaContrasenaPage() {
  const { t } = await getI18n();
  return (
    <main className="mx-auto flex min-h-screen max-w-sm flex-col justify-center gap-6 px-4 py-10">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={BRAND.logo} alt={BRAND.name} className="mx-auto h-9 w-auto" />
      <h1 className="h-display text-center text-2xl">{t("Crea tu contraseña nueva")}</h1>
      <NewPasswordForm />
    </main>
  );
}
