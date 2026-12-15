#!/bin/bash
# Chrome para montar en casa-dev (MONTAJE_NAVEGADOR). El nodo solo deja conectar a 48000-48999:
# cada Chrome toma su propio puerto de depuración libre dentro del rango, así dos renders a la vez no se pisan.
RAIZ="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
CHROME="$(ls "$RAIZ"/node_modules/.remotion/chrome-headless-shell/*/linux64/chrome-headless-shell-linux64/chrome-headless-shell | head -n 1)"
for _ in $(seq 1 50); do
  puerto=$((48000 + RANDOM % 1000))
  # Si nadie contesta en ese puerto, está libre.
  if ! (exec 3<>"/dev/tcp/127.0.0.1/$puerto") 2>/dev/null; then break; fi
done
exec "$CHROME" "${@/--remote-debugging-port=0/--remote-debugging-port=$puerto}"
