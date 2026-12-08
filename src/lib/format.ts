const euro = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR'
})

export function formatEur(value: number): string {
  return euro.format(value)
}

export function formatCents(cents: number): string {
  return euro.format(cents / 100)
}

/** Convierte "1 Kg" / "100 ml" / "1 U" en una etiqueta corta y legible. */
export function unitLabel(unit: string): string | null {
  const u = unit.trim().toLowerCase().replace(/\s+/g, ' ')
  if (!u) return null
  const map: Record<string, string> = {
    '1 kg': 'kg',
    '100 gr': '100 g',
    '100 g': '100 g',
    '1 l': 'L',
    '100 ml': '100 ml',
    '1 u': 'ud',
    '1 ud': 'ud',
    '1 m': 'm',
    '1 dc': 'docena',
    '1 lv': 'lavado',
    '1 do': 'dosis'
  }
  return map[u] ?? unit.trim()
}

export function formatUnitPrice(price: number | null, unit: string): string | null {
  const label = unitLabel(unit)
  if (price == null || price <= 0 || !label) return null
  return `${formatEur(price)}/${label}`
}

export function formatCatalogDate(iso: string): string {
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return ''
  return date.toLocaleDateString('es-ES', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  })
}
