# Datos · Kads Studio

<!-- masterplan/datos.md · Fase 3 · lo escribe masterplan:arquitecto-datos. -->

Base: Supabase Postgres, Auth y Storage. Parte de `docs/spec-mvp.md` §7; donde difiere, manda este documento (ver «Cambios frente a la especificación»). Acceso, RLS y políticas de Storage: `seguridad.md`.

## Modelo de tenencia

Por usuario (`usuario_id`), sin organizaciones ni roles (D-003, spec §10): cada cuenta es dueña de sus filas y de su carpeta en Storage.

- El navegador solo lee sus filas bajo RLS (`usuario_id = (select auth.uid())`) y sube fotos a su carpeta.
- Toda escritura de tablas la hace la API con la clave secreta. Como esa clave salta RLS, cada consulta de la API filtra por el `usuario_id` del JWT ya verificado, nunca por uno recibido del cliente.
- Las tablas hijas llevan llave foránea compuesta `(padre_id, usuario_id)`: la base impide colgar una fila de un anuncio o producto ajeno aunque la API tenga un error.
- La invitación (`CORREOS_PERMITIDOS`) la valida la API; no hay tabla de cuentas ni de roles.
- Base de desarrollo: proyecto de Supabase aparte (≈US$10/mes), decidido por Alexander; lo crea él en la preparación. La CI usa Supabase local.

## Diagrama

```mermaid
erDiagram
  auth_users ||--o{ producto : posee
  producto ||--o{ anuncio : tiene
  anuncio ||--o{ escena : tiene
  anuncio ||--o{ version : entrega
  anuncio ||--o{ aprobacion : pide
  anuncio ||--o{ gasto : registra
  aprobacion ||--o{ gasto : autoriza
  escena ||--o{ gasto : origina
  escena ||--o{ tarea_apimart : origina
  anuncio ||--o{ tarea_apimart : tiene
  gasto ||--o| tarea_apimart : sigue
```

## Entidades

Comunes a las 7 tablas (no se repiten abajo):

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | llave primaria |
| `usuario_id` | `uuid` | no | | dueño; FK `auth.users(id) on delete cascade` |
| `creado_en` | `timestamptz` | no | `now()` | |
| `actualizado_en` | `timestamptz` | no | `now()` | lo mantiene un trigger |

`producto`, `anuncio`, `escena` y `aprobacion` tienen además `unique (id, usuario_id)` para las llaves compuestas.

### `producto`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `nombre` | `text` | no | | 1 a 120 caracteres |
| `precio` | `numeric(12,2)` | no | | mayor que 0 |
| `moneda` | `char(3)` | no | | ISO 4217, la del país |
| `pais` | `char(2)` | no | | ISO 3166-1 alfa-2 |
| `oferta` | `text` | no | | 1 a 500 caracteres |
| `fotos` | `text[]` | no | | rutas en `fotos`; `cardinality` de 1 a 8 mientras no esté purgado; todas empiezan por `{usuario_id}/{id}/` (restricción `check`) |
| `borrado_en` | `timestamptz` | sí | | borrado suave |

- **Dueño de la fila:** usuario.
- **Borrado:** suave, y solo si ningún anuncio suyo está `en_fila`, `generando` o `montando`. No se puede crear un anuncio ni aprobar un costo sobre un producto borrado (trigger y función). A los 30 días se borran las fotos; la fila se elimina si no tiene anuncios y, si los tiene, queda con `fotos` vacío.

### `anuncio`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `producto_id` | `uuid` | no | | FK `(producto_id, usuario_id)`, sin cascada |
| `estilo` | `text` | no | | `ugc`, `realista_narrador`, `esqueleto` |
| `modelo_guion` | `text` | sí | | `claude`, `gpt`, `grok`, `gemini` |
| `modelo_guion_usado` | `text` | sí | | id del modelo que respondió |
| `estado` | `text` | no | `'borrador'` | `check`, ver abajo |
| `costo_estimado_microusd` | `bigint` | no | `0` | último total mostrado |
| `costo_aprobado_microusd` | `bigint` | no | `0` | total de la última aprobación `aprobada` |
| `costo_real_microusd` | `bigint` | no | `0` | suma cobrada según `gasto` |
| `workflow_run_id` | `text` | sí | | |
| `progreso` | `int` | no | `0` | 0 a 100 |
| `en_fila_desde` | `timestamptz` | sí | | orden de la fila |
| `ruta_musica` | `text` | sí | | bucket `audios` |
| `proveedor_musica` | `text` | sí | | `elevenlabs`, `apimart` |
| `error_mensaje` | `text` | sí | | texto para la persona, sin jerga |
| `borrado_en` | `timestamptz` | sí | | papelera |
| `purgado_en` | `timestamptz` | sí | | archivos y contenido ya borrados |

