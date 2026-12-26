#!/usr/bin/env bash
# Construye el APK. Uso: android/construir.sh CLAVE.p12 CONTRASEÑA SALIDA.apk
# Necesita (Ubuntu): aapt apksigner zipalign dalvik-exchange android-sdk-platform-23 y un JDK.
# La clave no está en el repositorio. Las versiones nuevas deben firmarse con la misma o el celular no las acepta.
set -euo pipefail
KEY=$(realpath "$1"); PASS=$2; OUT=$(realpath -m "$3"); cd "$(dirname "$0")"
JAR=${ANDROID_JAR:-/usr/lib/android-sdk/platforms/android-23/android.jar}
VERSION=$(cat version.txt); B=$(mktemp -d); trap 'rm -rf "$B"' EXIT
mkdir -p "$B/assets/www" "$B/gen" "$B/cls" "$B/stubs"
cp -r ../docs/{index.html,app.js,data.js,semanas,fuentes} "$B/assets/www/"; cp puente.js "$B/assets/www/"
sed -i -e 's|<script src="data.js">|<script src="puente.js"></script>\n&|' -e '/rel="manifest"\|rel="icon"\|rel="apple-touch-icon"/d' "$B/assets/www/index.html"
grep -q 'puente.js' "$B/assets/www/index.html"
aapt2 compile --dir res -o "$B/res.zip"
aapt2 link -o "$B/base.apk" -I "$JAR" --manifest AndroidManifest.xml --java "$B/gen" -A "$B/assets" \
  --min-sdk-version 24 --target-sdk-version 34 --version-code "$VERSION" --version-name "$VERSION.0" "$B/res.zip"
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -encoding UTF-8 -d "$B/stubs" $(find stubs -name '*.java')
javac -nowarn -source 8 -target 8 -bootclasspath "$JAR" -classpath "$B/stubs" -encoding UTF-8 -d "$B/cls" $(find java "$B/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=24 --output="$B/classes.dex" "$B/cls"
(cd "$B" && zip -q base.apk classes.dex)
zipalign -f 4 "$B/base.apk" "$B/ok.apk"
apksigner sign --ks "$KEY" --ks-type PKCS12 --ks-pass "pass:$PASS" --out "$OUT" "$B/ok.apk"
rm -f "$OUT.idsig"
