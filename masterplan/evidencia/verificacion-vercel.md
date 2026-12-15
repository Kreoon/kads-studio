# Verificación Vercel · consultado 2026-12-14
Todas las URL se consultaron el 2026-12-14. Siglas: WS = https://workflow-sdk.dev/docs · VD = https://vercel.com/docs · NPM = https://registry.npmjs.org (vía `npm view`).

## 0. Versiones (NPM, tag latest)
| Paquete | Versión | Nota |
|---|---|---|
| workflow | 5.11.0 | publicada hoy 2026-12-14; 5.0.0 es del 2026-09-30 |
| @workflow/vite / @workflow/nitro | 5.0.24 | @workflow/nitro es dependencia de workflow |
| @workflow/vitest | 5.0.24 | mismo major que workflow (WS/testing) |
| nitro | 3.0.261211-rc | PRERELEASE (rc) aunque tenga el tag latest; es la única 3.x publicada como latest |
| @vercel/sandbox | 5.3.1 | |
| @remotion/vercel, remotion, @remotion/renderer | 4.0.550 | @remotion/vercel es "experimental" |
| ai | 7.1.5 | Node >=22; peer zod ^3.25.76 o ^4.1.8 |
| @ai-sdk/gateway | 4.0.167 | |
| express 5.3.0 · vite 8.4.3 · zod 4.6.7 · @vercel/blob 2.9.0 · @vercel/functions 4.0.1 | | |

## 1. Workflow SDK
### Integración
- Guía Express: `npm i workflow express nitro rollup`; Express no trae build, Nitro compila las directivas. WS/getting-started/express
- `nitro.config.ts`: `modules:["workflow/nitro"]`, `vercel:{entryFormat:"node"}`, `routes:{"/**":{handler:"./src/index.ts",format:"node"}}`; scripts `nitro dev` / `nitro build`. Misma URL.
- Guía Vite: `plugins:[nitro(), workflow()]` (de `nitro/vite` y `workflow/vite`), `nitro:{serverDir:"./"}`. WS/getting-started/vite
- Nitro detecta `index.html` y lo sirve como SPA en rutas sin handler. https://nitro.build/docs/renderer
- PROPUESTA (inferencia, NO VERIFICADA de punta a punta): un solo package.json; SPA en `index.html`+`src/`, Express en `server/app.ts` (export default), `workflows/*.ts`; `vite.config.ts` con `nitro(), workflow(), react()` y ruta solo `"/api/**"` hacia Express (con `"/**"` taparía la SPA). Probarlo como primer spike.
- En el proyecto Vercel activar "Enable access to System Environment Variables"; sin eso cae a Local World y toda ejecución falla. WS/deploying

### API (workflow 5.x)
- Directivas `"use workflow"` (orquestador) y `"use step"` (Node completo). WS/getting-started/express
- `start(fn,[args],opts)` y `resumeHook(token,data)` desde `workflow/api`; `createHook({token})`, `sleep`, `FatalError`, `RetryableError`, `getStepMetadata` desde `workflow`. WS/api-reference/workflow-api/start · /resume-hook · WS/api-reference/workflow/create-hook
- `sleep("10s" | "1d" | Date)`. WS/api-reference/workflow/sleep
- `resumeHook` no autentica: la ruta de aprobación debe validar usuario y propiedad. WS/api-reference/workflow-api/resume-hook
- Antes de `hook.getConflict()` o de suspender, el hook no está registrado (`createHook` solo no basta). WS/api-reference/workflow/create-hook
- Arranque idempotente: `start(fn,args,{hook:{token}})`; duplicado lanza `HookConflictError`. WS/api-reference/workflow-api/start
- Reintentos: 3 por defecto (4 intentos); `miStep.maxRetries=N`; `FatalError` no reintenta; `new RetryableError(msg,{retryAfter:"1m"|ms|Date})`. WS/foundations/errors-and-retries
- Idempotencia: `const {stepId}=getStepMetadata()` estable entre reintentos, usarlo como idempotency key. Cubre reintentos, no dos ejecuciones distintas. WS/foundations/idempotency

### Límites (VD/workflows/pricing, actualizado 2026-09-16)
- Payload máx. por input/output de run, step o hook: 50 MB (streams aparte). Entidades por run: 2 GB.
- Duración del run y de `sleep`: sin límite. Duración de un step: la de Vercel Functions (sección 4).
- Eventos por run: 25.000 en runtime Node (sin tope con QuickJS); replay más lento pasando 2.000. Replay máx. 240 s.
- Hook pendiente 8 días: permitido; un run activo conserva sus datos sin límite de tiempo. VD/workflows/retention
- Retención tras terminar: Pro 7 días (borrado a más tardar a los 96); Hobby 1 día. `returnValue` vencido lanza `RunExpiredError`: guardar resultados en Supabase. VD/workflows/retention
- Metadatos (incl. tokens de hook) no van cifrados: no poner datos personales en tokens. Misma URL.
- Región de hook records: `iad1` por defecto. Misma URL.

