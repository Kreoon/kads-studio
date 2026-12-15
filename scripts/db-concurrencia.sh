#!/usr/bin/env bash
# Dos reservas a la vez desde dos sesiones (APR-007). pgTAP corre en una sola sesión y no puede
# probarlo. La primera reserva queda sin confirmar mientras llega la segunda, que debe esperar el
# bloqueo del anuncio y rechazarse. Crea sus datos con su propia cuenta y los borra al salir.
set -euo pipefail

if command -v podman >/dev/null && podman container exists kads-db; then
  sql() {
    podman exec -i kads-db sh -c \
      'PGPASSWORD="$POSTGRES_PASSWORD" psql -X -q -A -t -v ON_ERROR_STOP=1 -h 127.0.0.1 -U postgres -d postgres'
  }
else
  : "${DB_PRUEBAS_URL:?Falta DB_PRUEBAS_URL}"
  sql() { psql "$DB_PRUEBAS_URL" -X -q -A -t -v ON_ERROR_STOP=1; }
fi

U=9c000000-0000-4000-8000-000000000001
P=9c000000-0000-4000-8000-000000000002
A=9c000000-0000-4000-8000-000000000003
MARCA="kads-concurrencia-$$"
PRIMERA="$(mktemp)"

limpiar() {
  sql <<<"delete from auth.users where id = '$U';" >/dev/null || true
  rm -f "$PRIMERA"
}
trap limpiar EXIT

sql >/dev/null <<SQL
delete from auth.users where id = '$U';
insert into auth.users (id, instance_id, aud, role, email)
values ('$U', '00000000-0000-0000-0000-000000000000', 'authenticated', 'authenticated', 'concurrencia@example.com');
insert into public.producto (id, usuario_id, nombre, precio, moneda, pais, oferta, fotos)
values ('$P', '$U', 'P', 1, 'COP', 'CO', 'O', array['$U/$P/1.jpg']);
insert into public.anuncio (id, usuario_id, producto_id, estilo, estado, costo_aprobado_microusd)
values ('$A', '$U', '$P', 'ugc', 'generando', 1000);
-- Fecha antigua: estos datos no suman a los topes de hoy mientras existan.
insert into public.aprobacion (usuario_id, anuncio_id, motivo, costo_estimado_microusd,
  incremento_microusd, desglose, decision, decidida_en)
values ('$U', '$A', 'generacion_inicial', 1000, 1000, '{}', 'aprobada', '2000-01-01');
SQL

reserva() { echo "select public.reservar_gasto('$U', '$A', 'apimart', 'imagen', 'm', '$1', 600) ->> 'resultado';"; }

# Sesión 1: reserva 600 de 1100 y deja la transacción abierta 3 segundos.
sql >"$PRIMERA" <<SQL &
begin;
set local role service_role;
$(reserva "$MARCA:1")
select pg_sleep(3) /* $MARCA */;
commit;
SQL
sesion1=$!

# Espera a que la sesión 1 tenga hecha su reserva y esté dormida.
for _ in $(seq 1 100); do
  dormida="$(sql <<<"select count(*) from pg_stat_activity where wait_event = 'PgSleep' and query like '%/* $MARCA */%' and pid <> pg_backend_pid();")"
  [ "$dormida" = 1 ] && break
  sleep 0.1
done
[ "$dormida" = 1 ] || { echo "FALLA concurrencia: la primera sesión no arrancó"; exit 1; }

# Sesión 2: pide otros 600 mientras tanto.
segunda="$(sql <<SQL
set role service_role;
select clock_timestamp() as antes \gset
$(reserva "$MARCA:2")
select clock_timestamp() - :'antes' > interval '1 second';
SQL
)"
wait "$sesion1"

primera="$(grep -v '^$' "$PRIMERA" | head -n 1)"
filas="$(sql <<<"select count(*) || ' ' || sum(monto_reservado_microusd) from public.gasto where anuncio_id = '$A';")"
esperado=$'sobrecosto\nt'

if [ "$primera" = ok ] && [ "$segunda" = "$esperado" ] && [ "$filas" = "1 600" ]; then
  echo "ok concurrencia: la 1a reserva entra, la 2a espera el bloqueo y da sobrecosto (1 fila, 600 de 1100)"
else
  echo "FALLA concurrencia: primera=$primera segunda=$(tr '\n' ' ' <<<"$segunda") filas=$filas"
  exit 1
fi
