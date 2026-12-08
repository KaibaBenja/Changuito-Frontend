"use server";

import { ApiError } from "@/lib/api";
import { HOME_AFTER_LOGIN, loginWithCredentials } from "@/lib/auth";
import type { LoginState } from "@/lib/definitions";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function loginAction(_prev: LoginState, formData: FormData): Promise<LoginState> {
  const values = {
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
    remember: formData.get("remember") === "on",
  };
  const password = String(formData.get("password") ?? "");

  const errors: LoginState["errors"] = {};
  if (!values.email) errors.email = "Ingresá tu correo.";
  else if (!EMAIL_REGEX.test(values.email)) errors.email = "El correo no es válido.";
  if (!password) errors.password = "Ingresá tu contraseña.";

  if (Object.keys(errors).length > 0) return { ok: false, errors, values };

  try {
    await loginWithCredentials(values.email, password, values.remember);
  } catch (error) {
    if (error instanceof ApiError && (error.status === 400 || error.status === 401 || error.status === 404)) {
      return { ok: false, errors: {}, values, message: "Correo o contraseña incorrectos." };
    }
    const message = error instanceof ApiError ? error.message : "Ocurrió un error inesperado. Probá de nuevo.";
    return { ok: false, errors: {}, values, message };
  }

  return { ok: true, errors: {}, values, redirectTo: HOME_AFTER_LOGIN };
}
