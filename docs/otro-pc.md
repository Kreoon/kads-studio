# Seguir el proyecto en otro computador

El repositorio trae el código, el plan, las decisiones y la base de datos en migraciones. **No trae** claves ni datos de prueba: eso se crea de nuevo en cada equipo.

## 1. Instalar (una sola vez)
- **Git:** https://git-scm.com/downloads
- **Node.js 24:** https://nodejs.org (el proyecto pide la versión 24)
- **Claude Code**, con el plugin Masterplan:

```bash
claude plugin marketplace add El-Master-IA/masterplan
claude plugin install masterplan@el-master-ia
```

## 2. Bajar el proyecto
El repositorio es privado: entra a GitHub con una cuenta que tenga acceso.

```bash
git clone https://github.com/Kreoon/kads-studio.git
cd kads-studio
npm ci
```

## 3. Elegir dónde corre la base de pruebas

### Opción A · Docker en ese computador
Sirve si el equipo no tiene acceso a casa-dev. Necesita Docker Desktop abierto.

```bash
npx supabase start
npx supabase status
```

Copia `.env.example` como `.env.local` y llena esto con lo que muestra `status`:

| Variable | Valor |
|---|---|
| `VITE_SUPABASE_URL` | `http://127.0.0.1:54321` |
| `VITE_SUPABASE_PUBLISHABLE_KEY` | la clave «Publishable» |
| `SUPABASE_SECRET_KEY` | la clave «Secret» |
| `DB_PRUEBAS_URL` | `postgresql://postgres:postgres@127.0.0.1:54322/postgres` |
| `CORREOS_PERMITIDOS` | `ana@prueba.local,beto@prueba.local` |
| `TOPE_DIARIO_USD` / `TOPE_MENSUAL_USD` | `20` / `150` |
| `CRON_SECRET` | cualquier texto largo inventado |
| `MODO_PRUEBA` | `1` |

Deja vacías las claves de APIMart, ElevenLabs y AI Gateway: en modo prueba no se usan.
Esta opción no se ha recorrido a mano todavía; la base de casa-dev sí.

### Opción B · casa-dev
Sirve si el equipo está en Tailscale y tiene el alias SSH `casa-dev` (la llave SSH es de cada equipo: no se copia por chat ni por git). Ya está todo armado allí; sigue [trabajos.md](trabajos.md).

## 4. Abrir la app (opción A)

```bash
npm run dev
```

Abre la dirección que muestra la terminal y toca **Entrar con cuenta de prueba**.

## 5. Seguir con Claude
Abre Claude Code en la carpeta `kads-studio` y escribe: **«Sigamos con mi proyecto»** (o `/masterplan:seguir`). Lee solo el plan y el relevo.

## Para no pisarse entre computadores
- Al empezar: `git pull`. Al terminar: commit y `git push`.
- No trabajes en los dos equipos a la vez sobre `main`.
- `.env.local` nunca se sube. Si necesitas pasar una clave real, usa tu gestor de contraseñas.
