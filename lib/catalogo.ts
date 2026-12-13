// Tipos y utilidades del catálogo (seguros para servidor y cliente).
// Las consultas a la API viven en lib/catalogo.server.ts.

export type Category = {
  id: string;
  name: string;
  description?: string;
};

export type Product = {
  id: string;
  name: string;
  brand: string;
  description?: string;
  unitOfMeasurement: string;
  /** URL de la imagen. Vacío = se muestra el ícono de la categoría. */
  image: string;
  categoryId: string;
  categoryName?: string;
  /**
   * Precio más bajo entre los comercios cercanos (radio por defecto desde el centro de Corrientes).
   * Lo agrega la búsqueda del catálogo; `null` = ningún comercio cercano tiene precio cargado.
   */
  bestPrice?: number | null;
};

export type Price = {
  id: string;
  productId: string;
  retailId: string;
  value: number;
  /** De dónde salió el precio: "API", "Web scraping" o "Carga manual". */
  source: string;
  quantity: string;
  lastModifiedAt: string;
};

/** Categoría personalizada del usuario con sus vínculos producto -> id del vínculo. */
export type CustomCategory = {
  id: string;
  name: string;
  /** Mapa productId -> id de ProductCustomCategory (necesario para DELETE). */
  productLinks: Record<string, string>;
};

/** Ícono que se muestra cuando el producto no tiene imagen. */
export const CATEGORY_ICON: Record<string, string> = {
  almacen: "🌾",
  lacteos: "🥛",
  bebidas: "🥤",
  panaderia: "🥖",
  carniceria: "🥩",
  verduleria: "🥬",
  "frutas y verduras": "🥬",
  limpieza: "🧽",
  perfumeria: "🧴",
  congelados: "🧊",
  fiambreria: "🧀",
  mascotas: "🐾",
};

function normalizeKey(value: string): string {
  return value.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
}

/** Devuelve el ícono correspondiente al nombre o id de una categoría. */
export function categoryIcon(nameOrId?: string | null): string {
  if (!nameOrId) return "🛒";
  const key = normalizeKey(nameOrId);
  if (CATEGORY_ICON[key]) return CATEGORY_ICON[key];
  for (const [k, icon] of Object.entries(CATEGORY_ICON)) {
    if (key.includes(k) || k.includes(key)) return icon;
  }
  return "🛒";
}

/** Precio más bajo de cada producto entre todos los comercios. */
export function bestPrices(prices: Price[]): Record<string, number> {
  const best: Record<string, number> = {};
  for (const p of prices) {
    if (best[p.productId] === undefined || p.value < best[p.productId]) best[p.productId] = p.value;
  }
  return best;
}
