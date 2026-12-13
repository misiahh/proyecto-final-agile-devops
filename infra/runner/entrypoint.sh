#!/bin/bash
# Registra el runner la primera vez y lo arranca.
# El registro (.runner y credenciales) se guarda en el volumen /runner-state
# para no tener que registrarlo de nuevo cada vez que se recrea el contenedor.
set -euo pipefail

ESTADO=/runner-state
FICHEROS=(.runner .credentials .credentials_rsaparams)

if [ -f "$ESTADO/.runner" ]; then
  cp "${FICHEROS[@]/#/$ESTADO/}" .
else
  if [ -z "${RUNNER_TOKEN:-}" ]; then
    echo "Runner sin registrar. Arráncalo con un token de registro (ver README, 'Runner de GitHub Actions')."
    exec sleep infinity
  fi
  ./config.sh --unattended --replace --disableupdate \
    --url "$RUNNER_REPO_URL" --token "$RUNNER_TOKEN" \
    --name "$RUNNER_NAME" --labels "$RUNNER_LABELS" --work _work
  cp "${FICHEROS[@]}" "$ESTADO/"
fi

exec ./run.sh
