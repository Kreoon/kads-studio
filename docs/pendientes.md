# Pendientes
- Seguridad (herramienta de planeación, no la app): masterplan/bin escribe rutas de "cambios" sin validar que queden dentro de masterplan/specs. Arreglar en el repo del plugin Masterplan.
- Seguridad (herramienta de planeación): masterplan/bin/politicas.mjs acepta excepciones escritas en el mismo contenido que revisa y su filtro de git push forzado se puede esquivar. Arreglar en el repo del plugin.
- /api/salud arranca un workflow en cada visita: antes de producción, dejarlo como respuesta simple.
- Conectar leerEnvServidor/leerEnvCliente y respuestaDeError al arranque (T07, cuando exista Supabase).
- T08: faltan los componentes subida de fotos, reproductor, aviso flotante y navegación, y las fuentes propias y lucide-react (paquetes fuera de proyecto.json.versiones). La pantalla de index.html aún no usa tokens.css.
- Montaje: instalar las fuentes de DESIGN.md en la composición antes de T24; npm test ahora descarga Chrome y renderiza (separar en CI).
- ANTES DE GASTAR: T19/T20 están hechas solo en modo prueba. Falta contrastar APIMart y ElevenLabs reales (labios en español, costos, errores, URL de música), Omni exige URL públicas, revisar Idempotency-Key (ADR-001) y la música de respaldo de ElevenLabs.
- T24, con cuenta de Vercel: la ruta `MODO_PRUEBA=0` de `modules/montaje/logica/sandbox.ts` nunca se ha ejecutado. Falta render real (tiempo y costo), comprobar que `montaje/` y `package.json` viajan en la función de Nitro, y preparar un snapshot (hoy cada intento instala bibliotecas, dependencias y Chrome).
- Guion: editar una escena a la vez que se da el «sí» no es atómico; cerrar con una función SQL.
- Generación (T21): los máximos de GEN-006 se cuentan sin candado; dos anuncios de una cuenta que avancen a la vez pueden pasarse. Cerrar con una función SQL.
- Gasto: `gasto.resolucion` sigue sin escribirse; generacion deduce el reenvío de un «sí» `cobro_dudoso` posterior al cierre. db:test en CI requiere DB_PRUEBAS_URL y psql.
- Alternos (T22), sin probar: gemini-omni-1.1-flash no admite `duration` (el clip podría quedar más corto que la voz); la imagen usa gpt-image-2.5-ext versión sunburst porque el gpt-image-2.5-sunburst de api.md no tiene precio verificado. No hay alterno para el video con labios (el caso de UGC), efectos ni música (api.md dice ElevenLabs y no hay cliente).
- T25: la imagen de cada escena es el primer cuadro del clip sin voz y una referencia (`@Escena-1`) en el hablado (SkyReels no admite primer cuadro con `ref_images`). Según docs.apimart.ai; sin probar con gasto real.
- T25: si un «sí» nuevo tarda más de 72 h, lo que quedó en vuelo vence en APIMart.
- T26: «Continuar» que solo monta (error → montando) no pasa por la fila de 10: puede haber 11 en marcha (ANU-006).
- T26: el límite de peticiones está escrito tres veces (guiones, aprobaciones, anuncios); llevarlo a shared.
- T26: si una tarea ya cobrada no se puede copiar porque su enlace venció, «Continuar» la vuelve a intentar sin pagar y falla siempre.
- T27: JS inicial en 173,91 kB gzip según Vite (169,8 KiB; antes 172,89 kB). Si el límite de 170 se mide en kB de 1000 bytes, ya se pasaba: importar shared/ui sin el índice o marcar sideEffects.
- T28: `crons` de vercel.json es la forma antigua; Vercel recomienda pasar a «Schedules».
- T28: cabeceras y cron de vercel.json sin probar en un despliegue (Nitro escribe su propia salida de build): revisar en el primer preview. La CSP permite *.supabase.co; se puede fijar al proyecto de producción.
- T29: la vista previa en Kreoon y repetir el recorrido allí no se hicieron: no hay despliegue ni cuenta de Vercel. Hacerlo en el primer preview, junto con la revisión de cabeceras y cron de T28.
- T29: el recorrido se prueba solo en Chromium (escritorio y celular emulado): el disco de casa-dev no da para Firefox ni WebKit.

## Revisión T25–T29 (observaciones menores, sin bloqueo)
- `continuarAnuncio` (rama «solo volver a montar») pasa de `error` a `montando` sin pasar por el tope de 10 simultáneos; mejor que use `arrancarOEncolar`.
- `guardarProgreso` (`piezas.ts`) no filtra por estado: un paso repetido podría bajar el progreso; añadir `.eq('estado','generando')`.
- El mapa `usos` de `contarUso` no se limpia nunca (irrelevante con pocos invitados).
- El banco de pruebas acumula anuncios «Termo de prueba» y gastos de las corridas e2e: limpiar de vez en cuando; los topes de prueba están subidos (1000/5000 USD) solo en casa-dev.
- Corridas cortadas dejan anuncios en `montando`/`generando`, un candado `/tmp/kads-e2e-recorrido.lock` y servidores vite huérfanos en casa-dev.
