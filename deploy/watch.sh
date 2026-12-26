#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")"

FAILURES_TO_ALERT=3
mkdir -p .watch
url=$(grep -E '^LIFEHUB_URL=' .env | tail -n 1 | cut -d= -f2-)

if curl -fsS -m 10 -o /dev/null "$url/health/ready" 2>/dev/null; then
  if [ -f .watch/alerted ]; then
    ./notify.sh "Tudo certo de novo" "O Life Hub voltou a responder." 3 && rm -f .watch/alerted
  fi
  rm -f .watch/failures
  exit 0
fi

failures=$(($(cat .watch/failures 2>/dev/null || echo 0) + 1))
echo "$failures" > .watch/failures
echo "Life Hub failed $failures time(s)"
if [ "$failures" -ge "$FAILURES_TO_ALERT" ] && [ ! -f .watch/alerted ]; then
  ./notify.sh "Problema no Life Hub" "O Life Hub não está respondendo há $FAILURES_TO_ALERT minutos." 4 && touch .watch/alerted
fi
