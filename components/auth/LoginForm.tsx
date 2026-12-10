"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState, type FocusEvent } from "react";
import { useRouter } from "next/navigation";
import { loginAction } from "@/app/(auth)/login/actions";
import { initialLoginState, type LoginField } from "@/lib/definitions";
import type { ChanguitoState } from "./Changuito";

const inputClass =
  "h-12 w-full rounded-xl border border-borde dark:border-noche-borde bg-white dark:bg-superficie px-3.5 outline-verde focus:outline-2 aria-invalid:border-naranja dark:aria-invalid:border-naranja";

// Tiempo para que se vea la celebración de Changuito antes de cambiar de pantalla
const CELEBRATION_MS = 1100;

export default function LoginForm({ onMascotChange }: { onMascotChange?: (state: ChanguitoState) => void }) {
  const [showPassword, setShowPassword] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const passwordRef = useRef<HTMLInputElement>(null);
  const router = useRouter();
  const [state, formAction, isPending] = useActionState(loginAction, initialLoginState);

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

  const fieldError = (field: LoginField) =>
    state.errors[field] ? (
      <span id={`login-${field}-error`} className="text-xs font-medium text-naranja-texto dark:text-naranja-claro">{state.errors[field]}</span>
    ) : null;
  const invalid = (field: LoginField) =>
    state.errors[field] ? { "aria-invalid": true, "aria-describedby": `login-${field}-error` } : {};

  return (
    <form className="flex flex-col gap-4" action={formAction}>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold">Correo electrónico</label>
        <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@correo.com"
          required defaultValue={state.values.email} {...invalid("email")} className={inputClass} />
        {fieldError("email")}
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">Contraseña</label>
        <div className="relative" onFocus={() => setPasswordFocused(true)} onBlur={handlePasswordBlur}>
          <input ref={passwordRef} id="password" name="password" type={showPassword ? "text" : "password"}
            autoComplete="current-password" required {...invalid("password")}
            className={`${inputClass} pr-12`} />
          <button type="button"
            onClick={() => {
              setShowPassword(!showPassword);
              passwordRef.current?.focus(); 
            }}
            onMouseDown={(e) => e.preventDefault()}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-crema dark:hover:bg-elevado">
            <svg className="text-verde dark:text-menta" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
        {fieldError("password")}
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" name="remember" defaultChecked={state.values.remember} className="h-4 w-4 accent-verde" />
          Recordar sesión
        </label>
        <Link href="#" className="font-semibold text-verde dark:text-menta hover:underline">¿Olvidaste tu contraseña?</Link>
      </div>

      {state.message && (
        <p role="alert" className="text-sm font-medium text-naranja-texto dark:text-naranja-claro">{state.message}</p>
      )}

      <button type="submit" disabled={isPending || state.ok}
        onMouseDown={(e) => e.preventDefault()}
        className="h-12 rounded-xl bg-verde font-bold text-white transition-colors hover:bg-verde-oscuro disabled:cursor-wait disabled:opacity-70">
        {isPending ? "Ingresando…" : state.ok ? "¡Bienvenido!" : "Iniciar sesión"}
      </button>
    </form>
  );
}
