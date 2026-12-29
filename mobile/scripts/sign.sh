#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")/.."
: "${FOLD_KEYSTORE:?Provide the absolute path to fold.p12}"
: "${FOLD_STORE_PASSWORD:?Missing PKCS12 password}"
tools="${ANDROID_HOME:?}/build-tools/36.0.0"
version=$(node -p "require('./app.json').expo.version")
code=$(node -p "require('./app.json').expo.android.versionCode")
unsigned="${1:-android/app/build/outputs/apk/release/app-release-unsigned.apk}"
mkdir -p dist
apk="FOLD-v$version.apk"
"$tools/apksigner" sign --ks "$FOLD_KEYSTORE" --ks-key-alias fold \
  --ks-pass env:FOLD_STORE_PASSWORD --out "dist/$apk" "$unsigned"
cd dist
"$tools/apksigner" verify --verbose --print-certs "$apk" > certificate.txt
cat certificate.txt
digest=$(awk '/^Signer #1 certificate SHA-256 digest:/ {print $NF}' certificate.txt)
if [[ "$digest" != "$(cat ../signing-cert.sha256)" ]]; then
  echo "Unexpected signing certificate. Do not release this APK." >&2
  exit 1
fi
"$tools/zipalign" -c -P 16 4 "$apk"
"$tools/aapt" dump badging "$apk" > manifest.txt
grep -F "package: name='link.endfield.fold' versionCode='$code' versionName='$version'" manifest.txt
grep -F "launchable-activity:" manifest.txt
grep -F "application-label:'FOLD'" manifest.txt
if grep -q application-debuggable manifest.txt; then exit 1; fi
grep '^uses-permission' manifest.txt
if grep '^uses-permission' manifest.txt | grep -Ev "name='(android.permission.INTERNET|link.endfield.fold.DYNAMIC_RECEIVER_NOT_EXPORTED_PERMISSION)'"; then
  echo 'Unexpected permission in release manifest' >&2
  exit 1
fi
unzip -Z1 "$apk" > contents.txt
grep -Fx assets/index.android.bundle contents.txt
if grep -Ei '\.(mp4|mp3|jks|keystore|p12)$' contents.txt; then exit 1; fi
sha256sum "$apk" > "$apk.sha256"
cat "$apk.sha256"
