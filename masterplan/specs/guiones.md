# Spec · guiones

**Capacidad:** guiones · **Kit:** `masterplan:kit-api` · **Actualizado:** 2026-12-14

## Propósito
La IA elegida escribe el guion por escenas y la persona lo corrige.

## Fuera de alcance
Modo BYOK, investigación de mercado y las 4 versiones con ganchos distintos.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| GUI-001 | CUANDO la persona elige un estilo EL SISTEMA DEBE aceptar solo `ugc`, `realista_narrador` o `esqueleto` y crear el anuncio en `borrador`; otro valor responde 400 | debe | `tests/api/anuncios.test.ts` |
| GUI-002 | EL SISTEMA DEBE mostrar el costo estimado del guion en el botón «Sí, escribir el guion (máx. USD …)»; al pulsarlo registra una aprobación con motivo `guion` antes de llamar al modelo | debe | `tests/api/guion.test.ts` |
| GUI-003 | CUANDO se pide el guion con Claude, GPT, Grok o Gemini EL SISTEMA DEBE guardar de 8 a 10 escenas, cada una con orden, prompt visual y texto de voz, y el modelo que respondió | debe | `src/ia/guion.test.ts` |
| GUI-004 | SI el modelo elegido falla ENTONCES EL SISTEMA DEBE usar el respaldo de la cadena y guardar cuál respondió | debe | `src/ia/guion.test.ts` |
| GUI-005 | SI la respuesta del modelo no cumple el esquema de escenas ENTONCES EL SISTEMA DEBE reintentar una vez y, si vuelve a fallar, dejar el anuncio en `error` con un mensaje claro | debe | `src/ia/guion.test.ts` |
| GUI-006 | MIENTRAS el anuncio está `por_aprobar` y no ha tenido un «sí» de generación EL SISTEMA DEBE permitir editar el texto de cada escena y recalcular el costo al guardar | debe | `tests/api/guion.test.ts` |
| GUI-007 | EL SISTEMA DEBE impedir que un archivo fuera de `src/ia/` importe un SDK de modelo | debe | `npm run lint` |
| GUI-008 | CUANDO el nombre u oferta del producto contiene instrucciones para el modelo EL SISTEMA DEBE tratarlas como datos y devolver el mismo esquema de escenas | debería | `evals/casos.jsonl` |
| GUI-009 | SI una escena pasa de 150 caracteres o el guion no suma entre 700 y 1.050 (unos 50 a 75 s hablados) ENTONCES EL SISTEMA DEBE no aceptarlo y decir cuánto sobra o falta | debe | `src/ia/guion.test.ts`, `tests/api/guion.test.ts` |
| GUI-010 | MIENTRAS un estilo no tiene su guía cargada EL SISTEMA DEBE mostrarlo como «Pronto» y rechazar (400) su creación | debe | `tests/api/anuncios.test.ts` |
| GUI-011 | SI el guion falla dos veces ENTONCES «Intentar de nuevo» DEBE devolver el anuncio de `error` a `borrador` | debe | `tests/api/guion.test.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
