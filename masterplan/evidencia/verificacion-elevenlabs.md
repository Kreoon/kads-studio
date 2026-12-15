# Verificación ElevenLabs · 2026-12-14 (todas las URL consultadas ese día; precios en USD sin impuestos)

Claves: [PR] elevenlabs.io/pricing/api · [PL] elevenlabs.io/pricing · [MT] elevenlabs.io/music-terms (act. 2026-10-09)
[TOS] elevenlabs.io/terms-of-use (fuera de EEE/Suiza/UK, act. 2026-10-09) · [API-T] elevenlabs.io/elevenapi-terms (act. 2026-12-08)
[D] = https://elevenlabs.io/docs · [MOD] = [D]/overview/models

## 0. Alertas para decidir
- MÚSICA: Starter, Creator y Pro son "For Individual Use Only" [MT]. Empresa: Scale ($299, <10 empleados) o superior. "Individual" no está definido.
- MÚSICA: la licencia excluye "film, TV, radio, and Studio Games" [MT]. Meta/TikTok no se nombran; "publicidad" tampoco.
- MÚSICA (fase comercial): prohibido revender o "make API access to the Music Service available to any third party" [API-T, Anexo 3]. Si una app multiusuario cuenta como eso: NO VERIFICADO; preguntar a ventas.
- SFX: `eleven_text_to_sound_v2` (default) se retira el 2027-03-01; enviar `model_id: eleven_text_to_sound_v3` ([D]/overview/capabilities/sound-effects).

## 1. Voz (TTS)
- Paquete: `@elevenlabs/elevenlabs-js` **2.83.0** (tag latest), publicado 2026-12-14T23:41Z; anterior 2.82.0 (2026-12-08). Node >=18. Fuente: `npm view`.
  - No usar `3.0.0-alpha.1` (prerelease) ni `elevenlabs` 1.59.0 (deprecado: se movió al paquete nuevo).

| Modelo | Precio / 1k caracteres [PR] | Notas [MOD] |
|---|---|---|
| `eleven_multilingual_v2` | $0.08 | 29 idiomas, español de España y México; 10.000 car.; default de with-timestamps |
| `eleven_flash_v2_5` | $0.04 | 32 idiomas, ~100 ms, 40.000 car. |
| `eleven_v4` / `eleven_v3` | $0.08 | 90+ / 70+ idiomas; v4 se anuncia vía Text to Dialogue API |
| `eleven_v4_turbo` / `v3_conversational` | $0.04 | tiempo real |
| `eleven_turbo_v2_5` | - | deprecado; usar flash v2.5 |
- Recomendado: `eleven_multilingual_v2` (calidad) o `eleven_flash_v2_5` (mitad de precio), con voz de acento latino ([D]/overview/capabilities/text-to-speech).
- v4 en `/text-to-speech/.../with-timestamps`: NO VERIFICADO. Diálogo (`/text-to-dialogue`) limita a 2.000 caracteres por petición ([D]/api-reference/text-to-dialogue/convert).
- Marcas de tiempo: `POST https://api.elevenlabs.io/v1/text-to-speech/{voice_id}/with-timestamps` ([D]/api-reference/text-to-speech/convert-with-timestamps).
  - Devuelve `audio_base64`, `alignment` y `normalized_alignment`: `characters`, `character_start_times_seconds`, `character_end_times_seconds`.
  - Solo por **carácter**: las palabras para subtítulos se arman en nuestro código. Existe `language_code`, no soportado en multilingual v2.
- Formatos (misma URL): mp3 (22-44,1 kHz, 32-192 kbps), opus 48 kHz, pcm y wav 8-48 kHz, ulaw/alaw 8 kHz. Default `mp3_44100_128`. `mp3_44100_192` pide Creator+; `pcm_44100`/`wav_44100` piden Pro+.
- Concurrencia [MOD] (Multilingual v2 / Flash): Free 2/4 · Starter 3/6 · Creator 5/10 · Pro 10/20 · Scale 15/30 · Business 15/30.
  - Discrepancia: [PL] muestra Business 25 (columnas emparejadas por posición). Free con PAYG: 3 ([D]/overview/administration/pay-as-you-go).
