#!/usr/bin/env bash
# Какво има в готов APK: пакет, версия, SDK, права, връзки, подпис, архитектури, 16 KB страници, адрес на съдържанието, вграден каталог.
#   docker run --rm -v <папка с APK>:/a:ro -v <apps/mobile>:/src:ro cooking-mobile-android bash /src/docker/inspect-apk.sh /a/<файл>.apk
set -uo pipefail
F="$1"; B=$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1); T=$(mktemp -d); bad=0
check() { if [ "$2" = 0 ]; then echo "PASS  $1"; else echo "FAIL  $1"; bad=1; fi; }
echo "файл: $(basename "$F")"; echo "размер: $(stat -c %s "$F") байта"; echo "sha256: $(sha256sum "$F" | cut -d' ' -f1)"
"$B/aapt2" dump badging "$F" > "$T/badging"; "$B/aapt2" dump xmltree --file AndroidManifest.xml "$F" > "$T/manifest"
grep -E "^package|^minSdk|^sdkVersion|^targetSdk|^application-label:|^native-code" "$T/badging"
echo "права:"; grep -oE "uses-permission: name='[^']+'" "$T/badging" | cut -d"'" -f2 | sort | sed 's/^/  /'
echo "схеми и домейни: $(grep -oE 'android:(scheme|host|pathPrefix)[^"]*"[^"]+"' "$T/manifest" | sed -E 's/.*:(scheme|host|pathPrefix)[^"]*"([^"]+)"/\1=\2/' | sort -u | tr '\n' ' ')"
"$B/apksigner" verify --verbose --print-certs "$F" > "$T/sign" 2>&1; check "подписът е валиден" $?
grep -E "^Verified using v[23] |certificate DN|certificate SHA-256" "$T/sign" | sed 's/^/  /'
"$B/zipalign" -c -P 16 4 "$F" >/dev/null; check "подравняване за 16 KB страници" $?
unzip -q -o "$F" -d "$T/x"; n=0; w=0; R=$(command -v readelf || ls "$ANDROID_HOME"/ndk/*/toolchains/llvm/prebuilt/*/bin/llvm-readelf 2>/dev/null | tail -1)
for so in "$T"/x/lib/{arm64-v8a,x86_64}/*.so; do [ -f "$so" ] || continue; n=$((n+1)); "$R" -lW "$so" 2>/dev/null | awk '/LOAD/{ok=1; if(length($NF)<6 || $NF=="0x1000" || $NF=="0x2000") b=1} END{exit (b || !ok)}' || { w=$((w+1)); echo "  малка страница: ${so#"$T"/x/}"; }; done
[ -n "$R" ] && [ "$n" -gt 0 ] && [ "$w" = 0 ]; check "64-битови библиотеки с 16 KB сегменти: $((n-w)) от $n" $?
J=$(find "$T/x/assets" -name 'index.android.bundle'); [ -s "$J" ]; check "кодът на приложението е вътре (без Metro): $(stat -c %s "$J" 2>/dev/null) байта" $?
echo "адрес на съдържанието: $(grep -rhaoE '"contentBase":"[^"]*"' "$T/x/assets" | sort -u | tr '\n' ' ')"; echo "тестови адреси: $(grep -rhaoE 'https?://(10\.0\.2\.2|192\.168\.[0-9.]+)(:[0-9]+)?' "$T/x/assets" | sort | uniq -c | tr '\n' ' ')"
grep -q 'debuggable.*true\|debuggable.*0xffffffff' "$T/manifest"; [ $? = 1 ]; check "не е за отстраняване на грешки (debuggable)" $?
P=$(find "$T/x" -type f -size +2M ! -name '*.so' ! -name '*.dex' ! -name '*.bundle' -exec grep -l '"releaseId"' {} + | head -1)
echo "каталог: ${P#"$T"/x/}, sha256 $(sha256sum "$P" | cut -d' ' -f1)"; cmp -s "$P" /src/assets/catalog/catalog.pack; check "вграденият каталог е същият файл като в проекта" $?
grep -aoE '"releaseId":"[^"]+","generatedAt":"[^"]+"' "$P" | head -1; grep -aoE '"count":[0-9]+' "$P" | head -2 | tr '\n' ' '; echo; echo "снимки: $(find "$T/x" -name '*.webp' | wc -l)"
exit $bad
