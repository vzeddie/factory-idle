#!/usr/bin/env bash
# Wraps the single-file game in a tiny Android app: one WebView showing the HTML from the APK's assets.
# Built with the SDK's own tools (aapt2, javac, d8, zipalign, apksigner), so there's no Gradle and no dependencies.
#
#   bash android/build-apk.sh <game.html> <version> <out.apk>      version: vX.Y.Z or dev
#
# Needs ANDROID_HOME (or ANDROID_SDK_ROOT) with a platform and build-tools installed, plus a JDK.
# ANDROID_PLATFORM / BUILD_TOOLS pick versions (e.g. 36 / 36.0.0); otherwise the newest installed are used.
#
# Signing: set ANDROID_KEYSTORE_BASE64 and ANDROID_KEYSTORE_PASSWORD to sign with your own key, so a new
# version installs over the old one and keeps its save. Without them it signs with ~/.android/debug.keystore,
# which a CI runner makes afresh every time.
set -euo pipefail

html=${1:?usage: build-apk.sh <game.html> <version> <out.apk>}
version=${2:?missing version}
out=${3:?missing output path}
here=$(cd "$(dirname "$0")" && pwd)

# vX.Y.Z -> versionName X.Y.Z, versionCode X*1000000 + Y*1000 + Z: above every old vX.Y code (X*10000+Y), so an update
# still installs over them. An old vX.Y counts as vX.Y.0.
if [[ "$version" =~ ^v([0-9]+)\.([0-9]+)(\.([0-9]+))?$ ]]; then
  x=${BASH_REMATCH[1]} y=${BASH_REMATCH[2]} z=${BASH_REMATCH[4]:-0}
  (( 10#$y < 1000 && 10#$z < 1000 )) || { echo "Version $version: Y and Z must stay under 1000 for the versionCode" >&2; exit 1; }
  name=${version#v}
  code=$(( 10#$x * 1000000 + 10#$y * 1000 + 10#$z ))
elif [ "$version" = dev ]; then
  name=dev; code=1
else
  echo "Bad version \"$version\": expected vX.Y.Z or dev" >&2; exit 1
fi
[ -f "$html" ] || { echo "No such file: $html" >&2; exit 1; }

sdk=${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}
[ -d "$sdk" ] || { echo "Set ANDROID_HOME to an Android SDK" >&2; exit 1; }
newest() { ls "$1" 2>/dev/null | sort -V | tail -n1; }
platform=${ANDROID_PLATFORM:+android-$ANDROID_PLATFORM}
platform=${platform:-$(newest "$sdk/platforms")}
tools=${BUILD_TOOLS:-$(newest "$sdk/build-tools")}
jar="$sdk/platforms/$platform/android.jar"
bt="$sdk/build-tools/$tools"
[ -f "$jar" ] || { echo "Missing $jar" >&2; exit 1; }
[ -x "$bt/aapt2" ] || { echo "Missing build-tools in $bt" >&2; exit 1; }
echo "Building $out ($name, code $code) with $platform, build-tools $tools"

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir -p "$work/assets" "$work/classes"
cp "$html" "$work/assets/index.html"

# Resources and manifest, with the game as the only asset.
"$bt/aapt2" compile --dir "$here/res" -o "$work/res.zip"
"$bt/aapt2" link -o "$work/app.apk" -I "$jar" --manifest "$here/AndroidManifest.xml" \
  --version-code "$code" --version-name "$name" -A "$work/assets" "$work/res.zip"

# Code: one Activity, compiled to classes.dex and added to the APK.
javac -source 8 -target 8 -Xlint:-options -bootclasspath "$jar" -d "$work/classes" $(find "$here/java" -name '*.java')
"$bt/d8" --release --min-api 24 --lib "$jar" --output "$work" $(find "$work/classes" -name '*.class')
(cd "$work" && zip -q -X app.apk classes.dex)

"$bt/zipalign" -p -f 4 "$work/app.apk" "$work/aligned.apk"

if [ -n "${ANDROID_KEYSTORE_BASE64:-}" ]; then
  ks="$work/release.jks"
  printf '%s' "$ANDROID_KEYSTORE_BASE64" | base64 -d > "$ks"
  export KS_PASS="${ANDROID_KEYSTORE_PASSWORD:?ANDROID_KEYSTORE_PASSWORD is needed with ANDROID_KEYSTORE_BASE64}"
else
  ks="$HOME/.android/debug.keystore"
  export KS_PASS=android
  if [ ! -f "$ks" ]; then
    mkdir -p "$(dirname "$ks")"
    keytool -genkeypair -keystore "$ks" -storepass android -keypass android -alias androiddebugkey \
      -keyalg RSA -keysize 2048 -validity 10000 -dname 'CN=Android Debug,O=Android,C=US' >/dev/null 2>&1
  fi
  if [ -n "${GITHUB_ACTIONS:-}" ]; then
    echo "::notice::APK signed with a one-off debug key, so it won't install over an earlier version. Add the ANDROID_KEYSTORE_BASE64 and ANDROID_KEYSTORE_PASSWORD secrets to keep one key."
  fi
fi
mkdir -p "$(dirname "$out")"
"$bt/apksigner" sign --ks "$ks" --ks-pass env:KS_PASS --key-pass env:KS_PASS --out "$out" "$work/aligned.apk"
rm -f "$out.idsig"
echo "Wrote $out ($(( $(wc -c < "$out") / 1024 )) KB)"
