#!/usr/bin/env bash
# Отваря изнесено копие и го сглобява в папка, която cms/cli.mjs restore приема. Иска частния ключ, gpg, tar и Docker.
#   recipes-backup-open.sh <папка с пакетите> <rec-ГГГГММДД-ЧЧММСС> <празна папка за резултата>
# Нищо на сървъра не се променя. Готовата папка съдържа тайния ключ: изтрийте я след работа.
set -euo pipefail
export MSYS_NO_PATHCONV=1

packs=${1:?папка с пакетите} name=${2:?име на копието} out=${3:?празна папка за резултата}
IMAGE=${IMAGE:-recipes-cms:latest}
export GNUPGHOME=${GNUPGHOME:-$HOME/.acs-backup/gnupg}
[ -f "$packs/$name.data.gpg" ] || { echo "Няма такова копие: $name" >&2; exit 66; }
umask 077
mkdir -p "$out"
[ -z "$(ls -A "$out")" ] || { echo "Папката за резултата трябва да е празна." >&2; exit 64; }

mkdir -p "$out/.data" "$out/.files"
gpg --batch --quiet --decrypt "$packs/$name.data.gpg" | tar -xf - -C "$out/.data"
for f in "$packs"/rec-*.files.gpg; do
  [ -e "$f" ] || continue
  d="$out/.files/$(basename "$f" .files.gpg)"
  mkdir -p "$d"
  gpg --batch --quiet --decrypt "$f" | tar -xf - -C "$d"
done
dir=$(cd "$out" && { pwd -W 2>/dev/null || pwd; })
docker run --rm --network none --user "${RUN_AS:-0}" -v "$dir:/work" "$IMAGE" \
  node --disable-warning=ExperimentalWarning cms/cli.mjs offsite-assemble /work/.data /work/.files /work/copy
rm -rf "$out/.data" "$out/.files"
echo "Копието е в $out/copy"
