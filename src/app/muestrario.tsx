// Solo para desarrollo: se abre en /muestrario.html y no entra en el build.
import { StrictMode, useState, type ReactNode } from 'react'
import { createRoot } from 'react-dom/client'
import { formatearUSD } from '../shared/formato'
import {
  Area,
  Aviso,
  Barra,
  Boton,
  Campo,
  Dialogo,
  Etiqueta,
  Opciones,
  Recibo,
  Selector,
  Tira,
  Vacio,
  nombresDeEstado
} from '../shared/ui'
import '../styles/tokens.css'

const colores = [
  'fondo',
  'superficie',
  'superficie2',
  'texto',
  'texto-suave',
  'acento',
  'acento-hover',
  'acento-texto',
  'sobre-acento',
  'acento-fondo',
  'exito',
  'exito-fondo',
  'aviso',
  'aviso-fondo',
  'error',
  'error-fondo',
  'sobre-error',
  'borde',
  'borde-control',
  'foco'
]

const montos = [4_200_000, 4_200_001, 1_234_500_000, 10_000, 9_999, 0, -1, null]

function Seccion({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <section className="flex flex-col gap-4">
      <h2>{titulo}</h2>
      {children}
    </section>
  )
}

function Muestrario() {
  const [estilo, setEstilo] = useState('ugc')
  const [abierto, setAbierto] = useState(false)
  return (
    <main className="mx-auto flex max-w-formulario flex-col gap-8 px-4 py-6 md:px-8 md:py-12">
      <header className="flex flex-col items-start gap-2">
        <h1>Piezas de diseño</h1>
        <p className="text-texto-suave">
          Colores, componentes y dinero de Kads Studio. El modo claro u oscuro sigue al de tu equipo.
        </p>
        <a href="/" className="flex min-h-11 items-center text-acento-texto underline">
          Volver al inicio
        </a>
      </header>

      <Seccion titulo="Colores">
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {colores.map((c) => (
            <li key={c} className="flex flex-col gap-1 text-sm">
              <span
                className="h-12 rounded-md border border-borde-control"
                style={{ background: `var(--${c})` }}
              />
              {c}
            </li>
          ))}
        </ul>
      </Seccion>

      <Seccion titulo="Letra">
        <p className="font-titulos text-2xl font-bold">Título de pantalla</p>
        <p className="font-titulos text-lg font-semibold">Subtítulo</p>
        <p>Cuerpo del texto, pensado para leer en el celular.</p>
        <p className="text-sm text-texto-suave">Ayuda o fecha</p>
      </Seccion>

      <Seccion titulo="Dinero">
        <table className="w-full tabular-nums">
          <thead className="text-left text-sm text-texto-suave">
            <tr>
              <th className="py-1 font-medium">Monto guardado (millonésimas de dólar)</th>
              <th className="py-1 font-medium">En pantalla</th>
            </tr>
          </thead>
          <tbody>
            {montos.map((m) => (
              <tr key={String(m)} className="border-t border-borde">
                <td className="py-2">{m ?? 'sin dato'}</td>
                <td className="py-2">{formatearUSD(m)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Recibo
          renglones={[
            { concepto: 'Imágenes', micro: 640_000 },
            { concepto: 'Clips', micro: 3_100_001 },
            { concepto: 'Voz', micro: 452_300 },
            { concepto: 'Efectos', micro: 4_000 }
          ]}
          total={4_196_301}
        />
        <Recibo renglones={[{ concepto: 'Música', micro: null }]} total={4_200_000} desactualizado />
      </Seccion>

      <Seccion titulo="Botones">
        <div className="flex flex-wrap items-start gap-3">
          <Boton variante="primario">Crear anuncio</Boton>
          <Boton>Secundario</Boton>
          <Boton variante="texto">De texto</Boton>
          <Boton variante="peligro">Borrar</Boton>
          <Boton cargando="Guardando">Guardar cambios</Boton>
          <Boton disabled motivo="Falta el nombre del producto">
            Continuar
          </Boton>
        </div>
      </Seccion>

      <Seccion titulo="Campos">
        <Campo etiqueta="Nombre del producto" ayuda="Como lo conoce tu cliente" />
        <Campo etiqueta="Precio" inputMode="decimal" error="Escribe un número mayor que cero" />
        <Area etiqueta="Oferta" />
        <Selector etiqueta="País">
          <option>Colombia</option>
          <option>México</option>
        </Selector>
        <Campo etiqueta="Correo" disabled value="persona@ejemplo.com" />
        <Opciones
          leyenda="Estilo del anuncio"
          valor={estilo}
          alElegir={setEstilo}
          opciones={[
            { valor: 'ugc', titulo: 'UGC', detalle: 'Una persona cuenta su experiencia' },
            { valor: 'narrador', titulo: 'Realista con narrador' },
            { valor: 'esqueleto', titulo: 'Esqueleto', pronto: true }
          ]}
        />
      </Seccion>

      <Seccion titulo="Estados">
        <div className="flex flex-wrap gap-2">
          {nombresDeEstado.map((e) => (
            <Etiqueta key={e} estado={e} />
          ))}
        </div>
        <Barra porcentaje={45} etapa="Generando imágenes" />
        <Barra porcentaje={60} etapa="En pausa: falta tu sí" estado="pausa" />
        <Barra porcentaje={100} etapa="Video listo" estado="completa" />
      </Seccion>

      <Seccion titulo="Avisos">
        <Aviso tono="info" titulo="Tu anuncio está en fila">
          Empieza solo cuando haya lugar.
        </Aviso>
        <Aviso tono="exito" titulo="Video listo">
          Ya puedes descargarlo.
        </Aviso>
        <Aviso tono="aviso" titulo="El precio cambió" accion={<Boton>Ver el costo nuevo</Boton>}>
          Revisa el total antes de decir que sí.
        </Aviso>
        <Aviso
          tono="error"
          titulo="No se pudo crear la escena 3"
          accion={<Boton>Intentar de nuevo</Boton>}
        >
          No se cobró nada por este intento.
        </Aviso>
      </Seccion>

      <Seccion titulo="Tira de escenas">
        <Tira
          escenas={[
            { numero: 1, texto: '¿Todavía cargas el agua en botellas?', estado: 'lista' },
            { numero: 2, texto: 'Mira lo que encontré.', estado: 'generando' },
            { numero: 3, texto: 'Se llena en segundos.', estado: 'error' },
            { numero: 4, texto: 'Pídelo hoy y pagas al recibir.', estado: 'pendiente' }
          ]}
        />
      </Seccion>

      <Seccion titulo="Diálogo y vacío">
        <div>
          <Boton onClick={() => setAbierto(true)}>Abrir diálogo</Boton>
        </div>
        <Dialogo
          abierto={abierto}
          titulo="¿Borrar este anuncio?"
          confirmar="Borrar"
          peligro
          alConfirmar={() => setAbierto(false)}
          alCerrar={() => setAbierto(false)}
        >
          Queda 30 días en la papelera.
        </Dialogo>
        <Vacio
          titulo="Aún no tienes anuncios"
          frase="Empieza por el producto que quieres vender."
          accion={<Boton>Crear producto</Boton>}
        />
      </Seccion>
    </main>
  )
}

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <Muestrario />
  </StrictMode>
)