- **Dueño de la fila:** usuario.
- **Borrado:** papelera (no permitida en `en_fila`, `generando` ni `montando`), recuperable 30 días. Después se borran sus archivos, `escena`, `version` y `tarea_apimart`; la fila, sus `aprobacion` y su `gasto` se conservan como registro de dinero (`purgado_en`).

| Desde | Hacia | Cuándo |
|---|---|---|
| `borrador` | `guion` | se guarda el guion |
| `borrador` | `error` | el guion falla dos veces |
| `guion` | `por_aprobar` | se calcula el costo |
| `por_aprobar` | `guion` | se pide otro guion |
| `por_aprobar` | `generando` o `en_fila` | «sí» (según haya lugar) |
| `por_aprobar` | `rechazado` | «no», también al nuevo «sí» |
| `por_aprobar` | `vencido` | 8 días sin respuesta |
| `en_fila` | `generando` | se libera un lugar |
| `generando` | `montando` | todas las piezas listas |
| `generando` | `por_aprobar` | sobrecosto, modelo alterno o cobro dudoso (libera su lugar) |
| `generando`, `montando` | `error` | falla definitiva |
| `montando` | `listo` | versión guardada |
| `error` | `montando` | «Continuar» con todas las piezas guardadas (sin cobrar) |
| `error` | `por_aprobar` | «Continuar» con piezas faltantes (motivo `reanudar`, run nuevo) |
| `error` | `borrador` | el guion falló y se intenta de nuevo |

Con `rechazado` después de gastar, no se entregan partes ni se cobra más; lo gastado sigue visible.

### `escena`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `anuncio_id` | `uuid` | no | | FK `(anuncio_id, usuario_id)`, cascada |
| `orden` | `int` | no | | 1 a 10; `unique (anuncio_id, orden)` |
| `prompt` | `text` | no | | prompt visual |
| `texto_voz` | `text` | no | | |
| `efecto_sonido` | `text` | sí | | |
| `duracion_s` | `numeric(6,2)` | sí | | la del audio |
| `alineacion` | `jsonb` | sí | | tiempos por carácter de la voz, para los subtítulos sin volver a cobrar |
| `ruta_imagen`, `ruta_clip` | `text` | sí | | bucket `clips` |
| `ruta_audio`, `ruta_efecto` | `text` | sí | | bucket `audios` |
| `estado` | `text` | no | `'pendiente'` | `pendiente`, `generando`, `lista`, `error` |

- **Dueño de la fila:** usuario.
- **Borrado:** cascada con el anuncio; se reemplazan todas al pedir otro guion (nunca después del primer «sí» de generación).

### `version`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `anuncio_id` | `uuid` | no | | FK compuesta, cascada |
| `numero` | `int` | no | | desde 1; `unique (anuncio_id, numero)` |
| `gancho` | `text` | no | | |
| `ruta_mp4` | `text` | sí | | bucket `videos`; nulo al vencer los 30 días |
| `duracion_s` | `numeric(6,2)` | no | | |
| `ancho`, `alto` | `int` | no | `1080`, `1920` | |
| `archivo_borrado_en` | `timestamptz` | sí | | «Este video ya no está disponible» |

- **Dueño de la fila:** usuario.
- **Borrado:** cascada con el anuncio. A los 30 días se borra el archivo, no la fila.

### `aprobacion`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `anuncio_id` | `uuid` | no | | FK compuesta, sin cascada |
| `motivo` | `text` | no | | `guion`, `generacion_inicial`, `modelo_alterno`, `sobrecosto`, `cobro_dudoso`, `reanudar`, `regenerar_escena` |
| `costo_estimado_microusd` | `bigint` | no | | total del anuncio que se mostró (incluye lo ya gastado); mayor que 0 |
| `incremento_microusd` | `bigint` | no | | lo que este «sí» autoriza de más; es lo que suma a los topes |
| `desglose` | `jsonb` | no | | micro-USD por concepto; con modelo alterno, el anterior y el propuesto |
| `decision` | `text` | no | `'pendiente'` | `pendiente`, `aprobada`, `rechazada`, `vencida`, `reemplazada` |
| `expira_en` | `timestamptz` | no | `now() + interval '8 days'` | |
| `decidida_en` | `timestamptz` | sí | | |
| `hook_token` | `text` | sí | | secreto del servidor; nulo en `guion`; el navegador no lo puede leer |

