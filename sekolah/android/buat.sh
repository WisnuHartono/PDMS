#!/bin/bash
# Membuat APK tanpa Android Studio. Butuh: apt install aapt apksigner zipalign dalvik-exchange, dan android.jar API 34.
# Pakai: ANDROID_JAR=… KUNCI=simas.jks SANDI_KUNCI=… HTML=simas1.html WILAYAH=wilayah.js bash android/buat.sh keluaran.apk
set -euo pipefail
sini=$(cd "$(dirname "$0")" && pwd); keluar=$(realpath -m "$1"); k=$(mktemp -d); trap 'rm -rf "$k"' EXIT
mkdir -p "$k/gen" "$k/cls" "$k/assets"
cp "$HTML" "$k/assets/index.html"; cp "$WILAYAH" "$k/assets/wilayah.js"
# TAUTAN=https://script.google.com/…/exec (opsional): HP langsung tersambung ke sekolah, cukup kata sandi. Jangan disimpan di git.
[ -z "${TAUTAN:-}" ] || sed -i "0,/<head>/s|<head>|<head><meta name=\"simas-tautan\" content=\"$TAUTAN\">|" "$k/assets/index.html"
aapt package -f -m -J "$k/gen" -M "$sini/AndroidManifest.xml" -S "$sini/res" -A "$k/assets" -I "$ANDROID_JAR" -0 arsc -F "$k/a.apk"
javac -nowarn --release 8 -encoding UTF-8 -cp "$ANDROID_JAR" -d "$k/cls" $(find "$sini/java" "$k/gen" -name '*.java')
dalvik-exchange --dex --min-sdk-version=26 --output="$k/classes.dex" "$k/cls"
(cd "$k" && aapt add a.apk classes.dex > /dev/null)
zipalign -f 4 "$k/a.apk" "$k/b.apk"
apksigner sign --ks "$KUNCI" --ks-pass env:SANDI_KUNCI --out "$keluar" "$k/b.apk"
rm -f "$keluar.idsig"; apksigner verify --min-sdk-version 26 --verbose "$keluar" | grep -E "Verified using v[123]"
