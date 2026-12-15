# Kads Studio · Especificación del MVP

> Fuentes: `docs/arquitectura.pdf` (Documento de arquitectura, 11-dic-2026, 14 páginas) y `docs/que-contiene.html`.
> Cuando este documento cita una página, es la página del PDF. Lo que el PDF no define queda en **Preguntas abiertas** y no se asume.

## 1. Objetivo

Una persona entra, crea su producto y descarga un anuncio de video **MP4 vertical 1080×1920**, pagando solo lo que aprueba (pág. 2).

- **Para quién:** emprendedores de e-commerce y dropshipping en Latinoamérica que venden por Meta Ads y WhatsApp y no son programadores (pág. 1).
- **Por qué este corte:** es el camino que más valor da y prueba de una vez todas las piezas nuevas: login, base de datos, archivos, tareas largas, montaje en la nube y APIMart (pág. 2).
- **Uso del MVP:** personal. Corre en las cuentas de Alexander (organización Kreoon) en Vercel y Supabase, con sus claves de APIMart y ElevenLabs, en la dirección `<proyecto>.vercel.app`. No se cobra a terceros: el «costo» que se aprueba es el costo de uso (tokens y generaciones) que consumirá el anuncio. Más adelante estas cuentas se eliminan.

## 2. Recorrido de 7 pasos

| # | Paso | Qué hace la persona | Qué hace el sistema |
|---|------|---------------------|---------------------|
| 1 | **Entrar** | Inicia sesión con Google o correo. | Supabase Auth crea o abre la sesión. |
| 2 | **Producto** | Sube fotos y escribe nombre, precio, oferta y país. | Guarda el producto en Postgres y las fotos en un bucket privado. |
| 3 | **Estilo** | Elige uno de los 3 estilos del MVP. | Crea el anuncio en estado `borrador`. |
| 4 | **Guion** | Elige la IA (Claude, GPT, Grok o Gemini) o deja la sugerida. | Escribe el guion por escenas a través de AI Gateway y calcula el costo de generarlo. |
| 5 | **Costo y sí** | Ve el costo total desglosado y aprueba o rechaza. | El workflow queda en pausa (hook) sin gastar cómputo hasta que hay una decisión registrada. |
| 6 | **Generar** | Ve el avance en vivo. | Crea las tareas de APIMart (imágenes y clips), ElevenLabs (voz y efectos) y la música (ElevenLabs o APIMart, ver pregunta abierta 2) en paralelo y monta con FFmpeg + Remotion en Vercel Sandbox. |
| 7 | **Descargar** | Descarga el MP4. | Sube el MP4 a Storage, crea la versión y entrega un enlace firmado de descarga. |

Durante todo el proceso: avance en vivo (Supabase Realtime) y la lista **«Mis anuncios»** con sus versiones (pág. 2).

Secuencia técnica de referencia: pág. 9 (`POST /anuncios` → anuncio «por aprobar» → `start(anuncio)` → guion + costo → hook de espera → `resumeHook(aprobado)` → tareas por escena con `sleep` y consulta → clips a Storage → voz → montaje → MP4 a Storage → Realtime «listo»).

## 3. Estilos del MVP

El producto completo tiene 13 estilos (pág. 13). El MVP entra con 3 (propuesta de pág. 2), todos con narrador:

| Estilo | Tipo | Descripción (de `que-contiene.html`) |
|--------|------|--------------------------------------|
| **UGC** | Testimonio | Una persona creada con IA habla a cámara: reseña, rutina o recomendación. |
| **Realista con narrador** | Realista | Personas que parecen reales, grabadas como con celular, y una voz cercana que cuenta su cambio. |
| **Esqueleto** | Viral | El esqueleto 3D viral: «¿qué le pasa a tu cuerpo si…?» o «día 1 contra día 30». |

Cada estilo tiene su propia guía para que la IA escriba el guion, genere las escenas y las monte. **Las guías las entrega Alexander después, como una skill por estilo**; no se porta nada del repositorio `App-nube`.

### Formato del anuncio (decidido)
- **Duración:** 60 segundos en promedio; puede durar un poco menos o un poco más.
- **Escenas:** entre 8 y 10 por anuncio, para que el video tenga variación y no se vea todo igual.
- **Subtítulos** quemados en la imagen.
- **Música de fondo** siempre.
- **Efectos de sonido** con ElevenLabs.
- **Labios sincronizados** con la voz cuando una persona habla a cámara (UGC y Realista con narrador).
- **Versiones:** la meta son 4 versiones por generación, cada una con un gancho distinto; para arrancar rápido, el MVP debe entregar **al menos 1**.

