// Entrada de Remotion: registra la composición «Anuncio». La duración sale de las escenas.
import { Composition, registerRoot } from 'remotion'
import { Anuncio, tramos, type PropsAnuncio } from './Anuncio'

const FPS = 30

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
