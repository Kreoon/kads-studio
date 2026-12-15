// EXPERIENCE.md › 5. Guion. Lee con RLS; escribe y edita por la API (masterplan/api.md).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRef, useState, type ReactNode } from 'react'
import { Navigate, useBlocker, useNavigate } from 'react-router'
import { MODELO_SUGERIDO, MODELOS, type ModeloGuion } from '../../../ia/modelos'
import { ErrorApi } from '../../../shared/errores'
import { formatearUSD } from '../../../shared/formato'
import { base, pedirApi } from '../../../shared/supabase'
import {
  Area,
  Aviso,
  Boton,
  Dialogo,
  EnlaceBoton,
  Estudio,
  Opciones,
  Renglones,
  VistaPrevia
} from '../../../shared/ui'

// Los límites del servidor (GUI-009).
const MAX_POR_ESCENA = 150
const MIN_TOTAL = 700
const MAX_TOTAL = 1050

const NOMBRES: Record<ModeloGuion, string> = { claude: 'Claude', gpt: 'GPT', grok: 'Grok', gemini: 'Gemini' }
const IAS = Object.keys(MODELOS) as ModeloGuion[]
const nombreDe = (id: string | null) => NOMBRES[IAS.find((m) => MODELOS[m].id === id) ?? MODELO_SUGERIDO]
const esIA = (valor: string | null): valor is ModeloGuion => IAS.includes(valor as ModeloGuion)

async function leer(id: string) {
  const anuncio = await base()
    .from('anuncio')
    .select('estado, producto_id, modelo_guion, modelo_guion_usado, error_mensaje')
    .eq('id', id)
    .is('borrado_en', null)
    .maybeSingle()
  if (anuncio.error && anuncio.error.code !== '22P02') throw anuncio.error
  if (!anuncio.data) return null
  const [escenas, producto, siPrevio] = await Promise.all([
    base().from('escena').select('id, orden, prompt, texto_voz').eq('anuncio_id', id).order('orden'),
    base().from('producto').select('nombre, fotos').eq('id', anuncio.data.producto_id).maybeSingle(),
    base()
      .from('aprobacion')
      .select('id')
      .eq('anuncio_id', id)
      .eq('decision', 'aprobada')
      .neq('motivo', 'guion')
      .limit(1)
  ])
  if (escenas.error) throw escenas.error
  if (siPrevio.error) throw siPrevio.error
  const ruta = producto.data?.fotos[0]
  const enlace = ruta ? await base().storage.from('fotos').createSignedUrl(ruta, 3600) : undefined
  return {
    ...anuncio.data,
    escenas: escenas.data,
    nombre: producto.data?.nombre ?? 'tu producto',
    foto: enlace?.data?.signedUrl,
    yaAprobado: siPrevio.data.length > 0
  }
}

type Datos = NonNullable<Awaited<ReturnType<typeof leer>>>

