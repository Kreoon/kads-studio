# Spec · aprobaciones

**Capacidad:** aprobaciones · **Kit:** `masterplan:kit-pagos` · **Actualizado:** 2026-12-14

## Propósito
Calcular el costo en USD, registrar el sí y no dejar gastar más de lo aprobado.

## Fuera de alcance
Cobro de dinero, pasarelas y créditos.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| APR-001 | CUANDO el guion está listo EL SISTEMA DEBE mostrar el costo total en USD desglosado (imágenes, clips, voz, música, efectos, IA de texto usada) y dejar la aprobación `pendiente` | debe | `src/modules/aprobaciones/aprobaciones.test.ts` |
| APR-002 | SI no hay una aprobación `aprobada` para el anuncio ENTONCES EL SISTEMA DEBE no hacer ninguna llamada paga a APIMart ni ElevenLabs | debe | `tests/flujo/decision.test.ts` |
| APR-003 | CUANDO la persona dice «sí» EL SISTEMA DEBE registrar la decisión una sola vez, aunque el botón se pulse dos veces | debe | `tests/api/aprobaciones.test.ts` |
| APR-004 | SI el costo mostrado ya no coincide con el vigente ENTONCES EL SISTEMA DEBE rechazar el «sí» y mostrar el nuevo costo | debe | `tests/api/aprobaciones.test.ts` |
| APR-005 | CUANDO la persona dice «no» EL SISTEMA DEBE dejar el anuncio `rechazado` sin generar nada | debe | `tests/flujo/decision.test.ts` |
| APR-006 | SI pasan 8 días sin respuesta ENTONCES EL SISTEMA DEBE marcar la aprobación `vencida` y el anuncio `vencido` | debe | `tests/flujo/decision.test.ts` |
| APR-007 | SI lo gastado más lo reservado más el siguiente cobro supera lo aprobado en más del 10 % ENTONCES EL SISTEMA DEBE no hacer ese cobro y pedir un nuevo «sí», también con escenas en paralelo | debe | `tests/flujo/tope.test.ts` |
| APR-008 | SI el gasto aprobado del día o del mes supera `TOPE_DIARIO_USD` o `TOPE_MENSUAL_USD` ENTONCES EL SISTEMA DEBE rechazar el «sí» y decir por qué | debe | `tests/api/aprobaciones.test.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
