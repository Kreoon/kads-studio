// EXPERIENCE.md › 1. Entrar. AUTH-001 (Google), AUTH-002 (enlace al correo) y AUTH-005.
import { useEffect, useState, type FormEvent } from 'react'
import { base } from '../../../shared/supabase'
import { Aviso, Boton, Campo, useTitulo } from '../../../shared/ui'

const CORREO = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
const volverA = () => `${location.origin}/entrar`

export type PropsEntrar = {
  /** La sesión existe pero la API respondió 403. */
  noInvitada?: boolean
  /** Llegó desde una ruta privada. */
  pideSesion?: boolean
  /** Lo que trajo la vuelta de Google o del enlace. */
  fallo?: 'enlace' | 'google'
  alCambiarDeCuenta: () => void
}

export function Entrar({ noInvitada, pideSesion, fallo, alCambiarDeCuenta }: PropsEntrar) {
  const titulo = useTitulo('Entrar')
  const [correo, setCorreo] = useState('')
  const [error, setError] = useState<{ correo?: string; general?: string }>({})
  const [enviando, setEnviando] = useState(false)
  const [enviadoA, setEnviadoA] = useState('')
  const [espera, setEspera] = useState(0)

  useEffect(() => {
    if (espera <= 0) return
    const reloj = setTimeout(() => setEspera(espera - 1), 1000)
    return () => clearTimeout(reloj)
  }, [espera])

  async function google() {
    const { error } = await base().auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: volverA() }
    })
    if (error) setError({ general: 'No pudimos entrar con Google. Intenta de nuevo o usa tu correo.' })
  }

  async function enviar(evento?: FormEvent) {
    evento?.preventDefault()
    const destino = correo.trim()
    if (!CORREO.test(destino)) {
      setError({ correo: 'Escribe un correo completo, como nombre@correo.com.' })
      return
    }
    setEnviando(true)
    setError({})
    const { error } = await base().auth.signInWithOtp({
      email: destino,
      options: { emailRedirectTo: volverA() }
    })
    setEnviando(false)
    if (error) {
      setError({ general: 'No pudimos enviar el enlace. Espera un minuto y vuelve a intentar.' })
      return
    }
    setEnviadoA(destino)
    setEspera(60)
  }

  const aviso =
    error.general ??
    (fallo === 'enlace'
      ? 'Ese enlace ya no sirve. Pide uno nuevo.'
      : fallo === 'google'
        ? 'No pudimos entrar con Google. Intenta de nuevo o usa tu correo.'
        : undefined)

  return (
    <main className="mx-auto flex w-full max-w-recibo flex-col gap-6 px-4 py-12">
      <p className="font-titulos text-lg font-bold">Kads Studio</p>
      <h1 ref={titulo} tabIndex={-1} className="focus:outline-none">
        Tu producto, convertido en video para vender.
      </h1>

      {noInvitada ? (
        <>
          <Aviso tono="error" titulo="Sin invitación">
            Esta cuenta no está invitada. Pide acceso a quien administra Kads Studio.
          </Aviso>
          <Boton variante="primario" onClick={alCambiarDeCuenta}>
            Entrar con otra cuenta
          </Boton>
        </>
      ) : enviadoA ? (
        <>
          <Aviso tono="exito" titulo="Revisa tu correo.">
            Enviamos un enlace a {enviadoA}. Ábrelo en este mismo equipo y navegador.
          </Aviso>
          {error.general && (
            <p role="alert" className="text-error">
              {error.general}
            </p>
          )}
          <Boton onClick={() => setEnviadoA('')}>Cambiar el correo</Boton>
          <Boton
            onClick={() => enviar()}
            disabled={espera > 0}
            motivo={`Podrás enviarlo de nuevo en ${espera} s`}
            cargando={enviando ? 'Enviando' : undefined}
          >
            Enviar de nuevo
          </Boton>
        </>
      ) : (
        <>
          <p className="text-texto-suave">Entra para empezar.</p>
          {pideSesion && !aviso && <p role="status">Entra para seguir.</p>}
          {aviso && (
            <Aviso tono="error" titulo="No pudimos entrar">
              {aviso}
            </Aviso>
          )}
          <Boton variante="primario" onClick={google}>
            Entrar con Google
          </Boton>
          <form noValidate onSubmit={enviar} className="flex flex-col gap-3">
            <Campo
              etiqueta="Tu correo"
              type="email"
              autoComplete="email"
              value={correo}
              error={error.correo}
              onChange={(e) => {
                setCorreo(e.target.value)
                setError({})
              }}
            />
            <Boton type="submit" cargando={enviando ? 'Enviando' : undefined}>
              {fallo === 'enlace' ? 'Enviarme otro enlace' : 'Enviarme el enlace'}
            </Boton>
          </form>
          {import.meta.env.DEV && import.meta.env.VITE_MODO_PRUEBA === '1' && <CuentaDePrueba />}
        </>
      )}

      <div className="flex flex-col gap-1 text-sm text-texto-suave">
        <p>Al entrar aceptas que guardemos tu correo y las fotos que subas para hacer tus videos.</p>
        <details>
          <summary className="flex min-h-11 cursor-pointer items-center text-acento-texto underline">
            Privacidad
          </summary>
          <p>
            Guardamos tu correo y las fotos que subas para hacer tus videos. Los videos se guardan 30 días.
          </p>
        </details>
      </div>
    </main>
  )
}

// Solo existe en desarrollo con modo prueba: la sesión la crea el servidor de Vite (vite.config.ts),
// así que aquí no hay claves ni contraseñas y el build no la incluye.
function CuentaDePrueba() {
  const [estado, setEstado] = useState<'listo' | 'entrando' | 'fallo'>('listo')
  async function entrar() {
    setEstado('entrando')
    try {
      const res = await fetch('/__dev/sesion', { method: 'POST', headers: { 'x-sesion-de-prueba': '1' } })
      if (!res.ok) throw new Error(String(res.status))
      const { error } = await base().auth.setSession(await res.json())
      if (error) throw error
    } catch {
      setEstado('fallo')
    }
  }
  return (
    <div className="flex flex-col gap-2 border-t border-dashed border-borde-control pt-4">
      <p className="text-sm text-texto-suave">Solo en desarrollo</p>
      <Boton onClick={entrar} cargando={estado === 'entrando' ? 'Entrando' : undefined}>
        Entrar con cuenta de prueba
      </Boton>
      {estado === 'fallo' && (
        <p role="alert" className="text-sm text-error">
          No se pudo abrir la cuenta de prueba. Revisa que la base de pruebas esté arriba.
        </p>
      )}
    </div>
  )
}
