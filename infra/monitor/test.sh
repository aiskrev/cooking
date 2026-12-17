#!/usr/bin/env bash
# Проба на recipes-selfcheck с истински малък сайт и подменен docker. Употреба: bash infra/monitor/test.sh
set -uo pipefail
cd "$(dirname "$0")"
PY=python3; python3 -c '' 2>/dev/null || PY=py   # под Windows python3 е само препратка към магазина
T=$(mktemp -d); bad=0
trap 'kill $srv 2>/dev/null; rm -rf "$T"' EXIT
mkdir -p "$T"/{bin,site/bg,site/en,site/api,offsite}
reset() {
  mkdir -p "$T/site/en"; echo '<html></html>' > "$T/site/bg/index.html"; echo '<html></html>' > "$T/site/en/index.html"; echo '{"ok":true}' > "$T/site/api/health"
  touch "$T/offsite/rec-1.data.gpg"; echo cms web > "$T/up"; echo healthy > "$T/health"; echo 0 > "$T/publish"
}
cat > "$T/bin/docker" <<'D'
#!/usr/bin/env bash
case "$1" in
  ps) for s in $(cat "$T/up"); do [[ "$*" == *"service=$s"* ]] && echo "id-$s"; done; exit 0 ;;
  inspect) cat "$T/health" ;;
  exec) echo "Последно публикуване: НЕУСПЕШНО"; exit "$(cat "$T/publish")" ;;
esac
D
chmod +x "$T/bin/docker"; export T
PORT=$((20000 + RANDOM % 20000)); "$PY" -m http.server "$PORT" --bind 127.0.0.1 --directory "$(cygpath -m "$T/site" 2>/dev/null || echo "$T/site")" >/dev/null 2>&1 & srv=$!
for i in $(seq 1 50); do curl -s -o /dev/null "http://127.0.0.1:$PORT/" && break; sleep 0.2; done
expect() { # име, очакван код, очакван текст
  local out rc; out=$(PATH="$T/bin:$PATH" LOCAL="http://127.0.0.1:$PORT" PUBLIC="${PUB:-http://127.0.0.1:$PORT}" OFFSITE_DIR="$T/offsite" TRIES=2 PAUSE=0 bash ./recipes-selfcheck 2>&1); rc=$?
  if [ "$rc" = "$2" ] && grep -qF -- "$3" <<< "$out"; then echo "ok   $1"; else echo "FAIL $1 (код $rc): $out"; bad=1; fi
  reset
}
reset
expect 'всичко работи' 0 'рецептите са наред'
rm -r "$T/site/en"; expect 'липсва страница' 1 '/en/ не отговаря'
echo '<html>прекъснат' > "$T/site/bg/index.html"; expect 'непълна страница' 1 '/bg/ не отговаря'
rm "$T/site/api/health"; expect 'услугата не отговаря' 1 '/api/health не отговаря'
PUB=http://127.0.0.1:9 expect 'сайтът не се отваря отвън' 1 'http://127.0.0.1:9/bg/ не отговаря'
echo web > "$T/up"; expect 'спряна администрация' 1 'услугата cms не работи'
echo unhealthy > "$T/health"; expect 'болен контейнер' 1 'cms е unhealthy'
echo 1 > "$T/publish"; expect 'провалено публикуване' 1 'публикуване: Последно публикуване: НЕУСПЕШНО'
touch -d '30 hours ago' "$T/offsite/rec-1.data.gpg"; expect 'старо копие' 1 'нощно копие е от 30 ч'
rm "$T/offsite/rec-1.data.gpg"; expect 'няма копие' 1 'няма нощно копие'
exit "$bad"
