// Entrada de Remotion: registra la composición «Anuncio». La duración sale de las escenas.
import { cancelRender, Composition, continueRender, delayRender, registerRoot } from 'remotion'
import { Anuncio, tramos, type PropsAnuncio } from './Anuncio'
import bricolage from './fuentes/BricolageGrotesque-Bold.ttf'
import instrument from './fuentes/InstrumentSans-Bold.ttf'

const FPS = 30

// Las fuentes de DESIGN.md viajan con la composición (licencia OFL, junto a cada archivo). No se
// pinta ningún cuadro hasta que estén cargadas.
const espera = delayRender('fuentes')
Promise.all(
  [
    ['Bricolage Grotesque', bricolage],
    ['Instrument Sans', instrument]
  ].map(async ([familia, url]) => {
    document.fonts.add(await new FontFace(familia, `url(${url})`, { weight: '700' }).load())
  })
).then(() => continueRender(espera), cancelRender)

const Raiz = () => (
  <Composition
    id="Anuncio"
    component={Anuncio}
    width={1080}
    height={1920}
    fps={FPS}
    durationInFrames={1}
    defaultProps={{ escenas: [], musica: '' } as PropsAnuncio}
    calculateMetadata={({ props }) => ({
      durationInFrames: tramos(props.escenas, FPS).reduce((total, t) => total + t.duracion, 0)
    })}
  />
)

registerRoot(Raiz)