export default function Guion({ id }: { id: string }) {
  const consultas = useQueryClient()
  const guion = useQuery({
    queryKey: ['guion', id],
    queryFn: () => leer(id),
    gcTime: 0,
    // Nada de rellenar las escenas por detrás mientras se escribe en ellas.
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1
  })
  const [ia, setIa] = useState<ModeloGuion>()
  const [escribiendo, setEscribiendo] = useState(false)
  const [fallo, setFallo] = useState('')
  const [recien, setRecien] = useState(false)
  const [volviendo, setVolviendo] = useState(false)

  const datos = guion.data
  const elegida = ia ?? (datos && esIA(datos.modelo_guion) ? datos.modelo_guion : MODELO_SUGERIDO)
  const cotizacion = useQuery({
    queryKey: ['cotizacion-guion', id, elegida],
    queryFn: () =>
      pedirApi<{ maximo_microusd: number }>(`/anuncios/${id}/guion/cotizacion?modelo=${elegida}`),
    enabled: Boolean(datos),
    retry: 1
  })
  const maximo = cotizacion.data?.maximo_microusd

  async function escribir() {
    if (!maximo || escribiendo) return
    setEscribiendo(true)
    setFallo('')
    setRecien(false)
    try {
      await pedirApi(`/anuncios/${id}/guion`, {
        metodo: 'POST',
        cuerpo: { modelo: elegida, maximo_mostrado_microusd: maximo }
      })
      setRecien(true)
    } catch (error) {
      setFallo(
        error instanceof ErrorApi && ['TOPE', 'CONFLICTO', 'LIMITE'].includes(error.codigo)
          ? error.message
          : 'No pudimos escribir el guion. Intenta de nuevo o elige otra IA.'
      )
      void cotizacion.refetch()
    }
    // También tras un fallo: el guion pudo quedar guardado antes de que se cortara la respuesta.
    await consultas.invalidateQueries({ queryKey: ['guion', id] })
    setEscribiendo(false)
  }

  // GUI-011: un guion fallido vuelve a borrador; escribirlo otra vez pide su propio «sí».
  async function reintentar() {
    setVolviendo(true)
    setFallo('')
    try {
      await pedirApi(`/anuncios/${id}/continuar`, { metodo: 'POST' })
    } catch {
      setFallo('No pudimos volver a empezar. No se cobró nada. Vuelve a intentar.')
    }
    await consultas.invalidateQueries({ queryKey: ['guion', id] })
    setVolviendo(false)
  }

  if (datos) {
    if (['en_fila', 'generando', 'montando'].includes(datos.estado))
      return <Navigate to={`/anuncios/${id}/avance`} replace />
    if (['listo', 'rechazado', 'vencido'].includes(datos.estado))
      return <Navigate to={`/anuncios/${id}`} replace />
    // Con un «sí» de generación el guion ya no se edita: lo que falta se responde en Costo.
    if (datos.yaAprobado) return <Navigate to={`/anuncios/${id}/costo`} replace />
  }

  const boton = maximo ? `máx. ${formatearUSD(maximo)}` : 'calculando el máximo'
  const elegirIA = (
    <Opciones
      leyenda="¿Quién escribe el guion?"
      valor={elegida}
      alElegir={(v) => setIa(v as ModeloGuion)}
      opciones={IAS.map((m) => ({
        valor: m,
        titulo: NOMBRES[m],
        detalle: m === MODELO_SUGERIDO ? 'Sugerida' : undefined
      }))}
    />
  )
  const avisos = (
    <>
      {escribiendo && (
        <p role="status" className="rounded-lg bg-acento-fondo p-4 font-semibold">
          {NOMBRES[elegida]} está escribiendo el guion. Puede tardar un minuto.
        </p>
      )}
      {fallo && (
        <Aviso
          tono="error"
          titulo="No se escribió el guion"
          accion={<Boton onClick={() => void escribir()}>Intentar de nuevo ({boton})</Boton>}
        >
          {fallo}
        </Aviso>
      )}
      {cotizacion.isError && (
        <Aviso
          tono="error"
          titulo="No pudimos calcular el costo del guion."
          accion={<Boton onClick={() => void cotizacion.refetch()}>Volver a intentar</Boton>}
        >
          No se cobró nada.
        </Aviso>
      )}
    </>
  )

  if (datos && datos.escenas.length > 0) {
    const usada = datos.modelo_guion_usado
    const pedida = esIA(datos.modelo_guion) ? datos.modelo_guion : undefined
    return (
      <Editor
        // Otro guion trae escenas nuevas: el editor empieza de cero.
        key={datos.escenas[0]!.id}
        id={id}
        datos={datos}
        escribiendo={escribiendo}
        avisos={
          <>
            {recien && !fallo && (
              <p role="status" className="rounded-lg bg-exito-fondo p-4 font-semibold">
                Tu guion está listo. {datos.escenas.length} escenas.{' '}
                {pedida && MODELOS[pedida].id !== usada
                  ? `${NOMBRES[pedida]} no respondió, así que lo escribió ${nombreDe(usada)}.`
                  : `Lo escribió ${nombreDe(usada)}.`}
              </p>
            )}
            {avisos}
          </>
        }
        elegirIA={elegirIA}
        maximo={maximo}
        alEscribirOtro={() => void escribir()}
      />
    )
  }

  return (
    <Estudio
      titulo="Guion"
      paso="guion"
      atras={datos ? `/productos/${datos.producto_id}/estilo` : '/anuncios'}
      vista={datos && <VistaPrevia imagen={datos.foto} alt={`Foto 1 de ${datos.nombre}`} pie={datos.nombre} />}
      accion={
        datos &&
        (datos.estado === 'error' ? (
          <Boton
            variante="primario"
            cargando={volviendo ? 'Preparando…' : undefined}
            onClick={() => void reintentar()}
          >
            Intentar de nuevo
          </Boton>
        ) : (
          <Boton
            variante="primario"
            disabled={!maximo}
            cargando={escribiendo ? 'Escribiendo…' : undefined}
            onClick={() => void escribir()}
          >
            Sí, escribir el guion ({boton})
          </Boton>
        ))
      }
    >
      {guion.isPending ? (
        <Renglones texto="Cargando tu guion…" alReintentar={() => void guion.refetch()} />
      ) : guion.isError ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar tu guion."
          accion={<Boton onClick={() => void guion.refetch()}>Volver a intentar</Boton>}
        >
          Revisa tu internet y vuelve a intentar.
        </Aviso>
      ) : !datos ? (
        <Aviso
          tono="info"
          titulo="No encontramos este anuncio."
          accion={<EnlaceBoton a="/anuncios">Ir a mis anuncios</EnlaceBoton>}
        >
          Puede que se haya borrado.
        </Aviso>
      ) : datos.estado === 'error' ? (
        <>
          <Aviso
            tono="error"
            titulo="No pudimos escribir el guion."
            accion={<EnlaceBoton a={`/productos/${datos.producto_id}/estilo`}>Crear otro anuncio</EnlaceBoton>}
          >
            {datos.error_mensaje ?? 'Algo falló de nuestro lado.'}
          </Aviso>
          {fallo && <p role="alert">{fallo}</p>}
        </>
      ) : (
        <>
          <div>
            <h2>Aún no hay guion.</h2>
            <p className="text-texto-suave">
              Elige quién lo escribe. Cuesta como máximo {formatearUSD(maximo)}. Todavía no se crea ninguna
              imagen, voz ni video.
            </p>
          </div>
          {avisos}
          <fieldset disabled={escribiendo} className="min-w-0">
            {elegirIA}
          </fieldset>
        </>
      )}
    </Estudio>
  )
}

