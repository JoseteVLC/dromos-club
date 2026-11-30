"use client";

import { useActionState } from "react";
import { requestPasswordReset, setNewPassword } from "@/app/actions";
import { FormMessage, SubmitButton } from "./ui";
import { useI18n } from "@/lib/i18n/client";

export function ResetRequestForm() {
  const [state, action] = useActionState(requestPasswordReset, undefined);
  const { t } = useI18n();
  return (
    <form action={action} className="card space-y-4 p-5">
      <p className="text-sm text-muted">{t("Pon tu email y te mandamos un enlace para crear una contraseña nueva.")}</p>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" name="email" type="email" className="input" autoComplete="email" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full">{t("Enviar enlace")}</SubmitButton>
    </form>
  );
}

export function NewPasswordForm() {
  const [state, action] = useActionState(setNewPassword, undefined);
  const { t } = useI18n();
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label" htmlFor="np">{t("Nueva contraseña")}</label>
        <input id="np" name="password" type="password" minLength={6} className="input" autoComplete="new-password" required />
      </div>
      <div>
        <label className="label" htmlFor="np2">{t("Repítela")}</label>
        <input id="np2" name="password2" type="password" minLength={6} className="input" autoComplete="new-password" required />
      </div>
      <FormMessage state={state} />
      <SubmitButton className="w-full">{t("Guardar y entrar")}</SubmitButton>
    </form>
  );
}
