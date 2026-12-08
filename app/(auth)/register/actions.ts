"use server";

import { ApiError, apiFetch } from "@/lib/api";
import { AUTH_ROUTES, extractToken, HOME_AFTER_LOGIN, loginWithCredentials, saveSession } from "@/lib/auth";
import type { RegisterField, RegisterState } from "@/lib/definitions";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FIELDS: RegisterField[] = ["name", "lastName", "age", "email", "password"];

export async function registerAction(_prev: RegisterState, formData: FormData): Promise<RegisterState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    age: String(formData.get("age") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
  };
  const password = String(formData.get("password") ?? "");

  // Validación en el servidor, con los mismos límites que la entidad User del backend
  const errors: RegisterState["errors"] = {};
  if (!values.name) errors.name = "Ingresá tu nombre.";
  else if (values.name.length > 50) errors.name = "Máximo 50 caracteres.";

  if (!values.lastName) errors.lastName = "Ingresá tu apellido.";
  else if (values.lastName.length > 50) errors.lastName = "Máximo 50 caracteres.";

  const age = Number(values.age);
  if (!values.age) errors.age = "Ingresá tu edad.";
  else if (!Number.isInteger(age) || age < 1 || age > 120) errors.age = "Edad no válida.";

  if (!values.email) errors.email = "Ingresá tu correo.";
  else if (values.email.length > 100) errors.email = "Máximo 100 caracteres.";
  else if (!EMAIL_REGEX.test(values.email)) errors.email = "El correo no es válido.";

  if (password.length < 8) errors.password = "Mínimo 8 caracteres.";

  if (Object.keys(errors).length > 0) return { ok: false, errors, values };

  // Alta en el backend
  let data: unknown;
  try {
    data = await apiFetch(AUTH_ROUTES.register, {
      method: "POST",
      json: { name: values.name, lastName: values.lastName, age, email: values.email, password },
      auth: false,
    });
  } catch (error) {
    return { ok: false, values, ...fromApiError(error) };
  }

  // Dejar la sesión iniciada: con el token que devuelve el registro, o iniciando sesión
  try {
    const token = extractToken(data);
    if (token) await saveSession(token);
    else await loginWithCredentials(values.email, password);
  } catch {
    return {
      ok: true,
      errors: {},
      values,
      message: "Tu cuenta se creó. Iniciá sesión para continuar.",
      redirectTo: "/login",
    };
  }

  return { ok: true, errors: {}, values, redirectTo: HOME_AFTER_LOGIN };
}

/** Traduce el error del backend a errores del formulario. */
function fromApiError(error: unknown): Pick<RegisterState, "errors" | "message"> {
  if (!(error instanceof ApiError)) {
    return { errors: {}, message: "Ocurrió un error inesperado. Probá de nuevo." };
  }

  if (error.status === 409) {
    return { errors: { email: "Ya existe una cuenta con ese correo." } };
  }

  // Errores de validación de ASP.NET: { "Email": ["..."], "$.age": ["..."] }
  const errors: RegisterState["errors"] = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const name = key.split(".").pop() ?? "";
    const field = FIELDS.find((f) => f.toLowerCase() === name.toLowerCase());
    if (field && messages?.[0]) errors[field] = messages[0];
  }
  if (Object.keys(errors).length > 0) return { errors };

  return { errors: {}, message: error.message };
}
