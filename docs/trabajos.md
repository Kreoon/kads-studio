# Cómo levantar el estudio en casa-dev

Todo corre en `casa-dev` (usuario `dev`, zona `/srv/data/dev`), nunca en `servidor-casa` ni en este PC.
El nodo solo deja conectar a los puertos 48000-48999. No se escribe ninguna clave aquí: los valores viven en `.env.local` (permisos 600).

## 1. Subir el código
Desde el PC, copia el proyecto sin `node_modules`, `.git`, `.env*` ni `dist` a una carpeta propia, por ejemplo `/srv/data/dev/kads-studio-t07`.
Después, en esa carpeta del nodo:

```bash
cp ../kads-studio/.env.local .env.local   # las claves de la base de pruebas
npm ci                                    # solo si no hay node_modules
```

El disco del nodo está justo: no hagas más copias de las necesarias y no instales Firefox ni WebKit.

## 2. Base de pruebas
Supabase local en un pod de Podman (`kads`), solo en `127.0.0.1`:

```bash
bash scripts/base-pruebas.sh estado     # debe decir «ok» en las cuatro rutas
bash scripts/base-pruebas.sh arrancar   # si estaba parada; crea .env.local la primera vez
```

- API de Supabase: `127.0.0.1:48600`. Postgres: `127.0.0.1:48601`.
- Las claves se generan la primera vez y se quedan en `.env.local`. No las pegues en chats ni commits.
- `npm run db:test` corre las pruebas de la base.

## 3. Servidor de desarrollo

```bash
npm run dev -- --port 48430 --host 127.0.0.1
```

Cada persona o tarea usa su propio puerto libre del rango 48000-48999. No toques el servidor de `kads-studio`.
Las pruebas de navegador (`npm run test:e2e`) levantan el suyo, en el 48320 (`PUERTO_E2E` lo cambia), y lo cierran al terminar.

### Verlo desde el PC: túneles
El nodo no abre puertos al exterior. Desde el PC:

```bash
ssh -N -L 5173:127.0.0.1:48430 -L 48600:127.0.0.1:48600 casa-dev
```

- `5173` en el PC lleva al servidor de desarrollo: abre `http://localhost:5173`.
- `48600` lleva a la API de la base de pruebas: la página la necesita para entrar y subir fotos (`VITE_SUPABASE_URL` apunta a `127.0.0.1:48600`).

## 4. Cuenta de prueba
En la pantalla «Entrar» aparece el botón **Entrar con cuenta de prueba** solo con `MODO_PRUEBA=1` en desarrollo. Entra como `ana@prueba.local`, una cuenta de la base de pruebas.

- Debe estar en `CORREOS_PERMITIDOS` (en `.env.local`).
- La sesión se crea en el servidor de Vite; ninguna contraseña ni clave llega al navegador.
- Se niega sola si la base no es la de pruebas o si `MODO_PRUEBA` no es `1`. Solo vale para correos `@prueba.local`.

## 5. Qué es el modo prueba (`MODO_PRUEBA=1`)
Es el modo por defecto en desarrollo y en las pruebas: **no se gasta nada**.

- Los proveedores (APIMart, ElevenLabs, AI Gateway) no se llaman: responden grabaciones sintéticas y archivos de muestra generados en el equipo. Las claves de `.env.local` pueden estar vacías.
- El MP4 final sí se monta de verdad, con Chrome sin pantalla y FFmpeg en el mismo equipo.
- Cada render busca su propio puerto libre en 48000-48999; `montaje/chrome-casa.sh` hace lo mismo con el puerto de depuración de Chrome. Apunta a él con `MONTAJE_NAVEGADOR=<carpeta del proyecto>/montaje/chrome-casa.sh` en `.env.local`.
- El gasto real solo ocurre con `MODO_PRUEBA=0`, que nunca se usa en desarrollo.

## 6. Tarea programada de limpieza
Borra a los 30 días los clips y MP4, las fotos huérfanas y los anuncios en papelera; vence aprobaciones y desatasca la fila (ANU-005).

- Ruta: `GET /api/cron/limpieza`. Entra solo quien manda `Authorization: Bearer $CRON_SECRET`; sin `CRON_SECRET` configurado nadie pasa.
- En Vercel: `vercel.json` la declara en `crons` con `0 8 * * *` (todos los días a las 08:00 UTC).
- En casa-dev, a mano para probarla (el valor sale de `.env.local`, no lo escribas en el comando):

```bash
set -a; . ./.env.local; set +a
curl -s -H "Authorization: Bearer $CRON_SECRET" http://127.0.0.1:48430/api/cron/limpieza
```

Responde `{borrados}`. Sin el encabezado correcto responde 401.

## 7. Antes de dar algo por terminado
```bash
npm run test:e2e && npm test && npm run build && npm run lint && npm run typecheck
```

Pendiente: la vista previa en Kreoon no se hizo porque no hay despliegue ni cuenta de Vercel (ver `docs/pendientes.md`).
