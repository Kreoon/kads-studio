# Pendientes
- Seguridad (herramienta de planeación, no la app): masterplan/bin escribe rutas de "cambios" sin validar que queden dentro de masterplan/specs. Arreglar en el repo del plugin Masterplan.
- Seguridad (herramienta de planeación): masterplan/bin/politicas.mjs acepta excepciones escritas en el mismo contenido que revisa y su filtro de git push forzado se puede esquivar. Arreglar en el repo del plugin.
- /api/salud arranca un workflow en cada visita: antes de producción, dejarlo como respuesta simple.
- Conectar leerEnvServidor/leerEnvCliente y respuestaDeError al arranque (T07, cuando exista Supabase).
- T08: faltan los componentes subida de fotos, reproductor, aviso flotante y navegación, y las fuentes propias y lucide-react (paquetes fuera de proyecto.json.versiones). La pantalla de index.html aún no usa tokens.css.
- Costos: falta cotizar la imagen del personaje (GEN-011, US$0,03) y tratar como desconocido (no 0) un costo que AI Gateway no informe. Cerrar en T21.
- Montaje: instalar las fuentes de DESIGN.md en la composición antes de T24; npm test ahora descarga Chrome y renderiza (separar en CI).
- Gasto: definir quién escribe gasto.resolucion en cobro_dudoso (propuesta: decidir_aprobacion). db:test en CI requiere DB_PRUEBAS_URL y psql.