- Costo por llamada: cabecera `character-cost` (y `request-id`); en JS `.withRawResponse()` y `rawResponse.headers.get('character-cost')` ([D]/api-reference/introduction). El ejemplo es de `convert`; en with-timestamps: NO VERIFICADO.
- Saldo: `GET /v1/user/subscription` (`character_count`, `character_limit`, `next_character_count_reset_unix`) ([D]/api-reference/user/subscription/get).
- Voces: `GET https://api.elevenlabs.io/v2/voices` (`page_size` máx. 100, `next_page_token`, `language`, `accent`, `gender`, `search`) ([D]/api-reference/voices/search).

## 2. Efectos de sonido
- `POST https://api.elevenlabs.io/v1/sound-generation`; `duration_seconds` 0,5-30, `loop`, `prompt_influence` ([D]/api-reference/text-to-sound-effects/convert). La página de capacidades dice mínimo 0,1.
- Precio: **$0.12 por minuto** [PR]. CONTRADICCIÓN: [PR] incluye en planes "generaciones" (Starter 150 por $6, o sea ~$0.04 c/u) y la página de capacidades dice "40 credits per second" con duración fija.
- Costo real por efecto: NO VERIFICADO. Presupuestar $0.04 por efecto y medir con la primera llamada aprobada.

## 3. Música (Eleven Music)
- `POST https://api.elevenlabs.io/v1/music`; `prompt` o `composition_plan`; `music_length_ms` 3.000-600.000; `force_instrumental`; modelos `music_v1` (default), `music_v2`, `music_v2_5` ([D]/api-reference/music/compose). La página de capacidades dice máximo 5 min.
- Precio: **$0.15 por minuto**, o sea **$0.15 la pista de 60 s** [PR]. Cobro mínimo o por versión distinta: NO VERIFICADO.
- Plan mínimo API: de pago (Starter); Free no tiene API de música [MT]. "Commercial use licensing on Starter+ plans" [PR].
- Cupo mensual, discrepancia: [MT] Starter 17 min, Creator 62, Pro 304, Scale 1.100; [PR] Starter 40, Creator 147, Pro 660. Límite de descargas [MT] Starter 30: su efecto en la API NO VERIFICADO.
- Sin atribución en planes de pago; prohibido armar una biblioteca de música para terceros (Free a Scale) [MT].

## 4. Plan comercial y datos
- Mínimo comercial voz y SFX: **Starter $6/mes** ($1 el primer mes; $5/mes anual) [PL]. Creator $22, Pro $99, Scale $299, Business $990.
  - Free: "only ... for non-commercial purposes"; de pago: comercial [TOS 1(c)]. Contenido de Beta Services no es comercial ([D]/help-center/legal/can-i-publish-the-content-i-generate-on-the-platform).
  - PAYG sin suscripción: [PR] no confirma licencia comercial: NO VERIFICADO; no contar con él. Recarga mínima $5.
  - El usuario conserva derechos del output, pero concede a ElevenLabs una licencia perpetua e irrevocable sobre su contenido [TOS 4].
- Cuota: la tarifa en dólares es igual en todos los planes; PAYG vence a 12 meses [PR]. Créditos mensuales acumulan hasta 2 meses ([D]/overview/administration/billing).
- Retención ([D]/eleven-api/resources/zero-retention-mode): se guarda por defecto; lo borrado queda en respaldos hasta 30 días; modo sin retención (`enable_logging=false`) solo Enterprise.
- Privacidad (elevenlabs.io/privacy-policy, act. 2026-12-04): sin plazo fijo para entradas/salidas; datos de voz máx. 3 años tras la última interacción.
- Entrenamiento: activo salvo exclusión en "Data use"; no es retroactivo [TOS].

## 5. Estimación por anuncio de 60 s (supuestos: 900 caracteres, 8 efectos de 2 s, 1 pista)
| Concepto | Costo |
|---|---|
| Voz v2 / Flash | $0.072 / $0.036 |
| Música 60 s | $0.15 |
| 8 efectos (por minuto / por generación) | $0.032 / $0.32 |
| Total ElevenLabs, 1 versión | $0.22 a $0.54 |
- Reusar la misma pista y efectos en las 4 versiones evita repetir esos cobros.
- APIMart (la otra opción de música) no se verificó aquí: la decisión por costo sigue abierta.

## No verificado
- Errores 429 y cabeceras de concurrencia: la página de errores respondió 403.
- v4 con timestamps; costo real de SFX; `character-cost` en música/SFX; PAYG comercial; alcance del Anexo 3 para SaaS.