function Editor({
  id,
  datos,
  escribiendo,
  avisos,
  elegirIA,
  maximo,
  alEscribirOtro
}: {
  id: string
  datos: Datos
  escribiendo: boolean
  avisos: ReactNode
  elegirIA: ReactNode
  maximo: number | undefined
  alEscribirOtro: () => void
}) {
  const navegar = useNavigate()
  const consultas = useQueryClient()
  const [guardados, setGuardados] = useState(() => datos.escenas.map((e) => e.texto_voz))
  const [textos, setTextos] = useState(guardados)
  const [intento, setIntento] = useState(false)
  const [guardando, setGuardando] = useState(false)
  const [fallo, setFallo] = useState('')
  const [otro, setOtro] = useState(false)
  const terminado = useRef(false)
  const zona = useRef<HTMLOListElement>(null)

  const cambiado = textos.some((t, i) => t !== guardados[i])
  const salida = useBlocker(() => cambiado && !terminado.current)

  const largos = textos.map((t) => t.trim().length)
  const total = largos.reduce((a, b) => a + b, 0)
  const noCabe = (n: number) => !n || n > MAX_POR_ESCENA
  const errorDe = (i: number) =>
    largos[i]! > MAX_POR_ESCENA
      ? `La escena ${i + 1} tiene ${largos[i]! - MAX_POR_ESCENA} letras de más.`
      : intento && !largos[i]
        ? `Escribe lo que se dice en la escena ${i + 1}.`
        : undefined
  const errorTotal =
    total < MIN_TOTAL
      ? `El guion quedó muy corto para un video de 1 minuto. Faltan ${MIN_TOTAL - total} letras.`
      : total > MAX_TOTAL
        ? `El guion quedó muy largo para un video de 1 minuto. Sobran ${total - MAX_TOTAL} letras.`
        : ''

  async function guardar() {
    setIntento(true)
    setFallo('')
    const mala = largos.findIndex(noCabe)
    if (mala >= 0 || errorTotal) {
      zona.current?.querySelectorAll('textarea')[Math.max(mala, 0)]?.focus()
      return
    }
    setGuardando(true)
    const hechos = [...guardados]
    const faltan = textos.map((_, i) => i).filter((i) => textos[i] !== hechos[i])
    let suma = hechos.reduce((a, t) => a + t.length, 0)
    const cambio = (i: number) => largos[i]! - hechos[i]!.length
    const cabe = (i: number) => suma + cambio(i) >= MIN_TOTAL && suma + cambio(i) <= MAX_TOTAL
    try {
      while (faltan.length) {
        // El servidor valida el total con cada escena: primero una que lo deje dentro del rango.
        const i = faltan.find(cabe) ?? faltan[0]!
        await pedirApi(`/anuncios/${id}/escenas/${datos.escenas[i]!.orden}`, {
          metodo: 'PUT',
          cuerpo: { texto_voz: textos[i] }
        })
        suma += cambio(i)
        hechos[i] = textos[i]!
        faltan.splice(faltan.indexOf(i), 1)
      }
      terminado.current = true
      consultas.removeQueries({ queryKey: ['costo', id] })
      navegar(`/anuncios/${id}/costo`, { state: cambiado ? { aviso: 'Cambios guardados.' } : null })
    } catch (error) {
      setGuardados(hechos)
      setFallo(
        error instanceof ErrorApi && ['VALIDACION', 'CONFLICTO'].includes(error.codigo)
          ? error.message
          : 'No pudimos guardar tus cambios. Siguen aquí; vuelve a intentar.'
      )
      setGuardando(false)
    }
  }

  const resumen = `${textos.length} escenas · ${total} letras · cerca de ${Math.round(total / 14)} segundos`

  return (
    <Estudio
      titulo="Guion"
      paso="guion"
      atras={`/productos/${datos.producto_id}/estilo`}
      vista={<VistaPrevia imagen={datos.foto} alt={`Foto 1 de ${datos.nombre}`} pie={resumen} />}
      accion={
        <Boton
          variante="primario"
          disabled={escribiendo}
          cargando={guardando ? 'Guardando y calculando el costo…' : undefined}
          onClick={() => void guardar()}
        >
          Guardar y ver el costo
        </Boton>
      }
    >
      {avisos}
      {fallo && (
        <Aviso
          tono="error"
          titulo="No se guardó"
          accion={<Boton onClick={() => void guardar()}>Guardar de nuevo</Boton>}
        >
          {fallo}
        </Aviso>
      )}
      <fieldset disabled={guardando || escribiendo} className="min-w-0">
        <ol ref={zona}>
          {datos.escenas.map((escena, i) => (
            <li key={escena.id} className="border-b border-borde py-4">
              <div role="group" aria-label={`Escena ${i + 1} de ${textos.length}`} className="flex gap-4">
                <span
                  aria-hidden="true"
                  className="grid aspect-9/16 w-12 shrink-0 place-items-center self-start rounded-sm bg-superficie2 text-xs font-semibold tabular-nums"
                >
                  {i + 1}
                </span>
                <div className="flex min-w-0 flex-1 flex-col gap-2">
                  <h2 className="text-base">Escena {i + 1}</h2>
                  <Area
                    etiqueta="Lo que se dice"
                    value={textos[i]}
                    error={errorDe(i)}
                    onChange={(e) => setTextos(textos.map((t, j) => (j === i ? e.target.value : t)))}
                  />
                  <p
                    className={`text-right text-xs tabular-nums ${
                      largos[i]! > MAX_POR_ESCENA ? 'font-semibold text-error' : 'text-texto-suave'
                    }`}
                  >
                    {largos[i]} de {MAX_POR_ESCENA} letras
                  </p>
                  <details className="text-sm">
                    <summary className="flex min-h-11 cursor-pointer items-center text-acento-texto">
                      Lo que se ve
                    </summary>
                    <p className="text-texto-suave">{escena.prompt}</p>
                  </details>
                </div>
              </div>
            </li>
          ))}
        </ol>
      </fieldset>

      {errorTotal && (
        <p role="alert" className="font-semibold text-error">
          {errorTotal}
        </p>
      )}

      <details>
        <summary className="flex min-h-11 cursor-pointer items-center font-semibold">Cambiar de IA o rehacer</summary>
        <div className="flex flex-col items-start gap-3 pt-2">
          <div className="w-full">{elegirIA}</div>
          <Boton
            disabled={!maximo || guardando}
            cargando={escribiendo ? 'Escribiendo…' : undefined}
            onClick={() => setOtro(true)}
          >
            Escribir otro guion
          </Boton>
        </div>
      </details>

      <Dialogo
        abierto={otro}
        titulo="¿Escribir otro guion?"
        confirmar="Sí, escribir otro"
        volver="Conservar este"
        alConfirmar={() => {
          setOtro(false)
          alEscribirOtro()
        }}
        alCerrar={() => setOtro(false)}
      >
        Se reemplaza el guion actual, con tus cambios. Cuesta como máximo {formatearUSD(maximo)}.
      </Dialogo>
      <Dialogo
        abierto={salida.state === 'blocked'}
        titulo="Tienes cambios sin guardar."
        confirmar="Salir sin guardar"
        volver="Seguir editando"
        alConfirmar={() => salida.proceed?.()}
        alCerrar={() => salida.reset?.()}
      >
        Si sales, se pierden.
      </Dialogo>
    </Estudio>
  )
}
