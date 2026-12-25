#!/usr/bin/env bash
# Само за емулатор с Intel процесор: файлът за сваляне има само ARM код. Android го превежда, но приложението търси библиотеките си
# в папката за процесора на устройството, затова се копират там от същия файл. Самото приложение не се променя; на телефон не е нужно.
#   docker exec cooking-mobile-emu bash /src/docker/arm-libs.sh <файл.apk> [пакет]
set -euo pipefail
F=$1; I=${2:-com.aicommercestudio.recipes}; T=$(mktemp -d); trap 'rm -r "$T"' EXIT
unzip -q -o "$F" 'lib/arm64-v8a/*' -d "$T"
adb root >/dev/null; sleep 3; adb wait-for-device; until adb shell pm path "$I" 2>/dev/null | grep -q package:; do sleep 2; done
D=$(dirname "$(adb shell pm path "$I" | head -1 | cut -d: -f2 | tr -d '\r')"); adb shell mkdir -p "$D/lib/arm64"
adb push "$T"/lib/arm64-v8a/*.so "$D/lib/arm64/" >/dev/null
adb shell "chown -R system:system $D/lib; chmod 755 $D/lib $D/lib/arm64 $D/lib/arm64/*; restorecon -R $D"
n=$(adb shell ls "$D/lib/arm64" | wc -l); w=$(ls "$T"/lib/arm64-v8a | wc -l); [ "$n" = "$w" ] || { echo "копирани са $n от $w библиотеки"; exit 1; }
echo "ARM библиотеки: $n"
