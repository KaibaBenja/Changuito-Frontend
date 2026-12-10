import { categoryIcon, type Product } from "@/lib/catalogo";

/** Imagen del producto o, si no tiene, el ícono de su categoría. */
export function ProductThumb({ product, size = "md" }: { product: Product; size?: "sm" | "md" }) {
  const box = size === "sm" ? "size-9 text-base rounded-lg" : "size-12 text-xl rounded-xl";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center overflow-hidden border border-borde dark:border-noche-borde bg-crema dark:bg-elevado ${box}`}>
      {product.image ? (
        // eslint-disable-next-line @next/next/no-img-element -- las imágenes vienen de dominios externos variables
        <img src={product.image} alt="" className="size-full object-cover" />
      ) : (
        categoryIcon(product.categoryName ?? product.categoryId)
      )}
    </span>
  );
}
