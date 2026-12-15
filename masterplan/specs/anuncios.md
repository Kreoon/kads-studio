# Spec · anuncios

**Capacidad:** anuncios · **Kit:** `masterplan:kit-frontend` · **Actualizado:** 2026-12-14

## Propósito
Mis anuncios: avance en vivo, descarga y papelera.

## Fuera de alcance
Publicar en Meta o TikTok desde la app.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| ANU-001 | MIENTRAS el anuncio se genera o monta EL SISTEMA DEBE mostrar el avance en vivo sin recargar, y al reconectar mostrar el estado guardado | debe | `tests/e2e/avance.spec.ts` |
| ANU-002 | CUANDO el anuncio está `listo` EL SISTEMA DEBE permitir descargar el MP4 con un enlace firmado de corta duración | debe | `tests/e2e/flujo.spec.ts` |
| ANU-003 | SI la cuenta B pide un anuncio, versión o archivo de la cuenta A ENTONCES EL SISTEMA DEBE responder 404 | debe | `tests/api/aislamiento.test.ts` |
| ANU-004 | CUANDO la persona manda un anuncio a la papelera EL SISTEMA DEBE ocultarlo y permitir recuperarlo 30 días | debería | `tests/api/aislamiento.test.ts` |
| ANU-005 | CUANDO un archivo de clip o MP4 cumple 30 días, o un anuncio lleva 30 días en la papelera, EL SISTEMA DEBE borrarlo en una tarea diaria | debería | `tests/api/limpieza.test.ts` |
| ANU-006 | SI la cuenta ya tiene 10 anuncios en marcha ENTONCES EL SISTEMA DEBE dejar el siguiente `en_fila`, decirlo en pantalla y arrancarlo cuando se libere un lugar | debería | `tests/flujo/fila.test.ts` |
| ANU-007 | EL SISTEMA DEBE mostrar textos sin jerga técnica; cada error dice qué pasó y qué hacer. Palabras prohibidas en pantalla: task, workflow, render, RLS, token, API, sandbox, webhook | debe | `tests/e2e/flujo.spec.ts` |
| ANU-008 | CUANDO un anuncio está en `error` y la persona toca «Continuar» EL SISTEMA DEBE reutilizar las piezas guardadas, cotizar solo lo que falta y pedir un «sí»; si no falta nada, montar sin cobrar | debe | `tests/flujo/reanudar.test.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
