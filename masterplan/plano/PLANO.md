# Plano · Kads Studio

> Generado por Masterplan el 2026-12-15. Este archivo basta para construir el proyecto: no hace falta el plugin ni la conversación en que se diseñó. Lo puede seguir cualquier IA que lea archivos y corra comandos (Claude Code, Codex, Antigravity, Gemini CLI, Grok, Hermes, Cursor). Empieza por la sección 1.

## 1. Cómo construir con este plano

Construye en una sesión nueva, en la carpeta del proyecto. Quien diseñó no construye: así se sabe que el plano se sostiene solo.

1. Lee este archivo completo, de la sección 1 a la última.
2. Copia la configuración del proyecto sin pisar nada: `node masterplan/plano/copiar.mjs`.
3. Corre la preparación de la sección "Preparar todo" en orden.
4. Construye las 30 tareas del "Orden de construcción", una a la vez.

Los comandos de Verificar y Checkpoint corren en bash, zsh, Git Bash o PowerShell. Para probar que un comando falla con un código exacto se usa `node masterplan/bin/masterplan.mjs salida <código> -- <comando>`, que queda instalado al copiar la configuración.

Reglas del constructor literal (le ganan a cualquier otra instrucción):
1. No rodees un defecto del plano. Si un comando del plano está mal escrito, no lo arregles en silencio: detente y repórtalo.
2. No supongas nada que el plano no diga. Si falta un nombre, un valor, un formato o una decisión, detente y pregunta. No elijas "lo razonable".
3. Un comando de verificación que no sale 0 es una tarea reprobada. No la declares terminada, no la intentes de otra forma y no cambies el comando: repórtalo.
4. No adelantes trabajo de tareas posteriores. Una tarea a la vez, en el orden del plano.
5. Al cerrar cada tarea haz su checkpoint tal cual está escrito (commit y tag) antes de tocar la siguiente.

Al terminar cada tarea reporta en dos líneas: Desviaciones (cuántas veces te saliste del plano y cuáles) y Adivinanzas (cuántas veces rellenaste algo que el plano no decía y qué). Si existe masterplan/bin/masterplan.mjs, anota cada una con `node masterplan/bin/masterplan.mjs registro <id> desviacion|adivinanza "qué pasó"`.

## 2. Qué se construye y qué no

**Objetivo.** Una persona entra, crea su producto y descarga un anuncio de video MP4 1080x1920 hecho con IA, pagando solo lo que aprueba.

**Tipo de proyecto.** app-ia

**Flujo principal.**
1. Entra con Google o con enlace al correo
2. Crea su producto con fotos, precio, oferta y pais
3. Elige el estilo (UGC, Realista con narrador o Esqueleto)
4. Elige la IA, revisa y edita el guion por escenas
5. Ve el costo en USD y dice si
6. Ve el avance en vivo mientras se genera y se monta
7. Descarga el MP4 1080x1920 desde Mis anuncios

**Lo que esta versión NO hace** (no lo construyas aunque parezca fácil):
- Anuncios de imagen e investigacion: vuelven en la fase 2 del documento, cuando el video funcione
- Landings, embudo de WhatsApp y Shopify: fase 3 del documento
- Meta Ads S.E.P, flujos, Oficina y Fabrica: fase 4 del documento
- Los otros 10 estilos: uno a la vez, cuando lleguen sus guias
- 4 versiones por anuncio: se entrega 1; las 4 con ganchos distintos cuando la primera sea estable
- Cobro a terceros, BYOK y roles: cuando deje de ser de uso personal
- Avisos de afirmaciones de salud y dominio propio: cuando se abra a clientes

**Cómo se mide el éxito.** 9 de cada 10 de los primeros 20 anuncios terminan sin error, y 3 personas nuevas llegan al MP4 sin ayuda

## 3. Herramientas y versiones

Usa exactamente estas versiones. No instales nada que no esté aquí: si falta, detente y repórtalo.

| Paquete | Versión | Verificada | Fuente |
|---|---|---|---|
| `react` | 19.3.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `react-dom` | 19.3.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `vite` | 8.4.3 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@vitejs/plugin-react` | 6.3.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `typescript` | 6.0.3 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `tailwindcss` | 4.3.5 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@tailwindcss/vite` | 4.3.5 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `shadcn` | 4.24.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@tanstack/react-query` | 5.108.7 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `react-router` | 8.5.4 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `zod` | 4.6.7 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `react-hook-form` | 7.93.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@hookform/resolvers` | 7.0.19 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@supabase/supabase-js` | 2.120.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `supabase` | 3.6.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `express` | 5.3.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@types/express` | 5.0.6 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `vitest` | 5.1.2 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@testing-library/react` | 16.3.3 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@testing-library/dom` | 10.4.2 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `jsdom` | 31.3.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@playwright/test` | 1.66.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `eslint` | 10.17.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@eslint/js` | 10.0.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `typescript-eslint` | 8.76.0 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `eslint-plugin-react-hooks` | 7.1.1 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `prettier` | 3.10.3 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `remotion` | 4.0.550 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@remotion/renderer` | 4.0.550 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@remotion/bundler` | 4.0.550 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `@remotion/captions` | 4.0.550 | 2026-12-14 | npm view (masterplan/evidencia/versiones.md) |
| `workflow` | 5.11.0 | 2026-12-14 | npm (masterplan/evidencia/verificacion-vercel.md) |
| `@workflow/vitest` | 5.0.24 | 2026-12-14 | npm (masterplan/evidencia/verificacion-vercel.md) |
| `nitro` | 3.0.261211-rc | 2026-12-14 | npm (masterplan/evidencia/verificacion-vercel.md) |
| `@vercel/sandbox` | 5.3.1 | 2026-12-14 | npm (masterplan/evidencia/verificacion-vercel.md) |
| `ai` | 7.1.5 | 2026-12-14 | npm (masterplan/evidencia/verificacion-vercel.md) |
| `@elevenlabs/elevenlabs-js` | 2.83.0 | 2026-12-14 | npm (masterplan/evidencia/verificacion-elevenlabs.md) |

## 4. Arquitectura

#### Resumen
App web que convierte la ficha de un producto en un anuncio de video MP4 1080×1920 hecho con IA, pagando solo lo aprobado.
MVP de uso personal (Alexander); después emprendedores de e-commerce de LATAM. Tipo `app-ia`, perfil React + Vite + Supabase + Vercel.
Versiones y fuentes: `proyecto.json.versiones` y `evidencia/` (verificado el 2026-12-14).

#### Contexto (C4 nivel 1)

```mermaid
flowchart LR
  persona[Persona invitada] --> app[Kads Studio]
  app --> supa[Supabase: cuentas, datos, archivos]
  app --> gw[Vercel AI Gateway: Claude, GPT, Grok, Gemini]
  app --> apim[APIMart: imagen, video, música]
  app --> el[ElevenLabs: voz y efectos]
```

#### Contenedores (C4 nivel 2)

```mermaid
flowchart LR
  spa[SPA React] -->|lee con RLS, sube fotos, Realtime| db[(Supabase)]
  spa -->|HTTPS + JWT| api[API Express en Vercel Functions]
  api -->|clave secreta| db
  api -->|start / resumeHook| wf[Vercel Workflows: un run por anuncio]
  wf --> db
  wf --> ia[src/ia: AI Gateway]
  wf --> apim[APIMart]
  wf --> el[ElevenLabs]
  wf -->|comando y consulta| sb[Vercel Sandbox: Remotion]
  sb -->|solo enlaces firmados| db
```

#### Estilo arquitectónico
Monolito modular en un solo repositorio y un solo proyecto de Vercel. Un `package.json`.

```
index.html, src/app/        # SPA: rutas y composición
src/modules/<modulo>/       # index.ts (navegador) e index.server.ts (servidor); ui/ logica/ datos/
src/shared/                 # env, errores, contratos zod, cliente Supabase, componentes ui
src/ia/                     # única puerta a los modelos de texto (regla 5 de CLAUDE.md)
server/app.ts               # Express: monta las rutas de cada módulo
workflows/anuncio.ts        # el workflow; sus pasos llaman a los módulos
montaje/                    # composición Remotion y script que corre en la Sandbox
supabase/                   # migraciones, pruebas pgTAP, semilla
```

| Módulo | Responsabilidad | Expone |
|---|---|---|
| cuentas | sesión e invitación | usuario verificado, guardia de la API |
| productos | ficha y fotos | crear, editar, borrar, listar |
| guiones | estilo, guion y escenas | crear anuncio, escribir y editar guion |
| aprobaciones | precios, costo, el «sí», topes, libro de gasto | cotizar, decidir, reservar y cerrar gasto |
| generacion | imagen, clip, voz, música, efectos | generar piezas de un anuncio |
| montaje | MP4 final | montar y publicar versión |
| anuncios | lista, avance, descarga, papelera, limpieza | consultas y acciones de Mis anuncios |

Una ruta o un workflow compone módulos; un módulo solo importa el `index` de otro. Se hace cumplir con regla de lint y `masterplan.mjs modulo revisar` en CI.

#### Bases técnicas

| Base | En este proyecto | Cómo se comprueba |
|---|---|---|
| B1 Capas | `ui → logica → datos` dentro de cada módulo | `npm run lint` (límites de importación) |
| B2 Una puerta a los datos | `@supabase/supabase-js` solo en `src/shared/supabase*` y `datos/`; SDK de modelos solo en `src/ia/` | `npm run lint` |
| B3 Configuración validada | `src/shared/env.ts` (navegador) y `env.server.ts`, con zod | prueba que arranca sin una variable |
| B4 Contratos | zod en `src/shared/contratos/`, usado por pantalla y API | prueba con entrada inválida por ruta |
| B5 Errores | sobre `{ error: { codigo, mensaje, requestId } }` y `ErrorBoundary` | pruebas de API; lint `no-empty` |
| B6 Tipos | `strict`; tipos de la base generados con `supabase gen types` | `npm run typecheck` |
| B7 Pruebas | Vitest, `@workflow/vitest`, pgTAP, Playwright | `npm test` en el gate |
| B8 CI | GitHub Actions: lint, typecheck, test, pgTAP, build | workflow en verde |

#### Atributos de calidad

| Atributo | Rol | Requisito medible |
|---|---|---|
| Costo controlado | manda | 0 llamadas pagas sin «sí»; 0 cobros repetidos al reintentar; gasto real ≤ aprobado + 10 % |
| Seguridad | manda | una cuenta ajena o no invitada obtiene 0 datos y no gasta |
| Recuperación | manda | matar el proceso o redesplegar a mitad de un anuncio termina en MP4 sin repetir pasos |
| Velocidad de generación | sacrificado | las escenas van en paralelo, pero no se optimiza el minuto total si complica lo anterior |

#### Stack

| Capa | Elección | Por qué |
|---|---|---|
| Pantallas | React + Vite + Tailwind + shadcn/ui | fijado por el dueño |
| API | Express en Vercel Functions, compilado con Nitro | fijado; Nitro lo exige la guía de Workflow para Express |
| Trabajos largos | Vercel Workflows (`workflow` 5) | pasos durables, `sleep` sin costo, hook de 8 días |
| Montaje | Vercel Sandbox + Remotion | el render no cabe en una función (máx. 800 s) |
| Texto | AI SDK + AI Gateway | un contrato, respaldo entre modelos y costo por llamada |
| Imagen | APIMart `gpt-image-2.5-ext` 2K | «GPT 2.5» existe; cobra por imagen (US$0,03) |
| Video | APIMart `gemini-omni-1.2-flash` | «OmniFlash 1.0» no existe; es el equivalente actual (US$0,06/s en 720p) |
| Video con labios | APIMart `skyreels-v4-std`, solo en escenas habladas (US$0,112/s en 720p, audio de hasta 15 s) | Omni no acepta un audio de entrada; aprobado por Alexander |
| Voz y efectos | ElevenLabs `eleven_multilingual_v2`, `eleven_text_to_sound_v3` | fijado; el v2 de efectos se retira en 2027 |
| Música | APIMart (Suno, US$0,05) tras una interfaz; ElevenLabs de respaldo (US$0,15) | decide el costo (spec §10) |
| Datos | Supabase | cuentas, RLS, archivos privados y Realtime |

Modelos de texto por defecto (ajustables en `src/ia/modelos.ts`): guion `anthropic/claude-sonnet-5.5` (sugerida, respaldo GPT), `openai/gpt-6.2-sol` (respaldo Claude), `spacexai/grok-4.7` (respaldo Claude), `google/gemini-4-hydrogen` (respaldo Claude).

#### Cómo corre un anuncio
1. «Escribir guion» registra el «sí» de guion (máximo mostrado) y la API llama a `src/ia` una vez; guarda escenas y costo real.
2. La API cotiza, crea la aprobación `pendiente` y hace `start(anuncio)` con un token de hook (el mismo token impide dos runs del mismo anuncio).
3. El run espera `hook` contra `sleep(8 d)`. Editar el texto recalcula la aprobación sin crear otro run.
4. «Sí» → `decidir_aprobacion` (atómica) → `resumeHook`. Si hay 10 en marcha, queda `en_fila`.
5. Por escena, en paralelo: reservar gasto → llamar → guardar `task_id` → `sleep` + consultar → copiar a Storage.
6. Montaje: un paso lanza la Sandbox desprendida; `sleep` + consulta hasta que sube el MP4 por URL firmada.
7. Publicar versión, liberar el lugar y avisar por Realtime.

#### Decisiones (ADR)

##### ADR-001 · Todo cobro pasa por un libro de gasto que reserva antes de llamar
- **Contexto:** APIMart no documenta idempotencia y Workflows reintenta pasos; un reintento puede cobrar doble.
- **Decisión:** tabla `gasto` con `clave_paso` única, reservada en una transacción antes de cada llamada paga; si no se sabe si llegó, queda `dudoso` y no se reenvía sin un nuevo «sí».
- **Descartadas:** confiar en los reintentos del workflow (duplica cobros); idempotencia del proveedor (no existe).
- **Consecuencias:** gasto exacto y topes reales; a cambio, un caso raro pide intervención de la persona.
- **Estado:** aceptada · 2026-12-14

##### ADR-002 · El navegador solo lee; toda escritura pasa por la API
- **Contexto:** los costos y aprobaciones no pueden ser editables por quien los paga con claves ajenas.
- **Decisión:** RLS de solo lectura; escrituras con clave secreta en el servidor, filtradas por el usuario del JWT.
- **Descartadas:** CRUD directo con RLS (permitiría alterar estados y montos).
- **Consecuencias:** más rutas en la API; cada una necesita su prueba de aislamiento.
- **Estado:** aceptada · 2026-12-14

