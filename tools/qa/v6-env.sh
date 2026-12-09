#!/usr/bin/env bash
# V6: изолирана тестова среда (отделни томове, синтетични данни; нищо общо с production). Употреба: bash tools/qa/v6-env.sh up|seed|down|logs
# CMS: http://localhost:3100/admin   публичен „staging“ сайт (текущата версия от тома): http://localhost:3101
set -eu
cd "$(dirname "$0")/../.."
export MSYS_NO_PATHCONV=1
IMG="${CMS_TEST_IMAGE:-recipes-cms:prod}"
OUT="${QA_OUT:-qa-output/admin-v6-audit}"; mkdir -p "$OUT"
PWF="$PWD/$OUT/.qa-password"   # тестова парола (в qa-output, извън Git)
MOUNTS=(-v "$PWD/cms:/app/cms:ro" -v "$PWD/scripts:/app/scripts:ro" -v "$PWD/tools:/app/tools:ro" -v "$PWD/src/content.config.ts:/app/src/content.config.ts:ro" -v "$PWD/src/lib:/app/src/lib:ro"
  -v acs-qa-data:/data -v acs-qa-releases:/releases -v acs-qa-content:/app/src/content/recipes -v "$PWD/$OUT:/qa-out")
ENVS=(-e DATA_DIR=/data -e RELEASES_DIR=/releases -e CMS_COOKIE_SECURE=0 -e SITE_URL=http://localhost:3101 -e MAIL_TRANSPORT=disabled)
case "${1:-}" in
  seed)  docker run --rm --user root "${MOUNTS[@]}" "${ENVS[@]}" -w /app "$IMG" node --disable-warning=ExperimentalWarning tools/qa/v6-seed.mjs /qa-out/.qa-password ;;
  up)
    docker run -d --name acs-qa-cms --user root "${MOUNTS[@]}" "${ENVS[@]}" -p 3100:3000 -w /app --memory=2500m "$IMG" node --disable-warning=ExperimentalWarning cms/server.mjs >/dev/null
    docker run -d --name acs-qa-site -v acs-qa-releases:/releases:ro -p 3101:3101 -w /app "$IMG" node -e '
      const http=require("http"),fs=require("fs"),path=require("path");const R="/releases/current";
      const T={".html":"text/html; charset=utf-8",".xml":"application/xml",".css":"text/css",".js":"text/javascript",".json":"application/json",".webp":"image/webp",".jpg":"image/jpeg",".avif":"image/avif"};
      http.createServer((q,s)=>{let u=decodeURIComponent(q.url.split("?")[0]);let p=path.join(R,u);if(!p.startsWith(R)){s.writeHead(403);return s.end()}
        try{if(fs.statSync(p).isDirectory())p=path.join(p,"index.html")}catch{}
        fs.readFile(p,(e,b)=>{if(e){const nf=path.join(R,"404.html");return fs.readFile(nf,(e2,b2)=>{s.writeHead(404,{"content-type":"text/html; charset=utf-8"});s.end(e2?"404":b2)})}
          s.writeHead(200,{"content-type":T[path.extname(p)]||"application/octet-stream","cache-control":"no-cache"});s.end(b)})}).listen(3101);' >/dev/null
    echo "CMS: http://localhost:3100/admin   сайт: http://localhost:3101" ;;
  down)  docker rm -f acs-qa-cms acs-qa-site >/dev/null 2>&1 || true; docker volume rm acs-qa-data acs-qa-releases acs-qa-content >/dev/null 2>&1 || true ;;
  logs)  docker logs --tail 80 acs-qa-cms ;;
  *) echo "употреба: $0 up|seed|down|logs"; exit 2 ;;
esac
