// Sobre de error de masterplan/api.md, común a la API y al navegador.
const estados = {
  NO_AUTENTICADO: 401,
  SIN_PERMISO: 403,
  NO_ENCONTRADO: 404,
  VALIDACION: 400,
  CONFLICTO: 409,
  TOPE: 402,
  LIMITE: 429,
  INTERNO: 500
} as const

export type CodigoError = keyof typeof estados

export type SobreError = {
  error: {
    codigo: CodigoError
    mensaje: string
    campos: Record<string, string>
    requestId: string
  }
}

export class ErrorApi extends Error {
  readonly codigo: CodigoError
  readonly campos: Record<string, string>

  constructor(codigo: CodigoError, mensaje: string, campos: Record<string, string> = {}) {
    super(mensaje)
    this.name = 'ErrorApi'
    this.codigo = codigo
    this.campos = campos
  }
}

export function respuestaDeError(
  error: unknown,
  requestId: string = crypto.randomUUID()
): { estado: number; cuerpo: SobreError } {
  // Lo no controlado (y todo INTERNO) sale con un texto fijo: nada del error original.
  const { codigo, mensaje, campos } =
    error instanceof ErrorApi && error.codigo !== 'INTERNO'
      ? { codigo: error.codigo, mensaje: error.message, campos: error.campos }
      : {
          codigo: 'INTERNO' as const,
          mensaje: 'Algo falló de nuestro lado. Inténtalo de nuevo.',
          campos: {}
        }
  return { estado: estados[codigo], cuerpo: { error: { codigo, mensaje, campos, requestId } } }
}
