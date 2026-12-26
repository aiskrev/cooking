#!/usr/bin/env bash
# Липсващ файл не бива да се кешира дълго (AUD-PUB-02) и защитните заглавки важат и за 404 (AUD-SEC-06): истински Caddy с нашия Caddyfile, малък сайт и проверка на заглавките.
# Употреба: bash tools/qa/caddy-cache.sh [deploy/Caddyfile.prod …]
set -euo pipefail
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
FILES=("$@"); [ ${#FILES[@]} -eq 0 ] && FILES=(deploy/Caddyfile.prod deploy/Caddyfile.cms deploy/Caddyfile.container)
W=$(cygpath -m "$PWD" 2>/dev/null || pwd); N=acs-caddy-cache-$$; bad=0
trap 'docker rm -f $N >/dev/null 2>&1 || true' EXIT
for f in "${FILES[@]}"; do
  docker run -d --name $N -v "$W/$f:/etc/caddy/Caddyfile:ro" --entrypoint sh caddy:2-alpine -c '
    for r in /srv /srv/current; do mkdir -p $r/_astro $r/fonts $r/pagefind $r/bg; echo x > $r/_astro/a.css; echo x > $r/fonts/a.woff2; echo x > $r/pagefind/a.js; echo x > $r/bg/index.html; echo "няма" > $r/404.html; done
    exec caddy run --config /etc/caddy/Caddyfile' >/dev/null
  for i in $(seq 1 30); do docker exec $N wget -q -O /dev/null http://127.0.0.1:8080/bg/ 2>/dev/null && break; sleep 0.5; done
  while read -r url status want; do
    out=$(docker exec $N sh -c "printf 'GET $url HTTP/1.0\\r\\nHost: localhost\\r\\n\\r\\n' | nc 127.0.0.1 8080" | tr -d '\r' | sed '/^$/q')
    got=$(head -1 <<< "$out" | cut -d' ' -f2); cc=$(sed -n 's/^[Cc]ache-[Cc]ontrol: //p' <<< "$out" | paste -sd'|' -)
    for h in x-content-type-options x-frame-options content-security-policy referrer-policy permissions-policy cross-origin-opener-policy; do n=$(grep -ci "^$h:" <<< "$out" || true); [ "$n" = 1 ] || { echo "FAIL $f $url: $h се среща $n пъти"; bad=1; }; done
    grep -qi '^server:' <<< "$out" && { echo "FAIL $f $url: издава Server"; bad=1; }
    # микрофонът е позволен само за самия сайт и никога за страницата за грешка
    mic="microphone=(self)"; [ "$status" = 404 ] && mic="microphone=()"; [[ "$out" == *"$mic"* ]] || { echo "FAIL $f $url: очаква се $mic"; bad=1; }
    if [ "$got" = "$status" ] && [[ "$cc" == $want ]]; then echo "ok   $f $url $got $cc"; else echo "FAIL $f $url: $got „$cc“, очаква се $status $want"; bad=1; fi
  done <<'E'
/_astro/a.css 200 public,*immutable
/fonts/a.woff2 200 public,*2592000
/bg/ 200 public,*must-revalidate
/_astro/lipsva.css 404 no-store
/fonts/lipsva.woff2 404 no-store
/pagefind/lipsva.js 404 no-store
/bg/nyama-takava/ 404 no-store
E
  docker rm -f $N >/dev/null
done
exit $bad
