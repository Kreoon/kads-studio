# Spec · montaje

**Capacidad:** montaje · **Kit:** `masterplan:kit-media` · **Actualizado:** 2026-12-14

## Propósito
Unir escenas, voz, música, efectos y subtítulos en un MP4 vertical.

## Fuera de alcance
Editor de video y 4 versiones por anuncio.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| MON-001 | CUANDO todas las piezas están listas EL SISTEMA DEBE producir un MP4 H.264 + AAC 1080×1920 cuya duración es la suma de las escenas (±1 s) | debe | `tests/montaje/montaje.test.ts` (ffprobe) |
| MON-002 | EL SISTEMA DEBE quemar subtítulos sincronizados con la voz e incluir música de fondo y efectos | debe | `tests/montaje/montaje.test.ts` y revisión visual |
| MON-003 | SI el montaje falla ENTONCES EL SISTEMA DEBE reintentarlo sin volver a generar piezas ni cobrar, y tras el último intento dejar el anuncio en `error` con un botón «Continuar» | debe | `tests/flujo/montaje-fallo.test.ts` |
| MON-004 | EL SISTEMA DEBE montar sin entregar ninguna clave de proveedor ni la clave secreta de Supabase a la máquina de montaje (solo enlaces firmados) | debe | `tests/montaje/entorno.test.ts` |
| MON-005 | CUANDO el MP4 está listo EL SISTEMA DEBE subirlo a `videos`, crear la versión 1 y marcar el anuncio `listo` | debe | `tests/flujo/completo.test.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
