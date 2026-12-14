#!/usr/bin/env bash
#
# Atajos de desarrollo para PACC Backend.
# Uso: ./scripts/dev.sh <comando>
#
set -euo pipefail

# Ir siempre a la raíz del repo, sin importar desde dónde se ejecute.
cd "$(dirname "$0")/.."

# Cargar .env para tener SA_PASSWORD y DB_NAME disponibles.
if [ -f .env ]; then
  set -a
  # shellcheck disable=SC1091
  . ./.env
  set +a
fi

DB_NAME="${DB_NAME:-DB_PACC_BACKEND}"
SQLCMD="/opt/mssql-tools18/bin/sqlcmd"

# La contraseña solo se exige en los comandos que se conectan a la BD.
require_password() {
  if [ -z "${SA_PASSWORD:-}" ]; then
    echo "Error: SA_PASSWORD no está definida en .env" >&2
    exit 1
  fi
}

case "${1:-}" in
  up)
    docker compose up --build -d
    docker compose ps -a
    ;;

  down)
    docker compose down
    ;;

  reset)
    echo "ATENCIÓN: esto borra la base de datos y el volumen sqlserver_data."
    read -r -p "¿Continuar? [y/N] " respuesta
    if [[ "$respuesta" =~ ^[YySs]$ ]]; then
      docker compose down -v
      docker compose up --build -d
      docker compose ps -a
    else
      echo "Cancelado."
    fi
    ;;

  restart)
    docker compose down
    docker compose up --build -d
    docker compose ps -a
    ;;

  logs)
    if [ -n "${2:-}" ]; then
      docker compose logs -f --tail=100 "$2"
    else
      docker compose logs -f --tail=100
    fi
    ;;

  status)
    docker compose ps -a
    ;;

  init)
    docker compose run --rm db-init
    ;;

  tables)
    require_password
    docker exec -it sqlserver "$SQLCMD" \
      -S localhost -U sa -P "$SA_PASSWORD" -C -d "$DB_NAME" \
      -Q "SELECT name FROM sys.tables ORDER BY name;"
    ;;

  count)
    require_password
    docker exec -it sqlserver "$SQLCMD" \
      -S localhost -U sa -P "$SA_PASSWORD" -C -d "$DB_NAME" \
      -Q "SELECT COUNT(*) AS total_tablas FROM sys.tables;"
    ;;

  sql)
    require_password
    docker exec -it sqlserver "$SQLCMD" \
      -S localhost -U sa -P "$SA_PASSWORD" -C -d "$DB_NAME"
    ;;

  health)
    curl -fsS http://localhost:3000/health
    echo
    ;;

  *)
    cat <<'EOF'
Uso: ./scripts/dev.sh <comando>

Comandos:
  up        Levanta todo (build incluido)
  down      Detiene los contenedores (conserva la base)
  reset     Borra la base y levanta desde cero (down -v + up)
  restart   Reinicia sin borrar la base
  logs [s]  Muestra logs en vivo (opcional: db-init, backend, db)
  status    Muestra el estado de los contenedores
  init      Ejecuta db/init.sql otra vez (prueba de idempotencia)
  tables    Lista las tablas de la base
  count     Cuenta las tablas
  sql       Abre sqlcmd interactivo
  health    Consulta /health del backend
EOF
    exit 1
    ;;
esac
