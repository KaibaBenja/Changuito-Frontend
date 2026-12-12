"use client";

import { useActionState } from "react";
import { updateProfileAction } from "@/app/mi-cuenta/actions";
import type { ProfileField, ProfileState } from "@/lib/definitions";

export const inputClass =
  "h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3.5 outline-verde dark:outline-menta focus:outline-2 aria-invalid:border-naranja";

/** Datos personales: nombre, apellido y correo. */
export default function ProfileForm({ initial }: { initial: ProfileState["values"] }) {
  const [state, formAction, isPending] = useActionState<ProfileState, FormData>(updateProfileAction, {
    ok: false,
    errors: {},
    values: initial,
  });

  const fieldError = (field: ProfileField) =>
    state.errors[field] ? (
      <span id={`profile-${field}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">
        {state.errors[field]}
      </span>
    ) : null;
  const invalid = (field: ProfileField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `profile-${field}-error` } : {};

  return (
    <form action={formAction} className="mt-5 flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profileName" className="text-sm font-semibold">Nombre</label>
          <input id="profileName" name="name" autoComplete="given-name" required maxLength={50}
            defaultValue={state.values.name} {...invalid("name")} className={inputClass} />
          {fieldError("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="profileLastName" className="text-sm font-semibold">Apellido</label>
          <input id="profileLastName" name="lastName" autoComplete="family-name" required maxLength={50}
            defaultValue={state.values.lastName} {...invalid("lastName")} className={inputClass} />
          {fieldError("lastName")}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="profileEmail" className="text-sm font-semibold">Correo electrónico</label>
        <input id="profileEmail" name="email" type="email" autoComplete="email" required maxLength={100}
          defaultValue={state.values.email} {...invalid("email")} className={inputClass} />
        {fieldError("email")}
      </div>

      <div className="flex flex-wrap items-center gap-4">
        <button type="submit" disabled={isPending}
          className="h-12 rounded-xl bg-verde px-6 font-bold text-white transition-colors hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70">
          {isPending ? "Guardando…" : "Guardar cambios"}
        </button>
        {state.message && (
          <p role={state.ok ? "status" : "alert"}
            className={`text-sm font-medium ${state.ok ? "text-verde dark:text-menta" : "text-naranja-texto dark:text-naranja-claro"}`}>
            {state.message}
          </p>
        )}
      </div>
    </form>
  );
}
