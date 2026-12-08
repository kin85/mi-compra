/** Un producto del catálogo, ya normalizado y recortado para la app. */
export interface CatalogProduct {
  id: number
  code: string
  ean: string
  name: string
  brand: string
  /** Tamaño/formato legible, p. ej. "5 L" o "Pack de 3". */
  size: string
  /** Precio de venta en euros. */
  price: number
  /** Precio por unidad de referencia (kg, L, ud...) en euros. */
  unitPrice: number | null
  /** Unidad de referencia tal cual la da la tienda: "1 Kg", "1 L", "1 U"... */
  unitPriceUnit: string
  category: string
  description: string
  image: string | null
}

export interface Catalog {
  version: string
  generatedAt: string
  source: string
  count: number
  products: CatalogProduct[]
}

export interface CatalogMeta {
  version: string
  generatedAt: string
  source: string
  count: number
}

/** Lo que se guarda en el móvil por cada línea de la lista. */
export interface ListEntry {
  id: number
  qty: number
  /** Copia de seguridad por si el producto desaparece del catálogo. */
  name: string
  brand: string
  price: number
}

export interface ResolvedEntry extends ListEntry {
  product?: CatalogProduct
}
