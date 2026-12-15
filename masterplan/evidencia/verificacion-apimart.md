# Verificación APIMart · consulta 2026-12-14
Solo lectura web, sin cuenta ni claves. Precios "Gold" = los mostrados como actuales; qué nivel tiene una cuenta nueva: NO VERIFICADO.
Base de docs: D = https://docs.apimart.ai/en/api-reference · M = https://apimart.ai/model · Todas las URL consultadas el 2026-12-14.
Lectura hecha con extractor automático: confirmar cifras críticas en la página o con `GET /v1/pricing/model`.

## 1. Modelos pedidos
### Imagen "GPT 2.5": EXISTE (tres ids)
- `gpt-image-2.5-flare` / `gpt-image-2.5-sunburst`: cobro por tokens. `size` incluye 9:16; `resolution` 1k/2k/4k; `quality` low..max/auto; `n` 1-4; hasta 16 imágenes de referencia por URL (20 MB), máscara opcional. D/images/gpt-image-2.5/generation
- Salida 1024x1024 (lista, $30/M): low $0.0059, medium $0.0132, high $0.0527, max $0.2107. `auto` reserva como `max`. Misma URL.
- Gold: salida imagen $24/M, entrada imagen $6.4/M, texto $4/M. https://apimart.ai/pricing
- Costo exacto de una 9:16 por calidad: NO VERIFICADO.
- `gpt-image-2.5-ext` (`version` flare|sunburst): cobro por imagen 1K $0.0085, 2K $0.03, 4K $0.04 (https://apimart.ai/pricing). Hasta 16 referencias sin costo, `size` 9:16. D/images/gpt-image-2.5-ext/generation
- El catálogo también lista gpt-image-2.6 (no pedido, no revisado). https://docs.apimart.ai/_llms/en/api-manual.txt

### Video "OmniFlash 1.0": NO existe con ese nombre ni versión
En el catálogo hay familia Gemini Omni Flash (https://docs.apimart.ai/_llms/en/api-manual.txt):
| Id | Duración | Resoluciones | Imágenes ref. | Precio/s Gold 360p / 720p / 1080p | Fuente |
|---|---|---|---|---|---|
| gemini-omni-flash-preview (el más cercano a un "1.0") | 3-10 s | 720p | 16 (JPEG/PNG) | - / $0.088 / - | D/videos/gemini-omni-flash-preview/generation |
| gemini-omni-1.1-flash | 3-10 s, sin parámetro `duration` | 360p-4k | 10 | $0.0296 / $0.088 / $0.132 | D/videos/gemini-omni-1.1-flash/generation · M/gemini-omni-1-1-flash |
| gemini-omni-1.2-flash | 3-15 s (`duration`) | 360p-4k | 10 | $0.02 / $0.06 / $0.0904 | D/videos/gemini-omni-1.2-flash/generation · M/gemini-omni-1-2-flash |
| gemini-omni-1.2-flash-ext | 3-15 s | 360p-4k | 10 | $0.016 / $0.024 / $0.024 | D/videos/gemini-omni-1.2-flash-ext/generation · M/gemini-omni-1-2-flash |
- Proporciones: solo 16:9 (default) y 9:16. 24 fps. 1080p/4k son reescalados. Primer/último cuadro admitidos.
- 1.2: reserva saldo por `max(10, duration)` s. Marca de agua invisible SynthID (M/gemini-omni-1-2-flash).
- "ext" es un canal alterno más barato; procedencia y estabilidad NO VERIFICADAS.

## 2. Voz y labios
- Gemini Omni (1.1 y 1.2): NO acepta audio de entrada. Sí genera audio propio (diálogo, música, efectos) descrito en el prompt. M/gemini-omni-1-1-flash, D/videos/gemini-omni-1.2-flash/generation
- Habla en español con Omni: NO VERIFICADO (la doc no lista idiomas ni voces). Lip-sync de Omni: no documentado.
Modelos que aceptan audio dado:
| Id | Qué documenta | Límites | Precio 720p/s |
|---|---|---|---|
| skyreels-v4-std | único con "audio-driven lip-sync" en la doc: `ref_images[].audio_url` | audio <=15 s; clip 3-15 s; 9:16; 1-3 sujetos | $0.112 |
| skyreels-v4-fast | mismo endpoint; que el audio-sync funcione en fast: NO VERIFICADO | idem | $0.088 |
| wan2.6-i2v-flash | `audio_url` (la doc no dice lip-sync) | 1 imagen; 2-15 s; 720p/1080p; audio wav/mp3 3-30 s <=15 MB | $0.0336 con audio (blog del proveedor) |
| wan2.6 | `audio_url` (no dice lip-sync) | 5/10/15 s; 1 imagen | $0.05 (inicial) |
| wan2.5-preview | `audio_url` (no dice lip-sync) | 5 o 10 s; 1 imagen | desde $0.0336 (resolución de esa cifra NO VERIFICADA) |
Fuentes: D/videos/skyreels-v4/generation · M/skyreels-v4 · M/skyreels-v4-fast · D/videos/wan2.6/i2v-flash-generation · D/videos/wan2.6/generation · D/videos/wan2.5/generation · https://apimart.ai/blog/wan-2-6-alibaba-video-ai-complete-guide · https://apimart.ai/pricing
- El blog del proveedor dice lip-sync de Wan 2.6 en inglés y chino; español NO VERIFICADO en todos. (misma URL del blog)
- wan2.7: `audio_url` como "driving audio", pero la misma página prohíbe combinarlo con `image_urls` y a la vez lo hace en un ejemplo: contradicción. D/videos/wan2.7/generation
- Solo referencia de voz (no sincronía exacta documentada): seedance-2.0 (`audio_urls`, <=15 s, con imagen), MiniMax-H3, wan3.0-video, wan2.7-r2v. D/videos/seedance-2-0/generation, D/videos/minimax-h3/generation
- Seedance y rostros humanos reales: política en APIMart NO VERIFICADA (existe id aparte `seedance-2.0-face`, $0.06/s inicial).
- No hay en el índice ningún modelo dedicado de lip-sync/avatar.

## 3. API
- Base `https://api.apimart.ai`; `Authorization: Bearer <key>`. Crear: `POST /v1/images/generations`, `POST /v1/videos/generations` -> `data[0].task_id`.
- Estado: `GET /v1/tasks/{id}?language=es`; lote `POST /v1/tasks/batch` (citado en doc de imagen). Estados `pending, submitted (respuesta de creación), processing, completed, failed, cancelled`. D/tasks/status
- Resultado: `result.images[].url[]` o `result.videos`/`result.audios`, `expires_at`, `cost` (USD), `credits_cost` (10 créditos = $1), `error.message`. Misma URL y D/tasks/webhook
- Retención de resultados: 72 h (Omni y Suno: M/gemini-omni-1-2-flash, M/suno). Para imágenes: solo "temporales", usar `expires_at`.
- Webhooks: SÍ. Campo `webhook` (se agrega `/callback`), solo estados terminales, firma HMAC-SHA256 `X-Webhook-Signature` sobre cuerpo crudo si hay secreto (`webhook_secret` 8-256 bytes); 3 reintentos (~10/30/60 s) si 5xx o sin 2xx en ~10 s; 4xx no reintenta; puede duplicar, deduplicar por `id`. D/tasks/webhook
- Idempotencia / clave de cliente al crear tarea: no documentada (NO VERIFICADO). Guardar `task_id` antes de cualquier reintento; un POST repetido puede cobrar doble.
- Subidas: `POST /v1/uploads/images` (jpg/png/gif/webp, 30 MB), `/audios` (mp3/wav/m4a, 15 MB), `/videos`; multipart `file`; `retention_days` 3/7/15/30; 3 días gratis hasta un cupo, resto por GB (tarifa NO VERIFICADA); 1000 subidas/min por clave. D/uploads/images, D/uploads/audios
- Errores: 400, 401, 402 (sin saldo), 403, 429, 500, 502. D/tasks/status
- Tarea fallida: no se cobra / se reembolsa. D/videos/gemini-omni-1.2-flash/generation, D/images/gpt-image-2.5/generation
- Límites de pedidos por minuto y concurrencia para generación: NO VERIFICADO (no publicados). Solo: subidas 1000/min; `/v1/pricing/model` 60/min.
- Saldo/consumo: `GET /v1/balance` (por token), `GET /v1/user/balance`, `GET /v1/logs/requests[/{task_id}]` (costo), `GET /v1/pricing/model?model=&duration=&resolution=` (cotiza antes de gastar; útil para la aprobación). D/account/token-balance, D/account/user-balance, D/account/request-logs

## 4. Música
| Modelo | Precio | Duración | Fuente |
|---|---|---|---|
| `suno` (`version` v6, v6-wild, v6-mini) | $0.05 por pedido Gold ($0.0625 lista); max_mode x2; cantidad de pistas variable | objetivo 10-360 s (solo `custom=true`) | M/suno · D/audios/music/generation |
| `flowmusic` + `version: lyria-3.5` (también Lyria 3 Pro) | $0.06 por pedido Gold ($0.08 lista; la FAQ dice $0.075); 1 pista | `length` 1-240 s, objetivo | M/flow-music · D/audios/flow-music/music-lyria-3-5 |
- Licencia comercial: NO garantizada. Suno: "depende de los términos del proveedor del modelo" (M/suno). Flow Music: la página no la trata. Comparación con ElevenLabs: no consultada en esta verificación.

## 5. Términos y reputación
- Empresa: APIMART PTE. LTD., Singapur, UEN 202634430G, 9 Raffles Place #06-00. https://apimart.ai/contact · https://apimart.ai/privacy (registro en ACRA no comprobado)
- Uso comercial: "You retain all rights to your input data and generated outputs"; sin cláusula comercial aparte. Términos actualizados 2026-09-24; ley de Singapur. https://apimart.ai/terms
- Reembolso de saldo no usado solo dentro de 7 días de la recarga; lo consumido no. Responsabilidad tope: lo pagado en 3 meses. Disponibilidad no garantizada (meta 99.9%). Misma URL.
- Retención: almacenamiento "temporal" de salidas; sin plazo para prompts/datos. Ubicación: no indicada; "partners" pueden procesar fuera del país. Entrenamiento: la política de privacidad consultada no lo dice. https://apimart.ai/terms · https://apimart.ai/privacy (actualizada 2026-11-12)
- Privacidad: comparte correo con hash y páginas vistas con redes publicitarias; declara no compartir prompts, entradas ni salidas. https://apimart.ai/privacy
- Página de estado: no encontrada (`status.apimart.ai` no resuelve). Historial de caídas: NO VERIFICADO.
- Terceros (no oficial): escáneres automáticos discrepan (https://www.scam-detector.com/validator/apimart-ai-review/ 34.8/100; https://gridinsoft.com/online-virus-scanner/url/apimart-ai "generally safe"). No se hallaron reseñas sustanciales.
- Inconsistencias vistas en sus propias páginas (descuentos, precio Flow Music, ejemplo wan2.7): cotizar por API antes de fijar márgenes.

## Estimación para 60 s 9:16 (solo generación, sin reintentos; cálculo propio)
- 10 imágenes ext 2K: $0.30.
- Video 60 s 720p: Omni 1.2 $3.60 · Omni 1.1 $5.28 · SkyReels std $6.72 · SkyReels fast $5.28 · wan2.6-i2v-flash con audio $2.02.
- Música: $0.05-0.06.

## Pendiente antes de construir
1. Prueba pagada mínima de lip-sync en español (SkyReels std y wan2.6-i2v-flash) con audio de ElevenLabs: requiere aprobación.
2. Preguntar a soporte: límites RPM/concurrencia, idempotencia, retención/ubicación, licencia de música, nivel de precio de cuenta nueva.
