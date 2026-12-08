import type { ResolvedEntry } from '../types'
import { formatCents, formatEur, formatUnitPrice } from '../lib/format'
import { MinusIcon, PlusIcon, TrashIcon } from './Icons'

interface ListRowProps {
  entry: ResolvedEntry
  onQty: (qty: number) => void
  onRemove: () => void
}

export function ListRow({ entry, onQty, onRemove }: ListRowProps) {
  const product = entry.product
  const price = product?.price ?? entry.price
  const lineCents = Math.round(price * 100) * entry.qty
  const unit = product ? formatUnitPrice(product.unitPrice, product.unitPriceUnit) : null
  const missing = !product

  return (
    <li className={`litem ${missing ? 'litem--missing' : ''}`}>
      <div className="litem__info">
        <p className="litem__name">
          {product?.name ?? entry.name}
          {missing && <span className="tag">no disponible</span>}
        </p>
        <p className="litem__meta">
          {[formatEur(price), unit].filter(Boolean).join(' · ')}
          {product?.brand ? ` · ${product.brand}` : ''}
        </p>
      </div>

      {missing ? (
        <button type="button" className="iconbtn iconbtn--danger" onClick={onRemove} aria-label="Quitar de la lista">
          <TrashIcon />
        </button>
      ) : (
        <div className="stepper" role="group" aria-label={`Cantidad de ${product.name}`}>
          <button
            type="button"
            className="stepper__btn"
            onClick={() => onQty(entry.qty - 1)}
            aria-label="Quitar uno"
          >
            <MinusIcon />
          </button>
          <span className="stepper__qty">{entry.qty}</span>
          <button
            type="button"
            className="stepper__btn"
            onClick={() => onQty(entry.qty + 1)}
            aria-label="Añadir uno"
          >
            <PlusIcon />
          </button>
        </div>
      )}

      <div className="litem__total">{formatCents(lineCents)}</div>
    </li>
  )
}