## 4. Requisitos funcionales

Prioridad según pág. 3. RF-09 y RF-10 son prioridad Media y quedan fuera del MVP (ver sección 7).

| ID | El sistema debe… | Criterio de aceptación verificable |
|----|------------------|------------------------------------|
| **RF-01** | Registrar un producto con fotos, precio y oferta. | Una persona con sesión crea un producto con nombre, entre 1 y 8 fotos (JPG, PNG o WebP, hasta 10 MB cada una; otro formato o peso se rechaza con un mensaje claro), un precio, la oferta y el país de ese precio; la pantalla recomienda subir entre 4 y 5 fotos con ángulos distintos. Al recargar la página el producto sigue en su lista y sus fotos están en un bucket privado (la URL pública sin firma responde 400/403). Sin nombre o sin foto, el formulario no se envía y dice qué falta. |
| **RF-02** | Iniciar sesión con Google o correo (Supabase Auth). | Una cuenta nueva entra con Google y otra con enlace mágico al correo; ambas quedan en `auth.users`. No hay roles: todas las cuentas son iguales. Sin sesión, toda ruta de la app redirige a «Entrar» y toda ruta de la API responde 401. |
| **RF-03** | Crear un anuncio de video eligiendo un estilo. | En el MVP la pantalla ofrece exactamente UGC, Realista con narrador y Esqueleto; al elegir uno se crea un `anuncio` ligado al producto con ese estilo y estado `borrador`. La API rechaza (400) cualquier estilo fuera de esos 3. *(El PDF dice «uno de 13 estilos»; en el MVP son 3.)* |
| **RF-04** | Escribir el guion con la IA elegida: Claude, GPT, Grok o Gemini. | La pantalla del guion tiene un selector con los 4 modelos. Para un mismo producto y estilo se genera el guion con cada uno de los 4; cada guion tiene escenas con orden, prompt visual y texto de voz, y queda guardado con el modelo que lo escribió. Si el modelo elegido falla, se usa el respaldo de la cadena (pág. 7) y queda registrado cuál respondió. Ningún archivo fuera de `src/ia/` importa un SDK de modelo. |
| **RF-05** | Mostrar el costo y pedir aprobación antes de generar. | Antes de cualquier llamada paga a APIMart o ElevenLabs, la pantalla muestra el costo total en dólares (USD) y su desglose (imágenes, clips, música, voz y la IA de texto ya usada). Sin una fila en `aprobacion` con decisión `aprobada` para ese anuncio, el registro de llamadas salientes a APIMart y ElevenLabs está vacío. Si la persona dice «no», el anuncio queda `rechazado` y no se genera nada. Antes de aprobar, la persona puede editar el texto de cada escena; al guardar, el costo se recalcula y se muestra de nuevo. Una aprobación sin respuesta caduca a los 8 días y el anuncio pasa a `vencido` sin generar nada. |
| **RF-06** | Generar imágenes y clips con APIMart. *(La música va aparte: ElevenLabs o APIMart según su costo, ver pregunta abierta 2.)* | Tras el «sí», cada escena tiene su imagen (modelo GPT 2.5) y su clip (modelo OmniFlash 1.0), guardados en Storage; en las escenas donde alguien habla a cámara, los labios van sincronizados con la voz; cada pedido queda en `tarea_apimart` con su `task_id`, modelo, estado y ruta. Al repetir un paso ya terminado (simulando un redeploy) no se crea un `task_id` nuevo. |
| **RF-07** | Generar la voz y los efectos de sonido con ElevenLabs, y la música de fondo con el proveedor elegido. | Cada escena con texto de voz tiene su audio en Storage y su duración guardada; el texto del audio coincide con el `texto_voz` de la escena. Las escenas que el guion marca con efecto de sonido tienen su efecto en Storage, y el anuncio tiene su música de fondo en Storage, con el proveedor que la generó registrado. |
| **RF-08** | Montar y exportar el MP4 vertical 1080×1920. | El archivo final, revisado con `ffprobe`, es H.264 + AAC, 1080×1920, con audio, de unos 60 segundos (8 a 10 escenas), y dura lo mismo que la suma de las escenas (±1 s). Lleva subtítulos quemados, voz, música de fondo y efectos. Cada generación entrega al menos 1 versión (meta: 4, cada una con un gancho distinto); cada versión queda en Storage como una `version` del anuncio y se descarga con un enlace firmado. |

## 5. Requisitos no funcionales