### Deploys, local, pruebas
- Cada run queda fijado al deployment que lo inició, también dormido o esperando hook; los nuevos usan el nuevo. `start(...,{deploymentId:"latest"})` para optar por lo último. WS/foundations/versioning
- Consecuencia: un fix no llega a runs en curso (cancelar y relanzar). El esquema de BD debe seguir compatible con código viejo 8+ días (inferencia).
- Retención de deployments en Pro: 30 días por defecto; los runs activos no aparecen entre las excepciones. VD/deployment-retention. Con hooks de 8 días hay margen; no bajar esa política.
- Local: `npm run dev`, Local World en `.workflow-data/`; `npx workflow web` o `npx workflow inspect runs`. WS/deploying
- Tests: steps con Vitest directo; hooks/sleep con `@workflow/vitest` (`waitForHook`, `waitForSleep`, `wakeUp()`). WS/testing

### Precio (VD/workflows/pricing)
- Pro: eventos $0,02/1.000; datos escritos $0,50/GB; datos retenidos $0,50/GB-mes. Aparte: cómputo de Functions y Queues. Dormido o esperando hook no consume cómputo.
- Conteo: 3 eventos por run, 3 por step exitoso, 2 por sleep, 2+ por hook. Un anuncio de ~200 eventos costaría ~$0,004 (estimación propia).

## 2. Vercel Sandbox
- Pro: sesión máx. 24 h (default 5 min, `timeout`/`extendTimeout`); máx. 8 vCPU / 16 GB (2 GB por vCPU; default 2 vCPU); disco NVMe 64 GB; 10.000 concurrentes; 15 puertos. VD/sandbox/pricing (2026-09-10)
- Persistentes por defecto (snapshot al detener): usar `persistent:false` en renders. VD/sandbox/sdk/javascript
- Snapshots: vencen a los 30 días sin uso por defecto; `snapshot({expiration})`; $0,08/GB-mes. VD/sandbox/concepts/snapshots
- Imagen por defecto Ubuntu: instalar con `sudo apt-get update` y `apt-get install -y <paq>`; las `al-`/`runtime` usan `dnf`. VD/sandbox/concepts/images. Nombre del paquete `ffmpeg` en esas imágenes: NO VERIFICADO. Remotion trae su propio pipeline FFmpeg/compositor, así que el render no exige instalarlo (inferencia sobre createSandbox).
- Auth: en Functions OIDC automático; local `vercel link && vercel env pull` (token dura 12 h); fuera de Vercel `VERCEL_TEAM_ID`, `VERCEL_PROJECT_ID`, `VERCEL_TOKEN`. VD/sandbox/concepts/authentication
- Precio `iad1`: CPU activa $0,128/h; memoria $0,0212/GB-h (mínimo 1 min); creaciones $0,60/1M; transferencia $0,15/GB (incluida con Flat Rate CDN). Se descuenta del crédito Pro de $20/mes. VD/sandbox/pricing

### Remotion
- Sí existe `@remotion/vercel` (desde 4.0.426): `createSandbox` (default 4 vCPU, 5 min), `addBundleToSandbox`, `renderMediaOnVercel({detached:true})`, `getRenderProgress`, `uploadToVercelBlob`. https://www.remotion.dev/docs/vercel-sandbox · https://www.remotion.dev/docs/vercel/api
- En modo detached exige subir a Vercel Blob (`vercelBlob`); timeout detached default 30 min. No detached: el archivo queda en el sandbox y se puede sacar hacia Supabase Storage. https://www.remotion.dev/docs/vercel/render-media-on-vercel
- Patrón para el workflow: step que lanza detached, luego `sleep` + step `getRenderProgress` (un step no puede pasar de 800 s). Inferencia a partir de esas guías.
- RIESGOS: peer `@vercel/sandbox >=1.0.0`, pero la plantilla oficial fija 1.6.0; compatibilidad con 5.3.1 NO VERIFICADA. El código usa `runtime:'node24'` (deprecado, Amazon Linux + dnf). https://github.com/remotion-dev/remotion/tree/main/packages/vercel/src
- La página de Remotion dice 5 h y 2.000 concurrentes: desactualizada; manda VD (24 h, 10.000).
- Licencia: gratis para individuos y empresas de hasta 3 personas; si no, $0,01/render (mín. $100/mes) o $25/asiento. https://www.remotion.dev/docs/license/pricing

### Costo de un render 60 s 1080x1920 (ESTIMACIÓN; tiempo de render NO VERIFICADO)
- Supuesto: 8 vCPU/16 GB, CPU al 100 %, entre 3 y 10 min de pared, `iad1`.
- CPU: 0,4–1,33 vCPU-h × $0,128 = $0,05–0,17. Memoria: 0,8–2,67 GB-h × $0,0212 = $0,02–0,06. Total ≈ $0,07–0,23.
- Aparte: preparar el sandbox (instala dependencias y navegador; un snapshot lo evita), Blob/transferencia.

