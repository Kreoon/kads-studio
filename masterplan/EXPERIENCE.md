# Experiencia · Kads Studio

<!-- masterplan/EXPERIENCE.md · Fase 3 · masterplan:auditor-frontend verifica estos estados en la fase 7.
     Lo que va entre {llaves} es un dato que cambia. -->

## Personas
| Persona | Quiere | Dispositivo |
|---|---|---|
| Dueño del MVP (uso personal) | Sacar anuncios de sus productos sin pagar de más | Computador y celular |
| Emprendedor de e-commerce en LATAM, no programa (prueba de usabilidad y después) | Llegar de una foto a un video publicable sin ayuda | Sobre todo celular |

Se diseña primero para 360 px de ancho.

## Flujo principal
| # | La persona… | Pantalla | Éxito visible |
|---|---|---|---|
| 1 | Entra con Google o con enlace al correo | Entrar | Llega a Productos (primera vez) o a Mis anuncios |
| 2 | Crea su producto con fotos, precio, oferta y país | Producto nuevo | «Producto guardado.» |
| 3 | Elige el estilo | Estilo | Se crea el anuncio en borrador y pasa a Guion |
| 4 | Elige la IA, pide el guion y edita las escenas | Guion | 8 a 10 escenas editables |
| 5 | Ve el costo en USD y dice sí | Costo y sí | «Aprobado. Empezamos a hacer tu video.» |
| 6 | Ve el avance | Avance | Porcentaje y etapas en vivo hasta «Tu video está listo.» |
| 7 | Descarga el MP4 | Detalle del anuncio (desde Mis anuncios) | El archivo queda en su equipo |

Las pantallas 2 a 6 muestran arriba: «Producto · Estilo · Guion · Costo · Video», con la actual
marcada y «Paso {n} de 5» para lectores de pantalla.

## Mapa de pantallas
```mermaid
flowchart TD
  entrar["/entrar"] -->|con productos o anuncios| mis["/anuncios"]
  entrar -->|primera vez| prods["/productos"]
  prods --> nuevo["/productos/nuevo y /productos/:id"]
  prods --> estilo["/productos/:id/estilo"]
  nuevo --> estilo
  estilo --> guion["/anuncios/:id/guion"]
  guion --> costo["/anuncios/:id/costo"]
  costo -->|sí| avance["/anuncios/:id/avance"]
  costo -->|no| detalle["/anuncios/:id"]
  avance -->|pide un nuevo sí| costo
  avance -->|listo o no se pudo| detalle
  mis --> detalle
  mis --> guion
  mis --> costo
  mis --> avance
  mis <--> prods
```

| Ruta | Pantalla | Acceso | Propósito |
|---|---|---|---|
| `/entrar` | Entrar | público | Iniciar sesión |
| `/productos` | Productos | con sesión | Lista y punto de partida de un anuncio |
| `/productos/nuevo`, `/productos/:id` | Producto nuevo o editar | con sesión, propio | Ficha y fotos |
| `/productos/:id/estilo` | Estilo | con sesión, propio | Elegir 1 de 3 |
| `/anuncios/:id/guion` | Guion | con sesión, propio | Escribir y editar escenas |
| `/anuncios/:id/costo` | Costo y sí | con sesión, propio | Aprobar o rechazar |
| `/anuncios/:id/avance` | Avance | con sesión, propio | Ver cómo va |
| `/anuncios` (`?ver=papelera`) | Mis anuncios | con sesión | Lista y papelera |
| `/anuncios/:id` | Detalle | con sesión, propio | Ver, descargar, borrar |

`/` lleva a `/entrar`, `/productos` o `/anuncios` según el caso. Si la ruta no corresponde al estado
del anuncio (por ejemplo `/costo` de uno listo), se redirige a la que sí. No hay roles.

## Estados por pantalla

### Reglas comunes
- **Cargando:** renglones con la forma del contenido; el texto indicado se anuncia al lector de pantalla. A los 10 s se agrega «Está tardando más de lo normal.» con «Volver a intentar».
- **Sin sesión:** cualquier ruta privada redirige a `/entrar` con «Entra para seguir.» y, al entrar, vuelve a donde estaba.
- **Sin permiso:** algo que no existe o es de otra cuenta se ve igual, para no revelar nada.
- **Sin internet:** aviso fijo «Sin internet. Lo que ya está en marcha sigue. Vuelve a conectarte para ver los cambios.»

