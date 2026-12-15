// EXPERIENCE.md › 6. Costo y sí. Lee con RLS; la respuesta va por la API (masterplan/api.md).
import { useQuery } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { Navigate, useNavigate, useParams } from 'react-router'
import { ErrorApi } from '../../../shared/errores'
import { formatearUSD } from '../../../shared/formato'
import { base, pedirApi } from '../../../shared/supabase'
import { Aviso, Boton, Dialogo, EnlaceBoton, Estudio, Recibo, Renglones, VistaPrevia } from '../../../shared/ui'

const NUEVO_SI: Record<string, string> = {
  modelo_alterno:
    'Necesitamos tu sí otra vez. El sistema que hace una parte de tu video falló dos veces. Podemos seguir con uno parecido y el precio cambia. Todo está en pausa.',
  cobro_dudoso:
    'No sabemos si una pieza ya se cobró. Si la pedimos otra vez, puede que la pagues dos veces. Todo está en pausa.',
  reanudar: 'Faltan algunas piezas. Solo pagas lo que falta.',
  sobrecosto:
    'Necesitamos tu sí otra vez. Terminar este video cuesta más de lo que aprobaste. Paramos antes de cobrar más.'
}

const fecha = new Intl.DateTimeFormat('es-CO', { day: 'numeric', month: 'long' })

async function leer(id: string) {
  const anuncio = await base()
    .from('anuncio')
    .select('estado, producto_id, costo_aprobado_microusd, costo_real_microusd')
    .eq('id', id)
    .is('borrado_en', null)
    .maybeSingle()
  if (anuncio.error && anuncio.error.code !== '22P02') throw anuncio.error
  if (!anuncio.data) return null
  const [producto, aprobacion, escenas] = await Promise.all([
    base().from('producto').select('fotos').eq('id', anuncio.data.producto_id).maybeSingle(),
    base()
      .from('aprobacion')
      // hook_token no se puede leer desde el navegador: las columnas van una por una.
      .select('id, motivo, decision, costo_estimado_microusd, desglose, expira_en')
      .eq('anuncio_id', id)
      .neq('motivo', 'guion')
      .order('creado_en', { ascending: false })
      .limit(1)
      .maybeSingle(),
    base().from('escena').select('texto_voz').eq('anuncio_id', id).order('orden')
  ])
  if (aprobacion.error) throw aprobacion.error
  if (escenas.error) throw escenas.error
  // Sin foto la pantalla sigue: el recibo es lo que importa.
  const ruta = producto.data?.fotos[0]
  const enlace = ruta ? await base().storage.from('fotos').createSignedUrl(ruta, 3600) : undefined
  return { ...anuncio.data, foto: enlace?.data?.signedUrl, aprobacion: aprobacion.data, escenas: escenas.data }
}

type Datos = NonNullable<Awaited<ReturnType<typeof leer>>>

/** La pendiente que se puede responder; sin ella, todavía se está calculando. */
const porResponder = (datos: Datos) =>
  datos.estado === 'por_aprobar' && datos.aprobacion?.decision === 'pendiente' ? datos.aprobacion : undefined

