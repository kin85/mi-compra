import { BagIcon } from './Icons'

const SUGGESTIONS = ['Leche', 'Pan', 'Aceite de oliva', 'Huevos', 'Pollo', 'Plátanos', 'Yogur', 'Detergente']

interface EmptyListProps {
  onSuggest: (term: string) => void
}

export function EmptyList({ onSuggest }: EmptyListProps) {
  return (
    <div className="empty">
      <div className="empty__icon">
        <BagIcon />
      </div>
      <h2 className="empty__title">Tu lista está vacía</h2>
      <p className="empty__text">
        Busca un producto real de Consum y pulsa <strong>+</strong> para añadirlo. El total se calcula
        solo.
      </p>
      <div className="chips">
        {SUGGESTIONS.map((term) => (
          <button key={term} type="button" className="chip" onClick={() => onSuggest(term)}>
            {term}
          </button>
        ))}
      </div>
    </div>
  )
}

export function EmptySearch({ query }: { query: string }) {
  return (
    <div className="empty">
      <p className="empty__title">Sin resultados para «{query.trim()}»</p>
      <p className="empty__text">Prueba con otra palabra o con el nombre de la marca.</p>
    </div>
  )
}
