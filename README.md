# FOLD

[Website](https://fold.endfield.link/) · [Releases](https://github.com/CheongZhiTeng/RickRoll/releases) · [Android builds](https://github.com/CheongZhiTeng/RickRoll/actions/workflows/android.yml)

FOLD Mobile is a standalone Android client for the live site. Android 7.0 or later, a current Android System WebView, and internet access are required. The APK includes the app shell, branding and JavaScript bundle. The website, 3D scene and media load over HTTPS and can change without an APK update.

## Layout and development

- The root contains the static site, Three.js scene, local assets and custom domain. Serve locally with `python3 -m http.server 3000 --bind 127.0.0.1`. Publish only changed site files from main to the root of `gh-pages`. Preserve CNAME and do not copy the Android project or local credentials there.
- `download.js` defaults to the signed APK mirrored under `downloads/` on `gh-pages`. The icon stays available if the public GitHub API is unavailable and stays hidden in FOLD Mobile. A valid latest release with a different version can replace the link.
- `mobile/` contains Expo SDK 54, React Native and react-native-webview. The native project is generated. Make lasting changes in Expo config or scripts, never inside the generated android directory.
- `.github/workflows/android.yml` builds with Gradle on GitHub-hosted Linux. No Expo account, EAS, app server or database is required.

Use Node 22 LTS, npm, JDK 17 and Android Studio's SDK with platform 36, build tools 36.0.0, platform tools, CMake 3.22.1 and NDK 27.1.12297006. Set ANDROID_HOME and JAVA_HOME and accept SDK licenses in SDK Manager. From the repo root run

```sh
cd mobile
npm ci
npm test
EXPO_OFFLINE=1 npx expo install --check
npm run android
```

The last command installs a development build on a connected emulator or USB device. Start Metro again with `npm start` for development. Debug and release signatures differ. Use a separate emulator for debugging to avoid removing an installed release.

## Build and sign locally

Run from mobile in a Bash shell with Android build tools installed. Prebuild replaces the generated Android directory. It removes Expo's default release debug signing and pins the Gradle distribution checksum. The release APK bundles Hermes JavaScript and works without Metro or Expo Go.

```sh
npm ci
npm test
export NODE_ENV=production
npm run prepare:android
npm run build:android
export FOLD_KEYSTORE=/absolute/private/path/fold.p12
read -rs -p 'Keystore password: ' FOLD_STORE_PASSWORD
export FOLD_STORE_PASSWORD
bash scripts/sign.sh
unset FOLD_STORE_PASSWORD
```

Find the APK and SHA-256 sidecar in `mobile/dist/`. The signing script also accepts an absolute path to a trusted unsigned APK as its first argument. It verifies the certificate, package, version, alignment, permission list, JavaScript bundle and absence of packaged audio, video and keystores. Distribute only after every check passes.

## Persistent signing identity

Android updates require the same signing key and package `link.endfield.fold` with an increasing versionCode. Keep the original RSA PKCS12 keystore (alias `fold`, same store and key password) in encrypted offline backups. Store the password separately in a password manager. Do not commit or upload credentials as artifacts, release assets or log output. The public certificate digest in `mobile/signing-cert.sha256` identifies the original key. It cannot restore the private key. A lost key prevents normal updates for existing sideloaded installations.

Configure the GitHub environment **android-signing** with required reviewers and deployment rules for trusted main and protected version tags. Add two encrypted environment secrets. Use an owner-authorized GitHub CLI session and disable shell tracing before running these commands on Linux.

```sh
base64 -w0 /absolute/private/path/fold.p12 | gh secret set FOLD_KEYSTORE_BASE64 --env android-signing
gh secret set FOLD_STORE_PASSWORD --env android-signing
```

Enter the password at the hidden prompt. Base64 is encoding only. Restrict Actions changes and tag creation to trusted maintainers. Never sign a build from an unreviewed ref.

## GitHub Actions and releases

1. Update both `mobile/package.json` (and npm lockfile via `npm version --no-git-tag-version` in mobile) and the Expo version in `mobile/app.json`. Increment android.versionCode for each distributed build. Start at 1.0.0 (1). Add notes to `mobile/CHANGELOG.md` and run tests.
2. From Actions → FOLD Android → Run workflow, select main. By default the build job caches dependencies and produces a short-lived **unsigned-android** artifact. A separate signing job uses the protected secrets, verifies the signed binary and uploads **FOLD-Android** for 30 days. Only the release job needs release write access, except when explicitly staging for offline signing.
3. For an approved public release, enable **publish** on main or push a matching tag such as `v1.0.1`. A tag must match the app version. Never reuse a published version. The workflow publishes the versioned APK, its checksum and a byte-identical FOLD.apk alias. No automatic release occurs on ordinary pushes.
4. If GitHub cannot access the key, choose **local_signing** instead. This skips online signing and publishing and stages the unsigned APK in an unpublished GitHub draft. Verify its checksum from the draft notes and verify the build commit. Sign it with the local command above. Delete the staging draft after retrieving the build. Never publish the unsigned draft.
5. For a locally signed release, from mobile set TAG to the matching version and COMMIT to the exact reviewed build SHA. Run the following after approval.

```sh
(cd dist && sha256sum -c "FOLD-$TAG.apk.sha256")
cp "dist/FOLD-$TAG.apk" dist/FOLD.apk
gh release create "$TAG" "dist/FOLD-$TAG.apk" "dist/FOLD-$TAG.apk.sha256" dist/FOLD.apk \
  --target "$COMMIT" --title "FOLD $TAG" --notes-file CHANGELOG.md
```

The stable download after publication is `https://github.com/CheongZhiTeng/RickRoll/releases/latest/download/FOLD.apk`. Install the APK from Releases, verify the checksum, and allow installation from your browser or file manager only when prompted. Revoke that permission afterward. For development QA use `adb install -r FOLD-v1.0.0.apk` with the appropriate filename.

## Validation and troubleshooting

- Start the installed release with Metro stopped. Verify splash, orientation, cutout clearance, a responsive scene, sound where supported and fullscreen video after Start. Android may restrict autoplay. Check the download link in a regular browser and confirm it is absent in the app.
- Launch offline, restore connectivity and tap Retry. Test external HTTPS links, blocked non-web schemes and Back with and without WebView history. Test an upgrade on a device that already has the previous signed release.
- If the page cannot load, verify the domain certificate, Android System WebView version and network. A 403 from repo.reactnative.dev while resolving Android AAR files means the build network must allow Maven Central's official React Native redirect. GitHub-hosted builds can be used instead.
- Missing secrets or a fingerprint mismatch stop signing. Restore the original key. Do not bypass the check or regenerate a key. For install conflicts, compare app IDs, signing fingerprints and version codes.
- To refresh the Pages mirror, verify the new release APK checksum, add the versioned APK to `downloads/` on `gh-pages`, and update `mirroredTag` in `download.js` on both branches. Deploy the APK and updated script together. Run **Verify FOLD website** with the release option to compare both downloads against the published checksums.

After publishing, run **Verify FOLD website** with the release option for a live HTTPS and download checksum check. **Test published Android APK** verifies the latest signature and uses an Android 14 emulator to test installation, loading the live site without Metro, Back, offline handling and retry. The smoke script clears app data and changes connectivity. Use it only on a disposable emulator.

### Publishing from a restricted workstation

If your workstation cannot reach the GitHub release upload endpoint, **Publish offline-signed FOLD** accepts a verified APK on a temporary branch. This exposes the signed binary to repository readers, so use it only for approved public releases. Never stage a keystore, password or unsigned APK on this branch. From the repository root, set SOURCE to the full main-branch SHA that produced the unsigned build. Confirm the version and key before running these Bash commands.

```bash
set -euo pipefail
tag="v$(node -p "require('./mobile/app.json').expo.version")"
(cd mobile/dist && sha256sum -c "FOLD-$tag.apk.sha256")
digest=$(cut -d' ' -f1 "mobile/dist/FOLD-$tag.apk.sha256")
blob=$(git hash-object -w "mobile/dist/FOLD-$tag.apk")
tree=$(printf '100644 blob %s\tFOLD.apk\n' "$blob" | git mktree)
commit=$(git commit-tree "$tree" -m "Approved signed FOLD $tag")
git push origin "$commit:refs/heads/offline-signing/$tag"
gh workflow run publish-signed.yml --ref main -f source="$SOURCE" -f checksum="$digest"
```

After confirming publication, check the release checksum and remove only this temporary ref with `git push --force-with-lease="refs/heads/offline-signing/$tag:$commit" origin ":refs/heads/offline-signing/$tag"`. The normal build and publish workflow does not require a staging branch.
