// Modelos de texto de AI Gateway (masterplan/arquitectura.md). Cambiar de modelo o de respaldo es
// un ajuste de este archivo (regla 5 de CLAUDE.md).
export const MODELOS = {
  claude: { id: 'anthropic/claude-sonnet-5.5', respaldo: 'gpt' },
  gpt: { id: 'openai/gpt-6.2-sol', respaldo: 'claude' },
  grok: { id: 'spacexai/grok-4.7', respaldo: 'claude' },
  gemini: { id: 'google/gemini-4-hydrogen', respaldo: 'claude' }
} as const

export type ModeloGuion = keyof typeof MODELOS

export const MODELO_SUGERIDO: ModeloGuion = 'claude'

/** Techo de tokens de salida por llamada: acota lo que puede costar un guion. */
export const MAX_TOKENS_GUION = 8000
