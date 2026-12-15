# API · Kads Studio

## Convenciones
Express bajo `/api` en el mismo origen que la SPA. JSON en español (`snake_case`). Costos en micro-USD enteros; fechas ISO 8601 UTC. Sin versionado: el único cliente es la propia app. El navegador **lee** directo de Supabase con RLS (listas, detalle, avance); estas rutas son solo para escribir, cobrar o firmar enlaces.

## Autenticación
`Authorization: Bearer <JWT de Supabase>`. El servidor lo verifica con `getClaims` y comprueba que el correo verificado esté en `CORREOS_PERMITIDOS`. El `usuario_id` sale siempre del token. La tarea programada usa `Authorization: Bearer $CRON_SECRET`.

## Formato de error
```json
{ "error": { "codigo": "VALIDACION", "mensaje": "Falta el nombre del producto.", "campos": {}, "requestId": "…" } }
```
| Código | HTTP | Cuándo |
|---|---|---|
| `NO_AUTENTICADO` | 401 | sin JWT válido |
| `SIN_PERMISO` | 403 | cuenta no invitada |
| `NO_ENCONTRADO` | 404 | no existe o es de otra cuenta |
| `VALIDACION` | 400 | entrada inválida |
| `CONFLICTO` | 409 | estado que no admite la acción, costo que cambió, ya decidida |
| `TOPE` | 402 | tope diario o mensual |
| `LIMITE` | 429 | demasiadas peticiones |
| `INTERNO` | 500 | no controlado (con `requestId`) |

Todas las rutas salvo `/api/salud` pueden responder 401, 403 y 500. Las que reciben `:id` responden 404 a recursos ajenos.

## Endpoints

| Ruta | Qué hace y entrada | Salida | Errores propios | Idempotencia · límite/min | Req. |
|---|---|---|---|---|---|
| `GET /api/salud` | vivo, sin datos | `{ok}` | — | sí · 60 por IP | — |
| `GET /api/yo` | confirma invitación | `{correo}` | — | sí · 60 | AUTH-004 |
| `POST /api/productos/fotos` | `{producto_id, tipo, bytes}` → URL firmada de subida | `{ruta, token}` | 400 | no · 30 | PROD-003 |
| `POST /api/productos` | `{id, nombre, precio, moneda, pais, oferta, fotos[1..8]}`; lee los primeros bytes de cada foto | producto 201 | 400 | por `id` del cliente · 20 | PROD-001, 002 |
| `PUT /api/productos/:id` | mismos campos | producto | 400, 409 borrado | sí · 20 | PROD-001 |
| `DELETE /api/productos/:id` | borrado suave | 204 | 409 con anuncios en marcha | sí · 20 | PROD-007 |
| `POST /api/anuncios` | `{id, producto_id, estilo}` | anuncio 201 | 400 estilo | por `id` · 20 | GUI-001 |
| `GET /api/anuncios/:id/guion/cotizacion?modelo=` | máximo del guion | `{maximo_microusd}` | 400 | sí · 60 | GUI-002 |
| `POST /api/anuncios/:id/guion` | `{modelo, maximo_mostrado_microusd}`: `aprobar_guion`, llama al modelo, guarda escenas, cotiza y arranca el run | anuncio + escenas + aprobación | 402, 409 | por `clave_paso` · 5 | GUI-002..005, APR-001 |
| `PUT /api/anuncios/:id/escenas/:orden` | `{texto_voz}` (solo `por_aprobar` antes del primer «sí») | escena + aprobación recalculada | 400, 409 | sí · 60 | GUI-006 |
| `POST /api/aprobaciones/:id` | `{decision: "aprobada"\|"rechazada", costo_mostrado_microusd}` → `decidir_aprobacion` y `resumeHook` | aprobación | 402, 409 | sí (una decisión) · 10 | APR-003..005, 008 |
| `POST /api/anuncios/:id/continuar` | desde `error`: monta sin cobrar, o cotiza lo que falta; desde un guion fallido vuelve a `borrador` | anuncio | 409 | sí · 5 | MON-003, ANU-008, GUI-011 |
| `POST /api/anuncios/:id/papelera` · `/restaurar` | mandar o recuperar | anuncio | 409 en marcha | sí · 20 | ANU-004 |
| `GET /api/versiones/:id/descarga` | enlace firmado de 5 minutos | `{url}` | 404 si ya venció | sí · 30 | ANU-002 |
| `GET /api/archivos?anuncio=:id` | enlaces firmados de miniaturas y escenas | `{urls}` | 404 anuncio ajeno | sí · 60 | ANU-003 |
| `GET /api/cron/limpieza` | borra a los 30 días, fotos huérfanas, vence aprobaciones y desatasca la fila | `{borrados}` | 401 sin `CRON_SECRET` | sí · diario | ANU-005 |

- **Tiempo máximo:** 300 s por función; el guion es la única llamada lenta (un reintento y el respaldo del modelo).
- **Límite de uso:** contador en memoria por usuario e instancia; el freno real del gasto son `reservar_gasto` y los topes.

## Trabajo en segundo plano (workflow `anuncio`)
| Paso | Terceros | Idempotencia | Si falla |
|---|---|---|---|
| esperar decisión | — | token de hook `anuncio:<id>` | vence a los 8 días |
| `reservar` → `enviar` → `consultar` por pieza | APIMart, ElevenLabs | `gasto.clave_paso` | 429 espera; 2 fallas → modelo alterno con nuevo «sí»; duda → `dudoso` y nuevo «sí» (`cobro_dudoso`) |
| copiar a Storage | — | ruta fija por escena | se reintenta |
| montar (Sandbox) y publicar | Vercel Sandbox | ruta `videos/.../1.mp4` y `publicar_version` | `error` + «Volver a montar» |

Cada llamada externa lleva tiempo límite (`AbortSignal`) y los pasos pagos no se reintentan por sí solos: decide el libro de gasto.

Esperas máximas: imagen 10 min, video 20, música 10; llamadas HTTP sueltas 60 s. Alternos (se confirman al probar el proveedor): video `gemini-omni-1.1-flash`, imagen `gpt-image-2.5-sunburst`, voz `eleven_flash_v2_5`, música ElevenLabs. Listas: máximo 50 por consulta, «Ver más» para seguir. Las fechas se guardan en UTC y se muestran en hora del equipo.

## Webhooks entrantes
Ninguno en el MVP: APIMart se consulta con `sleep` + paso. `[Pospuesto]` usar sus webhooks firmados si la consulta resulta lenta.

## Webhooks salientes
Ninguno.

## CORS
Mismo origen: no se habilita CORS.

## Observabilidad
Por petición: `requestId`, `usuario_id`, ruta, estado, duración. Por llamada paga: la fila de `gasto`. Nunca cuerpos, JWT, claves ni URL firmadas. Errores a los registros de Vercel; Sentry queda pospuesto.
