import { ApiError } from "./api";

/** Resultado de una acción de servidor: ok con mensaje, o error con campo. */
export type ActionResult<T = void> =
  | { ok: true; data?: T; message?: string }
  | { ok: false; error: string; fieldErrors?: Record<string, string> };

/** Convierte un ApiError en ActionResult, extrayendo el primer error por campo. */
export function toActionError(error: unknown): ActionResult {
  if (error instanceof ApiError) {
    const fieldErrors: Record<string, string> = {};
    for (const [key, messages] of Object.entries(error.fieldErrors)) {
      const name = key.split(".").pop() ?? "";
      if (messages?.[0]) fieldErrors[name] = messages[0];
    }
    const hasFields = Object.keys(fieldErrors).length > 0;
    return {
      ok: false,
      error: hasFields ? "Revisá los campos marcados." : error.message,
      fieldErrors,
    };
  }
  return { ok: false, error: "Ocurrió un error inesperado. Probá de nuevo." };
}

/** Mapea los errores de perfil del backend a los campos del formulario. */
export function profileErrorFrom(error: unknown): {
  errors: Record<string, string>;
  message?: string;
} {
  if (!(error instanceof ApiError)) return { errors: {}, message: "Ocurrió un error inesperado. Probá de nuevo." };
  if (error.status === 409) return { errors: { email: "Ya existe una cuenta con ese correo." }, message: undefined };

  const errors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const name = key.split(".").pop() ?? "";
    if (messages?.[0]) errors[name] = messages[0];
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { errors: {}, message: error.message };
}

/** Mapea los errores de contraseña del backend a los campos del formulario. */
export function passwordErrorFrom(error: unknown): {
  errors: Record<string, string>;
  message?: string;
} {
  if (!(error instanceof ApiError)) return { errors: {}, message: "Ocurrió un error inesperado. Probá de nuevo." };

  // El backend todavía no incluye el endpoint
  if (error.status === 404 || error.status === 405) {
    return { errors: {}, message: "El servidor todavía no permite cambiar la contraseña. Pedile al equipo del backend que agregue el endpoint." };
  }

  const errors: Record<string, string> = {};
  for (const [key, messages] of Object.entries(error.fieldErrors)) {
    const name = key.split(".").pop() ?? "";
    if (messages?.[0]) errors[name] = messages[0];
  }
  if (Object.keys(errors).length > 0) return { errors };
  return { errors: {}, message: error.message };
}