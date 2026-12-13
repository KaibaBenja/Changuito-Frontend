"use client";

import { useActionState, useState } from "react";
import { changePasswordAction } from "@/app/mi-cuenta/actions";
import { initialPasswordState, type PasswordField, type PasswordState } from "@/lib/definitions";
import { inputClass } from "./ProfileForm";

/** Cambio de contraseña: actual, nueva y confirmación. */
export default function PasswordForm() {
  const [state, formAction, isPending] = useActionState<PasswordState, FormData>(
    changePasswordAction,
    initialPasswordState,
  );
  const [show, setShow] = useState(false);

  const fieldError = (field: PasswordField) =>
    state.errors[field] ? (
      <span id={`${field}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">
        {state.errors[field]}
      </span>
    ) : null;
  const invalid = (field: PasswordField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};
  const type = show ? "text" : "password";

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="currentPassword" className="text-sm font-semibold">Contraseña actual</label>
        <input id="currentPassword" name="currentPassword" type={type} autoComplete="current-password" required
          {...invalid("currentPassword")} className={inputClass} />
        {fieldError("currentPassword")}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="newPassword" className="text-sm font-semibold">Nueva contraseña</label>
          <input id="newPassword" name="newPassword" type={type} autoComplete="new-password" required minLength={8}
            maxLength={100} {...invalid("newPassword")} className={inputClass} />
          {fieldError("newPassword") ?? (
            <span className="text-xs text-texto-suave dark:text-noche-suave">
              Mínimo 8 caracteres, con mayúscula, minúscula y número.
            </span>
          )}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="confirmPassword" className="text-sm font-semibold">Repetir nueva contraseña</label>
          <input id="confirmPassword" name="confirmPassword" type={type} autoComplete="new-password" required
            {...invalid("confirmPassword")} className={inputClass} />
          {fieldError("confirmPassword")}
        </div>
      </div>

      <label className="flex w-fit cursor-pointer items-center gap-2 text-sm text-texto-suave dark:text-noche-suave">
        <input type="checkbox" checked={show} onChange={(e) => setShow(e.target.checked)}
          className="size-4 accent-verde dark:accent-menta" />
        Mostrar contraseñas
      </label>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isPending}
          className="h-12 rounded-xl bg-verde px-6 font-bold text-white transition-colors hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70">
          {isPending ? "Cambiando…" : "Cambiar contraseña"}
        </button>
        {state.message && (
          <p role={state.ok ? "status" : "alert"}
            className={`max-w-md text-sm font-medium ${state.ok ? "text-verde dark:text-menta" : "text-naranja-texto dark:text-naranja-claro"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