##### ADR-003 · Un solo proyecto con Nitro; Workflows orquesta y la Sandbox monta
- **Contexto:** Express necesita un paso de compilación para las directivas de Workflow.
- **Decisión:** Nitro (rutas `/api/**` a Express, el resto a la SPA). La primera tarea es un prototipo que lo prueba de punta a punta.
- **Descartadas:** Daemon de Vercel (beta, siempre encendido, US$124/mes de memoria según el PDF); dos proyectos separados (plan B si el prototipo falla).
- **Consecuencias:** `nitro` 3 es prerelease: se fija la versión exacta. Un run en curso sigue con el código viejo tras un deploy, así que las migraciones deben ser compatibles hacia atrás 8 días.
- **Estado:** aceptada · 2026-12-14

##### ADR-004 · Render con comando propio en la Sandbox, sin Vercel Blob
- **Contexto:** `@remotion/vercel` es experimental, su plantilla usa un SDK de Sandbox antiguo y su modo desprendido sube a Blob.
- **Decisión:** `@vercel/sandbox` + `@remotion/renderer`, comando desprendido y subida directa a Supabase. El prototipo puede cambiar a `@remotion/vercel` si resulta compatible.
- **Consecuencias:** mantenemos un script de render; ganamos un solo almacenamiento.
- **Estado:** aceptada · 2026-12-14

#### Despliegue
Vista previa y pruebas usan la base de desarrollo y `MODO_PRUEBA=1`; producción, la suya. Orden: copia de la base → migraciones → deploy. Comprobación: `/api/salud` y un anuncio de prueba. Volver atrás: promover el deploy anterior en Vercel (las migraciones no se revierten: son compatibles hacia atrás). Alertas: sin avisos automáticos en el MVP; se revisan los registros de Vercel y el panel de gasto.

#### Compatibilidad
- `typescript` se fija en 6.0.3: `typescript-eslint` no admite la 7.
- Node 24.15 o superior (lo exige `jsdom`); react-router 8 es solo ESM.
- Producción usa Supabase Pro (lo pide el PDF): da respaldo diario y espacio. El MP4 se codifica igual por debajo de 50 MB.

#### Costos

Por anuncio de ~60 s (sin reintentos, estimado con precios del 2026-12-14):

| Concepto | Sin labios sincronizados | Con labios (todas las escenas, SkyReels V4) |
|---|---|---|
| 10 imágenes 2K | 0,30 | 0,30 |
| 60 s de video | 3,60 | 6,72 |
| Voz + 8 efectos | 0,39 | 0,39 |
| Música | 0,05 | 0,05 |
| Guion (IA de texto) | ≤0,10 | ≤0,10 |
| **Total aproximado** | **US$4,50** | **US$7,60** |

El render (US$0,07 a 0,23, sin medir) lo paga la cuenta de Vercel, no entra en el «sí».

| Servicio | Plan | 1× (20 anuncios/mes) | 10× | Salta en |
|---|---|---|---|---|
| Vercel | Pro | US$20 | 20 + uso (≈2 a 45) | crédito incluido de US$20 |
| Supabase | Pro | US$25 (+10 si hay proyecto aparte de pruebas) | 25 + archivos extra | 100 GB incluidos; Free (1 GB) se llena el primer mes |
| ElevenLabs | Starter | US$6 (+ uso) | uso | licencia comercial de empresa: Scale US$299 |
| APIMart + texto | por uso | ≈ US$90 a 150 | ≈ US$900 a 1.500 | — |

#### Riesgos
| Riesgo | Prob. | Impacto | Mitigación | Tarea |
|---|---|---|---|---|
| El video no muestra el producto real o el personaje cambia de cara | media | alto | GEN-010 y GEN-011; prueba pagada mínima antes de construir generación | fase 5 |
| La voz no cabe en los clips y el costo se dispara | media | alto | voz primero, 700 a 1.050 caracteres, clip según audio (GUI-009, GEN-012) | fase 5 |
| Un tropiezo del proveedor bota un anuncio pagado | media | alto | «Continuar» reutiliza piezas; 429 es espera (ANU-008, GEN-013) | fase 5 |
| Las guías de estilo no llegan | media | alto | antes del módulo de guiones, Alexander entrega la de UGC; si no, se escribe una provisional | preparación humana |
| Nitro 3 (prerelease) no integra Workflow + Express + SPA | media | alto | la primera tarea es el prototipo; plan B: dos proyectos | fase 5 |
| Música sin licencia comercial clara (Suno) | baja | medio | confirmar antes de publicar un anuncio; ElevenLabs de respaldo | lanzamiento |
| El Workflow en curso no recibe un arreglo desplegado | baja | medio | migraciones compatibles hacia atrás; «Continuar» lanza un run nuevo | fase 5 |

#### Non-Goals
Los de `proyecto.json` › `alcance.noGoals`: imagen e investigación (fase 2 del documento); landings, WhatsApp y Shopify (fase 3); Meta Ads, flujos, Oficina y Fábrica (fase 4); otros 10 estilos; 4 versiones por anuncio; cobro a terceros, BYOK y roles; avisos de salud y dominio propio.

## 5. Datos

<!-- masterplan/datos.md · Fase 3 · lo escribe masterplan:arquitecto-datos. -->

Base: Supabase Postgres, Auth y Storage. Parte de `docs/spec-mvp.md` §7; donde difiere, manda este documento (ver «Cambios frente a la especificación»). Acceso, RLS y políticas de Storage: `seguridad.md`.

#### Modelo de tenencia

Por usuario (`usuario_id`), sin organizaciones ni roles (D-003, spec §10): cada cuenta es dueña de sus filas y de su carpeta en Storage.

- El navegador solo lee sus filas bajo RLS (`usuario_id = (select auth.uid())`) y sube fotos a su carpeta.
- Toda escritura de tablas la hace la API con la clave secreta. Como esa clave salta RLS, cada consulta de la API filtra por el `usuario_id` del JWT ya verificado, nunca por uno recibido del cliente.
- Las tablas hijas llevan llave foránea compuesta `(padre_id, usuario_id)`: la base impide colgar una fila de un anuncio o producto ajeno aunque la API tenga un error.
- La invitación (`CORREOS_PERMITIDOS`) la valida la API; no hay tabla de cuentas ni de roles.
- Base de desarrollo: proyecto de Supabase aparte (≈US$10/mes), decidido por Alexander; lo crea él en la preparación. La CI usa Supabase local.

#### Diagrama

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

#### Entidades

Comunes a las 7 tablas (no se repiten abajo):

| Columna | Tipo | Nulo | Default | Nota |
|---|---|---|---|---|
| `id` | `uuid` | no | `gen_random_uuid()` | llave primaria |
| `usuario_id` | `uuid` | no | | dueño; FK `auth.users(id) on delete cascade` |
| `creado_en` | `timestamptz` | no | `now()` | |
| `actualizado_en` | `timestamptz` | no | `now()` | lo mantiene un trigger |

`producto`, `anuncio`, `escena` y `aprobacion` tienen además `unique (id, usuario_id)` para las llaves compuestas.

##### `producto`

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

##### `anuncio`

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

##### `escena`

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

##### `version`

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

##### `aprobacion`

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

##### `gasto`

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

##### `tarea_apimart`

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

#### Dinero y fechas

- Costos de generación: USD en enteros `bigint` de micro-USD (1 USD = 1.000.000). La unidad y la moneda van en el nombre (`_microusd`), sin columna de moneda. Precios por token o carácter se redondean hacia arriba.
- En pantalla: dos decimales redondeando hacia arriba.
- Precio de venta del producto: `numeric(12,2)` + `moneda`. No se suma ni se compara con costos.
- Fechas en `timestamptz`, en UTC. Los topes diario y mensual cortan en la zona `America/Bogota`.

#### Índices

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

#### Operaciones atómicas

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

#### Datos personales y retención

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

#### Archivos (Storage)

| Bucket (privado) | Ruta | Tipos | Máximo por archivo |
|---|---|---|---|
| `fotos` | `{usuario_id}/{producto_id}/{uuid}.{ext}` | JPEG, PNG, WebP | 10 MB |
| `clips` | `{usuario_id}/{anuncio_id}/…` | imágenes y `video/mp4` | 50 MB |
| `audios` | `{usuario_id}/{anuncio_id}/…` | MP3, WAV | 20 MB |
| `videos` | `{usuario_id}/{anuncio_id}/{numero}.mp4` | `video/mp4` | 50 MB |

El plan Free de Supabase no admite archivos de más de 50 MB: el montaje codifica para quedar por debajo (unos 5 Mbps para 60 s) o el proyecto pasa a Pro.

#### Semilla

`supabase/seed.sql`, solo en local: dos cuentas (A y B) con correos `@example.com`, un producto cada una con rutas de fotos inventadas, un anuncio por estado relevante, con sus escenas, una aprobación y filas de `gasto`. Nunca datos ni claves reales.

#### Backups

- En Pro: copia diaria con 7 días. En Free no hay copia automática: `supabase db dump` semanal y antes de cada migración, guardado fuera de Supabase y del repositorio, 4 copias.
- El volcado de la base no sustituye a los archivos de Storage; las fotos originales las conserva la persona y los videos se descargan.
- Primera restauración de prueba: antes de publicar (fase 7), registrada en `docs/restauracion.md`.

#### Cambios frente a la especificación

- Nueva tabla `gasto`.
- `anuncio`: costos en micro-USD (`bigint`), estado `en_fila`, `en_fila_desde`, `purgado_en`.
- `aprobacion`: motivos `guion` y `sobrecosto`, `incremento_microusd`.
- `escena.alineacion`; `version.archivo_borrado_en`; `version.creada_en` pasa a `creado_en`.
- `producto.borrado_en`.
- `tarea_apimart`: `id` como llave (`task_id` queda único), tipo `musica`, `expira_en`, sin `costo`.

## 6. Seguridad

<!-- masterplan/seguridad.md · Fase 3 · masterplan:arquitecto-datos + maestro de obra.
     masterplan:auditor-seguridad audita el código contra este documento en las fases 6 y 7. -->

#### Superficie

La SPA y `/api/*` en `<proyecto>.vercel.app`, el proyecto de Supabase (con su clave pública) y la pantalla de entrada. Sin webhooks ni buckets públicos.

#### Amenazas por capacidad (STRIDE corto)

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

#### Roles

No hay roles de usuario: todas las cuentas son iguales y no se guarda ningún rol. Lo de abajo son los niveles de acceso.

| Rol | Quién es | Cómo se asigna |
|---|---|---|
| anónimo | Petición sin sesión (clave pública) | — |
| cuenta | Sesión de Supabase Auth (`authenticated`); en la base solo lee lo propio | Google o enlace al correo |
| cuenta invitada | Cuenta cuyo correo verificado está en `CORREOS_PERMITIDOS`; la única que la API atiende | variable de entorno, se revisa en cada petición |
| sistema | API y workflows con la clave secreta (`service_role`) | solo en el servidor |

Una cuenta no invitada puede crear sesión en Supabase, pero la API le responde 403: no tiene filas y, sin permisos de escritura ni de subida, no puede crear nada.

#### Matriz rol × recurso × acción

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

#### Políticas RLS por tabla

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

##### Permisos (grants)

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

##### Políticas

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

##### Funciones

Cada función de `datos.md` es `security invoker`, con `set search_path = ''`, y solo la ejecuta `service_role`. Postgres da `execute` a todos por defecto, así que cada una lleva:

```sql
revoke execute on function public.<funcion>(<tipos>) from public, anon, authenticated;
grant execute on function public.<funcion>(<tipos>) to service_role;
```

##### Realtime

La publicación `supabase_realtime` incluye solo `anuncio` y `escena`, filtradas por la política de lectura. Los eventos `DELETE` no pasan por RLS (con RLS activo solo llevan la llave primaria): la interfaz no depende de ellos ni se activa `replica identity full`.

##### Pruebas de aislamiento

`supabase/tests/aislamiento.test.sql` (pgTAP, base local), con cuentas A y B:

1. B ve 0 filas de A en las 7 tablas; `anon` no puede leer ninguna.
2. B y `anon` no insertan, actualizan ni borran en ninguna, ni siquiera A sobre lo propio.
3. A no puede leer `aprobacion.hook_token` ni `tarea_apimart.url_resultado`.
4. `anon` y `authenticated` no ejecutan ninguna función.
5. Las llaves compuestas rechazan una fila hija con `usuario_id` distinto al del padre.
6. Toda tabla de `public` tiene `rowsecurity` activo.

El aislamiento por la API (404 con recursos ajenos) va en `tests/api/aislamiento.test.ts`, porque la clave secreta no pasa por RLS.

#### Storage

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

#### Secretos por entorno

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

#### Validación y límites

zod en pantalla y servidor. Cuerpo máximo 100 KB (las fotos van directo a Storage, 10 MB, 1 a 8). Nombre 120, oferta 500, texto de escena 150 caracteres (700 a 1.050 el guion). Límite por ruta en `api.md`; el envío del enlace al correo y el login usan los límites propios de Supabase Auth. Topes iniciales: US$20 al día y US$150 al mes, ajustables.

#### Headers y transporte

HTTPS con HSTS; CSP `default-src 'self'`, con `connect-src` e `img-src`/`media-src` hacia el proyecto de Supabase; `X-Content-Type-Options: nosniff`; `Referrer-Policy: strict-origin-when-cross-origin`; `Permissions-Policy` sin cámara, micrófono ni ubicación; `frame-ancestors 'none'`. Sin CORS.

#### Privacidad

| Régimen | Aplica | Exige en este proyecto |
|---|---|---|
| Colombia · Habeas Data (Ley 1581 de 2012) | sí, desde que entren terceros | En la prueba con 3 personas: aviso de privacidad en Entrar y su aceptación; canal para pedir borrado |
| Otros (GDPR, LGPD, LFPDPPP) | no en el MVP | revisar antes de abrir a clientes |

- **Datos personales:** correo y nombre de la cuenta, fotos del producto (pueden mostrar personas) y textos escritos. Retención en `datos.md`.
- **Encargados:** Supabase y Vercel (EE. UU.), APIMart (empresa en Singapur; no publica ubicación ni retención), ElevenLabs (respaldos hasta 30 días), proveedores de texto vía AI Gateway.
- **Aviso al dueño:** no subir fotos con personas reales a APIMart sin su permiso.
- **Derechos y bajas:** a pedido, en 30 días (procedimiento en `datos.md`).
- **Incidentes:** rotar claves, avisar a los afectados y registrar en `docs/incidentes.md`.

#### Excepciones

| Regla | Dónde | Motivo | Dueño | Revisar |
|---|---|---|---|---|
| Límite de uso en memoria, no distribuido | API | uso personal; el gasto lo frena la base | Alexander | antes de abrir a clientes |

## 7. La API

#### Convenciones
Express bajo `/api` en el mismo origen que la SPA. JSON en español (`snake_case`). Costos en micro-USD enteros; fechas ISO 8601 UTC. Sin versionado: el único cliente es la propia app. El navegador **lee** directo de Supabase con RLS (listas, detalle, avance); estas rutas son solo para escribir, cobrar o firmar enlaces.

