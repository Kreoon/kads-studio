---
# masterplan/DESIGN.md · Fase 3 · Kads Studio
# Tokens fuente de verdad. El constructor los traduce a variables CSS; ningún color, tamaño
# ni duración fuera de aquí. Contraste calculado (WCAG 2.2): texto normal >= 4.5, grande e interfaz >= 3.
version: 1
color:
  modo: "sigue a prefers-color-scheme; sin selector manual en el MVP"
  claro:
    fondo: "#F3EEE3"
    superficie: "#FCFAF5"
    superficie2: "#E9E2D3"
    texto: "#16161A"
    textoSuave: "#5A564D"
    acento: "#7A5B22"
    acentoHover: "#634918"
    acentoTexto: "#7A5B22"
    sobreAcento: "#FCFAF5"
    acentoFondo: "#EFE4CC"
    exito: "#2F6B2A"
    exitoFondo: "#E2EEDC"
    aviso: "#8F4A0E"
    avisoFondo: "#F7E6D3"
    error: "#A3342A"
    errorFondo: "#F6E0DC"
    sobreError: "#FCFAF5"
    borde: "#D8D0BE"          # solo decorativo
    bordeControl: "#7F796C"
    foco: "#7A5B22"
  oscuro:
    fondo: "#16161A"
    superficie: "#1E1E23"
    superficie2: "#2A2A30"
    texto: "#F3EEE3"
    textoSuave: "#B4AEA2"
    acento: "#C9A66B"
    acentoHover: "#E2C690"
    acentoTexto: "#E2C690"
    sobreAcento: "#16161A"
    acentoFondo: "#322A1C"
    exito: "#8FBF7A"
    exitoFondo: "#22301F"
    aviso: "#E89A5C"
    avisoFondo: "#36261A"
    error: "#E58A7D"
    errorFondo: "#3A2220"
    sobreError: "#16161A"
    borde: "#34343B"          # solo decorativo
    bordeControl: "#7D786F"
    foco: "#E2C690"
  pares:            # principales; la tabla completa está en "Color"
    - { nombre: base,     claro: 15.60, oscuro: 15.60 }
    - { nombre: suave,    claro: 6.32,  oscuro: 8.18 }
    - { nombre: primario, claro: 6.01,  oscuro: 7.86 }
    - { nombre: peligro,  claro: 6.53,  oscuro: 7.10 }
tipografia:
  titulos: { familia: "Bricolage Grotesque", respaldo: "'Segoe UI', system-ui, sans-serif", pesos: [600, 700] }
  texto: { familia: "Instrument Sans", respaldo: "'Segoe UI', system-ui, sans-serif", pesos: [400, 500, 600] }
  mono: { familia: "ui-monospace", respaldo: "ui-monospace, monospace" }
  escala:                  # rem
    razon: 1.25
    xs: 0.75
    sm: 0.875
    base: 1
    lg: 1.25
    xl: 1.563
    "2xl": 1.953
    "3xl": 2.441
  interlineado: { titulos: 1.15, texto: 1.55 }
  medidaMaxima: "68ch"
espacio:
  base: 4
  pasos: [0, 4, 8, 12, 16, 24, 32, 48, 64, 96]
radio: { ninguno: 0, sm: 2, md: 4, lg: 8, completo: 9999 }
sombra:
  ninguna: "none"
  baja: "0 1px 2px rgb(0 0 0 / 0.16)"
  media: "0 8px 24px rgb(0 0 0 / 0.28)"
motion:
  duracion: { instantanea: 80, rapida: 150, media: 220, lenta: 300 }   # ms
  curva:
    salida: "cubic-bezier(0.2, 0.8, 0.2, 1)"     # elementos que aparecen
    entrada: "cubic-bezier(0.4, 0, 1, 1)"        # elementos que se van
    estandar: "cubic-bezier(0.2, 0, 0.2, 1)"
  reducido: "respeta prefers-reduced-motion: solo opacidad, sin desplazamientos ni giros"
rendimiento:
  LCP_ms: 2500
  INP_ms: 200
  CLS: 0.1
  jsInicial_kb_gzip: 170
---

# Sistema visual · Kads Studio

