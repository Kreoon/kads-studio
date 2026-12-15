# Seguridad · Kads Studio

<!-- masterplan/seguridad.md · Fase 3 · masterplan:arquitecto-datos + maestro de obra.
     masterplan:auditor-seguridad audita el código contra este documento en las fases 6 y 7. -->

## Superficie

La SPA y `/api/*` en `<proyecto>.vercel.app`, el proyecto de Supabase (con su clave pública) y la pantalla de entrada. Sin webhooks ni buckets públicos.

## Amenazas por capacidad (STRIDE corto)

| Capacidad | Amenaza | Escenario | Mitigación | Req. |
|---|---|---|---|---|
| cuentas | E · elevación | Un desconocido entra con Google y gasta las claves del dueño | `CORREOS_PERMITIDOS` en la API (sin lista, nadie pasa) y topes diario y mensual | AUTH-004, APR-008 |
| cuentas | S · suplantación | Robo de sesión por XSS | CSP, sin HTML sin sanear, el texto de usuarios y modelos se pinta como texto | AUTH-003 |
| datos | I · divulgación | Ver productos o videos ajenos | RLS, filtro por usuario en la API, enlaces firmados cortos | PROD-005, ANU-003 |
| aprobaciones | T · manipulación | Alterar el costo aprobado desde el navegador | Sin escritura directa; la API compara con el vigente | APR-004 |
| aprobaciones | R · repudio | «Yo no dije que sí» | Filas de `aprobacion` inmutables y `gasto` por llamada | APR-003, GEN-002 |
| generacion | D · gasto descontrolado | Reintentos o escenas en paralelo cobran de más | Reserva atómica, `clave_paso`, margen del 10 % | APR-007, GEN-003 |
| guiones | T · inyección de instrucciones | La oferta del producto ordena algo al modelo | Datos delimitados, salida con esquema, el modelo no tiene herramientas | GUI-008 |
| productos | T · archivo disfrazado | Subir algo que no es imagen | Comprobar los primeros bytes y el peso | PROD-003 |
| montaje | I · fuga de claves | La Sandbox recibe secretos | Solo enlaces firmados; `persistent: false` | MON-004 |

## Roles

No hay roles de usuario: todas las cuentas son iguales y no se guarda ningún rol. Lo de abajo son los niveles de acceso.

| Rol | Quién es | Cómo se asigna |
|---|---|---|
| anónimo | Petición sin sesión (clave pública) | — |
| cuenta | Sesión de Supabase Auth (`authenticated`); en la base solo lee lo propio | Google o enlace al correo |
| cuenta invitada | Cuenta cuyo correo verificado está en `CORREOS_PERMITIDOS`; la única que la API atiende | variable de entorno, se revisa en cada petición |
| sistema | API y workflows con la clave secreta (`service_role`) | solo en el servidor |

Una cuenta no invitada puede crear sesión en Supabase, pero la API le responde 403: no tiene filas y, sin permisos de escritura ni de subida, no puede crear nada.

## Matriz rol × recurso × acción

_C crear · L leer · A actualizar · B borrar. «propio» = solo `usuario_id = auth.uid()`. Vacío = denegado. Es el acceso directo a Supabase; la API agrega la invitación y el filtro por dueño._

| Recurso | anónimo | cuenta (y cuenta invitada) | sistema |
|---|---|---|---|
| `producto` | | L propio | CLAB (B = borrado suave; físico solo en la limpieza) |
| `anuncio` | | L propio | CLAB (B = papelera; no se borra la fila) |
| `escena` | | L propio | CLAB |
| `version` | | L propio | CLAB |
| `aprobacion` | | L propio, sin `hook_token` | CLA |
| `gasto` | | L propio | CLA |
| `tarea_apimart` | | L propio, sin `url_resultado` | CLAB |
| bucket `fotos` | | L propio · C solo con URL firmada de la API | CLAB |
| bucket `clips` | | L propio | CLAB |
| bucket `audios` | | L propio | CLAB |
| bucket `videos` | | L propio | CLAB |
| funciones de `datos.md` › Operaciones atómicas | | | ejecutar |

El borrado de una cuenta completa lo hace una persona administradora, fuera de la app, y arrastra sus filas.

## Políticas RLS por tabla

Las 7 tablas de `public` tienen RLS activo desde su primera migración. Solo existen políticas de `select`: sin política ni permiso de escritura, `anon` y `authenticated` no insertan, actualizan ni borran.

