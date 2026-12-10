import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/api";
import { isAdminToken } from "@/lib/role";

// Rutas que se ven sin sesión. Todas las demás piden haber iniciado sesión.
const PUBLIC_ROUTES = ["/login", "/register"];
const LOGIN = "/login";
const HOME = "/listas";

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
  const isPublic = PUBLIC_ROUTES.includes(pathname);

  if (pathname === "/") {
    return NextResponse.redirect(new URL(loggedIn ? HOME : LOGIN, request.url));
  }

  if (!loggedIn && !isPublic) {
    const response = NextResponse.redirect(new URL(LOGIN, request.url));
    if (token) response.cookies.delete(TOKEN_COOKIE); // token vencido o roto
    return response;
  }

  if (loggedIn && isPublic) {
    return NextResponse.redirect(new URL(HOME, request.url));
  }

  // /admin es solo para el rol Admin
  if ((pathname === "/admin" || pathname.startsWith("/admin/")) && !isAdminToken(token)) {
    return NextResponse.redirect(new URL(HOME, request.url));
  }

  return NextResponse.next();
}

export const config = {
  // No corre en archivos estáticos ni en imágenes (los de public/ tienen extensión)
  matcher: ["/((?!_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
