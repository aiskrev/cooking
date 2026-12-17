#!/usr/bin/env bash
# Сваля шифрованите копия на рецептите от сървъра в OneDrive (лаптопът на собственика, Git Bash).
# Инсталира се от install-recipes-backup.ps1 и се пуска всеки ден от задачата „Recipes off-site backup“.
# Дневните пакети се пазят 30 дни. Пакетите със снимки не се трият: всяка снимка е само в един от тях.
set -euo pipefail

SERVER=${SERVER:-acsbackup@2.31.101.225}
KEY=${KEY:-$HOME/.ssh/recipes_backup_pull}
if [ -z "${TARGET:-}" ]; then
  TARGET="$(cygpath -u "${OneDrive:-$USERPROFILE\\OneDrive}")/ACS-backups/recipes"
fi
KEEP_DAYS=${KEEP_DAYS:-30}

remote() {
  ssh -n -i "$KEY" -o IdentitiesOnly=yes -o IdentityAgent=none -o BatchMode=yes -o ConnectTimeout=20 "$SERVER" "$1"
}

mkdir -p "$TARGET"
exec >> "$TARGET/pull.log" 2>&1
fail() { echo "$(date -u +%FT%TZ) FAILED: $*"; exit 1; }

listing=$(remote list) || fail "server not reachable"
fetched=0
while read -r name size; do
  [[ $name =~ ^rec-[0-9]{8}-[0-9]{6}\.(data|files)\.gpg$ ]] || continue
  if [ -f "$TARGET/$name" ] && [ "$(stat -c %s "$TARGET/$name")" = "$size" ]; then continue; fi
  part="$TARGET/.$name.part"
  remote "get $name" > "$part" || { rm -f "$part"; fail "download of $name"; }
  [ "$(stat -c %s "$part")" = "$size" ] || { rm -f "$part"; fail "incomplete download of $name"; }
  mv -f "$part" "$TARGET/$name"
  fetched=$((fetched + 1))
done <<< "$listing"
remote done

# Най-новият дневен пакет остава винаги, дори сървърът да не е правил копия от месец.
newest=$(ls -1 "$TARGET" | grep -E '^rec-.*\.data\.gpg$' | sort | tail -n 1 || true)
limit=$(date -u -d "-$KEEP_DAYS days" +%Y%m%d)
for f in "$TARGET"/rec-*.data.gpg; do
  [ -e "$f" ] || continue
  day=$(basename "$f" | cut -c5-12)
  if [ "$day" -lt "$limit" ] && [ "$(basename "$f")" != "$newest" ]; then rm -f "$f"; fi
done
echo "$(date -u +%FT%TZ) ok: $fetched new, newest ${newest:-none}"
