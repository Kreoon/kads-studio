// EXPERIENCE.md › 3. Producto nuevo o editar. Lee con RLS; escribe por la API (masterplan/api.md).
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useBlocker, useNavigate } from 'react-router'
import { ErrorApi } from '../../../shared/errores'
import { base, pedirApi } from '../../../shared/supabase'
import {
  Area,
  Aviso,
  Boton,
  Campo,
  Dialogo,
  EnlaceBoton,
  Estudio,
  Renglones,
  Selector,
  VistaPrevia
} from '../../../shared/ui'

// El país define la moneda del precio.
const PAISES = [
  ['AR', 'ARS'], ['BO', 'BOB'], ['CL', 'CLP'], ['CO', 'COP'], ['CR', 'CRC'], ['DO', 'DOP'],
  ['EC', 'USD'], ['SV', 'USD'], ['ES', 'EUR'], ['US', 'USD'], ['GT', 'GTQ'], ['HN', 'HNL'],
  ['MX', 'MXN'], ['NI', 'NIO'], ['PA', 'USD'], ['PY', 'PYG'], ['PE', 'PEN'], ['PR', 'USD'],
  ['UY', 'UYU'], ['VE', 'VES']
] as const
const nombrePais = new Intl.DisplayNames(['es'], { type: 'region' })
const monedaDe = (pais: string) => PAISES.find(([codigo]) => codigo === pais)?.[1] ?? ''

const TIPOS = ['image/jpeg', 'image/png', 'image/webp']
const MAX_BYTES = 10 * 1024 * 1024
const MAX_FOTOS = 8

/** «59.900», «59900,50» o «1,299.00» como número; NaN si no se entiende. */
function aNumero(texto: string) {
  let limpio = texto.replace(/\s/g, '')
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(limpio)) limpio = limpio.replace(/\./g, '').replace(',', '.')
  else if (/^\d{1,3}(,\d{3})+(\.\d{1,2})?$/.test(limpio)) limpio = limpio.replace(/,/g, '')
  else limpio = limpio.replace(',', '.')
  return /^\d+(\.\d{1,2})?$/.test(limpio) ? Number(limpio) : NaN
}

type Foto = { clave: string; url?: string; ruta?: string; archivo?: File; error?: string }
type Datos = { nombre: string; pais: string; precio: string; oferta: string }
type Campos = keyof Datos | 'fotos'
type Errores = Partial<Record<Campos, string>>

const ORDEN: Campos[] = ['fotos', 'nombre', 'pais', 'precio', 'oferta']

function revisar(datos: Datos, fotos: Foto[]): Errores {
  const errores: Errores = {}
  if (!fotos.length) errores.fotos = 'Agrega al menos 1 foto del producto.'
  if (!datos.nombre.trim()) errores.nombre = 'Escribe el nombre del producto.'
  if (!datos.pais) errores.pais = 'Elige el país donde lo vendes.'
  if (!(aNumero(datos.precio) > 0)) errores.precio = 'Escribe el precio, solo números y mayor que cero.'
  if (!datos.oferta.trim()) errores.oferta = 'Escribe tu oferta. Si no hay, pon «Sin oferta».'
  return errores
}

type Inicial = { datos: Datos; fotos: Foto[] }
const VACIO: Inicial = { datos: { nombre: '', pais: '', precio: '', oferta: '' }, fotos: [] }

async function leer(id: string): Promise<Inicial | null> {
  const { data, error } = await base()
    .from('producto')
    .select('nombre, precio, moneda, pais, oferta, fotos')
    .eq('id', id)
    .is('borrado_en', null)
    .maybeSingle()
  // 22P02: el identificador de la dirección ni siquiera tiene forma de identificador.
  if (error && error.code !== '22P02') throw error
  if (!data) return null
  const enlaces = await base().storage.from('fotos').createSignedUrls(data.fotos, 3600)
  return {
    datos: { nombre: data.nombre, pais: data.pais, precio: String(data.precio), oferta: data.oferta },
    fotos: data.fotos.map((ruta, i) => ({ clave: ruta, ruta, url: enlaces.data?.[i]?.signedUrl ?? undefined }))
  }
}

