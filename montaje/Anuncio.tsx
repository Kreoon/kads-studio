// El anuncio vertical: clips uno tras otro, voz y efecto por escena, música baja y subtítulos quemados.
// Colores y tipografía de masterplan/DESIGN.md (tema oscuro): el texto nunca va directo sobre el
// video, siempre en una etiqueta de fondo sólido.
import { AbsoluteFill, Html5Audio, OffthreadVideo, Sequence, staticFile, useCurrentFrame, useVideoConfig } from 'remotion'
import { paginas, type Alineacion } from './subtitulos'

export type Escena = {
  clip: string
  voz: string
  efecto?: string | null
  duracion_s: number
  alineacion: Alineacion
}
export type PropsAnuncio = { escenas: Escena[]; musica: string; rotulo?: string }

const VOLUMEN_MUSICA = 0.12
const VOLUMEN_EFECTO = 0.5

const color = { fondo: '#16161A', texto: '#F3EEE3', acento: '#C9A66B', acentoTexto: '#E2C690' }
const titulos = "'Bricolage Grotesque', 'Segoe UI', system-ui, sans-serif"
const texto = "'Instrument Sans', 'Segoe UI', system-ui, sans-serif"

// Se redondea el tiempo acumulado, no cada escena, para que el error no crezca escena a escena.
export const tramos = (escenas: Escena[], fps: number) => {
  let segundos = 0
  return escenas.map((escena) => {
    const desde = Math.round(segundos * fps)
    segundos += escena.duracion_s
    return { escena, desde, duracion: Math.round(segundos * fps) - desde }
  })
}

const Subtitulos = ({ alineacion }: { alineacion: Alineacion }) => {
  const { fps } = useVideoConfig()
  const ahora = useCurrentFrame() / fps
  const pagina = paginas(alineacion).find((p) => ahora >= p.inicio_s && ahora < p.fin_s)
  if (!pagina) return null
  // Margen inferior amplio: Meta y TikTok tapan la parte baja con sus botones y textos.
  return (
    <AbsoluteFill style={{ justifyContent: 'flex-end', alignItems: 'center', padding: '0 90px 500px' }}>
      <div
        style={{
          background: color.fondo,
          color: color.texto,
          fontFamily: texto,
          fontWeight: 700,
          fontSize: 68,
          lineHeight: 1.3,
          textAlign: 'center',
          padding: '18px 36px',
          borderRadius: 16
        }}
      >
        {pagina.palabras.map((palabra, i) => {
          const siguiente = pagina.palabras[i + 1]?.inicio_s ?? pagina.fin_s
          const actual = ahora >= palabra.inicio_s && ahora < siguiente
          return (
            <span key={palabra.inicio_s} style={{ color: actual ? color.acentoTexto : color.texto }}>
              {i > 0 ? ' ' : ''}
              {palabra.texto}
            </span>
          )
        })}
      </div>
    </AbsoluteFill>
  )
}

export const Anuncio = ({ escenas, musica, rotulo }: PropsAnuncio) => {
  const { fps } = useVideoConfig()
  return (
    <AbsoluteFill style={{ background: color.fondo }}>
      {tramos(escenas, fps).map(({ escena, desde, duracion }, i) => (
        <Sequence key={i} from={desde} durationInFrames={duracion}>
          {/* El clip llega en 720p y se escala; su audio se silencia porque la voz va aparte. */}
          <OffthreadVideo
            src={staticFile(escena.clip)}
            muted
            style={{ width: '100%', height: '100%', objectFit: 'cover' }}
          />
          <Html5Audio src={staticFile(escena.voz)} />
          {escena.efecto ? <Html5Audio src={staticFile(escena.efecto)} volume={VOLUMEN_EFECTO} /> : null}
          <Subtitulos alineacion={escena.alineacion} />
        </Sequence>
      ))}
      <Html5Audio src={staticFile(musica)} volume={VOLUMEN_MUSICA} loop />
      {rotulo ? (
        <AbsoluteFill style={{ alignItems: 'center', paddingTop: 200 }}>
          <div
            style={{
              background: color.acento,
              color: color.fondo,
              fontFamily: titulos,
              fontWeight: 700,
              fontSize: 52,
              padding: '10px 32px',
              borderRadius: 8
            }}
          >
            {rotulo}
          </div>
        </AbsoluteFill>
      ) : null}
    </AbsoluteFill>
  )
}
