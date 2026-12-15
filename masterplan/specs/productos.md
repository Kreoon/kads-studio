# Spec · productos

**Capacidad:** productos · **Kit:** `masterplan:kit-datos` · **Actualizado:** 2026-12-14

## Propósito
Guardar la ficha del producto y sus fotos.

## Fuera de alcance
Catálogos, variantes y varios precios por producto.

## Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| PROD-001 | CUANDO la persona guarda nombre, precio, oferta, país y de 1 a 8 fotos EL SISTEMA DEBE crear el producto y mostrarlo en su lista al recargar | debe | `src/modules/productos/productos.test.ts` |
| PROD-002 | SI falta el nombre o no hay ninguna foto ENTONCES EL SISTEMA DEBE no guardar y decir qué falta | debe | `src/modules/productos/productos.test.ts` |
| PROD-003 | SI un archivo no es JPG, PNG o WebP (por contenido, no por extensión) o pesa más de 10 MB ENTONCES EL SISTEMA DEBE rechazarlo con un mensaje claro | debe | `tests/api/productos.test.ts` |
| PROD-004 | CUANDO se pide una foto sin enlace firmado EL SISTEMA DEBE responder 400 o 403 | debe | `tests/api/productos.test.ts` |
| PROD-005 | CUANDO la cuenta B lee, edita o borra un producto o foto de la cuenta A EL SISTEMA DEBE no devolver datos ni cambiar nada | debe | `supabase/tests/aislamiento.test.sql` |
| PROD-006 | EL SISTEMA DEBE recomendar en la pantalla subir entre 4 y 5 fotos con ángulos distintos | debería | `tests/e2e/producto.spec.ts` |
| PROD-007 | CUANDO la persona borra un producto sin anuncios en marcha y confirma EL SISTEMA DEBE ocultarlo; con anuncios en marcha DEBE responder 409 y decirlo | debería | `tests/api/productos.test.ts` |

## Preguntas abiertas
Ninguna.

## Historial
Sin cambios.
