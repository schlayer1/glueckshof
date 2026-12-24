#!/usr/bin/env bash
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT_DIR"

REPO="schlayer1/glueckshof"
NEW_VERSION="${1:-}"
NOTES="${2:-Neues Glückshof-Update!}"

if [ -n "$NEW_VERSION" ]; then
  NEW_VERSION="${NEW_VERSION#v}"
  node -e "
    const fs = require('fs');
    const pkg = JSON.parse(fs.readFileSync('package.json', 'utf8'));
    pkg.version = process.argv[1];
    fs.writeFileSync('package.json', JSON.stringify(pkg, null, 2) + '\n');
  " "$NEW_VERSION"
fi

VERSION="$(node -e "console.log(require('./package.json').version)")"
TAG="v${VERSION}"
ZIP_PATH="/tmp/glueckshof-bundle-${VERSION}.zip"
JSON_PATH="/tmp/glueckshof-version-${VERSION}.json"

echo "Building OTA bundle ${TAG}..."
CAPACITOR_BUILD=true npx tsc --noEmit
CAPACITOR_BUILD=true VITE_APP_VERSION="$VERSION" npx vite build

rm -f "$ZIP_PATH" "$JSON_PATH" /tmp/bundle.zip
(cd "$ROOT_DIR/dist" && zip -qr "$ZIP_PATH" .)

BUNDLE_URL="https://github.com/${REPO}/releases/download/${TAG}/bundle.zip"
PUBLISHED_AT="$(date -u +%Y-%m-%dT%H:%M:%SZ)"

node -e "
  const fs = require('fs');
  fs.writeFileSync(process.argv[1], JSON.stringify({
    version: process.argv[2],
    url: process.argv[3],
    notes: process.argv[4],
    publishedAt: process.argv[5]
  }, null, 2) + '\n');
" "$JSON_PATH" "$VERSION" "$BUNDLE_URL" "$NOTES" "$PUBLISHED_AT"

cp "$ZIP_PATH" /tmp/bundle.zip
if gh release view "$TAG" --repo "$REPO" >/dev/null 2>&1; then
  gh release upload "$TAG" /tmp/bundle.zip --repo "$REPO" --clobber
else
  gh release create "$TAG" /tmp/bundle.zip --repo "$REPO" --title "Der kleine Glückshof ${TAG}" --notes "$NOTES"
fi

EXISTING_SHA="$(gh api "repos/${REPO}/contents/version.json?ref=ota" --jq .sha 2>/dev/null || true)"
CONTENT_B64="$(base64 < "$JSON_PATH" | tr -d '\n')"
if [ -n "$EXISTING_SHA" ]; then
  gh api "repos/${REPO}/contents/version.json" -X PUT \
    -f message="OTA ${TAG}" \
    -f branch="ota" \
    -f content="$CONTENT_B64" \
    -f sha="$EXISTING_SHA" >/dev/null
else
  gh api "repos/${REPO}/contents/version.json" -X PUT \
    -f message="OTA ${TAG}" \
    -f branch="ota" \
    -f content="$CONTENT_B64" >/dev/null
fi

rm -f "$ZIP_PATH" "$JSON_PATH" /tmp/bundle.zip
echo "OTA Release ${TAG} live!"
echo "Manifest: https://raw.githubusercontent.com/${REPO}/ota/version.json"
echo "Bundle:   ${BUNDLE_URL}"