### 1. Entrar
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Abriendo tu cuenta…» | ninguna |
| Vacío (inicial) | «Tu producto, convertido en video para vender.» / «Entra para empezar.» | «Entrar con Google» (primario); campo «Tu correo» + «Enviarme el enlace» |
| No invitada | «Esta cuenta no está invitada. Pide acceso a quien administra Kads Studio.» | «Entrar con otra cuenta» |
| Aviso | «Al entrar aceptas que guardemos tu correo y las fotos que subas para hacer tus videos.» (enlace «Privacidad») | ninguna |
| Error | Correo mal escrito: «Escribe un correo completo, como nombre@correo.com.» Envío fallido: «No pudimos enviar el enlace. Espera un minuto y vuelve a intentar.» Google: «No pudimos entrar con Google. Intenta de nuevo o usa tu correo.» | Reintentar |
| Sin permiso | Enlace vencido o usado: «Ese enlace ya no sirve. Pide uno nuevo.» Ruta privada: «Entra para seguir.» | «Enviarme otro enlace» |
| Éxito | «Revisa tu correo. Enviamos un enlace a {correo}. Ábrelo en este mismo equipo y navegador.» | «Cambiar el correo»; «Enviar de nuevo» (se activa a los 60 s) |

### 2. Productos
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tus productos…» | ninguna |
| Vacío | «Todavía no tienes productos.» / «Empieza con el que más quieras vender. Ten a mano sus fotos y su precio.» | «Crear mi primer producto» |
| Error | «No pudimos cargar tus productos. Revisa tu internet y vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «Entra para ver tus productos.» | «Entrar» |
| Éxito | Filas: foto, nombre, «{precio} {moneda} · {país}» | «Crear anuncio» por fila; «Editar»; «Nuevo producto» (primario de la vista; el de cada fila es secundario) |

### 3. Producto nuevo o editar
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando el producto…»; al subir: «Subiendo foto {n} de {total}…»; al guardar: «Guardando…» | botón bloqueado |
| Vacío | Zona de fotos: «Agrega al menos 1 foto. Te salen mejores videos con 4 o 5 desde ángulos distintos.» / «JPG, PNG o WebP, hasta 10 MB cada una. Máximo 8.» | «Elegir fotos» (abre cámara o galería) |
| Error | Guardar: «No pudimos guardar. Lo que escribiste sigue aquí. Vuelve a intentar.» Foto: «{archivo} pesa más de 10 MB. Usa una más liviana.» / «{archivo} no es JPG, PNG ni WebP. Cambia el formato y vuelve a subirla.» / «No se pudo subir {archivo}. Toca «Reintentar».» / «Ya tienes 8 fotos. Quita una para agregar otra.» | «Reintentar», «Quitar» |
| Sin permiso | «No encontramos este producto.» | «Ir a mis productos» |
| Éxito | «Producto guardado.» | Nuevo: pasa a Estilo. Editar: vuelve a Productos |

Campos, en este orden: fotos, «Nombre del producto», «País donde lo vendes», «Precio en ese país»
(muestra la moneda del país, p. ej. COP), «Tu oferta» (ejemplo: «Tratamiento completo x3 con envío
gratis»). Botón: «Guardar y elegir estilo» o «Guardar cambios».

Editar ofrece «Borrar producto»: «¿Borrar este producto? Deja de aparecer en tu lista.» con «Sí, borrar» / «Conservar». Con anuncios en marcha: «No se puede borrar mientras se hace un video suyo.»

### 4. Estilo
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando los estilos…»; al continuar: «Creando tu anuncio…» | botón bloqueado |
| Vacío | Nada elegido: «¿Cómo quieres que se vea el video de {producto}?» / «Elige un estilo para continuar.» | «Continuar» deshabilitado |
| Error | «No pudimos crear el anuncio. No se cobró nada. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «No encontramos este producto.» | «Ir a mis productos» |
| Éxito | Pasa a Guion con «Anuncio creado.» | automático |

Opciones:
- **UGC:** «Una persona habla a cámara y recomienda tu producto.»
- **Realista con narrador:** «Escenas que parecen grabadas con celular y una voz cercana que cuenta un cambio.»
- **Esqueleto:** «Un esqueleto 3D muestra qué le pasa al cuerpo. El formato viral.»

