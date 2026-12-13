import { NextResponse, type NextRequest } from "next/server";
import { TOKEN_COOKIE } from "@/lib/auth.constants";

// Cierra la sesión cuando el backend rechaza el token (vencido o inválido).
// Es un Route Handler porque las páginas no pueden borrar cookies mientras se dibujan.
export function GET(request: NextRequest) {
  const response = NextResponse.redirect(new URL("/login", request.url));
  response.cookies.delete(TOKEN_COOKIE);
  return response;
}