## Dirección
**Preciso como una hoja de rodaje.** La referencia es el papeleo de una productora de cine: escenas
numeradas en una tira vertical y el presupuesto como un recibo que se firma antes de grabar.
La identidad es la del producto (grafito, marfil y dorado), sobria y plana. Se distingue de un panel
genérico porque sus dos piezas centrales son la **tira de escenas 9:16** y el **recibo de costo**,
no una rejilla de tarjetas con métricas.

Le habla a quien vende por internet en LATAM y no programa: una sola decisión por pantalla y el
dinero siempre a la vista.

### Las dos piezas propias
- **Tira de escenas:** lista vertical; cada escena tiene a la izquierda un cuadro 9:16 con su número
  y a la derecha su texto. Antes de generar, el cuadro muestra solo el número sobre `superficie2`;
  después, la imagen de la escena. Se usa en Guion, Avance y Detalle.
- **Recibo de costo:** una columna de máximo 420 px, renglones «concepto ...... USD», línea divisora
  discontinua y total en `3xl` de Bricolage. Borde `borde`, sin sombra. Se usa en Costo y sí.

## Color
Significados: **dorado** = acción principal y avance; **verde** = listo; **naranja** = necesita tu
atención; **rojo** = falló o se borra. El color nunca va solo: cada estado lleva texto e ícono.

El dorado claro de marca (`#C9A66B`) es acción en oscuro; en claro se usa la versión bronce
(`#7A5B22`) porque el original sobre marfil da 1,98:1.

### Contraste calculado (WCAG 2.x)
| Par (texto / fondo) | Claro | Oscuro | Mínimo | Uso |
|---|---|---|---|---|
| texto / fondo | 15,60 | 15,60 | 4,5 | cuerpo |
| texto / superficie | 17,30 | 14,35 | 4,5 | paneles, campos |
| texto / superficie2 | 13,99 | 12,33 | 4,5 | hover secundario |
| textoSuave / fondo | 6,32 | 8,18 | 4,5 | ayudas, fechas |
| textoSuave / superficie | 7,01 | 7,52 | 4,5 | ayudas en paneles |
| textoSuave / superficie2 | 5,67 | 6,46 | 4,5 | deshabilitado |
| sobreAcento / acento | 6,01 | 7,86 | 4,5 | botón primario |
| sobreAcento / acentoHover | 8,06 | 10,92 | 4,5 | botón primario hover |
| acentoTexto / fondo | 5,42 | 10,92 | 4,5 | enlaces |
| acentoTexto / superficie | 6,01 | 10,05 | 4,5 | enlaces en paneles |
| acentoTexto / superficie2 | 4,87 | 8,64 | 4,5 | enlaces en filas hover |
| acentoTexto / acentoFondo | 4,97 | 8,57 | 4,5 | etiqueta «En marcha» |
| texto / acentoFondo | 14,30 | 12,23 | 4,5 | aviso informativo |
| exito / fondo | 5,57 | 8,51 | 4,5 | confirmaciones |
| exito / superficie | 6,18 | 7,83 | 4,5 | confirmaciones en paneles |
| exito / exitoFondo | 5,37 | 6,55 | 4,5 | etiqueta «Listo» |
| texto / exitoFondo | 15,03 | 12,02 | 4,5 | aviso de éxito |
| aviso / fondo | 5,75 | 7,91 | 4,5 | advertencias |
| aviso / superficie | 6,38 | 7,28 | 4,5 | advertencias en paneles |
| aviso / avisoFondo | 5,46 | 6,35 | 4,5 | etiqueta «Falta tu sí» |
| texto / avisoFondo | 14,79 | 12,53 | 4,5 | aviso de nuevo sí |
| error / fondo | 5,89 | 7,10 | 4,5 | errores de campo |
| error / superficie | 6,53 | 6,53 | 4,5 | errores en paneles |
| error / errorFondo | 5,39 | 5,78 | 4,5 | etiqueta «No se pudo» |
| texto / errorFondo | 14,28 | 12,70 | 4,5 | aviso de error |
| sobreError / error | 6,53 | 7,10 | 4,5 | botón de peligro |
| bordeControl / fondo | 3,74 | 4,11 | 3 | campos, casillas |
| bordeControl / superficie | 4,15 | 3,78 | 3 | campos en paneles |
| bordeControl / superficie2 | 3,35 | 3,25 | 3 | campos deshabilitados |
| foco / fondo | 5,42 | 10,92 | 3 | anillo de foco |
| foco / superficie | 6,01 | 10,05 | 3 | anillo de foco |
| foco / superficie2 | 4,87 | 8,64 | 3 | anillo de foco |
| acento / superficie2 | 4,87 | 6,21 | 3 | barra de avance |

