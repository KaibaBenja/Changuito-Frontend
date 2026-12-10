"use client";

import { useActionState, useEffect, useRef, useState, type FocusEvent } from "react";
import { useRouter } from "next/navigation";
import { registerAction } from "@/app/(auth)/register/actions";
import { initialRegisterState, type RegisterField } from "@/lib/definitions";
import type { ChanguitoState } from "./Changuito";

const inputClass =
  "h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3.5 outline-verde focus:outline-2 aria-invalid:border-naranja dark:aria-invalid:border-naranja";

// Tiempo para que se vea la celebración de Changuito antes de cambiar de pantalla
const CELEBRATION_MS = 1100;

export default function RegisterForm({ onMascotChange }: { onMascotChange?: (state: ChanguitoState) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(registerAction, initialRegisterState);

  const mascotState: ChanguitoState = state.ok
    ? "happy"
    : passwordFocused
      ? "private"
      : "idle";

  useEffect(() => {
    onMascotChange?.(mascotState);
  }, [mascotState, onMascotChange]);

  function handlePasswordBlur(e: FocusEvent<HTMLDivElement>) {
    if (!e.currentTarget.contains(e.relatedTarget)) setPasswordFocused(false);
  }

  useEffect(() => {
    if (!state.ok || !state.redirectTo) return;
    const timer = setTimeout(() => router.replace(state.redirectTo!), CELEBRATION_MS);
    return () => clearTimeout(timer);
  }, [state, router]);

  const fieldError = (field: RegisterField) =>
    state.errors[field] ? (
      <span id={`${field}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{state.errors[field]}</span>
    ) : null;
  const invalid = (field: RegisterField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `${field}-error` } : {};

  return (
    <form className="flex flex-col gap-4" action={formAction}>
      {/* Límites iguales a los del backend (UserConfiguration): nombre y apellido 50, email 100 */}
      <div className="grid grid-cols-2 gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="registerName" className="text-sm font-semibold">Nombre</label>
          <input id="registerName" name="name" autoComplete="given-name" placeholder="Tu nombre"
            required maxLength={50} defaultValue={state.values.name} {...invalid("name")} className={inputClass} />
          {fieldError("name")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="registerLastName" className="text-sm font-semibold">Apellido</label>
          <input id="registerLastName" name="lastName" autoComplete="family-name" placeholder="Tu apellido"
            required maxLength={50} defaultValue={state.values.lastName} {...invalid("lastName")} className={inputClass} />
          {fieldError("lastName")}
        </div>
      </div>

      <div className="grid grid-cols-[1fr_5.5rem] gap-3">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="registerEmail" className="text-sm font-semibold">Correo electrónico</label>
          <input id="registerEmail" name="email" type="email" autoComplete="email"
            placeholder="nombre@correo.com" required maxLength={100} defaultValue={state.values.email}
            {...invalid("email")} className={inputClass} />
          {fieldError("email")}
        </div>
        <div className="flex flex-col gap-1.5">
          <label htmlFor="registerAge" className="text-sm font-semibold">Edad</label>
          <input id="registerAge" name="age" type="number" inputMode="numeric" min={1} max={120} step={1}
            placeholder="25" required defaultValue={state.values.age} {...invalid("age")} className={inputClass} />
          {fieldError("age")}
        </div>
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="registerPassword" className="text-sm font-semibold">Contraseña</label>
        <div className="relative" onFocus={() => setPasswordFocused(true)} onBlur={handlePasswordBlur}>
          <input ref={passwordRef} id="registerPassword" name="password" type={showPassword ? "text" : "password"}
            autoComplete="new-password" required minLength={8} {...invalid("password")}
            className={`${inputClass} pr-12`} />
          <button type="button"
            onClick={() => {
              setShowPassword(!showPassword);
              passwordRef.current?.focus(); 
            }}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-crema dark:hover:bg-elevado">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#085A2E" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
        {fieldError("password") ?? <span className="text-xs text-texto-suave dark:text-noche-suave">Mínimo 8 caracteres.</span>}
      </div>

      {state.message && (
        <p role="alert" className={`text-sm font-medium ${state.ok ? "text-verde dark:text-menta" : "text-naranja-texto dark:text-naranja-claro"}`}>
          {state.message}
        </p>
      )}

      <button type="submit" disabled={isPending || state.ok}
        onMouseDown={(e) => e.preventDefault()}
        className="h-12 rounded-xl bg-verde font-bold text-white transition-colors hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70">
        {isPending ? "Creando cuenta…" : state.ok ? "¡Cuenta creada!" : "Registrarse"}
      </button>
    </form>
  );
}