| ID | Atributo | Criterio de aceptación verificable |
|----|----------|------------------------------------|
| **RNF-01** | Seguridad | Ninguna clave aparece en el bundle del navegador (búsqueda de los prefijos de las claves en `dist/` da 0 resultados), en el repositorio ni en los logs. Las claves viven solo en variables de entorno de Vercel. |
| **RNF-02** | Control de gasto | Prueba automática: un anuncio sin aprobación termina sin ninguna llamada a APIMart ni ElevenLabs. Un cambio de modelo por falla vuelve a pausar el workflow y pide un nuevo «sí» con el nuevo precio (pág. 9). Si el gasto acumulado supera en más de 10 % el costo aprobado, la generación se detiene antes del siguiente cobro y pide un nuevo «sí». |
| **RNF-03** | Recuperación | Si se mata el proceso o se hace un deploy a mitad de un anuncio, el workflow sigue desde el último paso terminado, sin repetir pasos ni cobros, y el MP4 llega igual. |
| **RNF-04** | Tolerancia a fallos | Si APIMart falla, el paso se reintenta solo; tras 2 fallas del mismo paso el workflow se pausa y propone un modelo parecido con su precio, que necesita un nuevo «sí». |
| **RNF-05** | Privacidad | Toda tabla tiene RLS por `usuario_id`. Prueba: la cuenta B no puede leer, editar ni borrar productos, anuncios, archivos ni versiones de la cuenta A, ni por la API ni con la clave pública de Supabase. |
| **RNF-06** | Acceso | El recorrido completo funciona en Chrome, Safari y Firefox de escritorio y en Chrome y Safari de celular, sin instalar nada. |
| **RNF-07** | Usabilidad | Los textos de la interfaz no usan jerga técnica (sin «task_id», «workflow», «render», «RLS» ni códigos de error crudos). Cada error dice qué pasó y qué hacer. |
| **RNF-08** | Calidad de salida | El MP4 cumple el criterio de RF-08 y se sube sin errores a Meta Ads y TikTok como video vertical. |
| **RNF-09** | Rendimiento | Lo independiente corre en paralelo: las escenas de un anuncio se generan a la vez (respetando los límites de APIMart y ElevenLabs) y la voz se genera mientras se generan las imágenes. Prueba: el tiempo total de generación es menor que la suma de los tiempos de cada escena. Una cuenta puede tener hasta 10 anuncios en marcha a la vez; el número 11 espera en fila y la pantalla lo dice. |

## 6. Prioridades del MVP (MoSCoW, pág. 2)

- **DEBE:** login, producto, guion, costo y sí, generar, montar, descargar.
- **DEBERÍA:** avance en vivo, versiones, reintento con modelo parecido.
- **PODRÍA:** editar una escena y regenerarla, más estilos.
- **NO AHORA:** landings, WhatsApp, S.E.P, flujos y agentes, imágenes.

## 7. Modelo de datos (Supabase Postgres)

Reglas comunes a todas las tablas:
- `usuario_id uuid not null references auth.users(id)` y RLS activa desde la primera migración: cada cuenta solo ve y cambia lo suyo.
- `creado_en` y `actualizado_en` (`timestamptz`).
- Los archivos viven en buckets privados de Storage; la tabla guarda solo la ruta.

### producto
| Campo | Tipo | Nota |
|-------|------|------|
| id | uuid PK | |
| usuario_id | uuid FK → auth.users | |
| nombre | text | obligatorio |
| precio | numeric(12,2) | |
| moneda | text | ISO 4217, moneda del precio de venta en su país (p. ej. COP). Los costos de generación van siempre en USD. |
| oferta | text | p. ej. «Tratamiento completo x3 con envío gratis» |
| pais | text | ISO 3166-1 alfa-2 |
| fotos | text[] | rutas en el bucket `fotos`; entre 1 y 8 |

### anuncio
| Campo | Tipo | Nota |
|-------|------|------|
| id | uuid PK | |
| usuario_id | uuid FK | |
| producto_id | uuid FK → producto | |
| estilo | text | `ugc` · `realista_narrador` · `esqueleto` |
| modelo_guion | text | modelo pedido para el guion |
| modelo_guion_usado | text | el que respondió (puede ser el respaldo) |
| estado | text | `borrador` → `guion` → `por_aprobar` → `generando` → `montando` → `listo`; además `rechazado`, `vencido`, `error` |
| borrado_en | timestamptz, null | papelera: se puede recuperar durante 30 días |
| costo_estimado | numeric(12,4) | calculado antes del sí |
| costo_aprobado | numeric(12,4) | el de la aprobación vigente |
| costo_real | numeric(12,4) | suma de lo cobrado |
| workflow_run_id | text | id de la ejecución en Vercel Workflows |
| progreso | int | 0–100, para Realtime |
| ruta_musica | text, null | bucket `audios`; música de fondo |
| proveedor_musica | text, null | `elevenlabs` · `apimart` |
| error_mensaje | text | texto claro para la persona |

