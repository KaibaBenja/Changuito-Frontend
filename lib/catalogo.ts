// Catálogo: categorías, productos y precios.
// Por ahora son datos de ejemplo: cuando el backend tenga los endpoints,
// cada función pasa a ser un apiFetch (ver el TODO de cada una).
// Los campos siguen las entidades Category, Product y Price del backend.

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

/** Ícono que se muestra cuando el producto no tiene imagen. */
export const CATEGORY_ICON: Record<string, string> = {
  almacen: "🌾",
  lacteos: "🥛",
  bebidas: "🥤",
  panaderia: "🥖",
  carniceria: "🥩",
  verduleria: "🥬",
  limpieza: "🧽",
  perfumeria: "🧴",
};

const CATEGORIES: Category[] = [
  { id: "almacen", name: "Almacén", description: "Yerba, arroz, fideos, aceite y despensa." },
  { id: "lacteos", name: "Lácteos", description: "Leche, quesos, yogures y manteca." },
  { id: "bebidas", name: "Bebidas", description: "Gaseosas, aguas y jugos." },
  { id: "panaderia", name: "Panadería", description: "Pan y facturas." },
  { id: "carniceria", name: "Carnicería", description: "Carne y pollo." },
  { id: "verduleria", name: "Frutas y verduras", description: "Frescos por kilo." },
  { id: "limpieza", name: "Limpieza", description: "Detergente, lavandina y papel." },
  { id: "perfumeria", name: "Perfumería", description: "Higiene personal." },
];

// [id, nombre, marca, unidad, categoría, precio base para generar los precios de ejemplo]
const PRODUCT_ROWS: [string, string, string, string, string, number][] = [
  ["p1", "Yerba mate tradicional", "Marca A", "1 kg", "almacen", 3450],
  ["p2", "Yerba mate despalada", "Marca B", "1 kg", "almacen", 3890],
  ["p3", "Arroz largo fino", "Marca C", "1 kg", "almacen", 1790],
  ["p4", "Fideos tirabuzón", "Marca D", "500 g", "almacen", 1290],
  ["p5", "Aceite de girasol", "Marca E", "1,5 L", "almacen", 2980],
  ["p6", "Harina 000", "Marca F", "1 kg", "almacen", 980],
  ["p7", "Azúcar común", "Marca G", "1 kg", "almacen", 1450],
  ["p8", "Café molido", "Marca H", "250 g", "almacen", 2790],
  ["p9", "Leche entera", "Marca I", "1 L", "lacteos", 1390],
  ["p10", "Yogur natural", "Marca J", "1 kg", "lacteos", 2150],
  ["p11", "Queso cremoso", "Marca K", "500 g", "lacteos", 3890],
  ["p12", "Dulce de leche", "Marca L", "400 g", "lacteos", 2290],
  ["p13", "Gaseosa cola", "Marca M", "2,25 L", "bebidas", 3250],
  ["p14", "Agua mineral", "Marca N", "2 L", "bebidas", 990],
  ["p15", "Jugo de naranja", "Marca O", "1,5 L", "bebidas", 1690],
  ["p16", "Pan lactal", "Marca P", "500 g", "panaderia", 1890],
  ["p17", "Facturas surtidas", "Panadería", "6 u", "panaderia", 1800],
  ["p18", "Asado de tira", "Carnicería", "1 kg", "carniceria", 9800],
  ["p19", "Pollo entero", "Granja", "1 kg", "carniceria", 4300],
  ["p20", "Tomate redondo", "Verdulería", "1 kg", "verduleria", 1350],
  ["p21", "Banana", "Verdulería", "1 kg", "verduleria", 1490],
  ["p22", "Papa negra", "Verdulería", "1 kg", "verduleria", 1150],
  ["p23", "Detergente", "Marca Q", "750 ml", "limpieza", 1890],
  ["p24", "Lavandina", "Marca R", "1 L", "limpieza", 1120],
  ["p25", "Papel higiénico", "Marca S", "4 u", "limpieza", 2890],
  ["p26", "Shampoo", "Marca T", "400 ml", "perfumeria", 3290],
];

const PRODUCTS: Product[] = PRODUCT_ROWS.map(([id, name, brand, unitOfMeasurement, categoryId]) => ({
  id, name, brand, unitOfMeasurement, categoryId, image: "",
}));

const BASE_PRICE = new Map(PRODUCT_ROWS.map((row) => [row[0], row[5]]));

/** Número "al azar" pero siempre igual para la misma semilla (precios estables entre recargas). */
function seeded(seed: string): number {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  // Mezcla final para que semillas parecidas den números bien distintos
  h ^= h >>> 16; h = Math.imul(h, 0x85ebca6b);
  h ^= h >>> 13; h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
}

// Ids de los comercios de ejemplo (lib/comercios.ts)
const RETAIL_IDS = ["r1", "r2", "r3", "r4", "r5", "r6"];
const SOURCES = ["API", "Web scraping", "Carga manual"];
const NOW = Date.now();

const PRICES: Price[] = PRODUCTS.flatMap((product) =>
  RETAIL_IDS.flatMap((retailId, i) => {
    const r = seeded(`${product.id}|${retailId}`);
    if (r < 0.03) return []; // algunos comercios no tienen precio para ese producto
    const base = BASE_PRICE.get(product.id) ?? 1000;
    const value = Math.round((base * (0.88 + r * 0.26)) / 10) * 10;
    return [{
      id: `${product.id}-${retailId}`,
      productId: product.id,
      retailId,
      value,
      source: SOURCES[i % SOURCES.length],
      quantity: product.unitOfMeasurement,
      lastModifiedAt: new Date(NOW - Math.round(r * 72) * 3_600_000).toISOString(),
    }];
  }),
);

// TODO: apiFetch<Category[]>("/categories")
export async function getCategories(): Promise<Category[]> {
  return CATEGORIES;
}

// Base de ejemplo: las pantallas usan getProducts() de lib/productos.ts
export function getSampleProducts(): Product[] {
  return PRODUCTS;
}

// Base de ejemplo: las pantallas usan getPrices() de lib/precios.ts
export function getSamplePrices(): Price[] {
  return PRICES;
}

/** Precio más bajo de cada producto entre todos los comercios. */
export function bestPrices(prices: Price[]): Record<string, number> {
  const best: Record<string, number> = {};
  for (const p of prices) {
    if (best[p.productId] === undefined || p.value < best[p.productId]) best[p.productId] = p.value;
  }
  return best;
}
