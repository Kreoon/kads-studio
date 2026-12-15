# Plan de trabajo · Kads Studio

Generado por `masterplan.mjs plan` · 2026-12-15 · fase 5 (planear) · rigor medio · perfil react-vite-supabase-vercel

## Objetivo
Una persona entra, crea su producto y descarga un anuncio de video MP4 1080x1920 hecho con IA, pagando solo lo que aprueba. Métrica de éxito: 9 de cada 10 de los primeros 20 anuncios terminan sin error, y 3 personas nuevas llegan al MP4 sin ayuda.
Para: Uso personal de Alexander en el MVP; despues emprendedores de e-commerce y dropshipping en LATAM que no programan · 1 persona en el MVP; 3 personas nuevas en la prueba de usabilidad.
Versión elegida: recomendada.

## Flujo principal (prueba de punta a punta)
1. Entra con Google o con enlace al correo
2. Crea su producto con fotos, precio, oferta y pais
3. Elige el estilo (UGC, Realista con narrador o Esqueleto)
4. Elige la IA, revisa y edita el guion por escenas
5. Ve el costo en USD y dice si
6. Ve el avance en vivo mientras se genera y se monta
7. Descarga el MP4 1080x1920 desde Mis anuncios

## Fuera de alcance
- Anuncios de imagen e investigacion: vuelven en la fase 2 del documento, cuando el video funcione
- Landings, embudo de WhatsApp y Shopify: fase 3 del documento
- Meta Ads S.E.P, flujos, Oficina y Fabrica: fase 4 del documento
- Los otros 10 estilos: uno a la vez, cuando lleguen sus guias
- 4 versiones por anuncio: se entrega 1; las 4 con ganchos distintos cuando la primera sea estable
- Cobro a terceros, BYOK y roles: cuando deje de ser de uso personal
- Avisos de afirmaciones de salud y dominio propio: cuando se abra a clientes

## Módulos
| Módulo | Para qué | Tareas | Olas |
|---|---|---|---|
| cuentas | Entrar con Google o con enlace magico al correo | 0/2 | 4, 5 |
| productos | Ficha del producto con fotos, precio, oferta y pais | 0/2 | 5, 6 |
| guiones | La IA elegida escribe el guion por escenas y la persona lo edita | 0/3 | 4, 6, 7 |
| aprobaciones | Calcular el costo, pedir el si y vigilar el tope del 10 % | 0/4 | 5, 6, 7, 8 |
| generacion | Imagenes, clips, voz, musica y efectos sin repetir cobros | 0/4 | 7, 8, 9 |
| montaje | Unir todo en el MP4 1080x1920 con subtitulos | 0/2 | 5, 8 |
| anuncios | Mis anuncios: avance en vivo, versiones, descarga y papelera | 0/3 | 11, 12 |
| general | — | 0/10 | 1, 2, 3, 4, 10, 13 |

## Hoja de ruta
| Tramo | Fases | Estado | Tiempo |
|---|---|---|---|
| definir | 0, 1, 2 | hecho | 5 min |
| disenar-y-aprobar | 3, 4, 5 | en curso | ~40 min (lleva 36 min) |
| construir | 6 | pendiente | ~10.8 h |
| publicar | 7 | pendiente | ~45 min |
| operar | 8 | pendiente | ~0 min |

Tiempo restante estimado: ~12.3 h de trabajo con Claude (sin contar esperas de la persona).

## Olas
### Ola 1 · 0/1
- [ ] T01 · Proyecto base y comprobaciones de calidad

### Ola 2 · hito esqueleto · 0/3
- [ ] T02 · Prototipo que corre: pantalla, API y workflow
- [ ] T03 · Configuración validada y formato de error
- [ ] T04 · Tablas, permisos y aislamiento entre cuentas

### Ola 3 · 0/2
- [ ] T05 · Funciones atómicas de gasto, aprobación y fila
- [ ] T06 · Módulos, rutas montadas e integración continua

### Ola 4 · 0/4
- [ ] T07 · Sesión e invitación en la API · cuentas
- [ ] T08 · Estilo visual base y componentes
- [ ] T12 · Guion con los cuatro modelos · guiones
- [ ] T30 · Preparar las pruebas de navegador y de API

### Ola 5 · 0/4
- [ ] T09 · Entrar y rutas protegidas · cuentas
- [ ] T10 · API de productos y subida de fotos · productos
- [ ] T13 · Precios y cotización del anuncio · aprobaciones
- [ ] T23 · Composición del video y subtítulos · montaje

### Ola 6 · 0/3
- [ ] T11 · Pantallas de productos · productos
- [ ] T14 · API de anuncios y guion · guiones
- [ ] T18 · Libro de gasto: pagar una sola vez · aprobaciones

### Ola 7 · hito visible · 0/4
- [ ] T15 · Workflow del anuncio: esperar tu respuesta · aprobaciones
- [ ] T16 · Pantallas de estilo y guion · guiones
- [ ] T19 · APIMart: imagen, video y música · generacion
- [ ] T20 · ElevenLabs: voz y efectos · generacion

### Ola 8 · 0/3
- [ ] T17 · Pantalla del costo y el sí · aprobaciones
- [ ] T21 · Generar las escenas en paralelo · generacion
- [ ] T24 · Montar en Vercel Sandbox · montaje

### Ola 9 · 0/1
- [ ] T22 · Fallas, modelo alterno y cobro dudoso · generacion

### Ola 10 · 0/1
- [ ] T25 · Workflow completo: del sí al video

### Ola 11 · 0/1
- [ ] T26 · API de Mis anuncios, papelera y continuar · anuncios

### Ola 12 · 0/2
- [ ] T27 · Pantallas de avance, lista y descarga · anuncios
- [ ] T28 · Limpieza diaria y cabeceras de seguridad · anuncios

### Ola 13 · 0/1
- [ ] T29 · Recorrido completo y vista previa

## Siguiente paso
T01 (Proyecto base y comprobaciones de calidad). Meta lista para pegar: `masterplan.mjs goal`.

## Cómo se verifica
El gate (lint, typecheck, pruebas y build) se define en la fase 5 en `masterplan/plan/gate.md`.
Límites de módulos: `masterplan.mjs modulo revisar`. Instrucciones a agentes: `masterplan.mjs instruccion revisar`.
