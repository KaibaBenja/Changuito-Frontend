// Tipos de los formularios de autenticación (se comparten entre cliente y servidor)

export type RegisterField = "name" | "lastName" | "email" | "password";

export type RegisterState = {
  ok: boolean;
  /** Error general (por ejemplo, servidor caído). */
  message?: string;
  /** Errores por campo. */
  errors: Partial<Record<RegisterField, string>>;
  /** Lo que escribió el usuario, para no perderlo si hay errores (sin la contraseña). */
  values: { name: string; lastName: string; email: string };
  /** A dónde ir cuando el registro sale bien. */
  redirectTo?: string;
};

export const initialRegisterState: RegisterState = {
  ok: false,
  errors: {},
  values: { name: "", lastName: "", email: "" },
};

export type LoginField = "email" | "password";

export type LoginState = {
  ok: boolean;
  message?: string;
  errors: Partial<Record<LoginField, string>>;
  values: { email: string; remember: boolean };
  redirectTo?: string;
};

export const initialLoginState: LoginState = {
  ok: false,
  errors: {},
  values: { email: "", remember: true },
};

// ── Mi cuenta ────────────────────────────────────────────────────────────────

export type ProfileField = "name" | "lastName" | "email";

export type ProfileState = {
  ok: boolean;
  message?: string;
  errors: Partial<Record<ProfileField, string>>;
  /** Lo que hay en el formulario, para no perderlo si hay errores. */
  values: { name: string; lastName: string; email: string };
};

export type PasswordField = "currentPassword" | "newPassword" | "confirmPassword";

export type PasswordState = {
  ok: boolean;
  message?: string;
  errors: Partial<Record<PasswordField, string>>;
};

export const initialPasswordState: PasswordState = { ok: false, errors: {} };