#### Autenticación
`Authorization: Bearer <JWT de Supabase>`. El servidor lo verifica con `getClaims` y comprueba que el correo verificado esté en `CORREOS_PERMITIDOS`. El `usuario_id` sale siempre del token. La tarea programada usa `Authorization: Bearer $CRON_SECRET`.

#### Formato de error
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

#### Endpoints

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

#### Trabajo en segundo plano (workflow `anuncio`)
| Paso | Terceros | Idempotencia | Si falla |
|---|---|---|---|
| esperar decisión | — | token de hook `anuncio:<id>` | vence a los 8 días |
| `reservar` → `enviar` → `consultar` por pieza | APIMart, ElevenLabs | `gasto.clave_paso` | 429 espera; 2 fallas → modelo alterno con nuevo «sí»; duda → `dudoso` y nuevo «sí» (`cobro_dudoso`) |
| copiar a Storage | — | ruta fija por escena | se reintenta |
| montar (Sandbox) y publicar | Vercel Sandbox | ruta `videos/.../1.mp4` y `publicar_version` | `error` + «Volver a montar» |

Cada llamada externa lleva tiempo límite (`AbortSignal`) y los pasos pagos no se reintentan por sí solos: decide el libro de gasto.

Esperas máximas: imagen 10 min, video 20, música 10; llamadas HTTP sueltas 60 s. Alternos (se confirman al probar el proveedor): video `gemini-omni-1.1-flash`, imagen `gpt-image-2.5-sunburst`, voz `eleven_flash_v2_5`, música ElevenLabs. Listas: máximo 50 por consulta, «Ver más» para seguir. Las fechas se guardan en UTC y se muestran en hora del equipo.

#### Webhooks entrantes
Ninguno en el MVP: APIMart se consulta con `sleep` + paso. `[Pospuesto]` usar sus webhooks firmados si la consulta resulta lenta.

#### Webhooks salientes
Ninguno.

#### CORS
Mismo origen: no se habilita CORS.

#### Observabilidad
Por petición: `requestId`, `usuario_id`, ruta, estado, duración. Por llamada paga: la fila de `gasto`. Nunca cuerpos, JWT, claves ni URL firmadas. Errores a los registros de Vercel; Sentry queda pospuesto.

## 8. Diseño visual

---
### masterplan/DESIGN.md · Fase 3 · Kads Studio
### Tokens fuente de verdad. El constructor los traduce a variables CSS; ningún color, tamaño
### ni duración fuera de aquí. Contraste calculado (WCAG 2.2): texto normal >= 4.5, grande e interfaz >= 3.
version: 1
color:
  modo: "sigue a prefers-color-scheme; sin selector manual en el MVP"
  claro:
    fondo: "#F3EEE3"
    superficie: "#FCFAF5"
    superficie2: "#E9E2D3"
    texto: "#16161A"
    textoSuave: "#5A564D"
    acento: "#7A5B22"
    acentoHover: "#634918"
    acentoTexto: "#7A5B22"
    sobreAcento: "#FCFAF5"
    acentoFondo: "#EFE4CC"
    exito: "#2F6B2A"
    exitoFondo: "#E2EEDC"
    aviso: "#8F4A0E"
    avisoFondo: "#F7E6D3"
    error: "#A3342A"
    errorFondo: "#F6E0DC"
    sobreError: "#FCFAF5"
    borde: "#D8D0BE"          # solo decorativo
    bordeControl: "#7F796C"
    foco: "#7A5B22"
  oscuro:
    fondo: "#16161A"
    superficie: "#1E1E23"
    superficie2: "#2A2A30"
    texto: "#F3EEE3"
    textoSuave: "#B4AEA2"
    acento: "#C9A66B"
    acentoHover: "#E2C690"
    acentoTexto: "#E2C690"
    sobreAcento: "#16161A"
    acentoFondo: "#322A1C"
    exito: "#8FBF7A"
    exitoFondo: "#22301F"
    aviso: "#E89A5C"
    avisoFondo: "#36261A"
    error: "#E58A7D"
    errorFondo: "#3A2220"
    sobreError: "#16161A"
    borde: "#34343B"          # solo decorativo
    bordeControl: "#7D786F"
    foco: "#E2C690"
  pares:            # principales; la tabla completa está en "Color"
    - { nombre: base,     claro: 15.60, oscuro: 15.60 }
    - { nombre: suave,    claro: 6.32,  oscuro: 8.18 }
    - { nombre: primario, claro: 6.01,  oscuro: 7.86 }
    - { nombre: peligro,  claro: 6.53,  oscuro: 7.10 }
tipografia:
  titulos: { familia: "Bricolage Grotesque", respaldo: "'Segoe UI', system-ui, sans-serif", pesos: [600, 700] }
  texto: { familia: "Instrument Sans", respaldo: "'Segoe UI', system-ui, sans-serif", pesos: [400, 500, 600] }
  mono: { familia: "ui-monospace", respaldo: "ui-monospace, monospace" }
  escala:                  # rem
    razon: 1.25
    xs: 0.75
    sm: 0.875
    base: 1
    lg: 1.25
    xl: 1.563
    "2xl": 1.953
    "3xl": 2.441
  interlineado: { titulos: 1.15, texto: 1.55 }
  medidaMaxima: "68ch"
espacio:
  base: 4
  pasos: [0, 4, 8, 12, 16, 24, 32, 48, 64, 96]
radio: { ninguno: 0, sm: 2, md: 4, lg: 8, completo: 9999 }
sombra:
  ninguna: "none"
  baja: "0 1px 2px rgb(0 0 0 / 0.16)"
  media: "0 8px 24px rgb(0 0 0 / 0.28)"
motion:
  duracion: { instantanea: 80, rapida: 150, media: 220, lenta: 300 }   # ms
  curva:
    salida: "cubic-bezier(0.2, 0.8, 0.2, 1)"     # elementos que aparecen
    entrada: "cubic-bezier(0.4, 0, 1, 1)"        # elementos que se van
    estandar: "cubic-bezier(0.2, 0, 0.2, 1)"
  reducido: "respeta prefers-reduced-motion: solo opacidad, sin desplazamientos ni giros"
rendimiento:
  LCP_ms: 2500
  INP_ms: 200
  CLS: 0.1
  jsInicial_kb_gzip: 170
---

### Sistema visual · Kads Studio

#### Dirección
**Preciso como una hoja de rodaje.** La referencia es el papeleo de una productora de cine: escenas
numeradas en una tira vertical y el presupuesto como un recibo que se firma antes de grabar.
La identidad es la del producto (grafito, marfil y dorado), sobria y plana. Se distingue de un panel
genérico porque sus dos piezas centrales son la **tira de escenas 9:16** y el **recibo de costo**,
no una rejilla de tarjetas con métricas.

Le habla a quien vende por internet en LATAM y no programa: una sola decisión por pantalla y el
dinero siempre a la vista.

##### Las dos piezas propias
- **Tira de escenas:** lista vertical; cada escena tiene a la izquierda un cuadro 9:16 con su número
  y a la derecha su texto. Antes de generar, el cuadro muestra solo el número sobre `superficie2`;
  después, la imagen de la escena. Se usa en Guion, Avance y Detalle.
- **Recibo de costo:** una columna de máximo 420 px, renglones «concepto ...... USD», línea divisora
  discontinua y total en `3xl` de Bricolage. Borde `borde`, sin sombra. Se usa en Costo y sí.

#### Color
Significados: **dorado** = acción principal y avance; **verde** = listo; **naranja** = necesita tu
atención; **rojo** = falló o se borra. El color nunca va solo: cada estado lleva texto e ícono.

El dorado claro de marca (`#C9A66B`) es acción en oscuro; en claro se usa la versión bronce
(`#7A5B22`) porque el original sobre marfil da 1,98:1.

##### Contraste calculado (WCAG 2.x)
| Par (texto / fondo) | Claro | Oscuro | Mínimo | Uso |
|---|---|---|---|---|
| texto / fondo | 15,60 | 15,60 | 4,5 | cuerpo |
| texto / superficie | 17,30 | 14,35 | 4,5 | paneles, campos |
| texto / superficie2 | 13,99 | 12,33 | 4,5 | hover secundario |
| textoSuave / fondo | 6,32 | 8,18 | 4,5 | ayudas, fechas |
| textoSuave / superficie | 7,01 | 7,52 | 4,5 | ayudas en paneles |
| textoSuave / superficie2 | 5,67 | 6,46 | 4,5 | deshabilitado |
| sobreAcento / acento | 6,01 | 7,86 | 4,5 | botón primario |
| sobreAcento / acentoHover | 8,06 | 10,92 | 4,5 | botón primario hover |
| acentoTexto / fondo | 5,42 | 10,92 | 4,5 | enlaces |
| acentoTexto / superficie | 6,01 | 10,05 | 4,5 | enlaces en paneles |
| acentoTexto / superficie2 | 4,87 | 8,64 | 4,5 | enlaces en filas hover |
| acentoTexto / acentoFondo | 4,97 | 8,57 | 4,5 | etiqueta «En marcha» |
| texto / acentoFondo | 14,30 | 12,23 | 4,5 | aviso informativo |
| exito / fondo | 5,57 | 8,51 | 4,5 | confirmaciones |
| exito / superficie | 6,18 | 7,83 | 4,5 | confirmaciones en paneles |
| exito / exitoFondo | 5,37 | 6,55 | 4,5 | etiqueta «Listo» |
| texto / exitoFondo | 15,03 | 12,02 | 4,5 | aviso de éxito |
| aviso / fondo | 5,75 | 7,91 | 4,5 | advertencias |
| aviso / superficie | 6,38 | 7,28 | 4,5 | advertencias en paneles |
| aviso / avisoFondo | 5,46 | 6,35 | 4,5 | etiqueta «Falta tu sí» |
| texto / avisoFondo | 14,79 | 12,53 | 4,5 | aviso de nuevo sí |
| error / fondo | 5,89 | 7,10 | 4,5 | errores de campo |
| error / superficie | 6,53 | 6,53 | 4,5 | errores en paneles |
| error / errorFondo | 5,39 | 5,78 | 4,5 | etiqueta «No se pudo» |
| texto / errorFondo | 14,28 | 12,70 | 4,5 | aviso de error |
| sobreError / error | 6,53 | 7,10 | 4,5 | botón de peligro |
| bordeControl / fondo | 3,74 | 4,11 | 3 | campos, casillas |
| bordeControl / superficie | 4,15 | 3,78 | 3 | campos en paneles |
| bordeControl / superficie2 | 3,35 | 3,25 | 3 | campos deshabilitados |
| foco / fondo | 5,42 | 10,92 | 3 | anillo de foco |
| foco / superficie | 6,01 | 10,05 | 3 | anillo de foco |
| foco / superficie2 | 4,87 | 8,64 | 3 | anillo de foco |
| acento / superficie2 | 4,87 | 6,21 | 3 | barra de avance |

Decorativo, sin información (no exige mínimo): `borde` sobre `fondo` 1,33 claro y 1,46 oscuro.
Nunca se usa `borde` para delimitar un control.

Correcciones sobre la identidad de `docs/que-contiene.html`:
1. Dorado `#C9A66B` como texto sobre marfil (1,98) pasa a `#7A5B22` en claro.
2. Gris `#77736B` en texto pequeño sobre grafito (3,82) pasa a `#B4AEA2`.
3. `#34343B` como borde de control (1,46) pasa a `bordeControl`.

Reglas: no se baja la opacidad de un texto para «suavizarlo»; no se escribe texto encima de fotos ni
videos (va debajo o en una etiqueta de fondo sólido). El velo de los diálogos es negro al 60 % y no
lleva texto encima.

#### Tipografía
- **Bricolage Grotesque** (títulos, totales de dinero): ya es la voz de la marca.
- **Instrument Sans** (todo lo demás): compacta y clara en pantallas angostas; reemplaza a Inter.
- Se sirven desde la app (paquetes `@fontsource-variable`, verificar nombre al construir), solo
  subconjunto `latin`, `font-display: swap`. Sin pedidos a Google Fonts.

| Elemento | Nivel | Peso |
|---|---|---|
| Título de pantalla | `2xl` (móvil `xl`) | 700 titulos |
| Total del recibo | `3xl` | 700 titulos |
| Subtítulo | `lg` | 600 titulos |
| Cuerpo y campos | `base` (nunca menos en campos: iOS hace zoom) | 400 texto |
| Botón y etiqueta de campo | `base` / `sm` | 600 / 500 texto |
| Ayuda, fecha | `sm` | 400 texto |
| Número de escena, etiqueta de estado | `xs` | 600 texto |

Cifras de dinero y porcentajes con `font-variant-numeric: tabular-nums`. Sin MAYÚSCULAS sostenidas
en textos de más de dos palabras.

#### Espacio y ritmo
- Dentro de un componente: 8 o 12. Entre campos: 16. Entre bloques: 32. Arriba de pantalla: 24 móvil, 48 escritorio.
- Margen lateral: 16 móvil, 32 escritorio. Ancho máximo: 1040 px; formularios y recibo, 640 px.
- Listas como filas separadas por una línea `borde`, no como tarjetas sueltas.

#### Forma y profundidad
- `md` (4) en botones y campos; `lg` (8) en paneles y diálogos; `sm` (2) en etiquetas y cuadros de escena.
- `completo` solo para el indicador de carga y la foto de la cuenta.
- Plano por defecto: la jerarquía sale del color de superficie y del espacio. `sombra.media` solo en
  diálogos, menús y avisos flotantes; `sombra.baja` en la barra fija de acciones del móvil.

#### Movimiento
| Qué | Duración | Curva |
|---|---|---|
| Hover y presión | 80 a 150 ms | salida |
| Aparece diálogo, menú, aviso | 220 ms | salida |
| Se va | 150 ms | entrada |
| Barra de avance (`transform: scaleX`) | 300 ms | estandar |
| Cuadro de escena que llega (opacidad) | 220 ms | salida |

Solo se anima `transform` y `opacity`. Sin `transition: all`, sin confeti, sin animar cifras de
dinero. Con movimiento reducido: el indicador de carga se reemplaza por el texto «Cargando» y la
barra salta sin transición.

#### Componentes base
Base: shadcn/ui ajustado a estos tokens. Foco visible en todos: anillo de 2 px `foco` separado 2 px.
Alto táctil mínimo 44 px (botón primario 48 px).

