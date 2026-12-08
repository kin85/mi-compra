import { useCallback, useEffect, useState } from 'react'
import type { CatalogProduct, ListEntry } from '../types'

const KEY = 'mi-compra:list:v1'
const MAX_QTY = 99

function readList(): ListEntry[] {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) return []
    const parsed = JSON.parse(raw) as { items?: unknown }
    if (!Array.isArray(parsed.items)) return []
    return parsed.items
      .filter(
        (entry): entry is ListEntry =>
          typeof entry === 'object' &&
          entry !== null &&
          Number.isInteger((entry as ListEntry).id) &&
          Number((entry as ListEntry).qty) > 0
      )
      .map((entry) => ({
        id: entry.id,
        qty: Math.min(MAX_QTY, Math.max(1, Math.round(entry.qty))),
        name: String(entry.name ?? ''),
        brand: String(entry.brand ?? ''),
        price: Number(entry.price) || 0
      }))
  } catch {
    return []
  }
}

export function useShoppingList() {
  const [items, setItems] = useState<ListEntry[]>(readList)

  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify({ v: 1, items }))
    } catch {
      /* modo privado sin almacenamiento: seguimos en memoria */
    }
  }, [items])

  const add = useCallback((product: CatalogProduct) => {
    setItems((prev) => {
      const index = prev.findIndex((entry) => entry.id === product.id)
      if (index >= 0) {
        const next = [...prev]
        next[index] = { ...next[index], qty: Math.min(MAX_QTY, next[index].qty + 1) }
        return next
      }
      return [
        ...prev,
        {
          id: product.id,
          qty: 1,
          name: product.name,
          brand: product.brand,
          price: product.price
        }
      ]
    })
  }, [])

  const setQty = useCallback((id: number, qty: number) => {
    setItems((prev) => {
      if (qty <= 0) return prev.filter((entry) => entry.id !== id)
      return prev.map((entry) =>
        entry.id === id ? { ...entry, qty: Math.min(MAX_QTY, Math.round(qty)) } : entry
      )
    })
  }, [])

  const remove = useCallback((id: number) => {
    setItems((prev) => prev.filter((entry) => entry.id !== id))
  }, [])

  const clear = useCallback(() => setItems([]), [])

  return { items, add, setQty, remove, clear }
}
