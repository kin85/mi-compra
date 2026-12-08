/**
 * Descarga el catálogo completo de Consum y genera:
 *   public/data/catalog.json  (productos normalizados)
 *   public/data/meta.json     (versión, fecha y conteo)
 *
 * Es la API interna de la tienda online: no requiere autenticación, pero tampoco
 * es oficial. Se ejecuta en local o en la GitHub Action, nunca en el navegador.
 */
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import type { Catalog, CatalogMeta, CatalogProduct } from '../src/types'

const API = 'https://tienda.consum.es/api/rest/V1.0/catalog/product'
const PAGE_SIZE = 100
const SOURCE = 'Consum'
const UA =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36'
const HEADERS = {
  accept: 'application/json',
  'accept-language': 'es-ES,es;q=0.9',
  'user-agent': UA,
  'X-TOL-LOCALE': 'es'
}

const OUT_DIR = resolve(import.meta.dirname, '..', 'public', 'data')

interface RawProduct {
  id: number
  code?: string
  ean?: string
  productData?: {
    name?: string
    description?: string
    availability?: string | number
    temporaryOutOfStock?: boolean
    imageURL?: string
    brand?: { name?: string }
  }
  media?: Array<{ url?: string }>
  priceData?: {
    prices?: Array<{ value?: { centAmount?: number; centUnitAmount?: number } }>
    unitPriceUnitType?: string
  }
  categories?: Array<{ name?: string }>
}

interface Page {
  totalCount: number
  hasMore: boolean
  products: RawProduct[]
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms))

async function getPage(offset: number, attempt = 1): Promise<Page> {
  const url = `${API}?limit=${PAGE_SIZE}&offset=${offset}`
  try {
    const res = await fetch(url, { headers: HEADERS })
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return (await res.json()) as Page
  } catch (error) {
    if (attempt >= 4) throw error
    const wait = 600 * attempt
    console.warn(`\n  Reintento ${attempt} en ${wait} ms (${String(error)})`)
    await sleep(wait)
    return getPage(offset, attempt + 1)
  }
}

function normalize(p: RawProduct): CatalogProduct | null {
  const price = p.priceData?.prices?.[0]?.value?.centAmount
  if (typeof price !== 'number' || price <= 0) return null

  const availability = p.productData?.availability
  if (availability != null && String(availability) !== '1') return null
  if (p.productData?.temporaryOutOfStock) return null

  const name = String(p.productData?.name ?? '').trim()
  if (!name) return null

  const description = String(p.productData?.description ?? '').trim()
  // "Aceite ... 5 L" -> "5 L", para poder mostrarlo aparte del nombre.
  const size = description.toLowerCase().startsWith(name.toLowerCase())
    ? description
        .slice(name.length)
        .replace(/^[\s\-–,·]+/, '')
        .trim()
    : ''

  const unitPrice = p.priceData?.prices?.[0]?.value?.centUnitAmount

  return {
    id: p.id,
    code: String(p.code ?? ''),
    ean: String(p.ean ?? ''),
    name,
    brand: String(p.productData?.brand?.name ?? '').trim(),
    size,
    price,
    unitPrice: typeof unitPrice === 'number' && unitPrice > 0 ? unitPrice : null,
    unitPriceUnit: String(p.priceData?.unitPriceUnitType ?? '').trim(),
    category: String(p.categories?.[0]?.name ?? '').trim(),
    description,
    image: p.media?.[0]?.url ?? p.productData?.imageURL ?? null
  }
}

async function main() {
  const started = Date.now()
  console.log('Descargando catálogo de Consum…')

  const first = await getPage(0)
  const total = first.totalCount
  if (!total || !Array.isArray(first.products)) {
    throw new Error('Respuesta inesperada de Consum: falta totalCount o products')
  }

  const raw: RawProduct[] = [...first.products]
  process.stdout.write(`\r  ${raw.length}/${total}`)

  for (let offset = PAGE_SIZE; offset < total; offset += PAGE_SIZE) {
    await sleep(150)
    const page = await getPage(offset)
    raw.push(...page.products)
    process.stdout.write(`\r  ${raw.length}/${total}`)
  }
  process.stdout.write('\n')

  const byId = new Map<number, CatalogProduct>()
  let skipped = 0
  for (const item of raw) {
    const product = normalize(item)
    if (!product) {
      skipped++
      continue
    }
    byId.set(product.id, product)
  }

  const products = [...byId.values()].sort(
    (a, b) => a.category.localeCompare(b.category, 'es') || a.name.localeCompare(b.name, 'es')
  )

  if (products.length < total * 0.5) {
    throw new Error(
      `Catálogo sospechosamente pequeño: ${products.length} de ${total}. Abortado para no publicar datos incompletos.`
    )
  }
  if (products.length !== total && products.length + skipped < total) {
    throw new Error(`Faltan productos: ${products.length} + ${skipped} < ${total}`)
  }

  const version = new Date().toISOString()
  const catalog: Catalog = {
    version,
    generatedAt: version,
    source: SOURCE,
    count: products.length,
    products
  }
  const meta: CatalogMeta = {
    version,
    generatedAt: version,
    source: SOURCE,
    count: products.length
  }

  await mkdir(OUT_DIR, { recursive: true })
  await writeFile(resolve(OUT_DIR, 'catalog.json'), JSON.stringify(catalog), 'utf8')
  await writeFile(resolve(OUT_DIR, 'meta.json'), JSON.stringify(meta), 'utf8')

  const seconds = ((Date.now() - started) / 1000).toFixed(1)
  const mb = (JSON.stringify(catalog).length / 1024 / 1024).toFixed(2)
  console.log(
    `\nListo: ${products.length} productos (${skipped} descartados) en ${seconds}s · ${mb} MB`
  )
  console.log(`  ${resolve(OUT_DIR, 'catalog.json')}`)
  console.log(`  ${resolve(OUT_DIR, 'meta.json')}`)
}

main().catch((error) => {
  console.error('\nError generando el catálogo:', error)
  process.exitCode = 1
})
