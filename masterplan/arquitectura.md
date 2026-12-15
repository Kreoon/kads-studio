# Arquitectura · Kads Studio

## Resumen
App web que convierte la ficha de un producto en un anuncio de video MP4 1080×1920 hecho con IA, pagando solo lo aprobado.
MVP de uso personal (Alexander); después emprendedores de e-commerce de LATAM. Tipo `app-ia`, perfil React + Vite + Supabase + Vercel.
Versiones y fuentes: `proyecto.json.versiones` y `evidencia/` (verificado el 2026-12-14).

## Contexto (C4 nivel 1)

```mermaid
flowchart LR
  persona[Persona invitada] --> app[Kads Studio]
  app --> supa[Supabase: cuentas, datos, archivos]
  app --> gw[Vercel AI Gateway: Claude, GPT, Grok, Gemini]
  app --> apim[APIMart: imagen, video, música]
  app --> el[ElevenLabs: voz y efectos]
```

## Contenedores (C4 nivel 2)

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

## Estilo arquitectónico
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

## Bases técnicas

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

## Atributos de calidad

| Atributo | Rol | Requisito medible |
|---|---|---|
| Costo controlado | manda | 0 llamadas pagas sin «sí»; 0 cobros repetidos al reintentar; gasto real ≤ aprobado + 10 % |
| Seguridad | manda | una cuenta ajena o no invitada obtiene 0 datos y no gasta |
| Recuperación | manda | matar el proceso o redesplegar a mitad de un anuncio termina en MP4 sin repetir pasos |
| Velocidad de generación | sacrificado | las escenas van en paralelo, pero no se optimiza el minuto total si complica lo anterior |

## Stack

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

## Cómo corre un anuncio
1. «Escribir guion» registra el «sí» de guion (máximo mostrado) y la API llama a `src/ia` una vez; guarda escenas y costo real.
2. La API cotiza, crea la aprobación `pendiente` y hace `start(anuncio)` con un token de hook (el mismo token impide dos runs del mismo anuncio).
3. El run espera `hook` contra `sleep(8 d)`. Editar el texto recalcula la aprobación sin crear otro run.
4. «Sí» → `decidir_aprobacion` (atómica) → `resumeHook`. Si hay 10 en marcha, queda `en_fila`.
5. Por escena, en paralelo: reservar gasto → llamar → guardar `task_id` → `sleep` + consultar → copiar a Storage.
6. Montaje: un paso lanza la Sandbox desprendida; `sleep` + consulta hasta que sube el MP4 por URL firmada.
7. Publicar versión, liberar el lugar y avisar por Realtime.

## Decisiones (ADR)

### ADR-001 · Todo cobro pasa por un libro de gasto que reserva antes de llamar
- **Contexto:** APIMart no documenta idempotencia y Workflows reintenta pasos; un reintento puede cobrar doble.
- **Decisión:** tabla `gasto` con `clave_paso` única, reservada en una transacción antes de cada llamada paga; si no se sabe si llegó, queda `dudoso` y no se reenvía sin un nuevo «sí».
- **Descartadas:** confiar en los reintentos del workflow (duplica cobros); idempotencia del proveedor (no existe).
- **Consecuencias:** gasto exacto y topes reales; a cambio, un caso raro pide intervención de la persona.
- **Estado:** aceptada · 2026-12-14

### ADR-002 · El navegador solo lee; toda escritura pasa por la API
- **Contexto:** los costos y aprobaciones no pueden ser editables por quien los paga con claves ajenas.
- **Decisión:** RLS de solo lectura; escrituras con clave secreta en el servidor, filtradas por el usuario del JWT.
- **Descartadas:** CRUD directo con RLS (permitiría alterar estados y montos).
- **Consecuencias:** más rutas en la API; cada una necesita su prueba de aislamiento.
- **Estado:** aceptada · 2026-12-14

### ADR-003 · Un solo proyecto con Nitro; Workflows orquesta y la Sandbox monta
- **Contexto:** Express necesita un paso de compilación para las directivas de Workflow.
- **Decisión:** Nitro (rutas `/api/**` a Express, el resto a la SPA). La primera tarea es un prototipo que lo prueba de punta a punta.
- **Descartadas:** Daemon de Vercel (beta, siempre encendido, US$124/mes de memoria según el PDF); dos proyectos separados (plan B si el prototipo falla).
- **Consecuencias:** `nitro` 3 es prerelease: se fija la versión exacta. Un run en curso sigue con el código viejo tras un deploy, así que las migraciones deben ser compatibles hacia atrás 8 días.
- **Estado:** aceptada · 2026-12-14

### ADR-004 · Render con comando propio en la Sandbox, sin Vercel Blob
- **Contexto:** `@remotion/vercel` es experimental, su plantilla usa un SDK de Sandbox antiguo y su modo desprendido sube a Blob.
- **Decisión:** `@vercel/sandbox` + `@remotion/renderer`, comando desprendido y subida directa a Supabase. El prototipo puede cambiar a `@remotion/vercel` si resulta compatible.
- **Consecuencias:** mantenemos un script de render; ganamos un solo almacenamiento.
- **Estado:** aceptada · 2026-12-14

## Despliegue
Vista previa y pruebas usan la base de desarrollo y `MODO_PRUEBA=1`; producción, la suya. Orden: copia de la base → migraciones → deploy. Comprobación: `/api/salud` y un anuncio de prueba. Volver atrás: promover el deploy anterior en Vercel (las migraciones no se revierten: son compatibles hacia atrás). Alertas: sin avisos automáticos en el MVP; se revisan los registros de Vercel y el panel de gasto.

## Compatibilidad
- `typescript` se fija en 6.0.3: `typescript-eslint` no admite la 7.
- Node 24.15 o superior (lo exige `jsdom`); react-router 8 es solo ESM.
- Producción usa Supabase Pro (lo pide el PDF): da respaldo diario y espacio. El MP4 se codifica igual por debajo de 50 MB.

## Costos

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

## Riesgos
| Riesgo | Prob. | Impacto | Mitigación | Tarea |
|---|---|---|---|---|
| El video no muestra el producto real o el personaje cambia de cara | media | alto | GEN-010 y GEN-011; prueba pagada mínima antes de construir generación | fase 5 |
| La voz no cabe en los clips y el costo se dispara | media | alto | voz primero, 700 a 1.050 caracteres, clip según audio (GUI-009, GEN-012) | fase 5 |
| Un tropiezo del proveedor bota un anuncio pagado | media | alto | «Continuar» reutiliza piezas; 429 es espera (ANU-008, GEN-013) | fase 5 |
| Las guías de estilo no llegan | media | alto | antes del módulo de guiones, Alexander entrega la de UGC; si no, se escribe una provisional | preparación humana |
| Nitro 3 (prerelease) no integra Workflow + Express + SPA | media | alto | la primera tarea es el prototipo; plan B: dos proyectos | fase 5 |
| Música sin licencia comercial clara (Suno) | baja | medio | confirmar antes de publicar un anuncio; ElevenLabs de respaldo | lanzamiento |
| El Workflow en curso no recibe un arreglo desplegado | baja | medio | migraciones compatibles hacia atrás; «Continuar» lanza un run nuevo | fase 5 |

## Non-Goals
Los de `proyecto.json` › `alcance.noGoals`: imagen e investigación (fase 2 del documento); landings, WhatsApp y Shopify (fase 3); Meta Ads, flujos, Oficina y Fábrica (fase 4); otros 10 estilos; 4 versiones por anuncio; cobro a terceros, BYOK y roles; avisos de salud y dominio propio.