Decorativo, sin información (no exige mínimo): `borde` sobre `fondo` 1,33 claro y 1,46 oscuro.
Nunca se usa `borde` para delimitar un control.

Correcciones sobre la identidad de `docs/que-contiene.html`:
1. Dorado `#C9A66B` como texto sobre marfil (1,98) pasa a `#7A5B22` en claro.
2. Gris `#77736B` en texto pequeño sobre grafito (3,82) pasa a `#B4AEA2`.
3. `#34343B` como borde de control (1,46) pasa a `bordeControl`.

Reglas: no se baja la opacidad de un texto para «suavizarlo»; no se escribe texto encima de fotos ni
videos (va debajo o en una etiqueta de fondo sólido). El velo de los diálogos es negro al 60 % y no
lleva texto encima.

## Tipografía
- **Bricolage Grotesque** (títulos, totales de dinero): ya es la voz de la marca.
- **Instrument Sans** (todo lo demás): compacta y clara en pantallas angostas; reemplaza a Inter.
- Se sirven desde la app (paquetes `@fontsource-variable`, verificar nombre al construir), solo
  subconjunto `latin`, `font-display: swap`. Sin pedidos a Google Fonts.

| Elemento | Nivel | Peso |
|---|---|---|
| Título de pantalla | `2xl` (móvil `xl`) | 700 titulos |
| Total del recibo | `3xl` | 700 titulos |
| Subtítulo | `lg` | 600 titulos |
| Cuerpo y campos | `base` (nunca menos en campos: iOS hace zoom) | 400 texto |
| Botón y etiqueta de campo | `base` / `sm` | 600 / 500 texto |
| Ayuda, fecha | `sm` | 400 texto |
| Número de escena, etiqueta de estado | `xs` | 600 texto |

Cifras de dinero y porcentajes con `font-variant-numeric: tabular-nums`. Sin MAYÚSCULAS sostenidas
en textos de más de dos palabras.

## Espacio y ritmo
- Dentro de un componente: 8 o 12. Entre campos: 16. Entre bloques: 32. Arriba de pantalla: 24 móvil, 48 escritorio.
- Margen lateral: 16 móvil, 32 escritorio. Ancho máximo: 1040 px; formularios y recibo, 640 px.
- Listas como filas separadas por una línea `borde`, no como tarjetas sueltas.

## Forma y profundidad
- `md` (4) en botones y campos; `lg` (8) en paneles y diálogos; `sm` (2) en etiquetas y cuadros de escena.
- `completo` solo para el indicador de carga y la foto de la cuenta.
- Plano por defecto: la jerarquía sale del color de superficie y del espacio. `sombra.media` solo en
  diálogos, menús y avisos flotantes; `sombra.baja` en la barra fija de acciones del móvil.

## Movimiento
| Qué | Duración | Curva |
|---|---|---|
| Hover y presión | 80 a 150 ms | salida |
| Aparece diálogo, menú, aviso | 220 ms | salida |
| Se va | 150 ms | entrada |
| Barra de avance (`transform: scaleX`) | 300 ms | estandar |
| Cuadro de escena que llega (opacidad) | 220 ms | salida |

Solo se anima `transform` y `opacity`. Sin `transition: all`, sin confeti, sin animar cifras de
dinero. Con movimiento reducido: el indicador de carga se reemplaza por el texto «Cargando» y la
barra salta sin transición.

## Componentes base
Base: shadcn/ui ajustado a estos tokens. Foco visible en todos: anillo de 2 px `foco` separado 2 px.
Alto táctil mínimo 44 px (botón primario 48 px).

