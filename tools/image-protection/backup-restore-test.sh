#!/usr/bin/env bash
# Тест на резервно копие и ВЪЗСТАНОВЯВАНЕ на съдържанието (рецепти, преводи, снимки, manifest, настройки) в изолирана папка.
# Сравнява SHA-256 на всеки файл преди/след. Не пипа нищо в хранилището. Употреба: bash tools/image-protection/backup-restore-test.sh <временна-папка>
set -eu
cd "$(dirname "$0")/../.."
T="$1"; rm -rf "$T"; mkdir -p "$T/restore"
s=$(date +%s)
tar -cf "$T/content-backup.tar" -C src/content recipes
b=$(date +%s)
tar -xf "$T/content-backup.tar" -C "$T/restore"
r=$(date +%s)
( cd src/content/recipes && find . -type f -print0 | sort -z | xargs -0 sha256sum ) > "$T/before.sha"
( cd "$T/restore/recipes" && find . -type f -print0 | sort -z | xargs -0 sha256sum ) > "$T/after.sha"
if cmp -s "$T/before.sha" "$T/after.sha"; then RES=IDENTICAL; else RES=DIFFERENT; fi
echo "files=$(wc -l < $T/before.sha) backup_seconds=$((b-s)) restore_seconds=$((r-b)) tar_bytes=$(stat -c %s $T/content-backup.tar) result=$RES"