Mientras un estilo no tenga su guía, se muestra deshabilitado con «Disponible pronto». Debajo:
«Todos duran cerca de 1 minuto, con subtítulos y música.»

### 5. Guion
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | Abrir: «Cargando tu guion…». Escribiendo: «{IA} está escribiendo el guion. Puede tardar un minuto.» Guardando: «Guardando y calculando el costo…» | botón bloqueado |
| Vacío | «Aún no hay guion.» / «Elige quién lo escribe. Cuesta como máximo USD {tope}. Todavía no se crea ninguna imagen, voz ni video.» | Selector «Claude, GPT, Grok, Gemini» (una marcada «Sugerida»); «Sí, escribir el guion (máx. USD {tope})» |
| Límite de texto | «La escena {n} tiene {x} letras de más.» / «El guion quedó muy corto para un video de 1 minuto.» | corregir |
| Error | «No pudimos escribir el guion. Intenta de nuevo o elige otra IA.» Guardar: «No pudimos guardar tus cambios. Siguen aquí; vuelve a intentar.» Escena vacía: «Escribe lo que se dice en la escena {n}.» | «Intentar de nuevo» (muestra otra vez el tope), «Guardar de nuevo» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | «Tu guion está listo. {n} escenas. Lo escribió {IA}.» Con respaldo: «{IA pedida} no respondió, así que lo escribió {IA usada}.» Al guardar: «Cambios guardados.» | «Guardar y ver el costo» (primario) |

Cada escena: «Escena {n}», campo «Lo que se dice» (editable) y, plegado, «Lo que se ve» (solo
lectura). Secundario: «Escribir otro guion», con confirmación «Se reemplaza el guion actual, con
tus cambios. Cuesta como máximo USD {tope}.» y botones «Sí, escribir otro» / «Conservar este».

El «sí» de este paso es el toque en el botón que dice el precio. Si la IA elegida falla, el respaldo
solo se usa si cabe en ese máximo.

### 6. Costo y sí
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Calculando el costo…»; al aprobar: «Guardando tu respuesta…» | ambos botones bloqueados |
| Vacío | Sin guion: «Primero necesitas un guion para saber cuánto cuesta.» | «Ir al guion» |
| Error | Cálculo: «No pudimos calcular el costo. No se cobró nada. Vuelve a intentar.» Respuesta: «No pudimos guardar tu respuesta. No se empezó nada. Vuelve a intentar.» Precio cambiado: «El costo cambió a USD {total}. Revísalo y responde de nuevo.» Tope: «Hoy (o este mes) ya llegaste al máximo de gasto de USD {tope}. No se empezó nada.» | «Volver a intentar»; con tope, «Ver mis anuncios» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | Sí: «Aprobado. Empezamos a hacer tu video.» No: «Listo. No se va a generar nada.» | Sí: va a Avance. No: va a Detalle |

**Recibo** (título «Lo que cuesta este video»):

| Renglón | Valor |
|---|---|
| Imágenes ({n}) | USD {x} |
| Clips de video ({n}) | USD {x} |
| Voz | USD {x} |
| Efectos de sonido | USD {x} |
| Música de fondo | USD {x} |
| Escritura del guion (ya usada) | USD {x} |
| **Total** | **USD {total}** |

Debajo: «Es un estimado. Si fuera a costar más de 10 % por encima, paramos y te preguntamos.» /
«No se genera nada hasta que digas sí. Tienes hasta el {fecha} para responder.»
Botones, del mismo tamaño y visibles juntos: «Sí, hacer el video por USD {total}» (primario) y
«No, no hacerlo» (secundario). Enlace: «Cambiar el guion».

«No» pide confirmación: «¿No hacer este video? El anuncio quedará como rechazado.» con
«Sí, rechazar» / «Volver al costo».

