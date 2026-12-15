# Spec · generacion

**Capacidad:** generacion · **Kit:** `masterplan:kit-ia-media` · **Actualizado:** 2026-12-14

## Propósito
Imágenes, clips, voz, música y efectos en paralelo sin repetir cobros.

## Fuera de alcance
Regenerar una escena suelta y anuncios de imagen.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| GEN-001 | CUANDO se aprueba el costo EL SISTEMA DEBE generar para cada escena imagen, clip y voz, más música y los efectos marcados, y guardarlos en Storage privado | debe | `tests/flujo/generacion.test.ts` |
| GEN-002 | EL SISTEMA DEBE registrar cada llamada paga con una `clave_paso` única ANTES de hacerla | debe | `tests/flujo/idempotencia.test.ts` |
| GEN-003 | CUANDO un paso terminado se repite (reintento o deploy) EL SISTEMA DEBE usar el resultado guardado sin crear otra tarea ni otro cobro | debe | `tests/flujo/idempotencia.test.ts` |
| GEN-004 | SI no se sabe si una llamada paga llegó al proveedor ENTONCES EL SISTEMA DEBE no reenviarla sola: marca el cobro `dudoso`, pausa el anuncio en `por_aprobar` y pide un nuevo «sí» con motivo `cobro_dudoso` | debe | `tests/flujo/idempotencia.test.ts` |
| GEN-005 | SI el mismo paso falla 2 veces ENTONCES EL SISTEMA DEBE pausar y proponer un modelo parecido con su precio, que necesita un nuevo «sí» | debería | `tests/flujo/fallas.test.ts` |
| GEN-006 | EL SISTEMA DEBE correr las escenas en paralelo con un máximo simultáneo por cuenta de 4 imágenes, 4 clips y 3 voces o efectos | debe | `tests/flujo/generacion.test.ts` |
| GEN-007 | DONDE el estilo tiene una persona hablando a cámara EL SISTEMA DEBE entregar el clip con los labios sincronizados con la voz | debe | prueba manual con gasto aprobado |
| GEN-008 | MIENTRAS `MODO_PRUEBA=1` EL SISTEMA DEBE responder con grabaciones y no llamar a APIMart, ElevenLabs ni a los modelos de texto | debe | `src/modules/generacion/datos/apimart.test.ts`, `elevenlabs.test.ts` |
| GEN-009 | EL SISTEMA DEBE copiar a Storage todo resultado antes de usarlo; ninguna pantalla apunta a una URL del proveedor | debe | `tests/flujo/generacion.test.ts` |
| GEN-010 | CUANDO genera una imagen o un clip EL SISTEMA DEBE enviar las fotos del producto como referencia | debe | `tests/flujo/generacion.test.ts` y prueba con gasto aprobado |
| GEN-011 | DONDE el estilo tiene un personaje EL SISTEMA DEBE crear una imagen del personaje una sola vez y usarla como referencia en todas sus escenas | debe | `tests/flujo/generacion.test.ts` |
| GEN-012 | CUANDO genera una escena EL SISTEMA DEBE hacer primero la voz y pedir un clip de los segundos del audio redondeados hacia arriba, entre 3 y 15 | debe | `tests/flujo/duracion.test.ts` |
| GEN-013 | SI un proveedor responde 429 ENTONCES EL SISTEMA DEBE esperar y reintentar sin contarlo como falla; SI una tarea supera su espera máxima (imagen 10 min, video 20, música 10) ENTONCES EL SISTEMA DEBE contarla como falla | debe | `tests/flujo/fallas.test.ts` |

## Preguntas abiertas
Ninguna. Las escenas habladas usan `skyreels-v4-std` con la voz de ElevenLabs; el español se comprueba con una prueba pagada que Alexander aprueba aparte.

## Historial
Sin cambios.
