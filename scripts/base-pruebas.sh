#!/usr/bin/env bash
# Supabase de pruebas de Kads Studio en el nodo casa-dev (Podman rootless).
# Uso: bash scripts/base-pruebas.sh arrancar | parar | estado | probar
#
# `probar` corre las pruebas pgTAP de supabase/tests. Sustituye aquí a `supabase test db`: con
# Podman 4.9.3 su contenedor nace con un límite de 1 proceso (la CLI envía PidsLimit=0) y falla.
#
# No usa `supabase start`: la CLI 3.6.0 pide imágenes que el nodo no tiene y publica los
# puertos en todas las interfaces. Aquí todo corre en un pod y solo escucha en 127.0.0.1.
# Las claves se generan la primera vez y viven solo en .env.local (permisos 600).
# Base de la configuración: https://github.com/supabase/supabase/tree/master/docker
set -euo pipefail

RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
ENV_LOCAL="$RAIZ/.env.local"
POD=kads
PUERTO_API="${PUERTO_API:-48600}"
PUERTO_DB="${PUERTO_DB:-48601}"
URL_APP="${URL_APP:-http://127.0.0.1:48300}"
URL_API="http://127.0.0.1:$PUERTO_API"

IMG_DB=docker.io/supabase/postgres:17.12.0.001
IMG_AUTH=public.ecr.aws/supabase/gotrue:v2.198.0
IMG_REST=public.ecr.aws/supabase/postgrest:v16.5
IMG_STORAGE=docker.io/supabase/storage-api:v1.98.5
IMG_REALTIME=public.ecr.aws/supabase/realtime:v2.167.0
IMG_KONG=public.ecr.aws/supabase/kong:2.8.1
IMG_PRUEBAS=public.ecr.aws/supabase/pg_prove:3.36
SERVICIOS=(auth rest storage realtime kong)

fallar() { echo "base-pruebas: $*" >&2; exit 1; }

# Crea en .env.local las variables que falten; nunca cambia ni imprime las que ya existen.
preparar_env() {
  umask 077
  ENV_LOCAL="$ENV_LOCAL" URL_API="$URL_API" PUERTO_DB="$PUERTO_DB" node <<'JS'
const fs = require('node:fs')
const crypto = require('node:crypto')
const { ENV_LOCAL, URL_API, PUERTO_DB } = process.env
const texto = fs.existsSync(ENV_LOCAL) ? fs.readFileSync(ENV_LOCAL, 'utf8') : ''
const hay = Object.fromEntries(
  texto.split('\n').filter((l) => /^[A-Z0-9_]+=/.test(l))
    .map((l) => [l.slice(0, l.indexOf('=')), l.slice(l.indexOf('=') + 1)])
)
const azar = (bytes) => crypto.randomBytes(bytes).toString('hex')
const secretoJwt = hay.BASE_JWT_SECRET || azar(32)
const clavePg = hay.BASE_PG_PASSWORD || azar(24)
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url')
const firmar = (role) => {
  const iat = Math.floor(Date.now() / 1000)
  const cuerpo = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ role, iss: 'supabase', iat, exp: iat + 10 * 365 * 86400 })}`
  return `${cuerpo}.${crypto.createHmac('sha256', secretoJwt).update(cuerpo).digest('base64url')}`
}
const deseadas = {
  VITE_SUPABASE_URL: URL_API,
  VITE_SUPABASE_PUBLISHABLE_KEY: firmar('anon'),
  SUPABASE_SECRET_KEY: firmar('service_role'),
  APIMART_API_KEY: '',
  ELEVENLABS_API_KEY: '',
  AI_GATEWAY_API_KEY: '',
  CORREOS_PERMITIDOS: 'ana@prueba.local,beto@prueba.local',
  TOPE_DIARIO_USD: '20',
  TOPE_MENSUAL_USD: '150',
  ELEVENLABS_VOCES: '',
  CRON_SECRET: azar(24),
  MODO_PRUEBA: '1',
  DB_PRUEBAS_URL: `postgresql://postgres:${clavePg}@127.0.0.1:${PUERTO_DB}/postgres?sslmode=disable`,
  BASE_JWT_SECRET: secretoJwt,
  BASE_PG_PASSWORD: clavePg,
  BASE_REALTIME_ENC_KEY: azar(8),
  BASE_REALTIME_KEY_BASE: azar(48)
}
const nuevas = Object.entries(deseadas).filter(([k]) => !(k in hay)).map(([k, v]) => `${k}=${v}`)
if (nuevas.length) {
  const salto = texto && !texto.endsWith('\n') ? '\n' : ''
  fs.writeFileSync(ENV_LOCAL, texto + salto + nuevas.join('\n') + '\n')
}
fs.chmodSync(ENV_LOCAL, 0o600)
JS
}