| Componente | Variantes | Estados y notas |
|---|---|---|
| Botón | primario, secundario (borde `bordeControl`), texto, peligro | reposo; hover (primario `acentoHover`, secundario `superficie2`, texto subrayado, peligro subrayado); foco; activo (baja 1 px); deshabilitado (`superficie2` + `textoSuave`, con el motivo escrito al lado); cargando (indicador + texto en gerundio, mismo ancho, no se puede volver a tocar). Un solo primario por vista |
| Campo (texto, número, selector, área) | normal, con ayuda | reposo (`bordeControl`); hover (borde `texto`); foco; deshabilitado; error (borde `error` 2 px + ícono + mensaje ligado con `aria-describedby`) |
| Subida de fotos | zona + miniaturas | reposo, arrastrando (`acentoFondo`), foco, subiendo (avance por foto), error por foto, completo (8 de 8, deshabilitada). Botón «Quitar» visible siempre, no solo al pasar el cursor |
| Opción de estilo y de IA | grupo de selección única | reposo, hover, foco, elegida (borde `acento` 2 px + ícono de check + «Elegido»), deshabilitada («Disponible pronto») |
| Etiqueta de estado | Borrador, Guion (neutras: `superficie2` + `texto`); Falta tu sí, Vencido (aviso); En fila (neutra); Generando, Montando (acento); Listo (éxito); Rechazado (neutra); No se pudo (error) | siempre ícono + palabra; no es botón |
| Tira de escenas | editable, en vivo, lectura | cargando (renglones con forma), pendiente, generando, lista, error; la editable tiene foco por escena |
| Recibo de costo | inicial, nuevo sí | calculando, listo, desactualizado (total atenuado a `textoSuave` + «Calculando de nuevo») |
| Barra de avance | con porcentaje y etapa | en marcha, en pausa (aviso), completa (éxito) |
| Diálogo | confirmar | foco atrapado, `Esc` cierra, vuelve el foco a quien lo abrió; el botón enfocado al abrir es el que no hace daño |
| Aviso en la pantalla | info, éxito, aviso, error | ícono + qué pasó + qué hacer + acción |
| Aviso flotante | con «Deshacer» | dura 8 s, se pausa con foco o cursor |
| Vacío | por pantalla | título, una frase y un botón; sin ilustración genérica |
| Reproductor | video 9:16 nativo | sin autoplay, `preload="metadata"`, alto máximo 70 % de la pantalla |
| Navegación | barra superior (escritorio), barra inferior (móvil) | dos destinos: «Mis anuncios» y «Productos»; actual con línea `acento` + peso 600 + `aria-current` |

#### Iconos e imágenes
- Solo `lucide-react`, trazo 1,75, tamaños 16, 20 y 24. Ícono sin texto únicamente en cerrar y quitar, con `aria-label`.
- Las imágenes son las del usuario (fotos y escenas). Miniaturas en WebP o JPG al tamaño mostrado, con `width` y `height`, `loading="lazy"`.
- Sin ilustraciones de relleno. La muestra de cada estilo es texto más un cuadro 9:16 numerado hasta que exista un video de ejemplo propio.

#### No usar
- Degradados en fondos, botones o titulares (incluido violeta-azul).
- Héroe centrado con dos botones: «Entrar» va directo a la acción.
- Rejillas de tres tarjetas iguales y paneles de métricas inventadas.
- Emojis como íconos; destellos o varitas para decir «IA».
- Inter por defecto; un solo peso y tamaño para todo.
- Sombras difusas en todo, efecto vidrio y barras con desenfoque.
- Bordes en forma de píldora en botones, campos o etiquetas.
- Más de un botón primario por vista.
- «Crear con magia», «Potencia tus ventas», textos de relleno.
- Jerga en pantalla: «render», «task», «workflow», «tokens», «API», nombres de proveedores de imagen y voz, códigos de error.
- Estados vacíos de «No hay datos».
- Confeti o celebraciones al gastar o al terminar.
- Un «sí» preseleccionado, con temporizador o más escondido que el «no».
- Costos sin la sigla «USD» o junto al precio del producto sin decir cuál es cuál.

#### Presupuestos de rendimiento
Medidos en móvil (perfil de Lighthouse) en Entrar, Mis anuncios y Costo y sí.

| Métrica | Presupuesto | Cómo se mide |
|---|---|---|
| LCP | < 2,5 s | Lighthouse móvil en CI y en producción |
| INP | < 200 ms | Lighthouse y datos de campo |
| CLS | < 0,1 | Lighthouse (cuadros 9:16 y miniaturas reservan su espacio) |
| JS inicial | 170 KB gzip; cada pantalla en carga diferida | reporte del build |
| Fuentes | 2 familias, subconjunto latin, ≤ 90 KB en total | revisión del build |
| Imágenes | miniatura ≤ 60 KB; tamaño explícito | revisión |
| Video | no se descarga hasta que la persona le da reproducir o descargar | revisión de red |

## 9. Pantallas y estados

<!-- masterplan/EXPERIENCE.md · Fase 3 · masterplan:auditor-frontend verifica estos estados en la fase 7.
     Lo que va entre {llaves} es un dato que cambia. -->

#### Personas
| Persona | Quiere | Dispositivo |
|---|---|---|
| Dueño del MVP (uso personal) | Sacar anuncios de sus productos sin pagar de más | Computador y celular |
| Emprendedor de e-commerce en LATAM, no programa (prueba de usabilidad y después) | Llegar de una foto a un video publicable sin ayuda | Sobre todo celular |

Se diseña primero para 360 px de ancho.

#### Flujo principal
| # | La persona… | Pantalla | Éxito visible |
|---|---|---|---|
| 1 | Entra con Google o con enlace al correo | Entrar | Llega a Productos (primera vez) o a Mis anuncios |
| 2 | Crea su producto con fotos, precio, oferta y país | Producto nuevo | «Producto guardado.» |
| 3 | Elige el estilo | Estilo | Se crea el anuncio en borrador y pasa a Guion |
| 4 | Elige la IA, pide el guion y edita las escenas | Guion | 8 a 10 escenas editables |
| 5 | Ve el costo en USD y dice sí | Costo y sí | «Aprobado. Empezamos a hacer tu video.» |
| 6 | Ve el avance | Avance | Porcentaje y etapas en vivo hasta «Tu video está listo.» |
| 7 | Descarga el MP4 | Detalle del anuncio (desde Mis anuncios) | El archivo queda en su equipo |

Las pantallas 2 a 6 muestran arriba: «Producto · Estilo · Guion · Costo · Video», con la actual
marcada y «Paso {n} de 5» para lectores de pantalla.

#### Mapa de pantallas
```mermaid
flowchart TD
  entrar["/entrar"] -->|con productos o anuncios| mis["/anuncios"]
  entrar -->|primera vez| prods["/productos"]
  prods --> nuevo["/productos/nuevo y /productos/:id"]
  prods --> estilo["/productos/:id/estilo"]
  nuevo --> estilo
  estilo --> guion["/anuncios/:id/guion"]
  guion --> costo["/anuncios/:id/costo"]
  costo -->|sí| avance["/anuncios/:id/avance"]
  costo -->|no| detalle["/anuncios/:id"]
  avance -->|pide un nuevo sí| costo
  avance -->|listo o no se pudo| detalle
  mis --> detalle
  mis --> guion
  mis --> costo
  mis --> avance
  mis <--> prods
```

| Ruta | Pantalla | Acceso | Propósito |
|---|---|---|---|
| `/entrar` | Entrar | público | Iniciar sesión |
| `/productos` | Productos | con sesión | Lista y punto de partida de un anuncio |
| `/productos/nuevo`, `/productos/:id` | Producto nuevo o editar | con sesión, propio | Ficha y fotos |
| `/productos/:id/estilo` | Estilo | con sesión, propio | Elegir 1 de 3 |
| `/anuncios/:id/guion` | Guion | con sesión, propio | Escribir y editar escenas |
| `/anuncios/:id/costo` | Costo y sí | con sesión, propio | Aprobar o rechazar |
| `/anuncios/:id/avance` | Avance | con sesión, propio | Ver cómo va |
| `/anuncios` (`?ver=papelera`) | Mis anuncios | con sesión | Lista y papelera |
| `/anuncios/:id` | Detalle | con sesión, propio | Ver, descargar, borrar |

`/` lleva a `/entrar`, `/productos` o `/anuncios` según el caso. Si la ruta no corresponde al estado
del anuncio (por ejemplo `/costo` de uno listo), se redirige a la que sí. No hay roles.

#### Estados por pantalla

##### Reglas comunes
- **Cargando:** renglones con la forma del contenido; el texto indicado se anuncia al lector de pantalla. A los 10 s se agrega «Está tardando más de lo normal.» con «Volver a intentar».
- **Sin sesión:** cualquier ruta privada redirige a `/entrar` con «Entra para seguir.» y, al entrar, vuelve a donde estaba.
- **Sin permiso:** algo que no existe o es de otra cuenta se ve igual, para no revelar nada.
- **Sin internet:** aviso fijo «Sin internet. Lo que ya está en marcha sigue. Vuelve a conectarte para ver los cambios.»

##### 1. Entrar
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Abriendo tu cuenta…» | ninguna |
| Vacío (inicial) | «Tu producto, convertido en video para vender.» / «Entra para empezar.» | «Entrar con Google» (primario); campo «Tu correo» + «Enviarme el enlace» |
| No invitada | «Esta cuenta no está invitada. Pide acceso a quien administra Kads Studio.» | «Entrar con otra cuenta» |
| Aviso | «Al entrar aceptas que guardemos tu correo y las fotos que subas para hacer tus videos.» (enlace «Privacidad») | ninguna |
| Error | Correo mal escrito: «Escribe un correo completo, como nombre@correo.com.» Envío fallido: «No pudimos enviar el enlace. Espera un minuto y vuelve a intentar.» Google: «No pudimos entrar con Google. Intenta de nuevo o usa tu correo.» | Reintentar |
| Sin permiso | Enlace vencido o usado: «Ese enlace ya no sirve. Pide uno nuevo.» Ruta privada: «Entra para seguir.» | «Enviarme otro enlace» |
| Éxito | «Revisa tu correo. Enviamos un enlace a {correo}. Ábrelo en este mismo equipo y navegador.» | «Cambiar el correo»; «Enviar de nuevo» (se activa a los 60 s) |

##### 2. Productos
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tus productos…» | ninguna |
| Vacío | «Todavía no tienes productos.» / «Empieza con el que más quieras vender. Ten a mano sus fotos y su precio.» | «Crear mi primer producto» |
| Error | «No pudimos cargar tus productos. Revisa tu internet y vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «Entra para ver tus productos.» | «Entrar» |
| Éxito | Filas: foto, nombre, «{precio} {moneda} · {país}» | «Crear anuncio» por fila; «Editar»; «Nuevo producto» (primario de la vista; el de cada fila es secundario) |

##### 3. Producto nuevo o editar
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando el producto…»; al subir: «Subiendo foto {n} de {total}…»; al guardar: «Guardando…» | botón bloqueado |
| Vacío | Zona de fotos: «Agrega al menos 1 foto. Te salen mejores videos con 4 o 5 desde ángulos distintos.» / «JPG, PNG o WebP, hasta 10 MB cada una. Máximo 8.» | «Elegir fotos» (abre cámara o galería) |
| Error | Guardar: «No pudimos guardar. Lo que escribiste sigue aquí. Vuelve a intentar.» Foto: «{archivo} pesa más de 10 MB. Usa una más liviana.» / «{archivo} no es JPG, PNG ni WebP. Cambia el formato y vuelve a subirla.» / «No se pudo subir {archivo}. Toca «Reintentar».» / «Ya tienes 8 fotos. Quita una para agregar otra.» | «Reintentar», «Quitar» |
| Sin permiso | «No encontramos este producto.» | «Ir a mis productos» |
| Éxito | «Producto guardado.» | Nuevo: pasa a Estilo. Editar: vuelve a Productos |

Campos, en este orden: fotos, «Nombre del producto», «País donde lo vendes», «Precio en ese país»
(muestra la moneda del país, p. ej. COP), «Tu oferta» (ejemplo: «Tratamiento completo x3 con envío
gratis»). Botón: «Guardar y elegir estilo» o «Guardar cambios».

Editar ofrece «Borrar producto»: «¿Borrar este producto? Deja de aparecer en tu lista.» con «Sí, borrar» / «Conservar». Con anuncios en marcha: «No se puede borrar mientras se hace un video suyo.»

##### 4. Estilo
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando los estilos…»; al continuar: «Creando tu anuncio…» | botón bloqueado |
| Vacío | Nada elegido: «¿Cómo quieres que se vea el video de {producto}?» / «Elige un estilo para continuar.» | «Continuar» deshabilitado |
| Error | «No pudimos crear el anuncio. No se cobró nada. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «No encontramos este producto.» | «Ir a mis productos» |
| Éxito | Pasa a Guion con «Anuncio creado.» | automático |

Opciones:
- **UGC:** «Una persona habla a cámara y recomienda tu producto.»
- **Realista con narrador:** «Escenas que parecen grabadas con celular y una voz cercana que cuenta un cambio.»
- **Esqueleto:** «Un esqueleto 3D muestra qué le pasa al cuerpo. El formato viral.»

Mientras un estilo no tenga su guía, se muestra deshabilitado con «Disponible pronto». Debajo:
«Todos duran cerca de 1 minuto, con subtítulos y música.»

##### 5. Guion
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | Abrir: «Cargando tu guion…». Escribiendo: «{IA} está escribiendo el guion. Puede tardar un minuto.» Guardando: «Guardando y calculando el costo…» | botón bloqueado |
| Vacío | «Aún no hay guion.» / «Elige quién lo escribe. Cuesta como máximo USD {tope}. Todavía no se crea ninguna imagen, voz ni video.» | Selector «Claude, GPT, Grok, Gemini» (una marcada «Sugerida»); «Sí, escribir el guion (máx. USD {tope})» |
| Límite de texto | «La escena {n} tiene {x} letras de más.» / «El guion quedó muy corto para un video de 1 minuto.» | corregir |
| Error | «No pudimos escribir el guion. Intenta de nuevo o elige otra IA.» Guardar: «No pudimos guardar tus cambios. Siguen aquí; vuelve a intentar.» Escena vacía: «Escribe lo que se dice en la escena {n}.» | «Intentar de nuevo» (muestra otra vez el tope), «Guardar de nuevo» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | «Tu guion está listo. {n} escenas. Lo escribió {IA}.» Con respaldo: «{IA pedida} no respondió, así que lo escribió {IA usada}.» Al guardar: «Cambios guardados.» | «Guardar y ver el costo» (primario) |

Cada escena: «Escena {n}», campo «Lo que se dice» (editable) y, plegado, «Lo que se ve» (solo
lectura). Secundario: «Escribir otro guion», con confirmación «Se reemplaza el guion actual, con
tus cambios. Cuesta como máximo USD {tope}.» y botones «Sí, escribir otro» / «Conservar este».

El «sí» de este paso es el toque en el botón que dice el precio. Si la IA elegida falla, el respaldo
solo se usa si cabe en ese máximo.

