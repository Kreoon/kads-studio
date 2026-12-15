// EXPERIENCE.md › 2. Productos. Lee con RLS: la base solo devuelve lo de la cuenta.
import { useQuery } from '@tanstack/react-query'
import { useState } from 'react'
import { base } from '../../../shared/supabase'
import { Aviso, Boton, EnlaceBoton, Estudio, Renglones, Vacio, VistaPrevia } from '../../../shared/ui'

const paises = new Intl.DisplayNames(['es'], { type: 'region' })
const cifra = new Intl.NumberFormat('es-CO', { maximumFractionDigits: 2 })
export const precioDe = (precio: number, moneda: string, pais: string) =>
  `${cifra.format(precio)} ${moneda} · ${paises.of(pais)}`

const PAGINA = 50

async function leer(hasta: number) {
  const { data, error, status } = await base()
    .from('producto')
    .select('id, nombre, precio, moneda, pais, fotos')
    .is('borrado_en', null)
    .order('creado_en', { ascending: false })
    .range(0, hasta - 1)
  if (error) throw Object.assign(new Error(error.message), { status })
  const portadas = data.map((p) => p.fotos[0])
  const enlaces = portadas.length
    ? await base().storage.from('fotos').createSignedUrls(portadas, 3600)
    : { data: [] }
  // Sin enlace, la fila sale sin miniatura: la lista no se cae por una foto.
  return data.map((p, i) => ({ ...p, portada: enlaces.data?.[i]?.signedUrl ?? undefined }))
}

export function Productos() {
  const [hasta, setHasta] = useState(PAGINA)
  const lista = useQuery({
    queryKey: ['productos', hasta],
    queryFn: () => leer(hasta),
    placeholderData: (previo) => previo,
    retry: 1
  })
  const productos = lista.data ?? []
  const ultimo = productos[0]
  const sinPermiso = [401, 403].includes((lista.error as { status?: number } | null)?.status ?? 0)

  return (
    <Estudio
      titulo="Productos"
      vista={
        ultimo && (
          <VistaPrevia
            imagen={ultimo.portada}
            alt={`Último producto: ${ultimo.nombre}`}
            pie="Así se ve tu foto en el formato del video."
          />
        )
      }
      accion={
        productos.length > 0 && (
          <EnlaceBoton a="/productos/nuevo" variante="primario">
            Nuevo producto
          </EnlaceBoton>
        )
      }
    >
      {lista.isPending ? (
        <Renglones texto="Cargando tus productos…" alReintentar={() => void lista.refetch()} />
      ) : sinPermiso ? (
        <Aviso tono="aviso" titulo="Entra para ver tus productos." accion={<EnlaceBoton a="/entrar">Entrar</EnlaceBoton>}>
          Tu sesión se cerró.
        </Aviso>
      ) : lista.isError ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar tus productos."
          accion={<Boton onClick={() => void lista.refetch()}>Volver a intentar</Boton>}
        >
          Revisa tu internet y vuelve a intentar.
        </Aviso>
      ) : productos.length === 0 ? (
        <Vacio
          titulo="Todavía no tienes productos."
          frase="Empieza con el que más quieras vender. Ten a mano sus fotos y su precio."
          accion={
            <EnlaceBoton a="/productos/nuevo" variante="primario">
              Crear mi primer producto
            </EnlaceBoton>
          }
        />
      ) : (
        <>
          <ul>
            {productos.map((p) => (
              <li key={p.id} className="flex gap-4 border-b border-borde py-3">
                <span className="aspect-square w-16 shrink-0 self-start overflow-hidden rounded-sm bg-superficie2">
                  {p.portada && (
                    <img
                      src={p.portada}
                      alt={`Foto 1 de ${p.nombre}`}
                      width={64}
                      height={64}
                      loading="lazy"
                      className="size-full object-cover"
                    />
                  )}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <div>
                    <h2 className="break-words">{p.nombre}</h2>
                    <p className="text-sm text-texto-suave tabular-nums">
                      {precioDe(p.precio, p.moneda, p.pais)}
                    </p>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    <EnlaceBoton a={`/productos/${p.id}/estilo`}>Crear anuncio</EnlaceBoton>
                    <EnlaceBoton a={`/productos/${p.id}`} variante="texto">
                      Editar
                    </EnlaceBoton>
                  </div>
                </div>
              </li>
            ))}
          </ul>
          {productos.length === hasta && (
            <Boton onClick={() => setHasta(hasta + PAGINA)} cargando={lista.isFetching ? 'Cargando' : undefined}>
              Ver más
            </Boton>
          )}
        </>
      )}
    </Estudio>
  )
}