export default function Costo() {
  const { id = '' } = useParams()
  const navegar = useNavigate()
  const costo = useQuery({
    queryKey: ['costo', id],
    queryFn: () => leer(id),
    gcTime: 0,
    retry: 1,
    // El cálculo lo termina el servidor: se vuelve a preguntar hasta que aparezca.
    refetchInterval: ({ state: { data } }) =>
      data && data.escenas.length && !porResponder(data) ? 2000 : false
  })
  const [enviando, setEnviando] = useState(false)
  const [fallo, setFallo] = useState<{ titulo: string; texto: string; tope?: boolean }>()
  const [confirmar, setConfirmar] = useState(false)
  // Dos toques seguidos llegan antes de que el botón se vea deshabilitado.
  const enviado = useRef(false)

  const datos = costo.data
  const pendiente = datos ? porResponder(datos) : undefined
  const total = pendiente?.costo_estimado_microusd

  async function responder(decision: 'aprobada' | 'rechazada') {
    if (!pendiente || enviado.current) return
    enviado.current = true
    setEnviando(true)
    setFallo(undefined)
    try {
      await pedirApi(`/aprobaciones/${pendiente.id}`, {
        metodo: 'POST',
        cuerpo: { decision, costo_mostrado_microusd: total }
      })
      if (decision === 'aprobada') {
        navegar(`/anuncios/${id}/avance`, { state: { aviso: 'Aprobado. Empezamos a hacer tu video.' } })
      } else {
        navegar(`/anuncios/${id}`, { state: { aviso: 'Listo. No se va a generar nada.' } })
      }
    } catch (error) {
      const codigo = error instanceof ErrorApi ? error.codigo : undefined
      const mensaje = (error as Error).message
      const nuevo = Number(error instanceof ErrorApi ? error.campos.costo_estimado_microusd : NaN)
      setFallo(
        nuevo
          ? { titulo: 'El costo cambió', texto: `El costo cambió a ${formatearUSD(nuevo)}. Revísalo y responde de nuevo.` }
          : codigo === 'TOPE'
            ? { titulo: 'Llegaste al máximo de gasto', texto: `${mensaje} No se empezó nada.`, tope: true }
            : codigo === 'CONFLICTO' || codigo === 'LIMITE'
              ? { titulo: 'No se guardó tu respuesta', texto: mensaje }
              : {
                  titulo: 'No se guardó tu respuesta',
                  texto: 'No pudimos guardar tu respuesta. No se empezó nada. Vuelve a intentar.'
                }
      )
      await costo.refetch()
      enviado.current = false
      setEnviando(false)
    }
  }

  if (datos && !enviando) {
    if (['en_fila', 'generando', 'montando'].includes(datos.estado) || datos.aprobacion?.decision === 'aprobada') {
      if (!['listo', 'rechazado', 'vencido', 'error'].includes(datos.estado))
        return <Navigate to={`/anuncios/${id}/avance`} replace />
    }
    if (['listo', 'rechazado', 'vencido', 'error'].includes(datos.estado))
      return <Navigate to={`/anuncios/${id}`} replace />
  }

  const guion = `/anuncios/${id}/guion`
  const nuevoSi = pendiente && pendiente.motivo !== 'generacion_inicial'
  const gastado = datos?.costo_real_microusd ?? 0
  const desglose = (pendiente?.desglose ?? {}) as Record<string, number | undefined>
  const cuantas = datos?.escenas.length ?? 0

  return (
    <Estudio
      titulo="Costo y sí"
      paso="costo"
      atras={guion}
      vista={
        cuantas > 0 && (
          <VistaPrevia
            imagen={datos!.foto}
            alt="Foto 1 de tu producto"
            pie={`${cuantas} escenas. Empieza así: «${datos!.escenas[0]!.texto_voz}»`}
          />
        )
      }
      accion={
        pendiente && (
          <div className="flex w-full flex-col gap-3 *:min-h-12 sm:flex-row">
            <Boton
              variante="primario"
              disabled={enviando}
              cargando={enviando && !confirmar ? 'Guardando tu respuesta…' : undefined}
              onClick={() => void responder('aprobada')}
            >
              {nuevoSi
                ? `Sí, seguir. Nuevo total: ${formatearUSD(total)}`
                : `Sí, hacer el video por ${formatearUSD(total)}`}
            </Boton>
            <Boton disabled={enviando} onClick={() => setConfirmar(true)}>
              {nuevoSi ? 'No seguir' : 'No, no hacerlo'}
            </Boton>
          </div>
        )
      }
    >
      {fallo && (
        <Aviso
          tono="error"
          titulo={fallo.titulo}
          accion={fallo.tope && <EnlaceBoton a="/anuncios">Ver mis anuncios</EnlaceBoton>}
        >
          {fallo.texto}
        </Aviso>
      )}
      {costo.isPending ? (
        <Renglones texto="Calculando el costo…" alReintentar={() => void costo.refetch()} />
      ) : costo.isError && !datos ? (
        <Aviso
          tono="error"
          titulo="No pudimos calcular el costo."
          accion={<Boton onClick={() => void costo.refetch()}>Volver a intentar</Boton>}
        >
          No se cobró nada. Vuelve a intentar.
        </Aviso>
      ) : !datos ? (
        <Aviso
          tono="info"
          titulo="No encontramos este anuncio."
          accion={<EnlaceBoton a="/anuncios">Ir a mis anuncios</EnlaceBoton>}
        >
          Puede que se haya borrado.
        </Aviso>
      ) : !cuantas ? (
        <Aviso tono="info" titulo="Falta el guion." accion={<EnlaceBoton a={guion}>Ir al guion</EnlaceBoton>}>
          Primero necesitas un guion para saber cuánto cuesta.
        </Aviso>
      ) : !pendiente ? (
        <Renglones texto="Calculando el costo…" alReintentar={() => void costo.refetch()} />
      ) : (
        <>
          {nuevoSi && (
            <div role="alert" className="rounded-lg bg-aviso-fondo p-4 font-semibold">
              {NUEVO_SI[pendiente.motivo] ?? 'Necesitamos tu sí otra vez. Todo está en pausa.'}
            </div>
          )}
          <h2>Lo que cuesta este video</h2>
          <Recibo
            total={total}
            renglones={
              nuevoSi
                ? [
                    { concepto: 'Habías aprobado', micro: datos.costo_aprobado_microusd },
                    { concepto: 'Ya se gastó', micro: gastado },
                    { concepto: 'Falta por gastar', micro: Math.max(total! - gastado, 0) }
                  ]
                : [
                    { concepto: `Imágenes (${cuantas})`, micro: desglose.imagen },
                    { concepto: `Clips de video (${cuantas})`, micro: desglose.video },
                    { concepto: 'Voz', micro: desglose.voz },
                    { concepto: 'Efectos de sonido', micro: desglose.efecto },
                    { concepto: 'Música de fondo', micro: desglose.musica },
                    { concepto: 'Escritura del guion (ya usada)', micro: desglose.guion }
                  ]
            }
          />
          <div className="text-sm text-texto-suave">
            <p>Es un estimado. Si fuera a costar más de 10 % por encima, paramos y te preguntamos.</p>
            <p>
              No se genera nada hasta que digas sí. Tienes hasta el {fecha.format(new Date(pendiente.expira_en))}{' '}
              para responder.
            </p>
          </div>
          {!nuevoSi && (
            <div>
              <EnlaceBoton a={guion} variante="texto">
                Cambiar el guion
              </EnlaceBoton>
            </div>
          )}
        </>
      )}

      <Dialogo
        abierto={confirmar}
        titulo={nuevoSi ? '¿Parar aquí?' : '¿No hacer este video?'}
        confirmar={nuevoSi ? 'Sí, parar' : 'Sí, rechazar'}
        volver={nuevoSi ? 'Volver' : 'Volver al costo'}
        peligro
        alConfirmar={() => {
          setConfirmar(false)
          void responder('rechazada')
        }}
        alCerrar={() => setConfirmar(false)}
      >
        {nuevoSi
          ? `Ya se gastaron ${formatearUSD(gastado)} y no habrá video.`
          : 'El anuncio quedará como rechazado.'}
      </Dialogo>
    </Estudio>
  )
}
