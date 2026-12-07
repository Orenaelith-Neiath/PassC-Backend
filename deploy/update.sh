#!/usr/bin/env bash
# Actualiza PassC a la última release de GitHub (las releases solo se crean si el CI pasó).
# Se instala fuera del repo (/usr/local/bin/passc-update) porque hace checkout de tags.
set -euo pipefail

APP_DIR="${APP_DIR:-/opt/passc}"
REPO="${REPO:-Orenaelith-Neiath/PassC-Backend}"
ENV_FILE="${ENV_FILE:-/etc/passc-update.env}" # GITHUB_TOKEN=... (fine-grained, solo lectura)
STATE_DIR="${STATE_DIR:-$HOME/.passc-update}"
HEALTH_TIMEOUT="${HEALTH_TIMEOUT:-120}"

log() { echo "[passc-update] $*"; }

exec 9>"${TMPDIR:-/tmp}/passc-update.lock"
flock -n 9 || { log "ya hay una actualización en curso"; exit 0; }

# shellcheck disable=SC1090
source "$ENV_FILE"
mkdir -p "$STATE_DIR"
cd "$APP_DIR"

tmp=$(mktemp)
trap 'rm -f "$tmp"' EXIT

http=$(curl -sS --max-time 20 -o "$tmp" -w '%{http_code}' \
    -H "Authorization: Bearer ${GITHUB_TOKEN}" \
    -H "Accept: application/vnd.github+json" \
    "https://api.github.com/repos/${REPO}/releases/latest") || { log "no se pudo contactar a GitHub"; exit 1; }

case "$http" in
    200) ;;
    404) log "todavía no hay releases publicadas"; exit 0 ;;
    401 | 403) log "GitHub rechazó el token (HTTP $http): revisa que no haya caducado"; exit 1 ;;
    *) log "GitHub respondió HTTP $http"; exit 1 ;;
esac

latest=$(python3 -c 'import json,sys; print(json.load(sys.stdin)["tag_name"])' <"$tmp")

[[ "$latest" =~ ^v[0-9]+\.[0-9]+\.[0-9]+$ ]] || { log "tag no válido: $latest"; exit 1; }

current=$(git describe --tags --exact-match 2>/dev/null || true)
[[ "$current" == "$latest" ]] && exit 0

if [[ -n "$current" && "$(printf '%s\n%s\n' "$current" "$latest" | sort -V | tail -n1)" != "$latest" ]]; then
    log "la release $latest es anterior a la instalada ($current); no se hace nada"
    exit 0
fi

if [[ -f "$STATE_DIR/failed" && "$(cat "$STATE_DIR/failed")" == "$latest" ]]; then
    log "$latest ya falló antes; se espera una release nueva"
    exit 0
fi

wait_healthy() {
    local cid status deadline=$((SECONDS + HEALTH_TIMEOUT))
    while ((SECONDS < deadline)); do
        cid=$(docker compose ps -q app)
        if [[ -n "$cid" ]]; then
            status=$(docker inspect --format '{{if .State.Health}}{{.State.Health.Status}}{{else}}none{{end}}' "$cid")
            [[ "$status" == "healthy" ]] && return 0
        fi
        sleep 3
    done
    return 1
}

deploy() {
    local tag="$1"
    git checkout --quiet "$tag" || return 1
    PASSC_VERSION="${tag#v}" docker compose up -d --build --remove-orphans || return 1
    wait_healthy
}

log "${current:-versión desconocida} -> $latest"
git fetch --quiet --tags --force origin

if deploy "$latest"; then
    rm -f "$STATE_DIR/failed"
    docker image prune -f >/dev/null
    log "PassC $latest en marcha"
    exit 0
fi

echo "$latest" >"$STATE_DIR/failed"
log "falló $latest; se vuelve a ${current:-la versión anterior}"
if [[ -n "$current" ]] && deploy "$current"; then
    log "rollback correcto a $current"
else
    log "ATENCIÓN: el rollback también falló; revisar a mano"
fi
exit 1