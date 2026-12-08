import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { Catalog, CatalogProduct } from './types'
import { loadCatalog } from './lib/catalog'
import { buildSearch, searchProducts } from './lib/search'
import { useShoppingList } from './lib/useShoppingList'
import { formatCents, formatCatalogDate } from './lib/format'
import { ProductRow } from './components/ProductRow'
import { ListRow } from './components/ListRow'
import { EmptyList, EmptySearch } from './components/EmptyState'
import { BagIcon, CloseIcon, RefreshIcon, SearchIcon, ShareIcon } from './components/Icons'

function App() {
  const [catalog, setCatalog] = useState<Catalog | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [refreshing, setRefreshing] = useState(false)
  // Permite enlazar una búsqueda: /?q=leche (también sirve para atajos de la PWA).
  const [query, setQuery] = useState(
    () => new URLSearchParams(window.location.search).get('q') ?? ''
  )
  const [toast, setToast] = useState<string | null>(null)

  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const showToast = useCallback((message: string) => {
    setToast(message)
    if (toastTimer.current) clearTimeout(toastTimer.current)
    toastTimer.current = setTimeout(() => setToast(null), 2200)
  }, [])

  useEffect(
    () => () => {
      if (toastTimer.current) clearTimeout(toastTimer.current)
    },
    []
  )

  const load = useCallback(
    async (force = false) => {
      try {
        setError(null)
        const result = await loadCatalog(force)
        setCatalog(result.catalog)
        if (force) showToast(result.fresh ? 'Precios actualizados' : 'Ya tienes los últimos precios')
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'No se pudo cargar el catálogo')
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    [showToast]
  )

  useEffect(() => {
    void load()
  }, [load])

  const productMap = useMemo(
    () => new Map<number, CatalogProduct>((catalog?.products ?? []).map((p) => [p.id, p])),
    [catalog]
  )

  const search = useMemo(
    () => (catalog ? buildSearch(catalog.products) : null),
    [catalog]
  )

  const results = useMemo(() => {
    if (!search) return []
    return searchProducts(search, query, productMap)
  }, [search, query, productMap])

  const { items, add, setQty, remove, clear } = useShoppingList()

  const resolved = useMemo(
    () => items.map((entry) => ({ ...entry, product: productMap.get(entry.id) })),
    [items, productMap]
  )

  const totalCents = useMemo(
    () =>
      resolved.reduce(
        (sum, entry) => sum + Math.round((entry.product?.price ?? entry.price) * 100) * entry.qty,
        0
      ),
    [resolved]
  )

  const totalUnits = useMemo(() => resolved.reduce((sum, entry) => sum + entry.qty, 0), [resolved])

  const handleRefresh = () => {
    setRefreshing(true)
    void load(true)
  }

  const handleClear = () => {
    if (resolved.length === 0) return
    if (window.confirm('¿Vaciar la lista de la compra?')) {
      clear()
      showToast('Lista vaciada')
    }
  }

  const handleShare = async () => {
    if (resolved.length === 0) return
    const lines = resolved.map((entry) => {
      const price = entry.product?.price ?? entry.price
      const lineCents = Math.round(price * 100) * entry.qty
      return `• ${entry.qty} × ${entry.product?.name ?? entry.name} — ${formatCents(lineCents)}`
    })
    const text = [
      `🛒 Mi Compra · ${catalog?.source ?? 'Consum'}`,
      ...lines,
      '',
      `Total: ${formatCents(totalCents)}`,
      catalog ? `Precios del ${formatCatalogDate(catalog.generatedAt)}` : ''
    ]
      .filter(Boolean)
      .join('\n')

    try {
      if (navigator.share) {
        await navigator.share({ title: 'Mi Compra', text })
      } else if (navigator.clipboard) {
        await navigator.clipboard.writeText(text)
        showToast('Lista copiada al portapapeles')
      } else {
        throw new Error('Sin opción de compartir')
      }
    } catch (cause) {
      if ((cause as Error)?.name === 'AbortError') return
      showToast('No se pudo compartir la lista')
    }
  }

  const term = query.trim()
  const searching = term.length >= 2
  const showHint = term.length === 1

  return (
    <div className="app">
      <header className="appbar">
        <div className="appbar__brand">
          <span className="logo" aria-hidden="true">
            <BagIcon />
          </span>
          <div>
            <h1>Mi Compra</h1>
            <p>
              {catalog
                ? `${catalog.source} · ${catalog.count.toLocaleString('es-ES')} productos`
                : 'Cargando catálogo…'}
            </p>
          </div>
        </div>
        <button
          type="button"
          className={`iconbtn ${refreshing ? 'is-spinning' : ''}`}
          onClick={handleRefresh}
          disabled={loading || refreshing}
          aria-label="Actualizar precios"
          title="Actualizar precios"
        >
          <RefreshIcon />
        </button>
      </header>

      <div className="searchwrap">
        <div className="search">
          <SearchIcon className="search__icon" />
          <input
            type="search"
            inputMode="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Busca en Consum…"
            aria-label="Buscar producto"
            autoComplete="off"
            enterKeyHint="search"
          />
          {query && (
            <button
              type="button"
              className="search__clear"
              onClick={() => setQuery('')}
              aria-label="Borrar búsqueda"
            >
              <CloseIcon />
            </button>
          )}
        </div>
        {catalog && <p className="updated">Precios del {formatCatalogDate(catalog.generatedAt)}</p>}
      </div>

      <main className="content">
        {loading ? (
          <div className="empty">
            <span className="spinner" aria-hidden="true" />
            <p className="empty__text">Cargando productos…</p>
          </div>
        ) : error ? (
          <div className="empty">
            <p className="empty__title">No se pudo cargar el catálogo</p>
            <p className="empty__text">{error}</p>
            <button
              type="button"
              className="btn btn--primary"
              onClick={() => {
                setLoading(true)
                void load()
              }}
            >
              Reintentar
            </button>
          </div>
        ) : searching ? (
          results.length > 0 ? (
            <>
              <div className="sectionhead">
                <h2>Resultados</h2>
                <span>
                  {results.length}
                  {results.length === 60 ? '+' : ''}
                </span>
              </div>
              <ul className="products">
                {results.map((product) => (
                  <ProductRow
                    key={product.id}
                    product={product}
                    onAdd={() => {
                      add(product)
                      showToast('Añadido a la lista')
                    }}
                  />
                ))}
              </ul>
            </>
          ) : (
            <EmptySearch query={query} />
          )
        ) : showHint ? (
          <div className="empty">
            <p className="empty__text">Escribe al menos dos letras para buscar.</p>
          </div>
        ) : resolved.length > 0 ? (
          <>
            <div className="sectionhead">
              <h2>Tu lista</h2>
              <button type="button" className="linkbtn" onClick={handleClear}>
                Vaciar
              </button>
            </div>
            <ul className="list">
              {resolved.map((entry) => (
                <ListRow
                  key={entry.id}
                  entry={entry}
                  onQty={(qty) => setQty(entry.id, qty)}
                  onRemove={() => remove(entry.id)}
                />
              ))}
            </ul>
            {catalog && (
              <p className="note">
                Precios del catálogo de {catalog.source} del {formatCatalogDate(catalog.generatedAt)}.
                Pueden variar en tienda.
              </p>
            )}
          </>
        ) : (
          <EmptyList onSuggest={setQuery} />
        )}
      </main>

      {resolved.length > 0 && (
        <footer className="totalbar">
          <div className="totalbar__info">
            <span>
              {totalUnits} {totalUnits === 1 ? 'artículo' : 'artículos'}
            </span>
            <strong>{formatCents(totalCents)}</strong>
          </div>
          <button type="button" className="btn btn--primary" onClick={handleShare}>
            <ShareIcon />
            Compartir
          </button>
        </footer>
      )}

      <div className={`toast ${toast ? 'is-visible' : ''}`} role="status" aria-live="polite">
        {toast}
      </div>
    </div>
  )
}

export default App
