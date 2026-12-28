#!/bin/bash
set -e

DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$DIR"

APK="mixxx-android-release-signed.apk"
AAPT="${ANDROID_SDK:-${ANDROID_HOME:-${ANDROID_SDK_ROOT:-}}}/build-tools/35.0.0/aapt"
if [[ ! -x "$AAPT" ]]; then
    AAPT="$(command -v aapt)"
fi
BADGING="$("$AAPT" dump badging "$APK")"
grep "^package: name='org\.mixxx\.db' " <<< "$BADGING"

echo "📱 Esperando conexión del móvil por USB..."
adb wait-for-device
DEV=$(adb devices | grep -v 'List' | grep 'device' | awk '{print $1}' | head -n 1)
echo "✅ Dispositivo detectado: $DEV"

echo "📁 Asegurando directorio para mapeos y grabaciones..."
adb shell mkdir -p /storage/emulated/0/MixxxDB/controllers

echo "📦 Instalando versión optimizada en el dispositivo..."
adb install -r -d "$APK"

echo "💾 Copiando APK a /sdcard/Download/mixxx-db-android.apk..."
adb push "$APK" /sdcard/Download/mixxx-db-android.apk

echo "🚀 Lanzando MIXXX en el móvil..."
adb shell am start -S -n org.mixxx.db/org.mixxx.MainActivity

echo "🎉 ¡MIXXX instalado y ejecutándose correctamente!"
