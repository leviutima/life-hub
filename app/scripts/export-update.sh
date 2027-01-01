#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
OUTPUT="${1:?usage: scripts/export-update.sh <output folder>}"

export EXPO_NO_DOTENV=1
unset EXPO_PUBLIC_LIFEHUB_URL EXPO_PUBLIC_GATEHOUSE_ISSUER EXPO_PUBLIC_ASSISTANT_URL

npx expo export --platform android --output-dir "$OUTPUT"
npx expo config --type public --json > "$OUTPUT/expo-config.json"
node -e '
  const { readFileSync, writeFileSync } = require("node:fs");
  const [directory] = process.argv.slice(1);
  const { version } = JSON.parse(readFileSync(`${directory}/expo-config.json`, "utf8"));
  const update = { createdAt: new Date().toISOString(), runtimeVersion: version };
  writeFileSync(`${directory}/update.json`, JSON.stringify(update));
  console.log(`Update for the app ${version}, created at ${update.createdAt}`);
' "$OUTPUT"