### escena
| Campo | Tipo | Nota |
|-------|------|------|
| id | uuid PK | |
| usuario_id | uuid FK | |
| anuncio_id | uuid FK → anuncio | |
| orden | int | único por anuncio |
| prompt | text | prompt visual |
| texto_voz | text | lo que dice el narrador |
| duracion_s | numeric(6,2) | duración del audio |
| ruta_imagen | text | bucket `clips` |
| ruta_clip | text | bucket `clips` |
| ruta_audio | text | bucket `audios` |
| efecto_sonido | text, null | descripción del efecto que pide el guion |
| ruta_efecto | text, null | bucket `audios` |
| estado | text | `pendiente` · `generando` · `lista` · `error` |

### version
| Campo | Tipo | Nota |
|-------|------|------|
| id | uuid PK | |
| usuario_id | uuid FK | |
| anuncio_id | uuid FK → anuncio | |
| numero | int | único por anuncio, empieza en 1 |
| gancho | text | el gancho con el que abre esta versión |
| ruta_mp4 | text | bucket `videos` |
| duracion_s | numeric(6,2) | |
| ancho / alto | int | 1080 / 1920 |
| creada_en | timestamptz | |

### tarea_apimart
| Campo | Tipo | Nota |
|-------|------|------|
| task_id | text PK | el que devuelve APIMart |
| usuario_id | uuid FK | |
| anuncio_id | uuid FK → anuncio | |
| escena_id | uuid FK → escena | |
| tipo | text | `imagen` · `video` |
| modelo | text | nombre del modelo en APIMart |
| clave_paso | text unique | `anuncio:escena:tipo:intento`; evita crear dos tareas para el mismo paso |
| estado | text | `creada` · `en_proceso` · `terminada` · `fallida` |
| url_resultado | text | URL temporal de APIMart |
| ruta_storage | text | copia guardada en Storage |
| costo | numeric(12,4) | |

### aprobacion
| Campo | Tipo | Nota |
|-------|------|------|
| id | uuid PK | |
| usuario_id | uuid FK | |
| anuncio_id | uuid FK → anuncio | |
| motivo | text | `generacion_inicial` · `modelo_alterno` · `regenerar_escena` |
| costo_estimado | numeric(12,4) | lo que se mostró |
| desglose | jsonb | imágenes, clips, música, voz, IA de texto |
| decision | text | `pendiente` · `aprobada` · `rechazada` · `vencida` |
| expira_en | timestamptz | creada + 8 días |
| decidida_en | timestamptz | |
| hook_token | text | para `resumeHook` del workflow |

### Relaciones
- producto 1 → N anuncio
- anuncio 1 → N escena
- anuncio 1 → N version
- anuncio 1 → N tarea_apimart; escena 1 → N tarea_apimart
- anuncio 1 → N aprobacion

### Storage (buckets privados)
`fotos`, `clips`, `audios`, `videos`. Ruta: `{usuario_id}/{producto_id|anuncio_id}/…`, con políticas que solo dejan leer y escribir en la carpeta propia. Los clips y los MP4 se guardan 30 días; lo que pasa a la papelera se borra a los 30 días.

Las generaciones de ElevenLabs (voz y efectos) también se registran para no repetir cobros; el registro concreto se define en el módulo de ElevenLabs.

## 8. Fuera del MVP

Imágenes (anuncios de imagen), investigación, landings, embudo de WhatsApp, Meta Ads S.E.P, flujos y la oficina (también la fábrica). Se suman por fases (pág. 2):
- **Fase 2:** anuncios de imagen, investigación, más estilos, biblioteca de avatares y editor.
- **Fase 3:** landings, embudo de WhatsApp y Shopify.
- **Fase 4:** flujos y agentes (Oficina y Fábrica como vistas) y Meta Ads S.E.P.

## 9. Criterios de éxito (pág. 2, propuestos)

1. 9 de cada 10 anuncios terminan sin error.
2. El costo real queda dentro del 10 % del costo mostrado antes del sí.
3. Una persona nueva llega al MP4 sin ayuda.
4. Si se cae o se redespliega, el anuncio sigue donde iba.
5. Cada cuenta ve solo sus productos y anuncios.