#### Nuevo «sí» (la misma pantalla, con aviso arriba)
| Motivo | Aviso exacto |
|---|---|
| Cambio de modelo | «Necesitamos tu sí otra vez. El sistema que hace {las imágenes / los videos / la voz / la música} falló dos veces. Podemos seguir con uno parecido y el precio cambia. Todo está en pausa.» |
| Cobro dudoso | «No sabemos si una pieza ya se cobró. Si la pedimos otra vez, puede que la pagues dos veces. Todo está en pausa.» |
| Reanudar | «Faltan algunas piezas. Solo pagas lo que falta.» |
| Sobrecosto de más de 10 % | «Necesitamos tu sí otra vez. Terminar este video cuesta más de lo que aprobaste. Paramos antes de cobrar más.» |

| Renglón | Valor |
|---|---|
| Habías aprobado | USD {aprobado} |
| Ya se gastó | USD {gastado} |
| Falta por gastar | USD {falta} |
| **Nuevo total** | **USD {nuevo}** |

Botones: «Sí, seguir. Nuevo total: USD {nuevo}» y «No seguir». Confirmación del no: «¿Parar aquí?
Ya se gastaron USD {gastado} y no habrá video.» con «Sí, parar» / «Volver».
Con cambio de modelo, además: «Antes: {modelo anterior}. Ahora: {modelo propuesto}.»

### 7. Avance
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Buscando cómo va tu video…» | ninguna |
| Vacío | Recién aprobado, 0 %: «Ya recibimos tu sí. Estamos por empezar.» En fila: «Tu video está en fila. Ya tienes 10 en marcha; este empieza cuando termine uno.» | «Ver mis anuncios» |
| Error | Falla: «No pudimos terminar este video. {mensaje claro}. Se gastaron USD {gastado}.» Conexión: «Perdimos la conexión en vivo. Tu video sigue haciéndose.» | «Ver el detalle»; «Actualizar» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | «Tu video está listo.» | «Ver y descargar» |

En marcha: porcentaje, etapa actual y lista (varias pueden ir a la vez), cada una con «Pendiente»,
«En marcha» o «Lista»: «Imágenes ({n} de {total})», «Clips de video ({n} de {total})», «Voz»,
«Música y sonidos», «Unir todo y poner subtítulos». Texto fijo: «Puede tardar varios minutos. Puedes
cerrar esta página: el video sigue y lo encuentras en Mis anuncios.» Si un paso se repite solo:
«Algo falló y lo estamos intentando de nuevo.» Gasto: «Aprobado: USD {aprobado} · Gastado: USD {gastado}».

### 8. Mis anuncios (y Papelera)
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tus anuncios…» | ninguna |
| Vacío | «Aún no tienes anuncios.» / «Elige un producto y haz el primero.» Papelera: «La papelera está vacía. Lo que borres se guarda aquí 30 días.» | «Crear anuncio»; «Volver a mis anuncios» |
| Error | «No pudimos cargar tus anuncios. Vuelve a intentar.» Restaurar: «No pudimos recuperarlo. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «Entra para ver tus anuncios.» | «Entrar» |
| Éxito | Filas: miniatura 9:16, producto, estilo, fecha, etiqueta de estado. Al recuperar: «Anuncio recuperado.» | Tocar la fila; «Crear anuncio» (lleva a Productos); pestañas «Mis anuncios» / «Papelera» |

Orden: primero «Falta tu sí», luego en marcha, luego el resto por fecha.

### 9. Detalle del anuncio
| Estado | Texto exacto | Acción |
|---|---|---|
| Cargando | «Cargando tu anuncio…»; al bajar: «Preparando la descarga…» | botón bloqueado |
| Vacío | Sin video: según la tabla de estados de abajo. Video borrado por antigüedad: «Este video ya no está disponible. Guardamos los videos 30 días.» | «Crear otro anuncio» |
| Error | Ver: «No pudimos abrir el video. Vuelve a intentar.» Descarga: «No se pudo descargar. Toca de nuevo para crear un enlace nuevo.» Borrar: «No pudimos moverlo a la papelera. Vuelve a intentar.» | «Volver a intentar» |
| Sin permiso | «No encontramos este anuncio.» | «Ir a mis anuncios» |
| Éxito | Reproductor, «Versión 1 · {duración} · Vertical 1080×1920», «Disponible hasta el {fecha}.» Al bajar: «Descarga iniciada. Búscalo en tus descargas o archivos.» Al borrar: «Movido a la papelera.» con «Deshacer» | «Descargar video» (primario); «Mover a la papelera» |

