#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

if [ -z "${JAVA_HOME:-}" ] && [ -d "$HOME/.local/jdk-21/Contents/Home" ]; then
  export JAVA_HOME="$HOME/.local/jdk-21/Contents/Home"
fi
if [ -z "${ANDROID_HOME:-}" ] && [ -d "$HOME/Library/Android/sdk" ]; then
  export ANDROID_HOME="$HOME/Library/Android/sdk"
fi
if [ -n "${JAVA_HOME:-}" ]; then
  export PATH="$JAVA_HOME/bin:$PATH"
fi

if [ -n "${ANDROID_HOME:-}" ]; then
  printf 'sdk.dir=%s\n' "$ANDROID_HOME" > "$ROOT_DIR/android/local.properties"
fi

cd "$ROOT_DIR/android"
chmod +x ./gradlew

if [ -f "$HOME/.local/glueckshof-keystore/keystore.properties" ]; then
  ./gradlew assembleRelease
  APK_SRC="$ROOT_DIR/android/app/build/outputs/apk/release/app-release.apk"
else
  ./gradlew assembleDebug
  APK_SRC="$ROOT_DIR/android/app/build/outputs/apk/debug/app-debug.apk"
fi

APK_OUT="$ROOT_DIR/Der-kleine-Glueckshof.apk"
cp "$APK_SRC" "$APK_OUT"
echo "APK built successfully: $APK_OUT ($(du -h "$APK_OUT" | cut -f1))"
