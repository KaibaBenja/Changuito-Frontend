"use client";

import Link from "next/link";
import { useState } from "react";

export default function LoginForm() {
  const [showPassword, setShowPassword] = useState(false);

  return (
    <form className="flex flex-col gap-4">
      <div className="flex flex-col gap-1.5">
        <label htmlFor="email" className="text-sm font-semibold">Correo electrónico</label>
        <input id="email" name="email" type="email" autoComplete="email" placeholder="nombre@correo.com"
          className="h-12 rounded-xl border border-borde bg-white px-3.5 outline-verde focus:outline-2" />
      </div>

      <div className="flex flex-col gap-1.5">
        <label htmlFor="password" className="text-sm font-semibold">Contraseña</label>
        <div className="relative">
          <input id="password" name="password" type={showPassword ? "text" : "password"}
            autoComplete="current-password"
            className="h-12 w-full rounded-xl border border-borde bg-white px-3.5 pr-12 outline-verde focus:outline-2" />
          <button type="button" onClick={() => setShowPassword(!showPassword)}
            aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
            className="absolute right-0.5 top-0.5 flex h-11 w-11 items-center justify-center rounded-lg hover:bg-crema">
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#085A2E" strokeWidth="2"
              strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z" />
              <circle cx="12" cy="12" r="3" />
            </svg>
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3 text-sm">
        <label className="flex cursor-pointer items-center gap-2">
          <input type="checkbox" name="remember" defaultChecked className="h-4 w-4 accent-verde" />
          Recordar sesión
        </label>
        <Link href="#" className="font-semibold text-verde hover:underline">¿Olvidaste tu contraseña?</Link>
      </div>

      <button type="submit"
        className="h-12 rounded-xl bg-verde font-bold text-white transition-colors hover:bg-verde-oscuro">
        Iniciar sesión
      </button>
    </form>
  );
}