Muestra además «Aprobaste USD {aprobado} · Se gastó USD {gastado}» y el guion en solo lectura.
En la papelera: «Está en la papelera. Se borra el {fecha}.» con «Recuperar».

### Estados del anuncio
| Estado | Etiqueta | Texto en el detalle o la fila | Acción y destino |
|---|---|---|---|
| borrador | «Borrador» | «Falta escribir el guion.» | «Seguir» → Guion |
| guion | «Guion» | «Revisa el guion y mira el costo.» | «Revisar guion» → Guion |
| por aprobar | «Falta tu sí» | «No se genera nada hasta que respondas. Tienes hasta el {fecha}.» | «Ver el costo» → Costo |
| en fila | «En fila» | «Empieza cuando termine otro de tus videos.» | «Ver avance» |
| generando | «Generando» | «Estamos creando imágenes, clips y sonido. {n} %» | «Ver avance» |
| montando | «Montando» | «Estamos uniendo todo y poniendo subtítulos. {n} %» | «Ver avance» |
| listo | «Listo» | «Tu video está listo.» | «Descargar video» |
| rechazado | «Rechazado» | «Dijiste que no. No se generó nada más.» | «Crear otro anuncio» → Estilo |
| vencido | «Vencido» | «Pasaron 8 días sin respuesta. No se generó nada más.» | «Crear otro anuncio» → Estilo |
| error | «No se pudo» | «No pudimos terminar este video. {mensaje claro}. Se gastaron USD {gastado}.» | «Continuar» (primario) → Costo o Avance; «Crear otro anuncio» → Estilo |

Rechazado, vencido y error pueden tener gasto previo (el guion, o partes ya generadas): el detalle
siempre muestra «Se gastó USD {gastado}».

## Primera vez
Entra y cae en Productos vacío, con un solo botón: «Crear mi primer producto». Sin tutorial ni datos
de ejemplo; cada paso dice qué sigue y si cuesta. La primera acción con costo (escribir el guion)
muestra el precio en el botón.

## Acciones destructivas
| Acción | Protección |
|---|---|
| Mover anuncio a la papelera | Sin diálogo; «Deshacer» 8 s y 30 días en la papelera. No disponible en fila, generando ni montando |
| Quitar una foto | «Deshacer» antes de guardar; no se puede dejar el producto sin fotos |
| Escribir otro guion | Confirmación (reemplaza y cuesta) |
| Rechazar el costo o no seguir | Confirmación |
| Salir con cambios sin guardar | «Tienes cambios sin guardar.» «Seguir editando» / «Salir sin guardar» |

## Formularios
- Se valida al salir de cada campo y al enviar; el error desaparece al corregir.
- Al enviar con errores: resumen arriba «Faltan {n} datos para continuar.» y foco en el primer campo con error.
- El botón no se bloquea antes de tocarlo por datos faltantes (así dice qué falta). Se bloquea mientras envía.
- Doble envío: botón bloqueado y el servidor trata la repetición como la misma orden; nunca dos cobros.

| Campo | Mensaje |
|---|---|
| Fotos | «Agrega al menos 1 foto del producto.» |
| Nombre | «Escribe el nombre del producto.» |
| País | «Elige el país donde lo vendes.» |
| Precio | «Escribe el precio, solo números y mayor que cero.» |
| Oferta | «Escribe tu oferta. Si no hay, pon «Sin oferta».» |

## Móvil
- Barra inferior fija con «Mis anuncios» y «Productos»; en los pasos del anuncio se oculta y queda «Atrás».
- La acción principal va en una barra fija abajo, al alcance del pulgar; no tapa el campo enfocado.
- Costo y sí: los dos botones apilados a lo ancho; el total visible sin desplazarse en 360 × 640.
- Guion: la tira en una columna. En escritorio (1024 px o más) se suma a la derecha un resumen fijo con número de escenas y la acción.
- Detalle: video arriba, descarga justo debajo.
- Probar en Chrome y Safari de celular y en Chrome, Safari y Firefox de escritorio.

