// Rol del usuario leído del JWT, solo para decidir qué pantallas mostrar.
// La firma no se valida acá: los datos los protege el backend en cada pedido.

/** Nombre con el que ASP.NET escribe el claim de rol (ClaimTypes.Role). */
const ROLE_CLAIM = "http://schemas.microsoft.com/ws/2008/06/identity/claims/role";

export function isAdminToken(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const claims = JSON.parse(atob(payload));
    return (claims[ROLE_CLAIM] ?? claims.role) === "Admin";
  } catch {
    return false;
  }
}
