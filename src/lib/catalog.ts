import type { Catalog, CatalogMeta } from '../types'
import { idbGet, idbSet } from './storage'

const CATALOG_KEY = 'catalog:v1'
const BASE = import.meta.env.BASE_URL

export interface LoadResult {
  catalog: Catalog
  /** true si se ha descargado una versión nueva del catálogo. */
  fresh: boolean
}

async function fetchJson<T>(path: string, noStore = false): Promise<T> {
  const url = `${BASE}${path}`
  const response = await fetch(url, noStore ? { cache: 'no-store' } : undefined)
  if (!response.ok) throw new Error(`No se pudo cargar ${path} (HTTP ${response.status})`)
  return (await response.json()) as T
}

/**
 * Carga el catálogo con esta prioridad:
 *  1. Copia guardada en IndexedDB, si coincide con la versión publicada.
 *  2. Descarga de data/catalog.json (y se guarda para la próxima vez).
 */
export async function loadCatalog(force = false): Promise<LoadResult> {
  let meta: CatalogMeta | null = null
  try {
    meta = await fetchJson<CatalogMeta>('data/meta.json', true)
  } catch {
    meta = null
  }

  const cached = await idbGet<Catalog>(CATALOG_KEY).catch(() => undefined)

  if (meta && cached && cached.version === meta.version) {
    return { catalog: cached, fresh: false }
  }
  if (!meta && cached) {
    return { catalog: cached, fresh: false }
  }
  if (!meta) {
    throw new Error('No hay datos del catálogo. Ejecuta «npm run catalog» para generarlos.')
  }

  const catalog = await fetchJson<Catalog>('data/catalog.json')
  idbSet(CATALOG_KEY, catalog).catch(() => {
    /* Si el almacenamiento falla, la app sigue funcionando en memoria. */
  })
  return { catalog, fresh: force || !cached }
}
