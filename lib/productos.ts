import "server-only";
import { getSampleProducts, type Product } from "@/lib/catalogo";
import { applyChanges, readChanges } from "@/lib/demo-store";

export const PRODUCTS_COOKIE = "changuito_productos";

// Con el backend: apiFetch<Product[]>("/products")
export async function getProducts(): Promise<Product[]> {
  return applyChanges(getSampleProducts(), await readChanges<Product>(PRODUCTS_COOKIE));
}
