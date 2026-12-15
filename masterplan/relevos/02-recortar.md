# Relevo · Fase 2 · Recortar

**Proyecto:** Kads Studio · **Tipo:** app-ia · **Perfil:** por definir en la fase 3 · **Fecha:** 2026-12-14

## Estado (lo escribe `masterplan.mjs relevo`; no lo edites)
- Decisiones nuevas (9):
  - D-001: Fuente del alcance: docs/spec-mvp.md (basada en docs/arquitectura.pdf y docs/que-contiene.html), con sus secciones 10 a 12
  - D-002: Stack pedido: React + Vite, Express en Vercel Functions, Vercel Workflows, FFmpeg + Remotion en Vercel Sandbox, AI Gateway, APIMart, ElevenL
  - D-003: Uso personal en el MVP; cuentas de Alexander (Kreoon) en Vercel y Supabase, region Estados Unidos
  - D-004: Se parte de cero; no se reutiliza el repositorio App-nube
  - D-005: Imagenes GPT 2.5 y video OmniFlash 1.0 en APIMart; voz y efectos ElevenLabs; musica ElevenLabs o APIMart segun costo
  - D-006: Anuncio de unos 60 s con 8 a 10 escenas, subtitulos quemados, musica siempre, al menos 1 version (meta 4 ganchos)
  - D-007: Tipo de producto: app-ia (sin los modelos no queda producto)
  - D-008: Rigor medio: uso personal pero con gasto real en APIs y claves
  - D-009: Alcance: version recomendada (la especificacion completa); UGC primero de punta a punta, Realista y Esqueleto cuando lleguen sus guias

## Fase cerrada
Tramo Definir (fases 0, 1 y 2) cerrado: tipo app-ia y rigor medio confirmados por Alexander; versión recomendada elegida; 7 Non-Goals, flujo de 7 pasos y 7 módulos en `proyecto.json`; `masterplan/PLAN.md` escrito.

## Contexto que el script no sabe
- Alexander no programa: habla en lenguaje de negocio (`voz: negocio`) y explica cada paso en una línea.
- La especificación completa ya existe en `docs/spec-mvp.md` (requisitos con criterios, modelo de datos, decisiones y preguntas). La fase 3 la toma como base y no vuelve a preguntar lo que ya responde.
- El stack lo fijó Alexander (D-002); la fase 3 debe verificar versiones y APIs en la documentación oficial (regla 6 de `CLAUDE.md`), sobre todo Vercel Workflows, Sandbox, AI Gateway, APIMart (GPT 2.5 y OmniFlash 1.0) y ElevenLabs.
- Riesgo: las guías de estilo llegan después como skills; construir UGC primero de punta a punta.
- `CLAUDE.md` de la raíz lo escribió Alexander a mano: no reemplazarlo con la plantilla, solo completar «Comandos» en su módulo.

## Qué sigue
Fase 3 · Diseñar: leer `fases/3-disenar.md` y escribir arquitectura, datos, API, seguridad, DESIGN.md y EXPERIENCE.md partiendo de `docs/spec-mvp.md`; despachar el investigador para verificar versiones.

## Qué leer primero (máx. 5)
1. `masterplan/proyecto.json`
2. `docs/spec-mvp.md` — requisitos, modelo de datos, decisiones y preguntas abiertas
3. `CLAUDE.md` — stack y reglas que fijó Alexander
4. `masterplan/PLAN.md` — alcance, límites y módulos
5. `docs/arquitectura.pdf` — arquitectura de referencia (C4, secuencia del anuncio)

## Preguntas abiertas
- Voces de ElevenLabs — bloquea el módulo de voz — recomendación: elegirlas con muestras antes de ese módulo.
- Proveedor de la música (ElevenLabs o APIMart) — bloquea el módulo de música — recomendación: comparar el costo de una pista de 60 s.

## Para seguir
Con autonomía continua (`/masterplan:seguir auto`) la sesión siguiente se lanza sola. Si no, abre una sesión nueva en esta carpeta y escribe:

```
/masterplan:seguir
```