leer() { sed -n "s/^$1=//p" "$ENV_LOCAL" | head -n 1; }

existe() { podman container exists "kads-$1"; }

# levantar <servicio> <opciones de podman run...>: si el contenedor ya existe, solo lo arranca.
levantar() {
  local nombre="$1"
  shift
  if existe "$nombre"; then
    podman start "kads-$nombre" >/dev/null
  else
    podman run -d --pull=never --pod "$POD" --name "kads-$nombre" "$@" >/dev/null
  fi
}

# esperar <descripción> <comando...>: reintenta hasta 3 minutos.
esperar() {
  local que="$1"
  shift
  for _ in $(seq 1 90); do
    "$@" >/dev/null 2>&1 && return 0
    sleep 2
  done
  fallar "$que no respondió a tiempo (revisa: podman logs)"
}

sql() {
  podman exec -i kads-db sh -c \
    'PGPASSWORD="$POSTGRES_PASSWORD" psql -X -q -v ON_ERROR_STOP=1 -h 127.0.0.1 -U supabase_admin -d postgres'
}

pedir() { curl -fsS -m 5 -o /dev/null -H "apikey: $CLAVE_ANON" -H "Authorization: Bearer $CLAVE_ANON" "$URL_API$1"; }

arrancar() {
  command -v podman >/dev/null || fallar "falta podman: este script corre en el nodo casa-dev"
  preparar_env

  local jwt clave
  jwt="$(leer BASE_JWT_SECRET)"
  clave="$(leer BASE_PG_PASSWORD)"
  CLAVE_ANON="$(leer VITE_SUPABASE_PUBLISHABLE_KEY)"
  local servicio_key
  servicio_key="$(leer SUPABASE_SECRET_KEY)"

  # Se exportan para pasarlas con `-e NOMBRE`, sin que el valor salga en la lista de procesos.
  export POSTGRES_PASSWORD="$clave" JWT_EXP=3600
  export GOTRUE_DB_DATABASE_URL="postgres://supabase_auth_admin:$clave@127.0.0.1:5432/postgres"
  export GOTRUE_JWT_SECRET="$jwt"
  export PGRST_DB_URI="postgres://authenticator:$clave@127.0.0.1:5432/postgres"
  export PGRST_JWT_SECRET="$jwt"
  export DATABASE_URL="postgres://supabase_storage_admin:$clave@127.0.0.1:5432/postgres"
  export ANON_KEY="$CLAVE_ANON" SERVICE_KEY="$servicio_key" AUTH_JWT_SECRET="$jwt"
  export DB_PASSWORD="$clave" API_JWT_SECRET="$jwt" METRICS_JWT_SECRET="$jwt"
  export DB_ENC_KEY SECRET_KEY_BASE
  DB_ENC_KEY="$(leer BASE_REALTIME_ENC_KEY)"
  SECRET_KEY_BASE="$(leer BASE_REALTIME_KEY_BASE)"

  podman pod exists "$POD" || podman pod create --name "$POD" \
    -p "127.0.0.1:$PUERTO_API:8000" -p "127.0.0.1:$PUERTO_DB:5432" \
    --add-host realtime-dev.kads-realtime:127.0.0.1 >/dev/null

  levantar db -e POSTGRES_PASSWORD -e JWT_EXP \
    -v kads-db-data:/var/lib/postgresql/data -v kads-db-config:/etc/postgresql-custom "$IMG_DB"
  esperar "Postgres" podman exec kads-db pg_isready -h 127.0.0.1 -U postgres

  # Contraseñas de los roles de servicio y esquema de Realtime (idempotente).
  esperar "El acceso de administración a Postgres" sql <<<'select 1;'
  sql <<'SQL'
\set clave `echo "$POSTGRES_PASSWORD"`
alter role postgres with password :'clave';
alter role authenticator with password :'clave';
alter role supabase_auth_admin with password :'clave';
alter role supabase_storage_admin with password :'clave';
create schema if not exists _realtime;
alter schema _realtime owner to supabase_admin;
SQL

  levantar auth -e GOTRUE_DB_DATABASE_URL -e GOTRUE_JWT_SECRET \
    -e GOTRUE_DB_DRIVER=postgres -e GOTRUE_API_HOST=0.0.0.0 -e GOTRUE_API_PORT=9999 \
    -e API_EXTERNAL_URL="$URL_API/auth/v1" -e GOTRUE_JWT_ISSUER="$URL_API/auth/v1" \
    -e GOTRUE_SITE_URL="$URL_APP" -e GOTRUE_URI_ALLOW_LIST="$URL_APP/**" \
    -e GOTRUE_JWT_ADMIN_ROLES=service_role -e GOTRUE_JWT_AUD=authenticated \
    -e GOTRUE_JWT_DEFAULT_GROUP_NAME=authenticated -e GOTRUE_JWT_EXP=3600 \
    -e GOTRUE_DISABLE_SIGNUP=false -e GOTRUE_EXTERNAL_EMAIL_ENABLED=true \
    -e GOTRUE_MAILER_AUTOCONFIRM=true "$IMG_AUTH"

  levantar rest -e PGRST_DB_URI -e PGRST_JWT_SECRET \
    -e PGRST_DB_SCHEMAS=public,storage,graphql_public -e PGRST_DB_EXTRA_SEARCH_PATH=public,extensions \
    -e PGRST_DB_ANON_ROLE=anon -e PGRST_DB_MAX_ROWS=1000 "$IMG_REST"

  levantar storage -e DATABASE_URL -e ANON_KEY -e SERVICE_KEY -e AUTH_JWT_SECRET \
    -e STORAGE_BACKEND=file -e FILE_STORAGE_BACKEND_PATH=/var/lib/storage \
    -e TENANT_ID=kads -e REGION=local -e GLOBAL_S3_BUCKET=kads \
    -e FILE_SIZE_LIMIT=524288000 -e UPLOAD_SIGNED_URL_EXPIRATION_TIME=7200 \
    -e STORAGE_PUBLIC_URL="$URL_API" -e REQUEST_ALLOW_X_FORWARDED_PATH=true \
    -e ENABLE_IMAGE_TRANSFORMATION=false \
    -v kads-storage-data:/var/lib/storage "$IMG_STORAGE"

  levantar realtime -e DB_PASSWORD -e API_JWT_SECRET -e METRICS_JWT_SECRET -e DB_ENC_KEY -e SECRET_KEY_BASE \
    -e PORT=4000 -e DB_HOST=127.0.0.1 -e DB_PORT=5432 -e DB_USER=supabase_admin -e DB_NAME=postgres \
    -e DB_AFTER_CONNECT_QUERY='SET search_path TO _realtime' -e APP_NAME=realtime \
    -e SEED_SELF_HOST=true -e RUN_JANITOR=true -e ERL_AFLAGS='-proto_dist inet_tcp' \
    -e DNS_NODES="''" -e RLIMIT_NOFILE=10000 "$IMG_REALTIME"

  # Kong arma su configuración dentro del contenedor: las claves no tocan el disco del nodo.
  # Las comillas simples son a propósito: las variables se expanden en el contenedor.
  # shellcheck disable=SC2016
  local arranque_kong='cat > /tmp/kong.yml <<EOF
_format_version: "2.1"
consumers:
  - username: anon
    keyauth_credentials: [{ key: "$ANON_KEY" }]
    acls: [{ group: anon }]
  - username: service_role
    keyauth_credentials: [{ key: "$SERVICE_KEY" }]
    acls: [{ group: admin }]
services:
  - name: auth-abierto
    url: http://127.0.0.1:9999/verify
    routes: [{ name: auth-verify, paths: [/auth/v1/verify] }]
    plugins: [{ name: cors }]
  - name: auth-callback
    url: http://127.0.0.1:9999/callback
    routes: [{ name: auth-callback, paths: [/auth/v1/callback] }]
    plugins: [{ name: cors }]
  - name: auth-authorize
    url: http://127.0.0.1:9999/authorize
    routes: [{ name: auth-authorize, paths: [/auth/v1/authorize] }]
    plugins: [{ name: cors }]
  - name: auth
    url: http://127.0.0.1:9999/
    routes: [{ name: auth, paths: [/auth/v1/] }]
    plugins: &protegido
      - name: cors
      - name: key-auth
        config: { hide_credentials: false }
      - name: acl
        config: { hide_groups_header: true, allow: [admin, anon] }
  - name: rest
    url: http://127.0.0.1:3000/
    routes: [{ name: rest, paths: [/rest/v1/] }]
    plugins: *protegido
  - name: storage
    url: http://127.0.0.1:5000/
    routes: [{ name: storage, paths: [/storage/v1/] }]
    plugins: [{ name: cors }]
  - name: realtime-ws
    url: http://realtime-dev.kads-realtime:4000/socket
    protocol: http
    routes: [{ name: realtime-ws, paths: [/realtime/v1/] }]
    plugins: *protegido
  - name: realtime-api
    url: http://realtime-dev.kads-realtime:4000/api
    routes: [{ name: realtime-api, paths: [/realtime/v1/api] }]
    plugins: *protegido
EOF
exec /docker-entrypoint.sh kong docker-start'

  levantar kong -e ANON_KEY -e SERVICE_KEY \
    -e KONG_DATABASE=off -e KONG_DECLARATIVE_CONFIG=/tmp/kong.yml -e KONG_DNS_ORDER=LAST,A,CNAME \
    -e KONG_PLUGINS=cors,key-auth,acl -e KONG_PROXY_LISTEN=0.0.0.0:8000 -e KONG_ADMIN_LISTEN=off \
    -e KONG_NGINX_WORKER_PROCESSES=1 \
    --entrypoint /bin/sh "$IMG_KONG" -c "$arranque_kong"

  esperar "Auth" pedir /auth/v1/health
  esperar "REST" pedir /rest/v1/
  esperar "Storage" pedir /storage/v1/status
  esperar "Realtime" pedir /realtime/v1/api/tenants/realtime-dev/health
  echo "Base de pruebas arriba: API $URL_API · Postgres 127.0.0.1:$PUERTO_DB · claves en $ENV_LOCAL"
}

