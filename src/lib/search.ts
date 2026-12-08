import MiniSearch from 'minisearch'
import type { CatalogProduct } from '../types'

export type CatalogSearch = MiniSearch<CatalogProduct>

/** Índice en memoria: 9.500 productos se buscan al instante. */
export function buildSearch(products: CatalogProduct[]): CatalogSearch {
  const index = new MiniSearch<CatalogProduct>({
    idField: 'id',
    fields: ['name', 'brand', 'category', 'description'],
    storeFields: ['id'],
    // Sin acentos y en minúsculas: "platano" encuentra "Plátano".
    processTerm: (term) =>
      term
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toLowerCase(),
    searchOptions: {
      boost: { name: 3, brand: 1.5, category: 0.8 },
      prefix: true,
      fuzzy: 0.2
    }
  })
  index.addAll(products)
  return index
}

const normalize = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim()

/**
 * Busca y reordena para que lo que empieza por el término quede arriba.
 * Así "leche" muestra primero la leche y no el chocolate con leche.
 */
export function searchProducts(
  index: CatalogSearch,
  query: string,
  products: Map<number, CatalogProduct>,
  limit = 60
): CatalogProduct[] {
  const term = normalize(query)
  if (term.length < 2) return []

  const scored: Array<{ product: CatalogProduct; score: number }> = []
  for (const hit of index.search(query).slice(0, limit * 4)) {
    const product = products.get(hit.id as number)
    if (!product) continue

    const name = normalize(product.name)
    const words = name.split(/[^a-z0-9]+/).filter(Boolean)
    let boost = 0
    if (name.startsWith(term)) boost = 8
    else if (words.some((word) => word.startsWith(term))) boost = 4
    else if (name.includes(term)) boost = 1
    else if (term.includes(' ') && term.split(' ').every((part) => name.includes(part))) boost = 2

    scored.push({ product, score: (hit.score ?? 0) + boost })
  }

  scored.sort((a, b) => b.score - a.score)
  return scored.slice(0, limit).map((entry) => entry.product)
}