| Componente | Variantes | Estados y notas |
|---|---|---|
| Botón | primario, secundario (borde `bordeControl`), texto, peligro | reposo; hover (primario `acentoHover`, secundario `superficie2`, texto subrayado, peligro subrayado); foco; activo (baja 1 px); deshabilitado (`superficie2` + `textoSuave`, con el motivo escrito al lado); cargando (indicador + texto en gerundio, mismo ancho, no se puede volver a tocar). Un solo primario por vista |
| Campo (texto, número, selector, área) | normal, con ayuda | reposo (`bordeControl`); hover (borde `texto`); foco; deshabilitado; error (borde `error` 2 px + ícono + mensaje ligado con `aria-describedby`) |
| Subida de fotos | zona + miniaturas | reposo, arrastrando (`acentoFondo`), foco, subiendo (avance por foto), error por foto, completo (8 de 8, deshabilitada). Botón «Quitar» visible siempre, no solo al pasar el cursor |
| Opción de estilo y de IA | grupo de selección única | reposo, hover, foco, elegida (borde `acento` 2 px + ícono de check + «Elegido»), deshabilitada («Disponible pronto») |
| Etiqueta de estado | Borrador, Guion (neutras: `superficie2` + `texto`); Falta tu sí, Vencido (aviso); En fila (neutra); Generando, Montando (acento); Listo (éxito); Rechazado (neutra); No se pudo (error) | siempre ícono + palabra; no es botón |
| Tira de escenas | editable, en vivo, lectura | cargando (renglones con forma), pendiente, generando, lista, error; la editable tiene foco por escena |
| Recibo de costo | inicial, nuevo sí | calculando, listo, desactualizado (total atenuado a `textoSuave` + «Calculando de nuevo») |
| Barra de avance | con porcentaje y etapa | en marcha, en pausa (aviso), completa (éxito) |
| Diálogo | confirmar | foco atrapado, `Esc` cierra, vuelve el foco a quien lo abrió; el botón enfocado al abrir es el que no hace daño |
| Aviso en la pantalla | info, éxito, aviso, error | ícono + qué pasó + qué hacer + acción |
| Aviso flotante | con «Deshacer» | dura 8 s, se pausa con foco o cursor |
| Vacío | por pantalla | título, una frase y un botón; sin ilustración genérica |
| Reproductor | video 9:16 nativo | sin autoplay, `preload="metadata"`, alto máximo 70 % de la pantalla |
| Navegación | barra superior (escritorio), barra inferior (móvil) | dos destinos: «Mis anuncios» y «Productos»; actual con línea `acento` + peso 600 + `aria-current` |

## Iconos e imágenes
- Solo `lucide-react`, trazo 1,75, tamaños 16, 20 y 24. Ícono sin texto únicamente en cerrar y quitar, con `aria-label`.
- Las imágenes son las del usuario (fotos y escenas). Miniaturas en WebP o JPG al tamaño mostrado, con `width` y `height`, `loading="lazy"`.
- Sin ilustraciones de relleno. La muestra de cada estilo es texto más un cuadro 9:16 numerado hasta que exista un video de ejemplo propio.

## No usar
- Degradados en fondos, botones o titulares (incluido violeta-azul).
- Héroe centrado con dos botones: «Entrar» va directo a la acción.
- Rejillas de tres tarjetas iguales y paneles de métricas inventadas.
- Emojis como íconos; destellos o varitas para decir «IA».
- Inter por defecto; un solo peso y tamaño para todo.
- Sombras difusas en todo, efecto vidrio y barras con desenfoque.
- Bordes en forma de píldora en botones, campos o etiquetas.
- Más de un botón primario por vista.
- «Crear con magia», «Potencia tus ventas», textos de relleno.
- Jerga en pantalla: «render», «task», «workflow», «tokens», «API», nombres de proveedores de imagen y voz, códigos de error.
- Estados vacíos de «No hay datos».
- Confeti o celebraciones al gastar o al terminar.
- Un «sí» preseleccionado, con temporizador o más escondido que el «no».
- Costos sin la sigla «USD» o junto al precio del producto sin decir cuál es cuál.

## Presupuestos de rendimiento
Medidos en móvil (perfil de Lighthouse) en Entrar, Mis anuncios y Costo y sí.

| Métrica | Presupuesto | Cómo se mide |
|---|---|---|
| LCP | < 2,5 s | Lighthouse móvil en CI y en producción |
| INP | < 200 ms | Lighthouse y datos de campo |
| CLS | < 0,1 | Lighthouse (cuadros 9:16 y miniaturas reservan su espacio) |
| JS inicial | 170 KB gzip; cada pantalla en carga diferida | reporte del build |
| Fuentes | 2 familias, subconjunto latin, ≤ 90 KB en total | revisión del build |
| Imágenes | miniatura ≤ 60 KB; tamaño explícito | revisión |
| Video | no se descarga hasta que la persona le da reproducir o descargar | revisión de red |