export function ProductoForm({ id }: { id?: string }) {
  const producto = useQuery({
    queryKey: ['producto', id],
    queryFn: () => leer(id!),
    enabled: Boolean(id),
    // El formulario se llena una vez: nada de rellenarlo por detrás mientras se escribe.
    gcTime: 0,
    refetchOnWindowFocus: false,
    refetchOnReconnect: false,
    retry: 1
  })
  if (!id) return <Formulario inicial={VACIO} />
  if (producto.data) return <Formulario id={id} inicial={producto.data} />
  return (
    <Estudio titulo="Editar producto" paso="producto" atras="/productos">
      {producto.isPending ? (
        <Renglones texto="Cargando el producto…" alReintentar={() => void producto.refetch()} />
      ) : producto.isError ? (
        <Aviso
          tono="error"
          titulo="No pudimos cargar el producto."
          accion={<Boton onClick={() => void producto.refetch()}>Volver a intentar</Boton>}
        >
          Revisa tu internet y vuelve a intentar.
        </Aviso>
      ) : (
        <Aviso
          tono="info"
          titulo="No encontramos este producto."
          accion={<EnlaceBoton a="/productos">Ir a mis productos</EnlaceBoton>}
        >
          Puede que se haya borrado.
        </Aviso>
      )}
    </Estudio>
  )
}