parar() {
  local s
  for s in "${SERVICIOS[@]}" db; do
    existe "$s" && podman stop -t 20 "kads-$s" >/dev/null
  done
  podman pod exists "$POD" && podman pod stop "$POD" >/dev/null
  echo "Base de pruebas detenida (los datos quedan en los volúmenes kads-*)."
}

estado() {
  podman ps -a --filter "pod=$POD" --format 'table {{.Names}}\t{{.Status}}\t{{.Image}}'
  [ -f "$ENV_LOCAL" ] || return 0
  CLAVE_ANON="$(leer VITE_SUPABASE_PUBLISHABLE_KEY)"
  local ruta
  for ruta in /auth/v1/health /rest/v1/ /storage/v1/status /realtime/v1/api/tenants/realtime-dev/health; do
    if pedir "$ruta" 2>/dev/null; then echo "ok    $ruta"; else echo "FALLA $ruta"; fi
  done
}

probar() {
  local pruebas="$RAIZ/supabase/tests"
  [ -d "$pruebas" ] || fallar "no hay pruebas en supabase/tests"
  existe db || fallar "la base no está arriba: corre primero 'arrancar'"
  PGPASSWORD="$(leer BASE_PG_PASSWORD)"
  export PGPASSWORD
  podman run --rm --pull=never --pod "$POD" --security-opt label=disable \
    -e PGPASSWORD -e PGHOST=127.0.0.1 -e PGPORT=5432 -e PGUSER=postgres -e PGDATABASE=postgres \
    -v "$pruebas:$pruebas:ro" "$IMG_PRUEBAS" pg_prove --ext .pg --ext .sql -r "$pruebas"
}

case "${1:-}" in
  arrancar) arrancar ;;
  parar) parar ;;
  estado) estado ;;
  probar) probar ;;
  *) fallar "uso: bash scripts/base-pruebas.sh arrancar | parar | estado | probar" ;;
esac