| Tabla | Política | Operación | Rol | Condición (en palabras) | Test |
|---|---|---|---|---|---|
| `producto` | `producto_leer_propios` | SELECT | authenticated | la fila es de quien pregunta | `supabase/tests/aislamiento.test.sql` |
| `anuncio` | `anuncio_leer_propios` | SELECT | authenticated | igual | igual |
| `escena` | `escena_leer_propias` | SELECT | authenticated | igual | igual |
| `version` | `version_leer_propias` | SELECT | authenticated | igual | igual |
| `aprobacion` | `aprobacion_leer_propias` | SELECT | authenticated | igual | igual |
| `gasto` | `gasto_leer_propios` | SELECT | authenticated | igual | igual |
| `tarea_apimart` | `tarea_apimart_leer_propias` | SELECT | authenticated | igual | igual |

### Permisos (grants)

RLS filtra filas; los `grant` deciden qué rol llega a la tabla. Van explícitos en la misma migración, sin depender de los permisos por defecto del proyecto ([guía oficial](https://supabase.com/docs/guides/api/securing-your-api), consultada el 2026-12-14).

```sql
-- producto, anuncio, escena, version, gasto
alter table public.producto enable row level security;
revoke all on table public.producto from anon, authenticated;
grant select on table public.producto to authenticated;
grant select, insert, update, delete on table public.producto to service_role;
-- (repetir para anuncio, escena y version)

alter table public.gasto enable row level security;
revoke all on table public.gasto from anon, authenticated;
grant select on table public.gasto to authenticated;
grant select, insert, update on table public.gasto to service_role;

alter table public.aprobacion enable row level security;
revoke all on table public.aprobacion from anon, authenticated;
grant select (id, usuario_id, anuncio_id, motivo, costo_estimado_microusd, incremento_microusd,
  desglose, decision, expira_en, decidida_en, creado_en, actualizado_en)
  on table public.aprobacion to authenticated;
grant select, insert, update on table public.aprobacion to service_role;

alter table public.tarea_apimart enable row level security;
revoke all on table public.tarea_apimart from anon, authenticated;
grant select (id, usuario_id, anuncio_id, escena_id, task_id, tipo, modelo, clave_paso, estado,
  expira_en, ruta_storage, creado_en, actualizado_en)
  on table public.tarea_apimart to authenticated;
grant select, insert, update, delete on table public.tarea_apimart to service_role;
```

En `aprobacion` y `tarea_apimart` el navegador nombra las columnas: `select *` falla por el permiso por columna.

### Políticas

```sql
create policy producto_leer_propios on public.producto
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy anuncio_leer_propios on public.anuncio
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy escena_leer_propias on public.escena
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy version_leer_propias on public.version
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy aprobacion_leer_propias on public.aprobacion
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy gasto_leer_propios on public.gasto
  for select to authenticated using (usuario_id = (select auth.uid()));
create policy tarea_apimart_leer_propias on public.tarea_apimart
  for select to authenticated using (usuario_id = (select auth.uid()));
```

### Funciones

Cada función de `datos.md` es `security invoker`, con `set search_path = ''`, y solo la ejecuta `service_role`. Postgres da `execute` a todos por defecto, así que cada una lleva:

```sql
revoke execute on function public.<funcion>(<tipos>) from public, anon, authenticated;
grant execute on function public.<funcion>(<tipos>) to service_role;
```

### Realtime

La publicación `supabase_realtime` incluye solo `anuncio` y `escena`, filtradas por la política de lectura. Los eventos `DELETE` no pasan por RLS (con RLS activo solo llevan la llave primaria): la interfaz no depende de ellos ni se activa `replica identity full`.

### Pruebas de aislamiento

`supabase/tests/aislamiento.test.sql` (pgTAP, base local), con cuentas A y B:

1. B ve 0 filas de A en las 7 tablas; `anon` no puede leer ninguna.
2. B y `anon` no insertan, actualizan ni borran en ninguna, ni siquiera A sobre lo propio.
3. A no puede leer `aprobacion.hook_token` ni `tarea_apimart.url_resultado`.
4. `anon` y `authenticated` no ejecutan ninguna función.
5. Las llaves compuestas rechazan una fila hija con `usuario_id` distinto al del padre.
6. Toda tabla de `public` tiene `rowsecurity` activo.

El aislamiento por la API (404 con recursos ajenos) va en `tests/api/aislamiento.test.ts`, porque la clave secreta no pasa por RLS.

## Storage

Los 4 buckets (`fotos`, `clips`, `audios`, `videos`) son privados, con tipo y tamaño máximo (`datos.md` › Archivos). Sobre `storage.objects` hay una sola política, de lectura de la carpeta propia; ninguna de inserción, actualización ni borrado.

```sql
create policy archivos_leer_propios on storage.objects
  for select to authenticated
  using (
    bucket_id in ('fotos', 'clips', 'audios', 'videos')
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
```

**Subida de fotos.** El navegador sube directo a su carpeta con una URL firmada que emite la API, así la invitación se comprueba antes de guardar un solo byte ([control de acceso](https://supabase.com/docs/guides/storage/security/access-control), consultado el 2026-12-14; la URL dura 2 horas según el [SDK oficial](https://github.com/supabase/storage-js)).

1. La API verifica sesión e invitación, arma la ruta `{usuario_id}/{producto_id}/{uuid}.{ext}` (no acepta rutas del cliente), sin `upsert`.
2. El navegador sube con `uploadToSignedUrl`.
3. Al guardar el producto, la API exige que cada ruta esté en la carpeta propia, lee los primeros bytes para confirmar JPEG, PNG o WebP y el peso, y borra lo que no cumpla (PROD-003). El límite de tipo del bucket solo mira lo declarado.
4. La limpieza diaria borra las fotos sin producto de más de 24 horas.

**Reglas para la API.** Antes de firmar cualquier enlace, comprueba que la fila es del `usuario_id` del JWT y que la ruta empieza por esa carpeta. Los enlaces de descarga duran 5 minutos. La máquina de montaje recibe solo URL firmadas de lectura y una de subida para el MP4.

Test: `tests/api/productos.test.ts`: B no lee, lista, sube, reemplaza ni borra en la carpeta de A; A no sube sin URL firmada; `anon` y la URL pública reciben 400 o 403.

## Secretos por entorno

| Variable | Público | Local | Preview y producción | Lo lee |
|---|---|---|---|---|
| `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY` | sí | `.env.local` | Vercel | navegador y API (la URL) |
| `SUPABASE_SECRET_KEY` | no | `.env.local` | Vercel | API y workflow |
| `APIMART_API_KEY`, `ELEVENLABS_API_KEY` | no | `.env.local` | Vercel | workflow |
| `AI_GATEWAY_API_KEY` | no | `.env.local` | OIDC de Vercel (sin clave) | `src/ia` |
| `CORREOS_PERMITIDOS`, `TOPE_DIARIO_USD`, `TOPE_MENSUAL_USD`, `ELEVENLABS_VOCES` | no | `.env.local` | Vercel | API |
| `CRON_SECRET` | no | `.env.local` | Vercel | limpieza |
| `MODO_PRUEBA` | no | `1` | `1` en preview; `0` en producción | adaptadores de APIMart, ElevenLabs y texto |

`MODO_PRUEBA` vale `1` si no está definida (regla 8 de `CLAUDE.md`). Los valores los escribe el dueño; nunca pasan por el chat. Las claves de APIMart y ElevenLabs se crean con límite de gasto en su panel.

## Validación y límites

zod en pantalla y servidor. Cuerpo máximo 100 KB (las fotos van directo a Storage, 10 MB, 1 a 8). Nombre 120, oferta 500, texto de escena 150 caracteres (700 a 1.050 el guion). Límite por ruta en `api.md`; el envío del enlace al correo y el login usan los límites propios de Supabase Auth. Topes iniciales: US$20 al día y US$150 al mes, ajustables.

## Headers y transporte

HTTPS con HSTS; CSP `default-src 'self'`, con `connect-src` e `img-src`/`media-src` hacia el proyecto de Supabase; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` sin cámara, micrófono ni ubicación; `frame-ancestors 'none'`. Sin CORS.

## Privacidad

| Régimen | Aplica | Exige en este proyecto |
|---|---|---|
| Colombia · Habeas Data (Ley 1581 de 2012) | sí, desde que entren terceros | En la prueba con 3 personas: aviso de privacidad en Entrar y su aceptación; canal para pedir borrado |
| Otros (GDPR, LGPD, LFPDPPP) | no en el MVP | revisar antes de abrir a clientes |

- **Datos personales:** correo y nombre de la cuenta, fotos del producto (pueden mostrar personas) y textos escritos. Retención en `datos.md`.
- **Encargados:** Supabase y Vercel (EE. UU.), APIMart (empresa en Singapur; no publica ubicación ni retención), ElevenLabs (respaldos hasta 30 días), proveedores de texto vía AI Gateway.
- **Aviso al dueño:** no subir fotos con personas reales a APIMart sin su permiso.
- **Derechos y bajas:** a pedido, en 30 días (procedimiento en `datos.md`).
- **Incidentes:** rotar claves, avisar a los afectados y registrar en `docs/incidentes.md`.

## Excepciones

| Regla | Dónde | Motivo | Dueño | Revisar |
|---|---|---|---|---|
| Límite de uso en memoria, no distribuido | API | uso personal; el gasto lo frena la base | Alexander | antes de abrir a clientes |
