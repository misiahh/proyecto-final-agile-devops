#!/bin/sh
# Configura SonarQube para la práctica. Se ejecuta una vez en cada "docker compose up",
# antes de arrancar Jenkins, y se puede repetir sin efectos secundarios:
#   1. Cambia la contraseña inicial de admin (admin/admin) por SONAR_ADMIN_PASSWORD.
#   2. Crea el proyecto api-notas.
#   3. Permite webhooks solo a la IP de Jenkins y crea el webhook del Quality Gate.
#   4. Deja un token de análisis válido en /secrets/SONAR_TOKEN para Jenkins y el runner.
set -eu

SONAR_URL="${SONAR_URL:-http://sonarqube:9000}"
PROJECT_KEY="${SONAR_PROJECT_KEY:-api-notas}"
WEBHOOK_URL="${JENKINS_WEBHOOK_URL:-http://jenkins:8080/sonarqube-webhook/}"
: "${SONAR_ADMIN_PASSWORD:?Falta SONAR_ADMIN_PASSWORD en infra/.env}"

apk add --no-cache curl jq >/dev/null

api() { # api MÉTODO RUTA [parámetros curl...]
  metodo=$1; ruta=$2; shift 2
  curl -fsS -u "admin:${SONAR_ADMIN_PASSWORD}" -X "$metodo" "${SONAR_URL}${ruta}" "$@"
}

echo "Esperando a que SonarQube esté listo..."
until curl -fsS "${SONAR_URL}/api/system/status" | grep -q '"status":"UP"'; do sleep 5; done

# 1. Contraseña de admin
if curl -fsS -u "admin:${SONAR_ADMIN_PASSWORD}" "${SONAR_URL}/api/authentication/validate" | grep -q '"valid":true'; then
  echo "La contraseña de admin ya estaba configurada"
else
  curl -fsS -u admin:admin -X POST "${SONAR_URL}/api/users/change_password" \
    --data-urlencode login=admin \
    --data-urlencode previousPassword=admin \
    --data-urlencode "password=${SONAR_ADMIN_PASSWORD}"
  echo "Contraseña de admin cambiada"
fi

# 2. Proyecto
if api GET "/api/projects/search?projects=${PROJECT_KEY}" | jq -e '.components | length > 0' >/dev/null; then
  echo "El proyecto ${PROJECT_KEY} ya existe"
else
  api POST /api/projects/create --data-urlencode "project=${PROJECT_KEY}" --data-urlencode "name=API de notas" >/dev/null
  echo "Proyecto ${PROJECT_KEY} creado"
fi

# 3. Webhook hacia Jenkins (lo necesita waitForQualityGate).
# SonarQube bloquea por defecto los webhooks a direcciones privadas (protección SSRF):
# se permite solo la IP fija de Jenkins, en lugar de desactivar la validación.
: "${JENKINS_IP:?Falta JENKINS_IP}"
api POST /api/settings/set --data-urlencode key=sonar.validateWebhooks.allowedAddresses \
  --data-urlencode "values=${JENKINS_IP}" >/dev/null
echo "Webhooks permitidos solo hacia ${JENKINS_IP}"
if api GET /api/webhooks/list | jq -e --arg url "$WEBHOOK_URL" '.webhooks[] | select(.url == $url)' >/dev/null; then
  echo "El webhook a Jenkins ya existe"
else
  api POST /api/webhooks/create --data-urlencode name=jenkins --data-urlencode "url=${WEBHOOK_URL}" >/dev/null
  echo "Webhook a Jenkins creado"
fi

# 4. Token de análisis. Jenkins lo carga al arrancar y el runner de GitHub Actions
# lo lee en cada job. Si el que hay sigue siendo válido se conserva: regenerarlo
# en cada arranque dejaba a Jenkins con un token revocado cuando sonar-init se
# volvía a ejecutar sin reiniciar Jenkins (por ejemplo, al arrancar el runner).
token_valido() {
  [ -s /secrets/SONAR_TOKEN ] &&
    curl -fsS -u "$(cat /secrets/SONAR_TOKEN):" "${SONAR_URL}/api/authentication/validate" | grep -q '"valid":true'
}
if token_valido; then
  echo "El token de análisis sigue siendo válido: se conserva."
else
  echo "Generando un token de análisis nuevo."
  api POST /api/user_tokens/revoke --data-urlencode name=jenkins >/dev/null 2>&1 || true
  api POST /api/user_tokens/generate --data-urlencode name=jenkins --data-urlencode type=GLOBAL_ANALYSIS_TOKEN \
    | jq -r .token > /secrets/SONAR_TOKEN
  chmod 0444 /secrets/SONAR_TOKEN
fi
