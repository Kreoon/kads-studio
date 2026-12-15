import { formatearUSD } from '../formato'

type Monto = number | null | undefined

export function Dinero({ micro }: { micro: Monto }) {
  return <span className="whitespace-nowrap tabular-nums">{formatearUSD(micro)}</span>
}

/** Recibo de costo (pieza propia de DESIGN.md). */
export function Recibo({
  renglones,
  total,
  desactualizado = false
}: {
  renglones: { concepto: string; micro: Monto }[]
  total: Monto
  desactualizado?: boolean
}) {
  return (
    <div className="w-full max-w-recibo rounded-lg border border-borde bg-superficie p-4">
      <dl>
        {renglones.map((r) => (
          <div key={r.concepto} className="flex items-baseline gap-2 py-1">
            <dt className="flex flex-1 items-baseline gap-2">
              {r.concepto}
              <span aria-hidden="true" className="flex-1 border-b border-dotted border-borde" />
            </dt>
            <dd>
              <Dinero micro={r.micro} />
            </dd>
          </div>
        ))}
        <div className="mt-3 flex flex-wrap items-baseline justify-between gap-2 border-t border-dashed border-borde-control pt-3">
          <dt className="font-semibold">Total</dt>
          <dd
            className={`font-titulos text-3xl font-bold ${desactualizado ? 'text-texto-suave' : ''}`}
          >
            <Dinero micro={total} />
          </dd>
        </div>
      </dl>
      {desactualizado && (
        <p role="status" className="text-sm text-texto-suave">
          Calculando de nuevo
        </p>
      )}
    </div>
  )
}
