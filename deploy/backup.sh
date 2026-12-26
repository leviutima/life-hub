#!/usr/bin/env bash
set -euo pipefail
umask 077

cd "$(dirname "$0")"
DIR="${LIFEHUB_BACKUP_DIR:-/var/backups/life-hub}"
COPIES_TO_KEEP=30
DAYS_TO_ALERT=3

setting() { grep -E "^$1=" .env | tail -n 1 | cut -d= -f2-; }
key=$(setting LIFEHUB_BACKUP_KEY || true)
computer=$(setting LIFEHUB_BACKUP_TO || true)
[ -r "$key" ] || { echo "Set LIFEHUB_BACKUP_KEY in .env to an age public key file"; exit 1; }

mkdir -p "$DIR"
exec 9>"$DIR/.lock"
flock -n 9 || exit 0

plain=""
finish() {
  code=$?
  if [ -n "$plain" ]; then rm -f "$plain" "$plain.age"; fi
  today=$(date +%F)
  if [ "$code" != 0 ] && [ "$(cat "$DIR/.alerted" 2>/dev/null || true)" != "$today" ]; then
    ./notify.sh "Backup do Life Hub falhou" "Veja no notebook: journalctl -u life-hub-backup" 4 && echo "$today" > "$DIR/.alerted"
  fi
  exit "$code"
}
trap finish EXIT

copy="$DIR/life-hub-$(date +%F).dump.age"
if [ ! -e "$copy" ]; then
  TAG=$(cat .tag)
  export TAG
  plain=$(mktemp "$DIR/.tmp.XXXXXX")
  docker compose exec -T postgres pg_dump -U lifehub -Fc lifehub > "$plain"
  docker compose exec -T postgres pg_restore --list < "$plain" > /dev/null
  age -R "$key" -o "$plain.age" "$plain"
  mv "$plain.age" "$copy"
  echo "Created $(basename "$copy")"
fi

if [ -n "$computer" ]; then
  for file in "$DIR"/life-hub-*.dump.age; do
    if [ -e "$file.sent" ]; then continue; fi
    if timeout 60 tailscale file cp "$file" "$computer:"; then
      touch "$file.sent"
      echo "Sent $(basename "$file")"
    else
      echo "The computer is away. $(basename "$file") stays in the queue"
      break
    fi
  done
fi

find "$DIR" -name 'life-hub-*.dump.age' | sort -r | tail -n "+$((COPIES_TO_KEEP + 1))" |
  while read -r old; do
    if [ -z "$computer" ] || [ -e "$old.sent" ]; then rm -f -- "$old" "$old.sent"; fi
  done

if [ -n "$computer" ]; then
  find "$DIR" -name 'life-hub-*.dump.age' -mtime "+$DAYS_TO_ALERT" | while read -r file; do
    if [ ! -e "$file.sent" ]; then
      echo "$(basename "$file") was not sent for more than $DAYS_TO_ALERT days"
      exit 1
    fi
  done
fi
