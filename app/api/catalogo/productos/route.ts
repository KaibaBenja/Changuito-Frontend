import { NextResponse, type NextRequest } from "next/server";
import { getProductsByIds, searchProducts } from "@/lib/catalogo.server";

/**
 * Búsqueda pública paginada de productos sobre el caché del servidor.
 * Evita enviar los ~47.000 productos de SEPA al navegador.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;

  const idsParam = searchParams.get("ids");
  if (idsParam) {
    const ids = idsParam.split(",").map((s) => s.trim()).filter(Boolean).slice(0, 100);
    try {
      const items = await getProductsByIds(ids);
      return NextResponse.json({ items, total: items.length });
    } catch {
      return NextResponse.json({ items: [], total: 0 }, { status: 502 });
    }
  }

  const q = searchParams.get("q") ?? "";
  const categoryId = searchParams.get("categoryId");
  const limit = Number(searchParams.get("limit") ?? "40");
  const offset = Number(searchParams.get("offset") ?? "0");

  try {
    const result = await searchProducts({
      q,
      categoryId,
      limit: Number.isFinite(limit) ? limit : 40,
      offset: Number.isFinite(offset) ? offset : 0,
      sort: searchParams.get("sort") === "desc" ? "desc" : "asc",
    });
    return NextResponse.json(result);
  } catch {
    return NextResponse.json({ items: [], total: 0 }, { status: 502 });
  }
}
