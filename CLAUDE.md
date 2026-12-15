# Kads Studio

## Qué es y para quién
App web que crea anuncios de video con IA, del producto al MP4 vertical 1080×1920 listo para Meta y TikTok.
Es para emprendedores de e-commerce y dropshipping en LATAM que no son programadores.
Especificación del MVP: `docs/spec-mvp.md`. Arquitectura: `docs/arquitectura.pdf`.

## Stack (TypeScript en todo)
- **Frontend:** React + Vite.
- **API:** Express en Vercel Functions.
- **Trabajos largos:** Vercel Workflows (un workflow por anuncio).
- **Render:** FFmpeg + Remotion en Vercel Sandbox.
- **IA de texto:** Vercel AI Gateway (Claude, GPT, Grok y Gemini, un modelo por tarea).
- **Imagen y video:** APIMart.
- **Voz y efectos de sonido:** ElevenLabs.
- **Música:** ElevenLabs o APIMart, se decide por costo (ver `docs/spec-mvp.md`).
- **Datos:** Supabase (Auth, Postgres con RLS, Storage privado, Realtime).

## Reglas
1. **Nada que cueste dinero se genera sin una aprobación registrada del usuario, con el costo calculado antes.**
   Motivo: la promesa del producto es «pagas solo lo que apruebas»; un cobro sin «sí» rompe la confianza y cuesta plata real.
2. **Las claves solo van en variables de entorno, nunca en el navegador, en commits ni en logs.**
   Motivo: una clave filtrada permite gastar a nombre de la plataforma y no se puede «des-filtrar».
3. **Toda tabla lleva RLS por `usuario_id` desde su primera migración.**
   Motivo: cada cuenta debe ver solo lo suyo; agregar RLS después deja una ventana con datos expuestos.
4. **Cada paso del workflow guarda su resultado y es idempotente.**
   Motivo: Workflows reintenta y retoma tras caídas o deploys; si un paso no es idempotente, se repiten cobros.
5. **Ningún código llama directo a un modelo de texto; todo pasa por `src/ia/`.**
   Motivo: cambiar de modelo, de respaldo o de clave debe ser un ajuste, no un cambio por toda la app, y el costo de la IA se mide en un solo lugar.
6. **Antes de usar APIs de Vercel Workflows, Sandbox, AI Gateway, APIMart o Supabase, consulta su documentación oficial actual. Si no puedes verificarla, dilo y detente.**
   Motivo: son APIs nuevas o que cambian seguido; código escrito de memoria falla o usa funciones obsoletas.
7. **Trabaja solo en el módulo pedido; lo demás va a `docs/pendientes.md`.**
   Motivo: los cambios fuera de alcance son difíciles de revisar y rompen lo que ya funciona.
8. **En desarrollo, APIMart y ElevenLabs corren en modo prueba sin gasto.**
   Motivo: probar no debe costar dinero; el gasto real solo pasa con una aprobación en producción.

## Definición de terminado
Un módulo está terminado cuando:
- sus tests pasan, y
- hay una demostración visible: el comando que se corrió y su salida real, pegados en la respuesta.

## Comandos
- `npm run dev` — servidor de desarrollo (Vite + API + workflows).
- `npm test` — pruebas con Vitest. Montan video de verdad: necesitan Chrome y la base de pruebas.
- `npm run test:e2e` — recorrido en el navegador (Chromium de escritorio y celular) en `MODO_PRUEBA=1`. Levanta su propio servidor en el puerto 48320 (`PUERTO_E2E` lo cambia).
- `npm run build` — compila para producción.
- `npm run lint` y `npm run typecheck` — ESLint y TypeScript sin emitir.
- `npm run db:test` — pruebas pgTAP de la base (`DB_PRUEBAS_URL`).
- `bash scripts/base-pruebas.sh arrancar|parar|estado|probar` — base de pruebas en casa-dev.
- Cómo correr todo en casa-dev: `docs/trabajos.md`.
