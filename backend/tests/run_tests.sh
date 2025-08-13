#!/usr/bin/env bash
# scripts/run_tests.sh
#   bash scripts/run_tests.sh
#   bash scripts/run_tests.sh -k preprocess
#   bash scripts/run_tests.sh --with-services 

set -euo pipefail

PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
BACKEND_DIR="$PROJECT_ROOT"
VENV_DIR="$PROJECT_ROOT/.venv"
echo "$BACKEND_DIR"
REQ_DEV="$BACKEND_DIR/tests/requirements-dev.txt"
REQ_MAIN="$BACKEND_DIR/requirements.txt"
REPORT_DIR="$PROJECT_ROOT/test-reports"
PYTEST_ARGS=()

WITH_SERVICES=false
for arg in "$@"; do
  if [[ "$arg" == "--with-services" ]]; then
    WITH_SERVICES=true
  else
    PYTEST_ARGS+=("$arg")
  fi
done

echo "[1/5] Switching to backend directory..."
cd "$BACKEND_DIR"

# -------- Optional: start dependent services if needed --------
COMPOSE_FILE="$BACKEND_DIR/docker-compose.yml"
if $WITH_SERVICES && [[ -f "$COMPOSE_FILE" ]]; then
  echo "[2/5] Starting docker-compose services..."
  docker compose -f "$COMPOSE_FILE" up -d
fi

# -------- Prepare Python virtual environment --------
echo "[3/5] Preparing Python virtual environment..."
if [[ ! -d "$VENV_DIR" ]]; then
  python3 -m venv "$VENV_DIR"
fi
# shellcheck disable=SC1091
source "$VENV_DIR/bin/activate"
python -m pip install --upgrade pip

echo "[4/5] Installing dependencies..."
if [[ -f "$REQ_DEV" ]]; then
  pip install -r "$REQ_DEV"
elif [[ -f "$REQ_MAIN" ]]; then
  pip install -r "$REQ_MAIN"
else
  echo "requirements-dev.txt or requirements.txt not found" >&2
  exit 1
fi

# -------- Environment variables & path --------
export FLASK_ENV=test
export PYTHONPATH="$BACKEND_DIR:${PYTHONPATH:-}"

# -------- Run tests --------
mkdir -p "$REPORT_DIR"
echo "[5/5] Running pytest..."
pytest \
  -q \
  --maxfail=1 \
  --disable-warnings \
  --junitxml="$REPORT_DIR/junit.xml" \
  --cov="$BACKEND_DIR" \
  --cov-report=term-missing \
  --cov-report=xml:"$REPORT_DIR/coverage.xml" \
  tests "${PYTEST_ARGS[@]}"

STATUS=$?

# -------- Optional: cleanup and stop services --------
if $WITH_SERVICES && [[ -f "$COMPOSE_FILE" ]]; then
  echo "[Cleanup] Stopping docker-compose services..."
  docker compose -f "$COMPOSE_FILE" down -v
fi

if [[ $STATUS -eq 0 ]]; then
  echo "All tests passed. Reports are in $REPORT_DIR"
else
  echo "Some tests failed. Check reports in $REPORT_DIR"
fi

exit $STATUS