## 10. Decisiones tomadas (14-dic-2026)

Respuestas de Alexander a las preguntas abiertas de la primera versión. Varias son valores iniciales para arrancar rápido y se pueden cambiar.

| Tema | Decisión |
|------|----------|
| Cobro | Solo por uso: el costo que se aprueba es lo que consumen los tokens de IA y las generaciones. No hay cobro a terceros: el MVP es de uso personal. |
| Duración | 60 segundos en promedio, un poco más o un poco menos. |
| Escenas | Entre 8 y 10 por anuncio, para dar variación. |
| Guías de estilo | Llegan después, como una skill por estilo. |
| Imágenes | APIMart, modelo GPT 2.5. |
| Video | APIMart, modelo OmniFlash 1.0, también para las escenas con labios sincronizados. |
| Música | ElevenLabs o APIMart: se decide comparando el costo de uso (ver pregunta abierta 2). |
| Voz y efectos | ElevenLabs para la voz y los efectos de sonido. Las voces se eligen después (ver pregunta abierta). |
| Labios | Sincronizados con la voz cuando alguien habla a cámara. |
| Subtítulos y música | Subtítulos quemados en la imagen y música de fondo siempre. |
| Versiones | Meta: 4 versiones por generación, una por gancho. MVP: al menos 1. |
| Editar el guion | Sí, antes de aprobar el costo. |
| Selector de IA | Sí, en el MVP aparecen los 4 modelos. |
| Fotos | Mínimo 1 y máximo 8; la pantalla recomienda 4 o 5 con ángulos distintos. JPG, PNG o WebP, hasta 10 MB cada una. |
| Moneda | Dólares (USD), la moneda en que cobran los proveedores. |
| Tope de gasto | Si el costo real supera en más de 10 % lo aprobado, la generación se detiene y pide un nuevo «sí». |
| Precio | Un precio por producto, el de su país. |
| Login por correo | Enlace mágico. |
| Roles | Ninguno en el MVP. |
| Anuncios a la vez | 10 por cuenta. |
| Fallas antes de cambiar de modelo | 2. |
| Caducidad de la aprobación | 8 días. |
| Conservación | Clips y MP4 30 días; papelera de 30 días. |
| Modo prueba | Los tests usan respuestas grabadas de APIMart y ElevenLabs (sin gasto). Las claves reales de Alexander se usan solo en corridas con aprobación. |
| Medición del éxito | 9 de cada 10 anuncios sin error, medido sobre los primeros 20 anuncios; 3 personas nuevas prueban llegar al MP4 sin ayuda. |
| Cuentas | Todo en las cuentas de Alexander (organización Kreoon), listo para producción; se eliminan después. |
| Región | Estados Unidos para Supabase y Vercel (la persona está en Colombia). |
| Licencia de Remotion | No aplica por ahora: el MVP es de uso personal. Revisar antes de cobrar a otros. |
| Código | Se parte de cero; no se reutiliza el repositorio `App-nube`. |
| Afirmaciones de salud | Quedan a cargo de la persona; el MVP no avisa. |
| Dirección | `<proyecto>.vercel.app` en la cuenta de Vercel de Alexander. |

## 11. Preguntas abiertas

Lo que sigue sin definir. Se resuelve antes del módulo que lo necesita.

1. **Voces de ElevenLabs.** Cuáles se usan (y si la persona elige entre varias). Hace falta antes del módulo de voz.
2. **Proveedor de la música.** ElevenLabs o APIMart, según cuál cuesta menos por anuncio con calidad aceptable. Se decide con una comparación de costos antes del módulo de música; mientras tanto, el código de música va detrás de una sola interfaz para poder cambiar de proveedor sin tocar el resto.

## 12. Por verificar en la documentación oficial

No son preguntas para Alexander: se confirman en la documentación de cada servicio antes de escribir el código que los usa (regla 6 de `CLAUDE.md`).

- Que «GPT 2.5» (imágenes) y «OmniFlash 1.0» (video) existan con esos nombres en el catálogo de APIMart, su precio y sus límites de pedidos a la vez.
- Que OmniFlash 1.0 haga la sincronía de labios con un audio dado. Si no la hace, se avisa a Alexander antes de seguir.
- Que ElevenLabs genere efectos de sonido por API, su precio y sus límites.
- Precio de una pista de música de unos 60 segundos en ElevenLabs y en APIMart, para la comparación de la pregunta abierta 2.