##### 6. Costo y sí
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Calculando el costo…»; al aprobar: «Guardando tu respuesta…» | ambos botones bloqueados |
| Vacío | Sin guion: «Primero necesitas un guion para saber cuánto cuesta.» | «Ir al guion» |
| Error | Cálculo: «No pudimos calcular el costo. No se cobró nada. Vuelve a intentar.» Respuesta: «No pudimos guardar tu respuesta. No se empezó nada. Vuelve a intentar.» Precio cambiado: «El costo cambió a USD {total}. Revísalo y responde de nuevo.» Tope: «Hoy (o este mes) ya llegaste al máximo de gasto de USD {tope}. No se empezó nada.» | «Volver a intentar»; con tope, «Ver mis anuncios» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | Sí: «Aprobado. Empezamos a hacer tu video.» No: «Listo. No se va a generar nada.» | Sí: va a Avance. No: va a Detalle |

**Recibo** (título «Lo que cuesta este video»):

| Renglón | Valor |
|---|---|
| Imágenes ({n}) | USD {x} |
| Clips de video ({n}) | USD {x} |
| Voz | USD {x} |
| Efectos de sonido | USD {x} |
| Música de fondo | USD {x} |
| Escritura del guion (ya usada) | USD {x} |
| **Total** | **USD {total}** |

Debajo: «Es un estimado. Si fuera a costar más de 10 % por encima, paramos y te preguntamos.» /
«No se genera nada hasta que digas sí. Tienes hasta el {fecha} para responder.»
Botones, del mismo tamaño y visibles juntos: «Sí, hacer el video por USD {total}» (primario) y
«No, no hacerlo» (secundario). Enlace: «Cambiar el guion».

«No» pide confirmación: «¿No hacer este video? El anuncio quedará como rechazado.» con
«Sí, rechazar» / «Volver al costo».

###### Nuevo «sí» (la misma pantalla, con aviso arriba)
| Motivo | Aviso exacto |
|---|---|
| Cambio de modelo | «Necesitamos tu sí otra vez. El sistema que hace {las imágenes / los videos / la voz / la música} falló dos veces. Podemos seguir con uno parecido y el precio cambia. Todo está en pausa.» |
| Cobro dudoso | «No sabemos si una pieza ya se cobró. Si la pedimos otra vez, puede que la pagues dos veces. Todo está en pausa.» |
| Reanudar | «Faltan algunas piezas. Solo pagas lo que falta.» |
| Sobrecosto de más de 10 % | «Necesitamos tu sí otra vez. Terminar este video cuesta más de lo que aprobaste. Paramos antes de cobrar más.» |

| Renglón | Valor |
|---|---|
| Habías aprobado | USD {aprobado} |
| Ya se gastó | USD {gastado} |
| Falta por gastar | USD {falta} |
| **Nuevo total** | **USD {nuevo}** |

Botones: «Sí, seguir. Nuevo total: USD {nuevo}» y «No seguir». Confirmación del no: «¿Parar aquí?
Ya se gastaron USD {gastado} y no habrá video.» con «Sí, parar» / «Volver».
Con cambio de modelo, además: «Antes: {modelo anterior}. Ahora: {modelo propuesto}.»

##### 7. Avance
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Buscando cómo va tu video…» | ninguna |
| Vacío | Recién aprobado, 0 %: «Ya recibimos tu sí. Estamos por empezar.» En fila: «Tu video está en fila. Ya tienes 10 en marcha; este empieza cuando termine uno.» | «Ver mis anuncios» |
| Error | Falla: «No pudimos terminar este video. {mensaje claro}. Se gastaron USD {gastado}.» Conexión: «Perdimos la conexión en vivo. Tu video sigue haciéndose.» | «Ver el detalle»; «Actualizar» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | «Tu video está listo.» | «Ver y descargar» |

En marcha: porcentaje, etapa actual y lista (varias pueden ir a la vez), cada una con «Pendiente»,
«En marcha» o «Lista»: «Imágenes ({n} de {total})», «Clips de video ({n} de {total})», «Voz»,
«Música y sonidos», «Unir todo y poner subtítulos». Texto fijo: «Puede tardar varios minutos. Puedes
cerrar esta página: el video sigue y lo encuentras en Mis anuncios.» Si un paso se repite solo:
«Algo falló y lo estamos intentando de nuevo.» Gasto: «Aprobado: USD {aprobado} · Gastado: USD {gastado}».

##### 8. Mis anuncios (y Papelera)
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tus anuncios…» | ninguna |
| Vacío | «Aún no tienes anuncios.» / «Elige un producto y haz el primero.» Papelera: «La papelera está vacía. Lo que borres se guarda aquí 30 días.» | «Crear anuncio»; «Volver a mis anuncios» |
| Error | «No pudimos cargar tus anuncios. Vuelve a intentar.» Restaurar: «No pudimos recuperarlo. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «Entra para ver tus anuncios.» | «Entrar» |
| Éxito | Filas: miniatura 9:16, producto, estilo, fecha, etiqueta de estado. Al recuperar: «Anuncio recuperado.» | Tocar la fila; «Crear anuncio» (lleva a Productos); pestañas «Mis anuncios» / «Papelera» |

Orden: primero «Falta tu sí», luego en marcha, luego el resto por fecha.

##### 9. Detalle del anuncio
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tu anuncio…»; al bajar: «Preparando la descarga…» | botón bloqueado |
| Vacío | Sin video: según la tabla de estados de abajo. Video borrado por antigüedad: «Este video ya no está disponible. Guardamos los videos 30 días.» | «Crear otro anuncio» |
| Error | Ver: «No pudimos abrir el video. Vuelve a intentar.» Descarga: «No se pudo descargar. Toca de nuevo para crear un enlace nuevo.» Borrar: «No pudimos moverlo a la papelera. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | Reproductor, «Versión 1 · {duración} · Vertical 1080×1920», «Disponible hasta el {fecha}.» Al bajar: «Descarga iniciada. Búscalo en tus descargas o archivos.» Al borrar: «Movido a la papelera.» con «Deshacer» | «Descargar video» (primario); «Mover a la papelera» |

Muestra además «Aprobaste USD {aprobado} · Se gastó USD {gastado}» y el guion en solo lectura.
En la papelera: «Está en la papelera. Se borra el {fecha}.» con «Recuperar».

##### Estados del anuncio
| Estado | Etiqueta | Texto en el detalle o la fila | Acción y destino |
|---|---|---|---|
| borrador | «Borrador» | «Falta escribir el guion.» | «Seguir» → Guion |
| guion | «Guion» | «Revisa el guion y mira el costo.» | «Revisar guion» → Guion |
| por aprobar | «Falta tu sí» | «No se genera nada hasta que respondas. Tienes hasta el {fecha}.» | «Ver el costo» → Costo |
| en fila | «En fila» | «Empieza cuando termine otro de tus videos.» | «Ver avance» |
| generando | «Generando» | «Estamos creando imágenes, clips y sonido. {n} %» | «Ver avance» |
| montando | «Montando» | «Estamos uniendo todo y poniendo subtítulos. {n} %» | «Ver avance» |
| listo | «Listo» | «Tu video está listo.» | «Descargar video» |
| rechazado | «Rechazado» | «Dijiste que no. No se generó nada más.» | «Crear otro anuncio» → Estilo |
| vencido | «Vencido» | «Pasaron 8 días sin respuesta. No se generó nada más.» | «Crear otro anuncio» → Estilo |
| error | «No se pudo» | «No pudimos terminar este video. {mensaje claro}. Se gastaron USD {gastado}.» | «Continuar» (primario) → Costo o Avance; «Crear otro anuncio» → Estilo |

Rechazado, vencido y error pueden tener gasto previo (el guion, o partes ya generadas): el detalle
siempre muestra «Se gastó USD {gastado}».

#### Primera vez
Entra y cae en Productos vacío, con un solo botón: «Crear mi primer producto». Sin tutorial ni datos
de ejemplo; cada paso dice qué sigue y si cuesta. La primera acción con costo (escribir el guion)
muestra el precio en el botón.

#### Acciones destructivas
| Acción | Protección |
|---|---|
| Mover anuncio a la papelera | Sin diálogo; «Deshacer» 8 s y 30 días en la papelera. No disponible en fila, generando ni montando |
| Quitar una foto | «Deshacer» antes de guardar; no se puede dejar el producto sin fotos |
| Escribir otro guion | Confirmación (reemplaza y cuesta) |
| Rechazar el costo o no seguir | Confirmación |
| Salir con cambios sin guardar | «Tienes cambios sin guardar.» «Seguir editando» / «Salir sin guardar» |

#### Formularios
- Se valida al salir de cada campo y al enviar; el error desaparece al corregir.
- Al enviar con errores: resumen arriba «Faltan {n} datos para continuar.» y foco en el primer campo con error.
- El botón no se bloquea antes de tocarlo por datos faltantes (así dice qué falta). Se bloquea mientras envía.
- Doble envío: botón bloqueado y el servidor trata la repetición como la misma orden; nunca dos cobros.

| Campo | Mensaje |
|---|---|
| Fotos | «Agrega al menos 1 foto del producto.» |
| Nombre | «Escribe el nombre del producto.» |
| País | «Elige el país donde lo vendes.» |
| Precio | «Escribe el precio, solo números y mayor que cero.» |
| Oferta | «Escribe tu oferta. Si no hay, pon «Sin oferta».» |

#### Móvil
- Barra inferior fija con «Mis anuncios» y «Productos»; en los pasos del anuncio se oculta y queda «Atrás».
- La acción principal va en una barra fija abajo, al alcance del pulgar; no tapa el campo enfocado.
- Costo y sí: los dos botones apilados a lo ancho; el total visible sin desplazarse en 360 × 640.
- Guion: la tira en una columna. En escritorio (1024 px o más) se suma a la derecha un resumen fijo con número de escenas y la acción.
- Detalle: video arriba, descarga justo debajo.
- Probar en Chrome y Safari de celular y en Chrome, Safari y Firefox de escritorio.

#### Accesibilidad
Objetivo WCAG 2.2 AA.
- **Teclado:** el flujo de 7 pasos se completa sin ratón. Sin atajos propios, para no aprobar un gasto por accidente; se usan `Tab`, `Shift+Tab`, `Enter`, `Espacio`, flechas en los grupos de opciones y `Esc` en diálogos y menús.
- **Al cambiar de pantalla:** el foco va al título (`h1`) y cambia el título de la pestaña («{pantalla} · Kads Studio»). Enlace «Saltar al contenido» primero.
- **Orden de foco:** navegación, título, pasos, contenido en orden visual, acción principal, acciones secundarias. En Costo y sí: título, aviso, recibo, fecha límite, «Sí», «No», «Cambiar el guion»; ningún botón recibe el foco solo.
- **Lectores de pantalla:** el recibo es una tabla con encabezados; las etiquetas de estado se leen como texto; cada escena es un grupo «Escena {n} de {total}»; las fotos se describen «Foto {n} de {producto}».
- **Anuncios en vivo:** `aria-live="polite"` al cambiar de etapa y cada 25 %; `role="alert"` para errores y para el nuevo «sí».
- **Barra de avance:** `role="progressbar"` con `aria-valuenow` y texto de la etapa.
- **Táctil:** objetivos de 44 × 44 px como mínimo, separados 8 px.
- **Video:** con subtítulos quemados, controles nativos y sin reproducción automática.
- **Zoom:** usable al 200 % y sin desplazamiento horizontal a 320 px. Movimiento reducido según `DESIGN.md`.

Cada `{mensaje claro}` sale de esta tabla:

| Causa | Mensaje |
|---|---|
| Proveedor caído o lento | «El sistema que crea las piezas no respondió» |
| Contenido rechazado | «El sistema no aceptó una imagen o un texto. Cambia la foto o la escena» |
| Montaje | «No pudimos unir las piezas» |
| Guion | «No pudimos escribir el guion» |
| Otra | «Algo falló de nuestro lado» |

#### Textos clave
Tono: de tú, frases cortas, sin jerga; cada error dice qué pasó y qué hacer. Dinero siempre como
«USD 4,20» (dos decimales, redondeando hacia arriba; menos de un centavo: «menos de USD 0,01»).

| Dónde | Texto |
|---|---|
| Título de Entrar | «Tu producto, convertido en video para vender.» |
| Botones principales | «Guardar y elegir estilo», «Continuar», «Guardar y ver el costo», «Sí, hacer el video por USD {total}», «Descargar video» |
| Promesa (bajo el costo) | «No se genera nada hasta que digas sí.» |
| Error genérico | «Algo falló de nuestro lado. Vuelve a intentar en un momento.» |
| Sesión vencida | «Tu sesión se cerró. Entra otra vez para seguir.» |
| Correo del enlace (asunto) | «Tu enlace para entrar a Kads Studio» |
| Correo del enlace (cuerpo) | «Toca el botón para entrar. Sirve una sola vez. Si no lo pediste, ignora este correo.» Botón: «Entrar» |
| Cerrar sesión | «Salir» |

No hay correos de aviso de video listo en el MVP: el aviso es la app.

#### Legibilidad para buscadores y agentes
Solo `/entrar` es pública: `lang="es"`, título «Entrar · Kads Studio», descripción «Crea videos para
vender tu producto.», un `h1`. Uso personal: `noindex`. Sin datos estructurados ni `llms.txt`.

#### Decisiones asumidas y preguntas abiertas
Asumido (se puede cambiar):
- La papelera es una pestaña de Mis anuncios, no una pantalla aparte.
- El guion se paga con un «sí» en el propio botón, con el máximo a la vista.
- Desde rechazado, vencido o error se crea un anuncio nuevo; no se reactiva el anterior.
- El país define la moneda del precio.
- Claro u oscuro según el equipo.

Resueltas:
- Voces: se configuran en `ELEVENLABS_VOCES` (una por defecto, sin selector en el MVP); el dueño las elige con muestras antes de generar de verdad.
- «Sí» del guion: `aprobacion.motivo = guion` (`datos.md`).
- Sobrecosto: motivo `sobrecosto` (`datos.md`).
- «En fila»: estado guardado `en_fila` (`datos.md`).
- «No» al nuevo «sí»: `rechazado`, sin entregar partes ni cobrar más.
- Vencido o rechazado: se crea un anuncio nuevo. Error: «Continuar» reutiliza lo hecho.
- Borrar producto: borrado suave desde «Producto nuevo o editar», con confirmación, si no hay anuncios en marcha.
- IA «Sugerida»: Claude.

## 10. Requisitos

**Capacidad:** anuncios · **Kit:** `masterplan:kit-frontend` · **Actualizado:** 2026-12-14

#### Propósito
Mis anuncios: avance en vivo, descarga y papelera.

#### Fuera de alcance
Publicar en Meta o TikTok desde la app.

#### Requisitos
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

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

**Capacidad:** aprobaciones · **Kit:** `masterplan:kit-pagos` · **Actualizado:** 2026-12-14

#### Propósito
Calcular el costo en USD, registrar el sí y no dejar gastar más de lo aprobado.

#### Fuera de alcance
Cobro de dinero, pasarelas y créditos.

#### Requisitos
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

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

