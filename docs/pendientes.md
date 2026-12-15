# Pendientes
- Seguridad (herramienta de planeación, no la app): masterplan/bin escribe rutas de "cambios" sin validar que queden dentro de masterplan/specs. Arreglar en el repo del plugin Masterplan.
- Seguridad (herramienta de planeación): masterplan/bin/politicas.mjs acepta excepciones escritas en el mismo contenido que revisa y su filtro de git push forzado se puede esquivar. Arreglar en el repo del plugin.
- /api/salud arranca un workflow en cada visita: antes de producción, dejarlo como respuesta simple.
- Conectar leerEnvServidor/leerEnvCliente y respuestaDeError al arranque (T07, cuando exista Supabase).
- T08: faltan los componentes subida de fotos, reproductor, aviso flotante y navegación, y las fuentes propias y lucide-react (paquetes fuera de proyecto.json.versiones). La pantalla de index.html aún no usa tokens.css.