- **Dueño de la fila:** usuario.
- **Borrado:** nunca desde la app.
- **Reglas:** una sola `pendiente` por anuncio (índice único parcial). Una decidida no cambia (trigger). El incremento es: en `guion`, el máximo de esa llamada; en los demás, total nuevo menos el aprobado anterior, mínimo 0.

### `gasto`

Libro de gasto: una fila por llamada paga, creada **antes** de llamar. También es el registro de las llamadas a ElevenLabs y a la IA de texto.

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `anuncio_id` | `uuid` | no | | FK compuesta, sin cascada |
| `escena_id` | `uuid` | sí | | FK `on delete set null` |
| `aprobacion_id` | `uuid` | no | | el «sí» que lo autoriza; FK `(aprobacion_id, usuario_id)` |
| `proveedor` | `text` | no | | `apimart`, `elevenlabs`, `texto` |
| `concepto` | `text` | no | | `guion`, `imagen`, `video`, `voz`, `efecto`, `musica` |
| `modelo` | `text` | no | | |
| `clave_paso` | `text` | no | | **única**: `anuncio:escena_o_anuncio:concepto:modelo:intento` |
| `estado` | `text` | no | `'reservado'` | `reservado`, `enviado`, `confirmado`, `fallido`, `dudoso` |
| `monto_reservado_microusd` | `bigint` | no | | mayor que 0; el máximo esperado de la llamada |
| `monto_real_microusd` | `bigint` | sí | | |
| `id_externo` | `text` | sí | | `task_id` o `request-id` |
| `resultado` | `jsonb` | sí | | lo necesario para repetir el paso sin llamar (guion, rutas); sin binarios ni URL del proveedor |
| `error_codigo` | `text` | sí | | sin claves ni cuerpos crudos |
| `enviado_en`, `cerrado_en` | `timestamptz` | sí | | |
| `resolucion` | `text` | sí | | en `dudoso`: `reenviar` o `abandonar`, según el «sí» o «no» de `cobro_dudoso` |
| `resuelto_en` | `timestamptz` | sí | | |

- **Dueño de la fila:** usuario.
- **Borrado:** nunca desde la app.
- **Estados:** `reservado → enviado → confirmado | fallido | dudoso`; `dudoso → confirmado | fallido`.
  - Se pasa a `enviado` con un `update ... where estado = 'reservado'` justo antes de llamar: solo un ejecutor envía.
  - Si un reintento encuentra `enviado` sin respuesta ni `id_externo`, pasa a `dudoso` y no se reenvía solo. Si la persona decide reenviar, es una fila nueva con otro `intento`; la dudosa sigue contando.
  - `fallido` significa que consta que no se cobró (o se anota en `monto_real` lo cobrado). Ante la duda es `dudoso`.
- **Cuánto cuenta una fila:** `reservado`, `enviado`, `dudoso`: el reservado. `confirmado`: el real, o el reservado si el proveedor no lo informa. `fallido`: el real, o 0.

### `tarea_apimart`

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `task_id` | `text` | no | | único, el de APIMart |
| `anuncio_id` | `uuid` | no | | FK compuesta, cascada |
| `escena_id` | `uuid` | sí | | nulo en música; FK `on delete set null` |
| `tipo` | `text` | no | | `imagen`, `video`, `musica` |
| `modelo` | `text` | no | | |
| `clave_paso` | `text` | no | | único; FK `gasto(clave_paso)` |
| `estado` | `text` | no | `'creada'` | `creada`, `en_proceso`, `terminada`, `fallida` |
| `url_resultado` | `text` | sí | | temporal; el navegador no la puede leer |
| `expira_en` | `timestamptz` | sí | | `expires_at` de APIMart |
| `ruta_storage` | `text` | sí | | copia propia |

- **Dueño de la fila:** usuario.
- **Borrado:** cascada con el anuncio. El costo vive solo en `gasto`.

## Dinero y fechas

- Costos de generación: USD en enteros `bigint` de micro-USD (1 USD = 1.000.000). La unidad y la moneda van en el nombre (`_microusd`), sin columna de moneda. Precios por token o carácter se redondean hacia arriba.
- En pantalla: dos decimales redondeando hacia arriba.
- Precio de venta del producto: `numeric(12,2)` + `moneda`. No se suma ni se compara con costos.
- Fechas en `timestamptz`, en UTC. Los topes diario y mensual cortan en la zona `America/Bogota`.

## Índices

Además de las llaves primarias y únicas:

| Índice | Tabla | Columnas | Consulta que sirve |
|---|---|---|---|
| `producto_usuario_idx` | `producto` | `(usuario_id, creado_en desc, id) where borrado_en is null` | lista de productos; RLS |
| `anuncio_usuario_idx` | `anuncio` | `(usuario_id, creado_en desc, id)` | Mis anuncios y papelera; RLS |
| `anuncio_producto_idx` | `anuncio` | `(producto_id)` | ¿se puede borrar el producto?; FK |
| `anuncio_en_marcha_idx` | `anuncio` | `(usuario_id, estado, en_fila_desde) where estado in ('en_fila','generando','montando')` | contar 10 y tomar el siguiente |
| `anuncio_papelera_idx` | `anuncio` | `(borrado_en) where borrado_en is not null and purgado_en is null` | limpieza diaria |
| `escena_usuario_idx` | `escena` | `(usuario_id)` | RLS; las escenas por anuncio usan el único `(anuncio_id, orden)` |
| `version_usuario_idx` | `version` | `(usuario_id)` | RLS; por anuncio usa `(anuncio_id, numero)` |
| `version_antiguas_idx` | `version` | `(creado_en) where archivo_borrado_en is null` | borrar MP4 de 30 días |
| `aprobacion_pendiente_uq` | `aprobacion` | único `(anuncio_id) where decision = 'pendiente'` | una sola pendiente |
| `aprobacion_anuncio_idx` | `aprobacion` | `(anuncio_id, creado_en desc)` | última aprobación |
| `aprobacion_usuario_idx` | `aprobacion` | `(usuario_id)` | RLS |
| `aprobacion_topes_idx` | `aprobacion` | `(decidida_en) where decision = 'aprobada'` | sumas del día y del mes |
| `gasto_anuncio_idx` | `gasto` | `(anuncio_id, estado)` | suma al reservar |
| `gasto_usuario_idx` | `gasto` | `(usuario_id)` | RLS |
| `gasto_escena_idx` | `gasto` | `(escena_id)` | FK |
| `gasto_aprobacion_idx` | `gasto` | `(aprobacion_id)` | FK |
| `tarea_anuncio_idx` | `tarea_apimart` | `(anuncio_id, estado)` | tareas por consultar |
| `tarea_usuario_idx` | `tarea_apimart` | `(usuario_id)` | RLS |
| `tarea_escena_idx` | `tarea_apimart` | `(escena_id)` | FK |

## Operaciones atómicas

**Secuencia del «sí» de guion:** `aprobar_guion` crea la aprobación `guion` ya `aprobada` en la misma transacción (el toque es el «sí»), con los mismos topes que `decidir_aprobacion`. Si había una `generacion_inicial` pendiente (segundo guion), la marca `reemplazada` antes y el anuncio vuelve a `guion`. Después: `reservar_gasto` → llamada al modelo → `cerrar_gasto` → `guardar_guion` → `registrar_aprobacion` (`generacion_inicial`, `pendiente`).

**Limpieza:** imágenes, clips, voz y efectos vencen a los 30 días igual que los MP4.

Funciones de base que solo ejecuta la API (`service_role`). Todas filtran por `p_usuario_id` y devuelven un resultado con nombre, no un error crudo.

| Función | Qué hace completo o nada |
|---|---|
| `reservar_gasto` | 1) Bloquea el anuncio (`for update`). 2) Si la `clave_paso` existe, devuelve esa fila sin reservar. 3) Rechaza si no hay aprobación `aprobada`, si hay una `pendiente`, si el anuncio está en papelera o el estado no admite ese concepto. 4) `apimart` y `elevenlabs` exigen una aprobación aprobada con motivo distinto de `guion`. 5) Rechaza si `contado + nuevo > límite`; el límite es `aprobado + aprobado / 10` (división entera) y, mientras solo exista el «sí» de `guion`, es `aprobado`. 6) Inserta `reservado`. |
| `cerrar_gasto` | Pasa la fila a `confirmado`, `fallido` o `dudoso` y recalcula `anuncio.costo_real_microusd`. Repetirla no cambia nada. |
| `aprobar_guion` | Candado global, verifica topes, inserta la aprobación `guion` `aprobada`; la misma llamada repetida devuelve la existente. |
| `registrar_aprobacion` | Bloquea el anuncio, crea o actualiza la única `pendiente`, calcula el incremento, fija `costo_estimado` y el estado `por_aprobar` (en `guion` no cambia el estado). |
| `decidir_aprobacion` | Toma un candado global (`pg_advisory_xact_lock`), verifica dueño, que siga `pendiente`, que no haya vencido, que el producto no esté borrado y que el total mostrado sea el vigente. Con «sí», suma los incrementos aprobados del día y del mes de **todas las cuentas** (las claves son una sola) y rechaza si pasan `TOPE_DIARIO_USD` o `TOPE_MENSUAL_USD`; fija `costo_aprobado`. Con «no», anuncio `rechazado` (en `guion` no aplica). El segundo toque devuelve «ya decidida». |
| `vencer_aprobacion` | Aprobación `vencida` y anuncio `vencido`, solo si sigue `pendiente` y pasó `expira_en`. |
| `arrancar_o_encolar` | Candado por usuario; `generando` si tiene menos de 10 en `generando` o `montando`, si no `en_fila`. |
| `tomar_siguiente_en_fila` | Mismo candado; pasa el más antiguo a `generando`. Se llama cada vez que un anuncio sale de `generando` o `montando`, y en la tarea diaria como red. |
| `guardar_guion` | Reemplaza las escenas (8 a 10) y pasa el anuncio a `guion`. |
| `publicar_version` | Inserta la versión y marca el anuncio `listo`. |
| `borrar_producto` | Bloquea el producto, comprueba que no tenga anuncios en marcha y marca `borrado_en`. |