**Capacidad:** cuentas · **Kit:** `masterplan:kit-auth` · **Actualizado:** 2026-12-14

#### Propósito
Entrar con Google o con enlace al correo; solo cuentas invitadas pueden gastar.

#### Fuera de alcance
Roles, contraseñas y cobro a terceros.

#### Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| AUTH-001 | CUANDO una persona invitada entra con Google EL SISTEMA DEBE crear o abrir su sesión y mostrar Productos la primera vez, o Mis anuncios si ya tiene | debe | `tests/e2e/entrar.spec.ts` |
| AUTH-002 | CUANDO una persona invitada pide el enlace al correo y lo abre EL SISTEMA DEBE abrir su sesión | debe | `src/modules/cuentas/cuentas.test.ts` |
| AUTH-003 | SI una petición a `/api/*` (salvo `/api/salud`) no trae un JWT válido ENTONCES EL SISTEMA DEBE responder 401 sin leer ni escribir datos | debe | `tests/api/auth.test.ts` |
| AUTH-004 | SI el correo verificado de la sesión no está en `CORREOS_PERMITIDOS` ENTONCES EL SISTEMA DEBE responder 403, no llamar a ningún proveedor y mostrar «Esta cuenta no está invitada» | debe | `tests/api/auth.test.ts` |
| AUTH-005 | CUANDO no hay sesión EL SISTEMA DEBE redirigir toda pantalla a Entrar | debe | `tests/e2e/entrar.spec.ts` |

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

**Capacidad:** generacion · **Kit:** `masterplan:kit-ia-media` · **Actualizado:** 2026-12-14

#### Propósito
Imágenes, clips, voz, música y efectos en paralelo sin repetir cobros.

#### Fuera de alcance
Regenerar una escena suelta y anuncios de imagen.

#### Requisitos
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

#### Preguntas abiertas
Ninguna. Las escenas habladas usan `skyreels-v4-std` con la voz de ElevenLabs; el español se comprueba con una prueba pagada que Alexander aprueba aparte.

#### Historial
Sin cambios.

**Capacidad:** guiones · **Kit:** `masterplan:kit-api` · **Actualizado:** 2026-12-14

#### Propósito
La IA elegida escribe el guion por escenas y la persona lo corrige.

#### Fuera de alcance
Modo BYOK, investigación de mercado y las 4 versiones con ganchos distintos.

#### Requisitos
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

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

**Capacidad:** montaje · **Kit:** `masterplan:kit-media` · **Actualizado:** 2026-12-14

#### Propósito
Unir escenas, voz, música, efectos y subtítulos en un MP4 vertical.

#### Fuera de alcance
Editor de video y 4 versiones por anuncio.

#### Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| MON-001 | CUANDO todas las piezas están listas EL SISTEMA DEBE producir un MP4 H.264 + AAC 1080×1920 cuya duración es la suma de las escenas (±1 s) | debe | `tests/montaje/montaje.test.ts` (ffprobe) |
| MON-002 | EL SISTEMA DEBE quemar subtítulos sincronizados con la voz e incluir música de fondo y efectos | debe | `tests/montaje/montaje.test.ts` y revisión visual |
| MON-003 | SI el montaje falla ENTONCES EL SISTEMA DEBE reintentarlo sin volver a generar piezas ni cobrar, y tras el último intento dejar el anuncio en `error` con un botón «Continuar» | debe | `tests/flujo/montaje-fallo.test.ts` |
| MON-004 | EL SISTEMA DEBE montar sin entregar ninguna clave de proveedor ni la clave secreta de Supabase a la máquina de montaje (solo enlaces firmados) | debe | `tests/montaje/entorno.test.ts` |
| MON-005 | CUANDO el MP4 está listo EL SISTEMA DEBE subirlo a `videos`, crear la versión 1 y marcar el anuncio `listo` | debe | `tests/flujo/completo.test.ts` |

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

**Capacidad:** productos · **Kit:** `masterplan:kit-datos` · **Actualizado:** 2026-12-14

#### Propósito
Guardar la ficha del producto y sus fotos.

#### Fuera de alcance
Catálogos, variantes y varios precios por producto.

#### Requisitos
| ID | Requisito | Prioridad | Verificación |
|---|---|---|---|
| PROD-001 | CUANDO la persona guarda nombre, precio, oferta, país y de 1 a 8 fotos EL SISTEMA DEBE crear el producto y mostrarlo en su lista al recargar | debe | `src/modules/productos/productos.test.ts` |
| PROD-002 | SI falta el nombre o no hay ninguna foto ENTONCES EL SISTEMA DEBE no guardar y decir qué falta | debe | `src/modules/productos/productos.test.ts` |
| PROD-003 | SI un archivo no es JPG, PNG o WebP (por contenido, no por extensión) o pesa más de 10 MB ENTONCES EL SISTEMA DEBE rechazarlo con un mensaje claro | debe | `tests/api/productos.test.ts` |
| PROD-004 | CUANDO se pide una foto sin enlace firmado EL SISTEMA DEBE responder 400 o 403 | debe | `tests/api/productos.test.ts` |
| PROD-005 | CUANDO la cuenta B lee, edita o borra un producto o foto de la cuenta A EL SISTEMA DEBE no devolver datos ni cambiar nada | debe | `supabase/tests/aislamiento.test.sql` |
| PROD-006 | EL SISTEMA DEBE recomendar en la pantalla subir entre 4 y 5 fotos con ángulos distintos | debería | `tests/e2e/producto.spec.ts` |
| PROD-007 | CUANDO la persona borra un producto sin anuncios en marcha y confirma EL SISTEMA DEBE ocultarlo; con anuncios en marcha DEBE responder 409 y decirlo | debería | `tests/api/productos.test.ts` |

#### Preguntas abiertas
Ninguna.

#### Historial
Sin cambios.

## 11. Preparar todo

Antes de la primera tarea, en la raíz del proyecto:
```bash
git rev-parse --git-dir >/dev/null 2>&1 || git init
node masterplan/plano/copiar.mjs
git add -A && git commit -m "Plano y configuración del proyecto" && git tag mp-T00
```
El `.gitignore` va antes de cualquier commit con código; si una tarea lo crea, esa tarea va primero.

## 12. Orden de construcción

30 tareas en 13 olas. Las de una misma ola no dependen entre sí; aun así, si construyes solo, hazlas en este orden.

### T01 · Proyecto base y comprobaciones de calidad
Ola 1

**Hacer.** git init. Un solo package.json con las versiones exactas de proyecto.json, Node 24. Scripts dev, build, lint, typecheck, test, test:e2e, db:test, db:types, mp:deriva y mp:modulos. Lint con los límites de módulos (kit-modulos). .gitignore con .env*, .workflow-data y dist; .gitattributes con eol=lf.
Archivos: `package.json`, `tsconfig.json`, `eslint.config.js`, `.gitattributes`, `.gitignore`

**Hecho cuando.**
- CUANDO se corren lint, typecheck y test en un clon limpio EL SISTEMA DEBE salir con código 0
- CUANDO un archivo fuera de datos/ o src/ia/ importa el SDK de la base o de un modelo EL SISTEMA DEBE fallar el lint

**Verificar** (cada comando debe salir 0):
```bash
npm install
npm run lint
npm run typecheck
npm test
```

**Checkpoint.**
```bash
git add -A && git commit -m "T01: Proyecto base y comprobaciones de calidad" && git tag mp-T01
```
Punto de retorno si la siguiente tarea sale mal: el commit inicial.

### T02 · Prototipo que corre: pantalla, API y workflow
Ola 2 · depende de T01