function Formulario({ id, inicial }: { id?: string; inicial: Inicial }) {
  const navegar = useNavigate()
  const consultas = useQueryClient()
  const [productoId] = useState(() => id ?? crypto.randomUUID())
  const [datos, setDatos] = useState(inicial.datos)
  const [fotos, setFotos] = useState(inicial.fotos)
  const [errores, setErrores] = useState<Errores>({})
  const [avisoFotos, setAvisoFotos] = useState<string[]>([])
  const [quitada, setQuitada] = useState<{ foto: Foto; en: number }>()
  const [faltan, setFaltan] = useState(0)
  const [trabajo, setTrabajo] = useState('')
  const [fallo, setFallo] = useState('')
  const [borrar, setBorrar] = useState(false)
  const formulario = useRef<HTMLFormElement>(null)
  const terminado = useRef(false)

  const cambiado =
    JSON.stringify(datos) !== JSON.stringify(inicial.datos) ||
    fotos.map((f) => f.clave).join() !== inicial.fotos.map((f) => f.clave).join()
  const salida = useBlocker(() => cambiado && !terminado.current)

  useEffect(() => {
    if (!cambiado) return
    const avisar = (e: BeforeUnloadEvent) => e.preventDefault()
    window.addEventListener('beforeunload', avisar)
    return () => window.removeEventListener('beforeunload', avisar)
  }, [cambiado])

  function cambiar(campo: keyof Datos, valor: string) {
    setDatos((d) => ({ ...d, [campo]: valor }))
    // El error desaparece al corregir.
    if (errores[campo] && !revisar({ ...datos, [campo]: valor }, fotos)[campo]) {
      setErrores((e) => ({ ...e, [campo]: undefined }))
    }
  }
  const alSalirDe = (campo: keyof Datos) => () => {
    // Un campo vacío que solo se recorrió todavía no se regaña.
    if (datos[campo]) setErrores((e) => ({ ...e, [campo]: revisar(datos, fotos)[campo] }))
  }

  function elegir(archivos: FileList | null) {
    const avisos: string[] = []
    const nuevas: Foto[] = []
    for (const archivo of Array.from(archivos ?? [])) {
      if (!TIPOS.includes(archivo.type)) {
        avisos.push(
          `${archivo.name} no es JPG, PNG ni WebP. Cambia el formato y vuelve a subirla.`
        )
      } else if (archivo.size > MAX_BYTES) {
        avisos.push(`${archivo.name} pesa más de 10 MB. Usa una más liviana.`)
      } else if (fotos.length + nuevas.length >= MAX_FOTOS) {
        avisos.push('Ya tienes 8 fotos. Quita una para agregar otra.')
        break
      } else {
        nuevas.push({ clave: crypto.randomUUID(), archivo, url: URL.createObjectURL(archivo) })
      }
    }
    setAvisoFotos(avisos)
    if (!nuevas.length) return
    setFotos((f) => [...f, ...nuevas])
    setErrores((e) => ({ ...e, fotos: undefined }))
  }

  function quitar(en: number) {
    setQuitada({ foto: fotos[en]!, en })
    setFotos(fotos.filter((_, i) => i !== en))
    setAvisoFotos([])
  }

  function deshacer() {
    if (!quitada) return
    setFotos(fotos.toSpliced(quitada.en, 0, quitada.foto))
    setQuitada(undefined)
  }

  /** Sube las fotos nuevas. La que ya subió no se vuelve a subir al reintentar. */
  async function subir() {
    const lista = [...fotos]
    const pendientes = lista.filter((f) => !f.ruta).length
    let n = 0
    for (const [i, foto] of lista.entries()) {
      if (foto.ruta) continue
      const archivo = foto.archivo!
      setTrabajo(`Subiendo foto ${++n} de ${pendientes}…`)
      try {
        const firma = await pedirApi<{ ruta: string; token: string }>('/productos/fotos', {
          metodo: 'POST',
          cuerpo: { producto_id: productoId, tipo: archivo.type, bytes: archivo.size }
        })
        const { error } = await base()
          .storage.from('fotos')
          .uploadToSignedUrl(firma.ruta, firma.token, archivo, { contentType: archivo.type })
        if (error) throw error
        lista[i] = { ...foto, ruta: firma.ruta, error: undefined }
        setFotos([...lista])
      } catch {
        lista[i] = { ...foto, error: `No se pudo subir ${archivo.name}. Toca «Reintentar».` }
        setFotos([...lista])
        return null
      }
    }
    return lista.map((f) => f.ruta!)
  }

  function enfocar(campo: Campos) {
    formulario.current?.querySelector<HTMLElement>(`[name="${campo}"]`)?.focus()
  }

  async function guardar(evento?: FormEvent) {
    evento?.preventDefault()
    if (trabajo) return
    const nuevos = revisar(datos, fotos)
    const conError = ORDEN.filter((campo) => nuevos[campo])
    setErrores(nuevos)
    setFaltan(conError.length)
    setFallo('')
    if (conError.length) return enfocar(conError[0]!)

    setTrabajo('Guardando…')
    try {
      const rutas = await subir()
      if (!rutas) return setFallo('No pudimos guardar. Lo que escribiste sigue aquí. Vuelve a intentar.')
      setTrabajo('Guardando…')
      const cuerpo = {
        nombre: datos.nombre.trim(),
        precio: aNumero(datos.precio),
        moneda: monedaDe(datos.pais),
        pais: datos.pais,
        oferta: datos.oferta.trim(),
        fotos: rutas
      }
      await pedirApi(id ? `/productos/${id}` : '/productos', {
        metodo: id ? 'PUT' : 'POST',
        cuerpo: id ? cuerpo : { id: productoId, ...cuerpo }
      })
      terminado.current = true
      await consultas.invalidateQueries({ queryKey: ['productos'] })
      navegar(id ? '/productos' : `/productos/${productoId}/estilo`, {
        state: { aviso: 'Producto guardado.' }
      })
    } catch (error) {
      const campos = error instanceof ErrorApi && error.codigo === 'VALIDACION' ? error.campos : {}
      // La API borra la foto que no sirve: hay que volver a subirla o quitarla.
      setFotos((lista) =>
        lista.map((f, i) => (campos[`fotos.${i}`] ? { ...f, ruta: undefined, error: campos[`fotos.${i}`] } : f))
      )
      setErrores(Object.fromEntries(ORDEN.filter((c) => campos[c]).map((c) => [c, campos[c]])))
      setFallo(
        Object.keys(campos).length
          ? (error as Error).message
          : 'No pudimos guardar. Lo que escribiste sigue aquí. Vuelve a intentar.'
      )
    } finally {
      setTrabajo('')
    }
  }

  async function confirmarBorrado() {
    setBorrar(false)
    setFallo('')
    setTrabajo('Borrando…')
    try {
      await pedirApi(`/productos/${id}`, { metodo: 'DELETE' })
      terminado.current = true
      await consultas.invalidateQueries({ queryKey: ['productos'] })
      navegar('/productos')
    } catch (error) {
      setFallo(
        error instanceof ErrorApi && error.codigo === 'CONFLICTO'
          ? 'No se puede borrar mientras se hace un video suyo.'
          : 'No pudimos borrarlo. Vuelve a intentar.'
      )
    } finally {
      setTrabajo('')
    }
  }

  const llena = fotos.length >= MAX_FOTOS
  const moneda = monedaDe(datos.pais)

  return (
    <Estudio
      titulo={id ? 'Editar producto' : 'Producto nuevo'}
      paso="producto"
      atras="/productos"
      vista={
        <VistaPrevia
          imagen={fotos[0]?.url}
          alt={`Foto 1 de ${datos.nombre || 'tu producto'}`}
          pie={
            <>
              <strong className="block text-texto">{datos.nombre || 'Tu producto'}</strong>
              {aNumero(datos.precio) > 0 && (
                <span className="block">
                  {datos.precio} {moneda}
                </span>
              )}
              <span className="block">{datos.oferta}</span>
            </>
          }
        />
      }
      accion={
        <>
          <Boton
            variante="primario"
            type="submit"
            form="ficha"
            cargando={trabajo ? trabajo : undefined}
          >
            {id ? 'Guardar cambios' : 'Guardar y elegir estilo'}
          </Boton>
          {id && <EnlaceBoton a={`/productos/${id}/estilo`}>Crear anuncio</EnlaceBoton>}
        </>
      }
    >
      {faltan > 0 && ORDEN.some((c) => errores[c]) && (
        <p role="alert" className="font-semibold text-error">
          {faltan === 1 ? 'Falta 1 dato' : `Faltan ${faltan} datos`} para continuar.
        </p>
      )}
      {fallo && (
        <Aviso tono="error" titulo="No se guardó" accion={<Boton onClick={() => void guardar()}>Reintentar</Boton>}>
          {fallo}
        </Aviso>
      )}

      <form ref={formulario} id="ficha" noValidate onSubmit={guardar} className="flex flex-col gap-4">
        <fieldset disabled={Boolean(trabajo)} className="flex min-w-0 flex-col gap-4">
          <div
            className="flex flex-col items-start gap-3 rounded-lg border border-dashed border-borde-control p-4"
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault()
              if (!trabajo) elegir(e.dataTransfer.files)
            }}
          >
            <p>
              Agrega al menos 1 foto. Te salen mejores videos con 4 o 5 desde ángulos distintos.
            </p>
            <p className="text-sm text-texto-suave">JPG, PNG o WebP, hasta 10 MB cada una. Máximo 8.</p>
            {fotos.length > 0 && (
              <ul className="grid w-full grid-cols-3 gap-3 sm:grid-cols-4">
                {fotos.map((f, i) => (
                  <li key={f.clave} className="flex flex-col gap-1">
                    <span
                      className={`aspect-square overflow-hidden rounded-sm bg-superficie2 ${f.error ? 'border-2 border-error' : ''}`}
                    >
                      {f.url && (
                        <img
                          src={f.url}
                          alt={`Miniatura ${i + 1} de ${datos.nombre || 'tu producto'}`}
                          width={96}
                          height={96}
                          className="size-full object-cover"
                        />
                      )}
                    </span>
                    {f.error && <p className="text-sm break-words text-error">{f.error}</p>}
                    {f.error && <Boton onClick={() => void guardar()}>Reintentar</Boton>}
                    <Boton variante="texto" aria-label={`Quitar foto ${i + 1}`} onClick={() => quitar(i)}>
                      Quitar
                    </Boton>
                  </li>
                ))}
              </ul>
            )}
            <label
              className={`relative inline-flex min-h-11 items-center rounded-md border border-borde-control px-4 font-semibold has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-foco ${
                llena ? 'bg-superficie2 text-texto-suave' : 'cursor-pointer hover:bg-superficie2'
              }`}
            >
              Elegir fotos
              <input
                type="file"
                name="fotos"
                accept={TIPOS.join(',')}
                multiple
                disabled={llena}
                aria-describedby="fotos-nota"
                className="sr-only"
                onChange={(e) => {
                  elegir(e.target.files)
                  e.target.value = ''
                }}
              />
            </label>
            <div id="fotos-nota" className="flex flex-col gap-1 text-sm text-error">
              {errores.fotos && <p>{errores.fotos}</p>}
              {avisoFotos.map((a) => (
                <p key={a} role="alert">
                  {a}
                </p>
              ))}
            </div>
            {llena && <p className="text-sm text-texto-suave">Ya tienes 8 fotos. Quita una para agregar otra.</p>}
            {quitada && (
              <p role="status" className="flex items-center gap-2 text-sm">
                Foto quitada.
                <Boton variante="texto" onClick={deshacer}>
                  Deshacer
                </Boton>
              </p>
            )}
          </div>

          <Campo
            etiqueta="Nombre del producto"
            name="nombre"
            maxLength={120}
            value={datos.nombre}
            error={errores.nombre}
            onChange={(e) => cambiar('nombre', e.target.value)}
            onBlur={alSalirDe('nombre')}
          />
          <Selector
            etiqueta="País donde lo vendes"
            name="pais"
            value={datos.pais}
            error={errores.pais}
            onChange={(e) => cambiar('pais', e.target.value)}
            onBlur={alSalirDe('pais')}
          >
            <option value="">Elige un país</option>
            {PAISES.map(([codigo]) => (
              <option key={codigo} value={codigo}>
                {nombrePais.of(codigo)}
              </option>
            ))}
          </Selector>
          <Campo
            etiqueta="Precio en ese país"
            name="precio"
            inputMode="decimal"
            ayuda={moneda ? `En ${moneda}` : 'La moneda sale del país'}
            value={datos.precio}
            error={errores.precio}
            onChange={(e) => cambiar('precio', e.target.value)}
            onBlur={alSalirDe('precio')}
          />
          <Area
            etiqueta="Tu oferta"
            name="oferta"
            maxLength={500}
            ayuda="Ejemplo: «Tratamiento completo x3 con envío gratis»"
            value={datos.oferta}
            error={errores.oferta}
            onChange={(e) => cambiar('oferta', e.target.value)}
            onBlur={alSalirDe('oferta')}
          />
        </fieldset>
      </form>

      {id && (
        <div className="border-t border-borde pt-4">
          <Boton variante="texto" onClick={() => setBorrar(true)} disabled={Boolean(trabajo)}>
            Borrar producto
          </Boton>
        </div>
      )}

      <Dialogo
        abierto={borrar}
        titulo="¿Borrar este producto?"
        confirmar="Sí, borrar"
        volver="Conservar"
        peligro
        alConfirmar={() => void confirmarBorrado()}
        alCerrar={() => setBorrar(false)}
      >
        Deja de aparecer en tu lista.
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
