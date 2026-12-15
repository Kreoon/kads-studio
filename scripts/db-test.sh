#!/usr/bin/env bash
# `npm run db:test`: pruebas pgTAP de supabase/tests contra la base de DB_PRUEBAS_URL.
#
# - Nodo de pruebas (contenedor kads-db en Podman): corre pg_prove dentro del pod, porque allí
#   `supabase test db` falla (ver scripts/base-pruebas.sh).
# - CI u otra máquina: usa `supabase test db`. Con `supabase start`, exporta
#   DB_PRUEBAS_URL=postgresql://postgres:postgres@127.0.0.1:54322/postgres
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

if command -v podman >/dev/null && podman container exists kads-db; then
  bash scripts/base-pruebas.sh probar
else
  : "${DB_PRUEBAS_URL:?Falta DB_PRUEBAS_URL}"
  supabase test db --remote="$DB_PRUEBAS_URL" --yes
fi

# Dos reservas simultáneas (necesita psql fuera del nodo de pruebas).
bash scripts/db-concurrencia.sh
