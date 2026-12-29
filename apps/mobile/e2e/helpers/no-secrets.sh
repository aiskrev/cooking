#!/bin/sh
# Базата, настройките и кешът на приложението в емулатора: без код за вход и без парола. Кодът е само (шифрован) в SecureStore.
P=com.aicommercestudio.recipes.preview
adb root >/dev/null 2>&1; adb wait-for-device; sleep 2
adb shell "ls /data/data/$P/files/SQLite/" | tr -d '\r' | grep -q cooking.db || { echo "ПРОВАЛ – базата не е намерена"; exit 1; }
if adb shell "grep -rlE 'mkd_[A-Za-z0-9_-]{10}' /data/data/$P 2>/dev/null; grep -rlF '$E2E_PW' /data/data/$P 2>/dev/null" | tr -d '\r' | grep .; then echo "ПРОВАЛ – код или парола във файл на приложението"; exit 1; fi
echo "ок – във файловете на приложението няма открит код или парола"
