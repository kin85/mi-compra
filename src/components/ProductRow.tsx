import { useState } from 'react'
import type { CatalogProduct } from '../types'
import { formatEur, formatUnitPrice } from '../lib/format'
import { PlusIcon } from './Icons'

interface ThumbProps {
  src: string | null
  name: string
  className?: string
}

export function Thumb({ src, name, className }: ThumbProps) {
  const [failed, setFailed] = useState(false)

  if (!src || failed) {
    return (
      <span className={`thumb thumb--fallback ${className ?? ''}`} aria-hidden="true">
        {name.charAt(0).toUpperCase()}
      </span>
    )
  }

  return (
    <img
      className={`thumb ${className ?? ''}`}
      src={src}
      alt=""
      loading="lazy"
      decoding="async"
      onError={() => setFailed(true)}
    />
  )
}

interface ProductRowProps {
  product: CatalogProduct
  onAdd: () => void
}

export function ProductRow({ product, onAdd }: ProductRowProps) {
  const unit = formatUnitPrice(product.unitPrice, product.unitPriceUnit)
  const meta = [product.brand, product.size, unit].filter(Boolean).join(' · ')

  return (
    <li>
      <button
        type="button"
        className="product"
        onClick={onAdd}
        aria-label={`Añadir ${product.name} a la lista`}
      >
        <Thumb src={product.image} name={product.name} />
        <span className="product__info">
          <span className="product__name">{product.name}</span>
          <span className="product__meta">{meta || product.category}</span>
        </span>
        <span className="product__price">
          <span>{formatEur(product.price)}</span>
          <span className="product__add" aria-hidden="true">
            <PlusIcon />
          </span>
        </span>
      </button>
    </li>
  )
}