## Accesibilidad
Objetivo WCAG 2.2 AA.
- **Teclado:** el flujo de 7 pasos se completa sin ratón. Sin atajos propios, para no aprobar un gasto por accidente; se usan `Tab`, `Shift+Tab`, `Enter`, `Espacio`, flechas en los grupos de opciones y `Esc` en diálogos y menús.
- **Al cambiar de pantalla:** el foco va al título (`h1`) y cambia el título de la pestaña («{pantalla} · Kads Studio»). Enlace «Saltar al contenido» primero.
- **Orden de foco:** navegación, título, pasos, contenido en orden visual, acción principal, acciones secundarias. En Costo y sí: título, aviso, recibo, fecha límite, «Sí», «No», «Cambiar el guion»; ningún botón recibe el foco solo.
- **Lectores de pantalla:** el recibo es una tabla con encabezados; las etiquetas de estado se leen como texto; cada escena es un grupo «Escena {n} de {total}»; las fotos se describen «Foto {n} de {producto}».
- **Anuncios en vivo:** `aria-live="polite"` al cambiar de etapa y cada 25 %; `role="alert"` para errores y para el nuevo «sí».
- **Barra de avance:** `role="progressbar"` con `aria-valuenow` y texto de la etapa.
- **Táctil:** objetivos de 44 × 44 px como mínimo, separados 8 px.
- **Video:** con subtítulos quemados, controles nativos y sin reproducción automática.
- **Zoom:** usable al 200 % y sin desplazamiento horizontal a 320 px. Movimiento reducido según `DESIGN.md`.

Cada `{mensaje claro}` sale de esta tabla:

| Causa | Mensaje |
|---|---|
| Proveedor caído o lento | «El sistema que crea las piezas no respondió» |
| Contenido rechazado | «El sistema no aceptó una imagen o un texto. Cambia la foto o la escena» |
| Montaje | «No pudimos unir las piezas» |
| Guion | «No pudimos escribir el guion» |
| Otra | «Algo falló de nuestro lado» |

## Textos clave
Tono: de tú, frases cortas, sin jerga; cada error dice qué pasó y qué hacer. Dinero siempre como
«USD 4,20» (dos decimales, redondeando hacia arriba; menos de un centavo: «menos de USD 0,01»).

| Dónde | Texto |
|---|---|
| Título de Entrar | «Tu producto, convertido en video para vender.» |
| Botones principales | «Guardar y elegir estilo», «Continuar», «Guardar y ver el costo», «Sí, hacer el video por USD {total}», «Descargar video» |
| Promesa (bajo el costo) | «No se genera nada hasta que digas sí.» |
| Error genérico | «Algo falló de nuestro lado. Vuelve a intentar en un momento.» |
| Sesión vencida | «Tu sesión se cerró. Entra otra vez para seguir.» |
| Correo del enlace (asunto) | «Tu enlace para entrar a Kads Studio» |
| Correo del enlace (cuerpo) | «Toca el botón para entrar. Sirve una sola vez. Si no lo pediste, ignora este correo.» Botón: «Entrar» |
| Cerrar sesión | «Salir» |

No hay correos de aviso de video listo en el MVP: el aviso es la app.

## Legibilidad para buscadores y agentes
Solo `/entrar` es pública: `lang="es"`, título «Entrar · Kads Studio», descripción «Crea videos para
vender tu producto.», un `h1`. Uso personal: `noindex`. Sin datos estructurados ni `llms.txt`.

## Decisiones asumidas y preguntas abiertas
Asumido (se puede cambiar):
- La papelera es una pestaña de Mis anuncios, no una pantalla aparte.
- El guion se paga con un «sí» en el propio botón, con el máximo a la vista.
- Desde rechazado, vencido o error se crea un anuncio nuevo; no se reactiva el anterior.
- El país define la moneda del precio.
- Claro u oscuro según el equipo.

Resueltas:
- Voces: se configuran en `ELEVENLABS_VOCES` (una por defecto, sin selector en el MVP); el dueño las elige con muestras antes de generar de verdad.
- «Sí» del guion: `aprobacion.motivo = guion` (`datos.md`).
- Sobrecosto: motivo `sobrecosto` (`datos.md`).
- «En fila»: estado guardado `en_fila` (`datos.md`).
- «No» al nuevo «sí»: `rechazado`, sin entregar partes ni cobrar más.
- Vencido o rechazado: se crea un anuncio nuevo. Error: «Continuar» reutiliza lo hecho.
- Borrar producto: borrado suave desde «Producto nuevo o editar», con confirmación, si no hay anuncios en marcha.
- IA «Sugerida»: Claude.