## 3. AI Gateway
### Modelos (https://ai-gateway.vercel.sh/v1/models, USD por 1M tokens entrada/salida, tramo base)
| Uso | Slug | Precio | Lanzado |
|---|---|---|---|
| Claude top | anthropic/claude-fable-5.2 | 8 / 40 | 2026-11-09 |
| Claude alto | anthropic/claude-opus-5.5 | 4 / 20 | 2026-09-22 |
| Claude medio | anthropic/claude-sonnet-5.5 | 2 / 10 | 2026-09-28 |
| Claude barato | anthropic/claude-haiku-5.5 | 0,10 / 0,50 (hasta 100k de contexto; más arriba sube) | 2026-10-07 |
| GPT top | openai/gpt-6.3-astra | 8 / 40 (sube sobre 272k) | 2026-12-11 |
| GPT medio | openai/gpt-6.2-sol | 2 / 10 | 2026-11-17 |
| GPT barato | openai/gpt-6-luna | 0,10 / 0,50 | 2026-09-22 |
| Grok top | spacexai/grok-4.7 | 2 / 6 (sube sobre 200k) | 2026-09-21 |
| Grok barato | spacexai/grok-4.3 | 1,25 / 2,50 | 2026-04-30 |
| Gemini alto | google/gemini-4-argon (o -carbon, orientado a código) | 4 / 20 | 2026-10-13 |
| Gemini medio | google/gemini-4-neon · google/gemini-4-hydrogen | 3 / 15 · 1,50 / 7,50 | nov 2026 |
| Gemini barato | google/gemini-3.1-flash-lite (3.8-flash: 0,75/3,75) | 0,25 / 1,50 | 2026-05-07 |
- El prefijo de Grok ahora es `spacexai/`, no `xai/`. Cuál Gemini 4 es "el top": la API no lo dice (NO VERIFICADO).
- Sin recargo sobre tokens. Hay crédito gratis solo para un subconjunto de modelos; el resto requiere créditos comprados (y al comprar se pierde el crédito mensual gratis). VD/ai-gateway/pricing

### Uso con AI SDK
- `generateText({model:"proveedor/modelo", prompt})`: string plano usa el Gateway. VD/ai-gateway/authentication-and-byok
- Estructurado: `generateText({output: Output.object({schema})})` → `output`. https://ai-sdk.dev/docs/ai-sdk-core/generating-structured-data
- Fallback: `providerOptions:{gateway:{models:["...","..."]}}`, en orden. VD/ai-gateway/models-and-providers/model-fallbacks
- Costo real: `providerMetadata.gateway.generationId` → `gateway.getGenerationInfo({id}).totalCost` (también `marketCost`); la ingesta tarda, reintentar. https://ai-sdk.dev/providers/ai-sdk-providers/ai-gateway · VD/ai-gateway/observability-and-spend/usage
- `providerMetadata.gateway.cost` (string decimal, inmediato, sin tipo TS; excluye recargos): visto solo en resultado de búsqueda sobre VD/ai-gateway/models-and-providers/provider-filtering-and-ordering; confirmar al implementar.

### Auth
- En Vercel: OIDC automático si no hay `AI_GATEWAY_API_KEY`. Local u otros: API key (o token OIDC de `vercel env pull`). VD/ai-gateway/authentication-and-byok

## 4. Express en Vercel Functions
- Sin Nitro: zero-config, exportando la app por defecto en `app|index|server.{ts,js}` o `src/…`; queda como una sola Function con Fluid compute. `express.static()` se ignora: estáticos en `public/**`. VD/frameworks/backend/express (2026-11-14)
- SPA Vite sin Nitro necesita rewrite a `/index.html` en `vercel.json`. VD/frameworks/frontend/vite. Con Workflow se usa la vía Nitro (sección 1).
- Pro con Fluid: default 300 s, máx. 800 s (1.800 s en beta). VD/functions/limitations (2026-08-24)
- Memoria máx. 4 GB / 2 vCPU; bundle 250 MB; respuesta 4,5 MB (salvo streaming). Misma URL.
- Body de request: 4,5 MB por defecto; 20 MiB en beta pública (4 GB de memoria + `VERCEL_SUPPORT_LARGE_REQUEST_BODY=1`). Subidas grandes: directo al storage (Supabase/Blob).
- Con Nitro, `maxDuration` se ajusta con `vercel.functionRules` / `vercel.functions` en la config de Nitro. https://nitro.build/deploy/providers/vercel
- Precio Functions por región (CPU activa $0,128/h y memoria $0,0106/GB-h en la región US más barata listada, p. ej. cle1); invocaciones $0,60/1M. VD/functions/usage-and-pricing

## Pendiente de probar (spike)
1. SPA Vite + Express + Workflow con Nitro en un solo proyecto. 2. `@remotion/vercel` con sandbox 5.3.1. 3. Tiempo y costo reales de un render. 4. `nitro` es rc: fijar versión exacta.
