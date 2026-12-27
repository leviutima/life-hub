#!/usr/bin/env bash
set -euo pipefail

APK="${1:?usage: scripts/publish-apk.sh <file.apk> <user@server>}"
SERVER="${2:?usage: scripts/publish-apk.sh <file.apk> <user@server>}"
: "${ANDROID_HOME:?set ANDROID_HOME}"
RELEASES=/opt/life-hub/app/releases

native() { if command -v cygpath > /dev/null; then cygpath -m "$1"; else echo "$1"; fi; }
tools=$(ls -d "$(native "$ANDROID_HOME")"/build-tools/* | sort -V | tail -n 1)
badging=$("$tools/aapt2" dump badging "$(native "$APK")" | head -n 1)
field() { sed -E "s/.* $1='([^']+)'.*/\1/" <<< "$badging"; }

[[ "$badging" == "package: name='com.leviutima.lifehub' "* ]] || { echo "Not the Life Hub app"; exit 1; }
code=$(field versionCode)
version=$(field versionName)
[[ "$code" =~ ^[0-9]+$ && "$version" =~ ^[0-9.]+$ ]] || { echo "Unexpected version: $code $version"; exit 1; }
size=$(wc -c < "$APK" | tr -d ' ')
sum=$(sha256sum "$APK" | cut -c1-64 | tr -d '\\')

file="life-hub-$code.apk"
ssh -o BatchMode=yes "$SERVER" "mkdir -p $RELEASES && cat > $RELEASES/$file.part && echo '$sum  $RELEASES/$file.part' | sha256sum -c --quiet && mv $RELEASES/$file.part $RELEASES/$file" < "$APK"
printf '{"versionCode":%s,"version":"%s","size":%s,"sha256":"%s"}\n' "$code" "$version" "$size" "$sum" |
  ssh -o BatchMode=yes "$SERVER" "cat > $RELEASES/release.json.part && mv $RELEASES/release.json.part $RELEASES/release.json"
echo "Published $version ($code). The phone offers it the next time the app opens."