Los topes llegan como parámetros en micro-USD desde la API. Si falta una variable, la API rechaza el «sí». El margen del 10 % por anuncio puede pasar el tope en esa misma proporción.

## Datos personales y retención

| Dato | Tabla.columna | Retención | Borrado |
|---|---|---|---|
| Correo, nombre y foto de la cuenta | `auth.users`, `auth.identities` | mientras exista la cuenta | a pedido, en 30 días |
| Fotos del producto (pueden mostrar personas) | `producto.fotos`, bucket `fotos` | mientras el producto viva + 30 días | tarea diaria |
| Textos que escribe la persona | `producto.nombre`, `oferta`, `precio` | igual | con el producto |
| Guion, voz e imágenes generadas | `escena.*`, `gasto.resultado`, buckets `clips` y `audios` | clips 30 días; el resto hasta purgar el anuncio | tarea diaria; en `gasto` se vacía `resultado` al purgar |
| Videos | `version.ruta_mp4`, bucket `videos` | 30 días | tarea diaria |
| Registro de gasto y aprobaciones | `gasto`, `aprobacion` | mientras exista la cuenta | con la cuenta |

- **Exportar:** a pedido, un volcado de las filas del `usuario_id` y sus archivos; los videos ya se descargan desde la app.
- **Borrar la cuenta:** manual en el MVP: primero los archivos bajo `{usuario_id}/` en los 4 buckets, luego el usuario en Supabase Auth, que borra en cascada las 7 tablas.
- Lo que ya se envió a APIMart, ElevenLabs y los modelos de texto sigue la retención de cada proveedor.

## Archivos (Storage)

| Bucket (privado) | Ruta | Tipos | Máximo por archivo |
|---|---|---|---|
| `fotos` | `{usuario_id}/{producto_id}/{uuid}.{ext}` | JPEG, PNG, WebP | 10 MB |
| `clips` | `{usuario_id}/{anuncio_id}/…` | imágenes y `video/mp4` | 50 MB |
| `audios` | `{usuario_id}/{anuncio_id}/…` | MP3, WAV | 20 MB |
| `videos` | `{usuario_id}/{anuncio_id}/{numero}.mp4` | `video/mp4` | 50 MB |

El plan Free de Supabase no admite archivos de más de 50 MB: el montaje codifica para quedar por debajo (unos 5 Mbps para 60 s) o el proyecto pasa a Pro.

## Semilla

`supabase/seed.sql`, solo en local: dos cuentas (A y B) con correos `@example.com`, un producto cada una con rutas de fotos inventadas, un anuncio por estado relevante, con sus escenas, una aprobación y filas de `gasto`. Nunca datos ni claves reales.

## Backups

- En Pro: copia diaria con 7 días. En Free no hay copia automática: `supabase db dump` semanal y antes de cada migración, guardado fuera de Supabase y del repositorio, 4 copias.
- El volcado de la base no sustituye a los archivos de Storage; las fotos originales las conserva la persona y los videos se descargan.
- Primera restauración de prueba: antes de publicar (fase 7), registrada en `docs/restauracion.md`.

## Cambios frente a la especificación

- Nueva tabla `gasto`.
- `anuncio`: costos en micro-USD (`bigint`), estado `en_fila`, `en_fila_desde`, `purgado_en`.
- `aprobacion`: motivos `guion` y `sobrecosto`, `incremento_microusd`.
- `escena.alineacion`; `version.archivo_borrado_en`; `version.creada_en` pasa a `creado_en`.
- `producto.borrado_en`.
- `tarea_apimart`: `id` como llave (`task_id` queda único), tipo `musica`, `expira_en`, sin `costo`.
