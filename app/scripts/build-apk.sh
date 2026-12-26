#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."
KEYS="${LIFEHUB_KEYS:-$HOME/.life-hub}"
OUTPUT="${1:?usage: scripts/build-apk.sh <output.apk>}"
: "${ANDROID_HOME:?set ANDROID_HOME}" "${JAVA_HOME:?set JAVA_HOME}"

native() { if command -v cygpath > /dev/null; then cygpath -m "$1"; else echo "$1"; fi; }

[ -f .env.local ] || { echo "Create .env.local from .env.example"; exit 1; }
[ -f "$KEYS/release.keystore" ] || { echo "No signing key in $KEYS"; exit 1; }
if [ ! -d node_modules ]; then npm ci; fi

CI=1 npx expo prebuild --platform android --no-install --clean
gradle=./gradlew
if command -v cygpath > /dev/null; then gradle=./gradlew.bat; fi
(cd android && NODE_ENV=production "$gradle" --no-daemon -I "$(native "$PWD/../scripts/short-paths.gradle")" \
  assembleRelease -PreactNativeArchitectures="${LIFEHUB_ABIS:-arm64-v8a}" --console=plain)

tools=$(ls -d "$(native "$ANDROID_HOME")"/build-tools/* | sort -V | tail -n 1)
"$JAVA_HOME/bin/java" -jar "$tools/lib/apksigner.jar" sign \
  --ks "$(native "$KEYS/release.keystore")" --ks-pass "file:$(native "$KEYS/release.password")" \
  --out "$(native "$OUTPUT")" "$(native "$PWD/android/app/build/outputs/apk/release/app-release.apk")"
rm -f "$OUTPUT.idsig"
"$JAVA_HOME/bin/java" -jar "$tools/lib/apksigner.jar" verify --print-certs "$(native "$OUTPUT")" | head -n 2
