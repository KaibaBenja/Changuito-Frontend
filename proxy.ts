import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/auth.constants";

// Rutas de autenticación (si ya inició sesión, redirigen al inicio de sus listas).
const AUTH_ROUTES = ["/login", "/register"];
// Rutas públicas accesibles con o sin sesión (el backend expone catálogo, mapa y comparación ad-hoc con AllowAnonymous).
const PUBLIC_EXACT = ["/"];
const PUBLIC_PREFIXES = ["/comparar", "/mapa", "/comercios", "/api/catalogo"];
const LOGIN = "/login";
const HOME = "/listas";

function isPublicRoute(pathname: string): boolean {
  return PUBLIC_EXACT.includes(pathname)
    || PUBLIC_PREFIXES.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

/**
 * Chequeo optimista: solo mira si hay token y si no venció.
 * La firma del token la valida el backend en cada pedido.
 */
function hasValidSession(token: string | undefined): boolean {
  if (!token) return false;
  try {
    const payload = token.split(".")[1].replace(/-/g, "+").replace(/_/g, "/");
    const { exp } = JSON.parse(atob(payload));
    return typeof exp !== "number" || exp * 1000 > Date.now();
  } catch {
    return false;
  }
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const token = request.cookies.get(TOKEN_COOKIE)?.value;
  const loggedIn = hasValidSession(token);
  const isAuthPage = AUTH_ROUTES.includes(pathname);
  const isOpenPage = isPublicRoute(pathname);

  if (!loggedIn && !isAuthPage && !isOpenPage) {
    const response = NextResponse.redirect(new URL(LOGIN, request.url));
    if (token) response.cookies.delete(TOKEN_COOKIE); // token vencido o roto
    return response;
  }

  if (loggedIn && isAuthPage) {
    return NextResponse.redirect(new URL(HOME, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // No corre en archivos estáticos ni en imágenes (los de public/ tienen extensión)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
