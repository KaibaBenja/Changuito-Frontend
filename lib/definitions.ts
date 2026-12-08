// Tipos de los formularios de autenticación (se comparten entre cliente y servidor)

export type RegisterField = "name" | "lastName" | "age" | "email" | "password";

export type RegisterState = {
  ok: boolean;
  /** Error general (por ejemplo, servidor caído). */
  message?: string;
  /** Errores por campo. */
  errors: Partial<Record<RegisterField, string>>;
  /** Lo que escribió el usuario, para no perderlo si hay errores (sin la contraseña). */
  values: { name: string; lastName: string; age: string; email: string };
  /** A dónde ir cuando el registro sale bien. */
  redirectTo?: string;
};

export const initialRegisterState: RegisterState = {
  ok: false,
  errors: {},
  values: { name: "", lastName: "", age: "", email: "" },
};
