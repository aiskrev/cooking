#!/bin/bash
# В контейнера: копие на приложението → npm ci → expo prebuild → Gradle. Аргументи: вариант (development|preview|production) вид (apk|aab) режим (debug|release)
set -euo pipefail
VARIANT=$1 KIND=$2 MODE=$3
export APP_VARIANT=$VARIANT CI=1 EXPO_NO_TELEMETRY=1 NODE_ENV=$([ "$MODE" = debug ] && echo development || echo production)
mkdir -p /work/app /out; cd /work/app
find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name android ! -name .lock ! -name .variant -exec rm -rf {} +
(cd /src && tar --exclude=./node_modules --exclude=./android --exclude=./ios --exclude=./dist --exclude=./artifacts --exclude=./evidence --exclude=./.expo -cf - .) | tar xf -
if ! cmp -s package-lock.json .lock 2>/dev/null; then npm ci --no-audit --no-fund; cp package-lock.json .lock; fi
npm test --silent > /tmp/t 2>&1 || { tail -n 30 /tmp/t; echo "Тестовете не минават – пакет не се прави."; exit 4; }
# Системната папка се пази между компилиранията на един и същ вариант (CLEAN=1 започва от нула)
if [ "${CLEAN:-0}" = 1 ] || [ "$(cat .variant 2>/dev/null)" != "$VARIANT" ]; then rm -rf android; fi
npx expo prebuild --platform android --no-install; echo "$VARIANT" > .variant
cd android
TASK=$([ "$KIND" = aab ] && echo bundle || echo assemble)$([ "$MODE" = debug ] && echo Debug || echo Release)
SIGN=()
if [ "$VARIANT" = production ] && [ "${UNSIGNED:-0}" = 1 ]; then
  SIGN=(--init-script /src/docker/unsigned.gradle)
elif [ "$VARIANT" = production ]; then
  # Качващият ключ стои извън проекта и се монтира само при одобрено издание.
  [ -f "${UPLOAD_KEYSTORE:-/none}" ] || { echo "Няма качващ ключ (UPLOAD_KEYSTORE). Изданието за магазина не се подписва с тестов ключ."; exit 3; }
  SIGN=(-Pandroid.injected.signing.store.file="$UPLOAD_KEYSTORE" -Pandroid.injected.signing.store.password="$UPLOAD_STORE_PASSWORD" -Pandroid.injected.signing.key.alias="$UPLOAD_KEY_ALIAS" -Pandroid.injected.signing.key.password="$UPLOAD_KEY_PASSWORD")
fi
ABI=${ABI:-arm64-v8a,armeabi-v7a,x86_64}
./gradlew --no-daemon "-Dorg.gradle.jvmargs=-Xmx5g -XX:MaxMetaspaceSize=1g" --max-workers="${WORKERS:-6}" ":app:$TASK" -PreactNativeArchitectures="$ABI" -x lintVitalRelease -x lintVitalAnalyzeRelease "${SIGN[@]}" -q
F=$(find app/build/outputs -name "*.$KIND" | head -1)
V=$(node -p "require('../package.json').version")
U=; [ "${UNSIGNED:-0}" = 1 ] && U=-unsigned
NAME="moderna-kuhnya-$V-$VARIANT-$MODE${CONTENT_BASE:+-fixture}$U.$KIND"
# неподписаният файл не бива да носи пробния подпис
if [ -n "$U" ] && "$(ls -d "$ANDROID_HOME"/build-tools/* | sort -V | tail -1)/apksigner" verify "$F" >/dev/null 2>&1; then echo "Файлът е подписан, а трябваше да не е."; exit 5; fi
cp "$F" "/out/$NAME"
echo "ARTIFACT $NAME $(stat -c %s "/out/$NAME") $(sha256sum "/out/$NAME" | cut -d' ' -f1)"
