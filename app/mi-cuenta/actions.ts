"use server";

import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { ApiError, apiFetch } from "@/lib/api";
import type { PasswordField, PasswordState, ProfileField, ProfileState } from "@/lib/definitions";
import { getCurrentUser } from "@/lib/user";

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PROFILE_FIELDS: ProfileField[] = ["name", "lastName", "email"];
const PASSWORD_FIELDS: PasswordField[] = ["currentPassword", "newPassword"];

/** Misma regla que CreateUserDtoValidator / RegisterDtoValidator del backend. */
function validatePassword(password: string): string | undefined {
  if (password.length < 8) return "Mínimo 8 caracteres.";
  if (password.length > 100) return "Máximo 100 caracteres.";
  if (!/[A-Z]/.test(password) || !/[a-z]/.test(password) || !/[0-9]/.test(password)) {
    return "Debe incluir al menos una mayúscula, una minúscula y un número.";
  }
}

/** Actualiza nombre, apellido y correo de la cuenta con la sesión iniciada (PUT /api/users/{id}). */
export async function updateProfileAction(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const values = {
    name: String(formData.get("name") ?? "").trim(),
    lastName: String(formData.get("lastName") ?? "").trim(),
    email: String(formData.get("email") ?? "").trim().toLowerCase(),
  };

  const errors: ProfileState["errors"] = {};
  if (!values.name) errors.name = "Ingresá tu nombre.";
  else if (values.name.length > 50) errors.name = "Máximo 50 caracteres.";

  if (!values.lastName) errors.lastName = "Ingresá tu apellido.";
  else if (values.lastName.length > 50) errors.lastName = "Máximo 50 caracteres.";

  if (!values.email) errors.email = "Ingresá tu correo.";
  else if (values.email.length > 100) errors.email = "Máximo 100 caracteres.";
  else if (!EMAIL_REGEX.test(values.email)) errors.email = "El correo no es válido.";

  if (Object.keys(errors).length > 0) return { ok: false, errors, values };

  try {
    const user = await getCurrentUser(); // el id sale de la sesión, nunca del formulario
    await apiFetch(`/api/users/${user.id}`, { method: "PUT", json: values });
  } catch (error) {
    unstable_rethrow(error); // deja pasar el redirect a /salir
    return { ok: false, values, ...profileErrorFrom(error) };
  }

  // Refresca el nombre que se muestra en la barra de arriba
  revalidatePath("/", "layout");
  return { ok: true, errors: {}, values, message: "Datos actualizados." };
}

function profileErrorFrom(error: unknown): Pick<ProfileState, "errors" | "message"> {
  if (!(error instanceof ApiError)) return { errors: {}, message: "Ocurrió un error inesperado. Probá de nuevo." };
  if (error.status === 409) return { errors: { email: "Ya existe una cuenta con ese correo." } };

  const errors: ProfileState["errors"] = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const name = key.split(".").pop() ?? "";
    const field = PROFILE_FIELDS.find((f) => f.toLowerCase() === name.toLowerCase());
    if (field && messages?.[0]) errors[field] = messages[0];
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { errors: {}, message: error.message };
}

/**
 * Cambia la contraseña de la cuenta con la sesión iniciada.
 * El backend todavía no tiene este endpoint: se usa PUT /api/users/{id}/password con
 * { currentPassword, newPassword } (ver backend-cambiar-contrasena.patch).
 */
export async function changePasswordAction(_prev: PasswordState, formData: FormData): Promise<PasswordState> {
  const currentPassword = String(formData.get("currentPassword") ?? "");
  const newPassword = String(formData.get("newPassword") ?? "");
  const confirmPassword = String(formData.get("confirmPassword") ?? "");

  const errors: PasswordState["errors"] = {};
  if (!currentPassword) errors.currentPassword = "Ingresá tu contraseña actual.";

  const passwordError = validatePassword(newPassword);
  if (passwordError) errors.newPassword = passwordError;
  else if (newPassword === currentPassword) errors.newPassword = "La nueva contraseña tiene que ser distinta de la actual.";

  if (!confirmPassword) errors.confirmPassword = "Repetí la nueva contraseña.";
  else if (confirmPassword !== newPassword) errors.confirmPassword = "Las contraseñas no coinciden.";

  if (Object.keys(errors).length > 0) return { ok: false, errors };

  try {
    const user = await getCurrentUser();
    await apiFetch(`/api/users/${user.id}/password`, {
      method: "PUT",
      json: { currentPassword, newPassword },
    });
  } catch (error) {
    unstable_rethrow(error);
    return { ok: false, ...passwordErrorFrom(error) };
  }

  return { ok: true, errors: {}, message: "Contraseña actualizada." };
}

function passwordErrorFrom(error: unknown): Pick<PasswordState, "errors" | "message"> {
  if (!(error instanceof ApiError)) return { errors: {}, message: "Ocurrió un error inesperado. Probá de nuevo." };

  // El backend todavía no incluye el endpoint
  if (error.status === 404 || error.status === 405) {
    return { errors: {}, message: "El servidor todavía no permite cambiar la contraseña. Pedile al equipo del backend que agregue el endpoint." };
  }

  const errors: PasswordState["errors"] = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const name = key.split(".").pop() ?? "";
    const field = PASSWORD_FIELDS.find((f) => f.toLowerCase() === name.toLowerCase());
    if (field && messages?.[0]) errors[field] = messages[0];
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { errors: {}, message: error.message };
}