**Hacer.** Consulta la documentación oficial de Workflow SDK y Nitro antes de escribir. Un proyecto con nitro() y workflow() en Vite: /api/** a Express, el resto a la SPA. /api/salud arranca un workflow de un paso con sleep corto. Si no integra, detente y reporta: el plan B son dos proyectos (ADR-003). index.html lleva una pantalla fija; main.tsx llega en T09.
Archivos: `vite.config.ts`, `index.html`, `server/app.ts`, `workflows/salud.ts`, `tests/api/salud.test.ts`

**Hecho cuando.**
- CUANDO se abre la raíz EL SISTEMA DEBE mostrar la pantalla de la app
- CUANDO se llama a GET /api/salud EL SISTEMA DEBE responder 200 con {"ok":true} y completar el workflow de un paso
- CUANDO se pide una ruta /api que no existe EL SISTEMA DEBE responder 404 y no la pantalla

**Verificar** (cada comando debe salir 0):
```bash
npm run build
npx vitest run tests/api/salud.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T02: Prototipo que corre: pantalla, API y workflow" && git tag mp-T02
```
Punto de retorno si la siguiente tarea sale mal: `mp-T01`.

### T03 · Configuración validada y formato de error
Ola 2 · depende de T01

**Hacer.** Variables de seguridad.md con zod. MODO_PRUEBA vale 1 si falta. Sin CORREOS_PERMITIDOS nadie pasa. Errores con el sobre de api.md y requestId. .env.example solo con nombres.
Archivos: `src/shared/env.ts`, `src/shared/env.server.ts`, `src/shared/errores.ts`, `.env.example`, `src/shared/env.test.ts`

**Hecho cuando.**
- CUANDO falta una variable obligatoria EL SISTEMA DEBE no arrancar y nombrar cuál falta
- CUANDO MODO_PRUEBA no está definida EL SISTEMA DEBE tratarla como 1
- CUANDO ocurre un error no controlado EL SISTEMA DEBE responder el sobre INTERNO sin traza ni secretos

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/shared/env.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T03: Configuración validada y formato de error" && git tag mp-T03
```
Punto de retorno si la siguiente tarea sale mal: `mp-T02`.

### T04 · Tablas, permisos y aislamiento entre cuentas
Ola 2 · depende de T01 · requisitos PROD-004, PROD-005

**Hacer.** Las 7 tablas, índices, buckets y políticas tal como datos.md y seguridad.md (solo lectura para el navegador, permisos por columna). Semilla con cuentas A y B. Contra el proyecto de pruebas; en CI con Supabase local. Consulta la documentación actual de la CLI 3 antes (cambió lo remoto). db:test y las migraciones van contra DB_PRUEBAS_URL (--db-url), sin reiniciarla; db:types escribe supabase-tipos.ts.
Archivos: `supabase/config.toml`, `supabase/migrations/…`, `supabase/tests/aislamiento.test.sql`, `supabase/seed.sql`, `src/shared/supabase-tipos.ts`

**Hecho cuando.**
- CUANDO la cuenta B consulta filas de A en las 7 tablas EL SISTEMA DEBE devolver 0 filas
- CUANDO un anónimo o una cuenta intenta insertar, actualizar o borrar desde el navegador EL SISTEMA DEBE rechazarlo
- CUANDO se aplican las migraciones desde cero EL SISTEMA DEBE crear todo sin errores

**Verificar** (cada comando debe salir 0):
```bash
npm run db:test
npm run db:types
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T04: Tablas, permisos y aislamiento entre cuentas" && git tag mp-T04
```
Punto de retorno si la siguiente tarea sale mal: `mp-T03`.

### T05 · Funciones atómicas de gasto, aprobación y fila
Ola 3 · depende de T04 · requisitos APR-003, APR-007, APR-008, GEN-002

**Hacer.** Las funciones de datos.md › Operaciones atómicas (aprobar_guion, registrar/decidir/vencer_aprobacion, reservar/cerrar_gasto, arrancar/tomar_siguiente, guardar_guion, publicar_version, borrar_producto). security invoker, solo service_role.
Archivos: `supabase/migrations/…_funciones.sql`, `supabase/tests/gasto.test.sql`, `supabase/tests/aprobacion.test.sql`, `src/shared/supabase-tipos.ts`

**Hecho cuando.**
- CUANDO dos reservas simultáneas pasarían juntas el 10 % de margen EL SISTEMA DEBE aceptar solo una
- CUANDO se reserva dos veces la misma clave_paso EL SISTEMA DEBE devolver la misma fila sin sumar gasto
- CUANDO se decide dos veces una aprobación o pasa el tope diario o mensual EL SISTEMA DEBE rechazar la segunda o el sí

**Verificar** (cada comando debe salir 0):
```bash
npm run db:test
npm run db:types
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T05: Funciones atómicas de gasto, aprobación y fila" && git tag mp-T05
```
Punto de retorno si la siguiente tarea sale mal: `mp-T04`.

### T06 · Módulos, rutas montadas e integración continua
Ola 3 · depende de T02, T03 · requisitos ANU-007

**Hacer.** Crea los 7 módulos con modulo nuevo. Cada uno exporta un router vacío que server/app.ts ya monta, para que las tareas siguientes no toquen ese archivo. CI: lint, typecheck, test, db:test con Supabase local, build, mp:modulos y mp:deriva. Cada index.ts exporta una pantalla provisional con nombre fijo (PantallaEntrar, PantallaProductos…).
Archivos: `src/modules/…/index.ts`, `src/modules/…/index.server.ts`, `server/app.ts`, `.github/workflows/ci.yml`

**Hecho cuando.**
- CUANDO se corre mp:modulos EL SISTEMA DEBE salir 0 sin importaciones internas entre módulos
- CUANDO un módulo importa la carpeta interna de otro EL SISTEMA DEBE fallar con código distinto de 0
- CUANDO se sube un cambio EL SISTEMA DEBE correr en CI las mismas comprobaciones que en local

**Verificar** (cada comando debe salir 0):
```bash
npm run mp:modulos
npm test
npm run build
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T06: Módulos, rutas montadas e integración continua" && git tag mp-T06
```
Punto de retorno si la siguiente tarea sale mal: `mp-T05`.

### T07 · Sesión e invitación en la API
Ola 4 · depende de T06 · módulo cuentas · requisitos AUTH-003, AUTH-004

**Hacer.** Guardia para todo /api salvo salud y cron: getClaims del JWT, correo verificado en CORREOS_PERMITIDOS, usuario_id solo del token. GET /api/yo.
Archivos: `src/modules/cuentas/logica/guardia.ts`, `src/modules/cuentas/index.server.ts`, `src/modules/cuentas/cuentas.test.ts`, `tests/api/auth.test.ts`

**Hecho cuando.**
- CUANDO llega una petición sin JWT válido EL SISTEMA DEBE responder 401 sin tocar datos
- CUANDO el correo no está invitado EL SISTEMA DEBE responder 403 sin llamar a ningún proveedor
- CUANDO el correo está invitado EL SISTEMA DEBE responder su correo en /api/yo

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/api/auth.test.ts src/modules/cuentas/cuentas.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T07: Sesión e invitación en la API" && git tag mp-T07
```
Punto de retorno si la siguiente tarea sale mal: `mp-T06`.

### T08 · Estilo visual base y componentes
Ola 4 · depende de T02 · requisitos ANU-007

**Hacer.** Tokens y componentes de DESIGN.md (Tailwind 4 y shadcn). Dinero como «USD 4,20» redondeando hacia arriba; menos de un centavo «menos de USD 0,01». Claro y oscuro según el equipo.
Archivos: `src/styles/tokens.css`, `src/shared/ui/…`, `src/shared/formato.ts`, `src/shared/formato.test.ts`

**Hecho cuando.**
- CUANDO se muestra un costo en micro-USD EL SISTEMA DEBE escribirlo en USD redondeado hacia arriba
- CUANDO el equipo está en modo oscuro EL SISTEMA DEBE usar los tokens oscuros de DESIGN.md
- CUANDO el monto falta o es negativo EL SISTEMA DEBE mostrar «—» sin romper la pantalla

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/shared/formato.test.ts
npm run lint
npm run typecheck
npm run build
```

**Checkpoint.**
```bash
git add -A && git commit -m "T08: Estilo visual base y componentes" && git tag mp-T08
```
Punto de retorno si la siguiente tarea sale mal: `mp-T07`.

### T12 · Guion con los cuatro modelos
Ola 4 · depende de T03 · módulo guiones · requisitos GUI-003, GUI-004, GUI-005, GUI-007, GUI-008

**Hacer.** Consulta la documentación actual de AI SDK 7 y AI Gateway. Salida estructurada de 8 a 10 escenas, 150 letras por escena y 700 a 1.050 en total; respaldo de la cadena; costo real por llamada; respuestas grabadas con MODO_PRUEBA. Guía UGC: la que entregue Alexander; si no hay, una provisional marcada así. guion.test.ts recorre evals/casos.jsonl.
Archivos: `src/ia/modelos.ts`, `src/ia/guion.ts`, `src/ia/guion.test.ts`, `src/ia/guias/ugc.md`, `evals/casos.jsonl`

**Hecho cuando.**
- CUANDO se pide el guion con cualquiera de los 4 modelos EL SISTEMA DEBE devolver escenas que cumplen el esquema y el modelo que respondió
- CUANDO el modelo elegido falla EL SISTEMA DEBE usar el respaldo y registrarlo
- CUANDO la salida no cumple el esquema dos veces EL SISTEMA DEBE devolver un error con mensaje claro

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/ia/guion.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T12: Guion con los cuatro modelos" && git tag mp-T12
```
Punto de retorno si la siguiente tarea sale mal: `mp-T08`.

### T30 · Preparar las pruebas de navegador y de API
Ola 4 · depende de T04, T06

**Hacer.** Playwright con webServer, baseURL y navegadores instalados (Chromium, Firefox, WebKit, móvil). Sesión de prueba: cuentas con contraseña creadas en el proyecto de PRUEBAS con la clave secreta, incluidas en CORREOS_PERMITIDOS; nunca en producción. MODO_PRUEBA=1 siempre.
Archivos: `playwright.config.ts`, `tests/e2e/sesion.ts`, `tests/api/sesion.ts`

**Hecho cuando.**
- CUANDO corre una prueba de navegador o de API EL SISTEMA DEBE iniciar sesión con la cuenta de prueba sin Google ni correo
- CUANDO las variables apuntan a producción EL SISTEMA DEBE negarse a crear la sesión y fallar

**Verificar** (cada comando debe salir 0):
```bash
npx playwright install
npx playwright test --list --pass-with-no-tests
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T30: Preparar las pruebas de navegador y de API" && git tag mp-T30
```
Punto de retorno si la siguiente tarea sale mal: `mp-T12`.

### T09 · Entrar y rutas protegidas
Ola 5 · depende de T07, T08, T30 · módulo cuentas · requisitos AUTH-001, AUTH-002, AUTH-005

**Hacer.** Google y enlace al correo con los estados de EXPERIENCE.md › Entrar, incluido «no invitada» y el aviso de privacidad. main.tsx declara TODAS las rutas del mapa apuntando a la pantalla provisional de cada módulo, para que las tareas de pantalla no lo toquen.
Archivos: `src/modules/cuentas/ui/Entrar.tsx`, `src/shared/supabase.ts`, `src/app/main.tsx`, `index.html`, `tests/e2e/entrar.spec.ts`

**Hecho cuando.**
- CUANDO no hay sesión EL SISTEMA DEBE redirigir cualquier ruta privada a Entrar
- CUANDO entra una cuenta invitada por primera vez EL SISTEMA DEBE llevarla a Productos
- CUANDO la cuenta no está invitada EL SISTEMA DEBE decirlo y ofrecer entrar con otra

**Verificar** (cada comando debe salir 0):
```bash
npx playwright test tests/e2e/entrar.spec.ts
npm run lint
npm run typecheck
npm run build
npx vitest run tests/api/salud.test.ts
```

**Checkpoint.**
```bash
git add -A && git commit -m "T09: Entrar y rutas protegidas" && git tag mp-T09
```
Punto de retorno si la siguiente tarea sale mal: `mp-T30`.

### T10 · API de productos y subida de fotos
Ola 5 · depende de T05, T07 · módulo productos · requisitos PROD-001, PROD-002, PROD-003, PROD-007, PROD-004

**Hacer.** Rutas de productos de api.md con contrato zod exportado por el módulo, URL firmada de subida y comprobación de los primeros bytes. Borrado suave.
Archivos: `src/modules/productos/index.server.ts`, `src/modules/productos/logica/producto.ts`, `src/modules/productos/datos/productos.ts`, `src/modules/productos/productos.test.ts`, `tests/api/productos.test.ts`

**Hecho cuando.**
- CUANDO se guarda un producto con 1 a 8 fotos válidas EL SISTEMA DEBE crearlo en la cuenta del token
- CUANDO un archivo no es JPG, PNG o WebP o pesa más de 10 MB EL SISTEMA DEBE rechazarlo con un mensaje claro y borrarlo
- CUANDO se borra un producto con anuncios en marcha EL SISTEMA DEBE responder 409

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/api/productos.test.ts src/modules/productos/productos.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T10: API de productos y subida de fotos" && git tag mp-T10
```
Punto de retorno si la siguiente tarea sale mal: `mp-T09`.

### T13 · Precios y cotización del anuncio
Ola 5 · depende de T03, T12 · módulo aprobaciones · requisitos APR-001, GUI-009

**Hacer.** Tabla de precios en micro-USD con fuente y fecha (evidencia/). Cotiza imágenes, clips (SkyReels en escenas habladas, Omni en las demás), voz, efectos, música y guion usado. Segundos estimados por letras/14, clip entre 3 y 15.
Archivos: `src/modules/aprobaciones/logica/precios.ts`, `src/modules/aprobaciones/logica/cotizar.ts`, `src/modules/aprobaciones/aprobaciones.test.ts`, `src/modules/aprobaciones/index.ts`

**Hecho cuando.**
- CUANDO se cotiza un guion EL SISTEMA DEBE devolver el desglose y un total igual a la suma
- CUANDO una escena no tiene precio conocido para su modelo EL SISTEMA DEBE fallar y no cotizar en cero

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/modules/aprobaciones/aprobaciones.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T13: Precios y cotización del anuncio" && git tag mp-T13
```
Punto de retorno si la siguiente tarea sale mal: `mp-T10`.

### T23 · Composición del video y subtítulos
Ola 5 · depende de T06 · módulo montaje · requisitos MON-001, MON-002

**Hacer.** Consulta la documentación de Remotion 4. 1080x1920, H.264+AAC, clips escalados desde 720p, voz, música baja bajo la voz, efectos y subtítulos desde los tiempos por carácter; menos de 50 MB. Prueba con archivos de muestra generados en la prueba. Los tiempos llegan como {letras, inicios_s, fines_s}. Usa el ffprobe que trae Remotion (npx remotion ffprobe).
Archivos: `montaje/Anuncio.tsx`, `montaje/raiz.tsx`, `montaje/subtitulos.ts`, `montaje/render.mjs`, `tests/montaje/montaje.test.ts`

**Hecho cuando.**
- CUANDO se monta con piezas de muestra EL SISTEMA DEBE producir un MP4 1080x1920 H.264 con audio
- CUANDO se mide su duración con ffprobe EL SISTEMA DEBE coincidir con la suma de las escenas con 1 segundo de margen
- CUANDO falta una pieza o está dañada EL SISTEMA DEBE fallar diciendo cuál es

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/montaje/montaje.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T23: Composición del video y subtítulos" && git tag mp-T23
```
Punto de retorno si la siguiente tarea sale mal: `mp-T13`.

### T11 · Pantallas de productos
Ola 6 · depende de T09, T10 · módulo productos · requisitos PROD-001, PROD-002, PROD-006

**Hacer.** Lista y formulario con los estados y textos de EXPERIENCE.md, pensados primero para celular. Lectura con RLS; escritura por la API.
Archivos: `src/modules/productos/index.ts`, `src/modules/productos/ui/Productos.tsx`, `src/modules/productos/ui/ProductoForm.tsx`, `tests/e2e/producto.spec.ts`

**Hecho cuando.**
- CUANDO la persona guarda un producto y recarga EL SISTEMA DEBE mostrarlo en su lista
- CUANDO falta el nombre o la foto EL SISTEMA DEBE no enviar y decir qué falta

**Verificar** (cada comando debe salir 0):
```bash
npx playwright test tests/e2e/producto.spec.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T11: Pantallas de productos" && git tag mp-T11
```
Punto de retorno si la siguiente tarea sale mal: `mp-T23`.

### T14 · API de anuncios y guion
Ola 6 · depende de T10, T12, T13 · módulo guiones · requisitos GUI-001, GUI-002, GUI-006, GUI-009, GUI-010

**Hacer.** Crear anuncio, cotizar guion, escribirlo (aprobar_guion, reservar, src/ia, cerrar, guardar) y editar escenas. Solo UGC tiene guía; los otros estilos salen «Pronto» y responden 400.
Archivos: `src/modules/guiones/index.server.ts`, `src/modules/guiones/logica/guion.ts`, `src/modules/guiones/datos/anuncios.ts`, `tests/api/guion.test.ts`, `tests/api/anuncios.test.ts`

**Hecho cuando.**
- CUANDO se escribe un guion EL SISTEMA DEBE registrar el sí con su máximo antes de llamar al modelo
- CUANDO el estilo no existe o no tiene guía EL SISTEMA DEBE responder 400 sin crear nada
- CUANDO se edita una escena después del primer sí de generación EL SISTEMA DEBE responder 409

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/api/guion.test.ts tests/api/anuncios.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T14: API de anuncios y guion" && git tag mp-T14
```
Punto de retorno si la siguiente tarea sale mal: `mp-T11`.

### T18 · Libro de gasto: pagar una sola vez
Ola 6 · depende de T05, T03 · módulo aprobaciones · requisitos GEN-002, GEN-003, GEN-004, APR-007

**Hacer.** Una función pagar(clave_paso, monto, llamada): reserva, marca enviado, llama, cierra. Si encuentra enviado sin respuesta queda dudoso y no reenvía. Devuelve el resultado guardado si ya está confirmado. Expórtala solo desde el index.server del módulo en T21.
Archivos: `src/modules/aprobaciones/logica/pagar.ts`, `src/modules/aprobaciones/datos/gasto.ts`, `tests/flujo/idempotencia.test.ts`, `tests/flujo/tope.test.ts`

**Hecho cuando.**
- CUANDO se repite un paso confirmado EL SISTEMA DEBE devolver lo guardado sin llamar
- CUANDO no se sabe si la llamada llegó EL SISTEMA DEBE marcarla dudoso y no reenviarla
- CUANDO el siguiente cobro pasaría el margen del 10 % EL SISTEMA DEBE no hacerlo y pedir un nuevo sí

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/flujo/idempotencia.test.ts tests/flujo/tope.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T18: Libro de gasto: pagar una sola vez" && git tag mp-T18
```
Punto de retorno si la siguiente tarea sale mal: `mp-T14`.

### T15 · Workflow del anuncio: esperar tu respuesta
Ola 7 · depende de T14 · módulo aprobaciones · requisitos APR-002, APR-004, APR-005, APR-006, APR-008

**Hacer.** Run por anuncio con token de hook anuncio:<id>: cotiza, crea la pendiente, espera hook contra sleep de 8 días. POST /api/aprobaciones/:id usa decidir_aprobacion y resumeHook. Sin generación todavía. Pruebas con @workflow/vitest.
Archivos: `workflows/anuncio.ts`, `src/modules/aprobaciones/index.server.ts`, `src/modules/aprobaciones/datos/aprobaciones.ts`, `tests/flujo/decision.test.ts`, `tests/api/aprobaciones.test.ts`

**Hecho cuando.**
- CUANDO dice no EL SISTEMA DEBE dejar el anuncio rechazado sin llamadas pagas
- CUANDO pasan 8 días EL SISTEMA DEBE marcarlo vencido
- CUANDO el costo mostrado ya no es el vigente o supera un tope EL SISTEMA DEBE rechazar el sí y explicar por qué

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/flujo/decision.test.ts tests/api/aprobaciones.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T15: Workflow del anuncio: esperar tu respuesta" && git tag mp-T15
```
Punto de retorno si la siguiente tarea sale mal: `mp-T18`.

### T16 · Pantallas de estilo y guion
Ola 7 · depende de T11, T14 · módulo guiones · requisitos GUI-001, GUI-002, GUI-006

**Hacer.** Pantallas 4 y 5 de EXPERIENCE.md: estilos, selector de IA con «Sugerida», botón con el máximo en USD, edición por escena con límite de letras.
Archivos: `src/modules/guiones/index.ts`, `src/modules/guiones/ui/Estilo.tsx`, `src/modules/guiones/ui/Guion.tsx`, `tests/e2e/guion.spec.ts`

**Hecho cuando.**
- CUANDO la persona pide el guion EL SISTEMA DEBE mostrar de 8 a 10 escenas editables
- CUANDO una escena pasa de 150 letras EL SISTEMA DEBE avisar cuántas sobran y no guardar

**Verificar** (cada comando debe salir 0):
```bash
npx playwright test tests/e2e/guion.spec.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T16: Pantallas de estilo y guion" && git tag mp-T16
```
Punto de retorno si la siguiente tarea sale mal: `mp-T15`.

### T19 · APIMart: imagen, video y música
Ola 7 · depende de T03, T12 · módulo generacion · requisitos GEN-008, GEN-009, GEN-010, GEN-007

**Hacer.** Primero el contraste: con la prueba pagada que Alexander apruebe, graba una respuesta real de imagen, Omni, SkyReels (labios en español) y Suno. Cliente con crear y consultar, fotos como referencia, tiempo límite y errores distinguidos (429, contenido, falla). Sin grabaciones reales, detente.
Archivos: `src/modules/generacion/datos/apimart.ts`, `src/modules/generacion/datos/apimart.test.ts`, `src/modules/generacion/datos/grabaciones/apimart.json`

**Hecho cuando.**
- CUANDO MODO_PRUEBA es 1 EL SISTEMA DEBE responder con las grabaciones sin salir a la red
- CUANDO APIMart responde 429 EL SISTEMA DEBE señalar espera y no falla
- CUANDO pide imagen o clip EL SISTEMA DEBE incluir las fotos del producto como referencia
- CUANDO la prueba pagada aprobada usa una voz en español EL SISTEMA DEBE entregar un clip con labios sincronizados, revisado por Alexander

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/modules/generacion/datos/apimart.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T19: APIMart: imagen, video y música" && git tag mp-T19
```
Punto de retorno si la siguiente tarea sale mal: `mp-T16`.

### T20 · ElevenLabs: voz y efectos
Ola 7 · depende de T03, T12 · módulo generacion · requisitos GEN-008

**Hacer.** Contraste con prueba aprobada y voces de ELEVENLABS_VOCES. TTS con marcas de tiempo (para subtítulos), efectos con eleven_text_to_sound_v3, costo de la cabecera. Sin grabaciones reales, detente.
Archivos: `src/modules/generacion/datos/elevenlabs.ts`, `src/modules/generacion/datos/elevenlabs.test.ts`, `src/modules/generacion/datos/grabaciones/elevenlabs.json`

**Hecho cuando.**
- CUANDO MODO_PRUEBA es 1 EL SISTEMA DEBE responder con las grabaciones sin salir a la red
- CUANDO genera voz EL SISTEMA DEBE devolver audio, duración y tiempos por carácter
- CUANDO ElevenLabs responde 401 o 5xx EL SISTEMA DEBE devolver un error distinguible sin exponer la clave

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/modules/generacion/datos/elevenlabs.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T20: ElevenLabs: voz y efectos" && git tag mp-T20
```
Punto de retorno si la siguiente tarea sale mal: `mp-T19`.

### T17 · Pantalla del costo y el sí
Ola 8 · depende de T15, T16 · módulo aprobaciones · requisitos APR-001, APR-003, APR-004

**Hacer.** Recibo de EXPERIENCE.md › Costo y sí, con avisos de nuevo sí, precio cambiado y tope.
Archivos: `src/modules/aprobaciones/ui/Costo.tsx`, `src/modules/aprobaciones/index.ts`, `tests/e2e/costo.spec.ts`

**Hecho cuando.**
- CUANDO hay un guion listo EL SISTEMA DEBE mostrar el desglose en USD y los botones de sí y no
- CUANDO toca sí dos veces EL SISTEMA DEBE registrar una sola decisión

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run src/modules/aprobaciones/aprobaciones.test.ts
npx playwright test tests/e2e/costo.spec.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T17: Pantalla del costo y el sí" && git tag mp-T17
```
Punto de retorno si la siguiente tarea sale mal: `mp-T20`.

### T21 · Generar las escenas en paralelo
Ola 8 · depende de T18, T19, T20, T15 · módulo generacion · requisitos GEN-001, GEN-006, GEN-009, GEN-011, GEN-012

**Hacer.** Por escena: voz, imagen, clip de los segundos del audio; personaje una sola vez y reutilizado; música y efectos. Todo pago pasa por pagar(). Máximo 4 imágenes, 4 clips, 3 voces a la vez. Copia a Storage antes de usar.
Archivos: `src/modules/generacion/logica/escena.ts`, `src/modules/generacion/index.server.ts`, `src/modules/aprobaciones/index.server.ts`, `tests/flujo/generacion.test.ts`, `tests/flujo/duracion.test.ts`

**Hecho cuando.**
- CUANDO se aprueba el costo en modo prueba EL SISTEMA DEBE dejar en Storage imagen, clip y voz de cada escena más música y efectos
- CUANDO el audio dura N segundos EL SISTEMA DEBE pedir un clip de N redondeado hacia arriba entre 3 y 15
- CUANDO hay escenas independientes EL SISTEMA DEBE generarlas a la vez sin pasar los máximos
- CUANDO una pieza no se puede copiar a Storage EL SISTEMA DEBE marcar la escena en error y no usar la URL del proveedor

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/flujo/decision.test.ts tests/api/aprobaciones.test.ts
npx vitest run tests/flujo/generacion.test.ts tests/flujo/duracion.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T21: Generar las escenas en paralelo" && git tag mp-T21
```
Punto de retorno si la siguiente tarea sale mal: `mp-T17`.

### T24 · Montar en Vercel Sandbox
Ola 8 · depende de T23 · módulo montaje · requisitos MON-003, MON-004, MON-005

**Hacer.** Consulta la documentación de Sandbox 5. Sandbox persistent:false, comando desprendido y consulta; recibe solo URL firmadas y sube el MP4 por una de subida. publicar_version. Prueba real de un render en la cuenta de Vercel; anota tiempo y costo. Si conviene @remotion/vercel, justifícalo.
Archivos: `src/modules/montaje/logica/sandbox.ts`, `src/modules/montaje/datos/videos.ts`, `src/modules/montaje/index.server.ts`, `tests/montaje/entorno.test.ts`, `tests/flujo/montaje-fallo.test.ts`

**Hecho cuando.**
- CUANDO se lanza el montaje EL SISTEMA DEBE no entregar ninguna clave a la máquina
- CUANDO el montaje falla EL SISTEMA DEBE reintentar sin generar piezas ni cobrar y al final dejar error
- CUANDO el MP4 está listo EL SISTEMA DEBE crear la versión 1 y marcar el anuncio listo

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/montaje/entorno.test.ts tests/flujo/montaje-fallo.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T24: Montar en Vercel Sandbox" && git tag mp-T24
```
Punto de retorno si la siguiente tarea sale mal: `mp-T21`.

### T22 · Fallas, modelo alterno y cobro dudoso
Ola 9 · depende de T21 · módulo generacion · requisitos GEN-004, GEN-005, GEN-013

**Hacer.** 429 espera; esperas máximas de api.md; dos fallas del mismo paso devuelven propuesta de modelo alterno con precio; dudoso devuelve pedido de nuevo sí. La escena informa; el workflow decide (T25).
Archivos: `src/modules/generacion/logica/fallas.ts`, `src/modules/generacion/logica/escena.ts`, `tests/flujo/fallas.test.ts`

**Hecho cuando.**
- CUANDO un paso falla 2 veces EL SISTEMA DEBE proponer el alterno con su precio sin usarlo todavía
- CUANDO llega un 429 EL SISTEMA DEBE esperar sin contarlo como falla
- CUANDO una tarea supera su espera máxima EL SISTEMA DEBE contarla como falla

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/flujo/generacion.test.ts tests/flujo/duracion.test.ts
npx vitest run tests/flujo/fallas.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T22: Fallas, modelo alterno y cobro dudoso" && git tag mp-T22
```
Punto de retorno si la siguiente tarea sale mal: `mp-T24`.

### T25 · Workflow completo: del sí al video
Ola 10 · depende de T15, T22, T24 · requisitos GEN-001, GEN-003, MON-005, ANU-006

**Hacer.** Une decisión, fila de 10, generación, nuevo sí (alterno, sobrecosto, dudoso, reanudar), montaje, progreso para Realtime y liberar el lugar. Cada paso idempotente; los pagos no se reintentan solos.
Archivos: `workflows/anuncio.ts`, `tests/flujo/completo.test.ts`, `tests/flujo/fila.test.ts`

**Hecho cuando.**
- CUANDO se aprueba en modo prueba EL SISTEMA DEBE terminar en listo con su MP4
- CUANDO el proceso se corta y se retoma EL SISTEMA DEBE no repetir pasos ni cobros
- CUANDO hay 10 en marcha EL SISTEMA DEBE dejar el siguiente en_fila y arrancarlo al liberarse un lugar

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/flujo/decision.test.ts tests/api/aprobaciones.test.ts
npx vitest run tests/flujo/completo.test.ts tests/flujo/fila.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T25: Workflow completo: del sí al video" && git tag mp-T25
```
Punto de retorno si la siguiente tarea sale mal: `mp-T22`.

### T26 · API de Mis anuncios, papelera y continuar
Ola 11 · depende de T25 · módulo anuncios · requisitos ANU-003, ANU-004, ANU-008, MON-003, GUI-011

**Hacer.** Rutas de api.md: continuar, papelera, restaurar, descarga (5 min) y archivos. Continuar monta sin cobrar o cotiza lo que falta. continuar también devuelve un guion fallido a borrador. Deja GET /api/cron/limpieza vacía.
Archivos: `src/modules/anuncios/index.server.ts`, `src/modules/anuncios/logica/anuncios.ts`, `workflows/reanudar.ts`, `tests/api/aislamiento.test.ts`, `tests/flujo/reanudar.test.ts`

**Hecho cuando.**
- CUANDO B pide un anuncio, versión o archivo de A EL SISTEMA DEBE responder 404
- CUANDO se continúa un anuncio en error EL SISTEMA DEBE reutilizar las piezas y cobrar solo lo que falte con un sí
- CUANDO manda un anuncio en marcha a la papelera EL SISTEMA DEBE responder 409
- CUANDO se toca «Intentar de nuevo» en un guion fallido EL SISTEMA DEBE devolver el anuncio a borrador

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/api/aislamiento.test.ts tests/flujo/reanudar.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T26: API de Mis anuncios, papelera y continuar" && git tag mp-T26
```
Punto de retorno si la siguiente tarea sale mal: `mp-T25`.

### T27 · Pantallas de avance, lista y descarga
Ola 12 · depende de T26, T17 · módulo anuncios · requisitos ANU-001, ANU-002, ANU-007

**Hacer.** Pantallas 7 a 9 de EXPERIENCE.md, con los mensajes por causa y «Continuar». Realtime sobre anuncio y escena, con lectura del estado al reconectar.
Archivos: `src/modules/anuncios/index.ts`, `src/modules/anuncios/ui/MisAnuncios.tsx`, `src/modules/anuncios/ui/Avance.tsx`, `src/modules/anuncios/ui/Detalle.tsx`, `tests/e2e/avance.spec.ts`

**Hecho cuando.**
- CUANDO el anuncio avanza EL SISTEMA DEBE actualizar la pantalla sin recargar
- CUANDO está listo EL SISTEMA DEBE permitir descargar el MP4
- CUANDO termina en error EL SISTEMA DEBE decir qué pasó, cuánto se gastó y ofrecer Continuar

**Verificar** (cada comando debe salir 0):
```bash
npx playwright test tests/e2e/avance.spec.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T27: Pantallas de avance, lista y descarga" && git tag mp-T27
```
Punto de retorno si la siguiente tarea sale mal: `mp-T26`.

### T28 · Limpieza diaria y cabeceras de seguridad
Ola 12 · depende de T26 · módulo anuncios · requisitos ANU-005

**Hacer.** GET /api/cron/limpieza con CRON_SECRET: 30 días, fotos huérfanas, aprobaciones vencidas y fila atascada. vercel.json: cron diario y cabeceras de seguridad.md.
Archivos: `src/modules/anuncios/index.server.ts`, `src/modules/anuncios/logica/limpieza.ts`, `src/modules/anuncios/datos/limpieza.ts`, `vercel.json`, `tests/api/limpieza.test.ts`

**Hecho cuando.**
- CUANDO un archivo o anuncio en papelera cumple 30 días EL SISTEMA DEBE borrarlo
- CUANDO llaman a la limpieza sin el secreto EL SISTEMA DEBE responder 401 sin borrar nada

**Verificar** (cada comando debe salir 0):
```bash
npx vitest run tests/api/limpieza.test.ts
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T28: Limpieza diaria y cabeceras de seguridad" && git tag mp-T28
```
Punto de retorno si la siguiente tarea sale mal: `mp-T27`.

### T29 · Recorrido completo y vista previa
Ola 13 · depende de T27 · requisitos ANU-002, ANU-007, MON-001

**Hacer.** E2E de los 7 pasos en MODO_PRUEBA en escritorio y celular (Chromium, Firefox, WebKit). Despliega vista previa en Kreoon (con permiso) y repite. Completa solo la sección «Comandos» del CLAUDE.md de Alexander. Documenta la tarea programada.
Archivos: `tests/e2e/flujo.spec.ts`, `CLAUDE.md`, `docs/trabajos.md`

**Hecho cuando.**
- CUANDO una persona invitada recorre los 7 pasos en modo prueba EL SISTEMA DEBE entregar el MP4 sin ningún gasto
- CUANDO se usa en un celular EL SISTEMA DEBE completar el recorrido sin desplazamiento horizontal
- CUANDO entra una cuenta no invitada EL SISTEMA DEBE mostrar que no está invitada y no dejar crear nada

**Verificar** (cada comando debe salir 0):
```bash
npm run test:e2e
npm test
npm run build
npm run lint
npm run typecheck
```

**Checkpoint.**
```bash
git add -A && git commit -m "T29: Recorrido completo y vista previa" && git tag mp-T29
```
Punto de retorno si la siguiente tarea sale mal: `mp-T28`.

## 13. Gate de cada ola

#### Gate rápido (al integrar cada ola)
```
npm run lint
npm run typecheck
npm test
```

#### Gate completo (antes de publicar)
```
npm ci
npm run lint
npm run typecheck
npm test
npm run db:test
npm run test:e2e
npm run build
npm run mp:modulos
npm run mp:deriva
npm audit --omit=dev
```
Todo sale 0. Las pruebas corren con `MODO_PRUEBA=1`: no gastan.

#### Preparación humana (Alexander)
| Antes de la ola | Qué |
|---|---|
| 2 | Proyecto de Supabase de pruebas (≈US$10/mes) en Kreoon y sus claves en `.env.local` |
| 4 | Google como proveedor de login en Supabase; correos invitados; clave de AI Gateway; guía de estilo UGC |
| 7 | Cuentas y claves de APIMart y ElevenLabs con límite de gasto; voces; «sí» a la prueba pagada |
| 8 | Proyecto de Vercel Pro en Kreoon conectado (la prueba real del montaje) |

#### Lista de lanzamiento (manual)
- Supabase de producción en Pro, con migraciones aplicadas antes del deploy y copia previa.
- Variables de producción, `MODO_PRUEBA=0`, URL de redirección de login.
- Restauración de una copia probada (`docs/restauracion.md`).
- `/api/salud` y un anuncio real con su «sí»; subirlo a Meta Ads y TikTok sin errores.
- Licencia de la música confirmada antes de publicar un anuncio.
- Aviso de privacidad publicado antes de que entren otras personas.
- Volver atrás: promover el deploy anterior en Vercel.

## 14. Cierre

El proyecto está terminado cuando:
- las 30 tareas tienen su tag `mp-<id>`;
- el gate de la última ola sale 0 sobre una copia limpia del repositorio: `node masterplan/bin/masterplan.mjs cierre` (clona a una carpeta temporal y corre ahí el gate rápido, sin cambiar de carpeta);
- el reporte final dice cuántas desviaciones y adivinanzas hubo. Con 0 y 0, el plano se sostuvo solo; si no, cada una es un arreglo del plano, no del código.
