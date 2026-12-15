# Relevo · Fase 4 · Puertas (esperando el «sí»)

**Proyecto:** Kads Studio · **Tipo:** app-ia · **Perfil:** react-vite-supabase-vercel · **Fecha:** 2026-12-14

## Estado (lo escribe `masterplan.mjs relevo`; no lo edites)
- Decisiones nuevas (11):
  - D-010: Proveedores: stack fijado por el dueno (Supabase Storage en vez de Vercel Blob; APIMart en vez de fal.ai que sugiere el recomendador)
  - D-011: Un solo proyecto Vercel con Nitro + Workflows + Sandbox; prototipo primero; render con comando propio
  - D-012: Libro de gasto que reserva antes de llamar; navegador solo lectura
  - D-013: Solo entran los correos de CORREOS_PERMITIDOS; topes USD 20/dia y 150/mes
  - D-014: Escribir el guion muestra su maximo y ese toque queda como si (regla 1 de CLAUDE.md)
  - D-015: Imagen gpt-image-2.5-ext 2K; video gemini-omni-1.2-flash (OmniFlash 1.0 no existe); musica APIMart Suno con ElevenLabs de respaldo
  - D-016: Voces por variable ELEVENLABS_VOCES, sin selector; IA sugerida Claude; productos con borrado suave
  - D-017: Puerta: fotos del producto y personaje como referencia; voz antes que video y limite de 700-1050 caracteres
  - D-018: Cobro dudoso y sobrecosto se resuelven con un nuevo si (se quita la ruta aparte); error ofrece Continuar reutilizando piezas
  - D-019: Produccion en Supabase Pro; piezas vencen a 30 dias; concurrencia 4 imagenes, 4 clips, 3 voces; esperas maximas
  - D-020: Guia UGC es condicion de entrada del modulo de guiones; si no llega se escribe una provisional

## Fase cerrada
Fase 3 terminada. Fase 4: pre-mortem, checklists y revisor hechos (una vuelta) y corregidos. La puerta NO está cerrada.

## Contexto que el script no sabe
- Faltan 2 respuestas de Alexander y su «sí» explícito; sin eso no se pasa a la fase 5.
- Los conectores de Supabase y Vercel de esta máquina solo ven «Feria Effix», no Kreoon: no crear nada ahí.
- Preparación humana antes de construir: cuentas y claves de Kreoon, APIMart, ElevenLabs; correos permitidos; guía UGC; voces.
- Pendiente de verificar en el prototipo: Nitro + Workflow + Express + SPA, render en Sandbox, precio de los modelos alternos.

## Qué sigue
Anotar las respuestas (cerrar las preguntas pendientes de `arquitectura.md`, `specs/generacion.md` y `datos.md`), registrar el «sí» en `decisiones.log`, `aprobaciones.diseno`, `masterplan.mjs fase 5` y leer `fases/5-planear.md`. El investigador ya entregó versiones en `evidencia/versiones.md`.

## Qué leer primero (máx. 5)
1. `masterplan/proyecto.json`
2. `masterplan/arquitectura.md` — diseño, costos y riesgos
3. `masterplan/evidencia/versiones.md` — versiones para la fase 5
4. `masterplan/datos.md`
5. `masterplan/api.md`

## Preguntas abiertas
- Labios: ¿sincronizados con la voz de ElevenLabs (SkyReels V4, ~US$7,60 por anuncio) o sin labios (~US$4,50)? — bloquea generacion — recomendación: con labios, tras una prueba pagada mínima.
- Base de pruebas: ¿proyecto Supabase aparte (~US$10/mes) o Docker en este PC (gratis)? — bloquea la fase 5 — recomendación: proyecto aparte.

## Para seguir
Abre una sesión en esta carpeta y escribe `/masterplan:seguir`.
