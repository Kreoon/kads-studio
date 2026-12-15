# Relevo · Fase 5 · Planear (tramo «Diseñar y aprobar» cerrado)

**Proyecto:** Kads Studio · **Tipo:** app-ia · **Perfil:** react-vite-supabase-vercel · **Fecha:** 2026-12-14

## Estado (lo escribe `masterplan.mjs relevo`; no lo edites)
- Tareas: 0/30 hechas
- Siguiente ola libre: 1 → T01 (`masterplan.mjs ola 1`)
- Decisiones nuevas (4):
  - D-021: Labios: si, escenas habladas con skyreels-v4-std y voz de ElevenLabs (~US$7,60 por anuncio)
  - D-022: Base de pruebas en un proyecto de Supabase aparte (~US$10/mes)
  - D-023: Diseño aprobado: «Sí, construir así»
  - D-024: Revision unica del plan: 17 observaciones corregidas (criterios de error, pruebas de regresion, T30 para pruebas de navegador, dependencias)

## Fase cerrada
Diseño aprobado por Alexander (D-021 a D-023). Plan de 30 tareas en 13 olas; `validar` sin hallazgos; revisor del plan: una vuelta, corregida. No hay código ni repositorio git todavía (lo crea T01).

## Contexto que el script no sabe
- Alexander no programa: explica cada paso en una línea, en lenguaje de negocio.
- Los conectores de Supabase y Vercel solo ven «Feria Effix»; este proyecto va en Kreoon. No crear nada en Effix.
- Base de pruebas hospedada: tareas que tocan la base, de a una. Docker no corre en este PC por regla suya.
- Riesgo principal: que Nitro + Workflow + Express + SPA no integren (T02); plan B en ADR-003.
- Gasto real solo con «sí» explícito: pruebas pagadas de T19 y T20.

## Qué sigue
Fase 6 · Construir: ola 1, T01. Antes de la ola 2 hace falta el proyecto de Supabase de pruebas (ver `plan/gate.md` › Preparación humana).

## Qué leer primero (máx. 5)
1. `masterplan/proyecto.json`
2. `masterplan/PLAN.md` — olas y tareas
3. `masterplan/plan/gate.md` — gate y preparación humana
4. `masterplan/arquitectura.md`
5. `CLAUDE.md`

## Preguntas abiertas
Ninguna de diseño. Pendientes de Alexander: cuentas y claves, correos invitados, guía UGC, voces.

## Para seguir
Abre una sesión en esta carpeta y escribe `/masterplan:seguir`.
