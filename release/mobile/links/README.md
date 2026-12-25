# Връзки от сайта към приложението (шаблони)
Файловете се публикуват чак след регистрацията. Стойностите `<…>` нарочно не са измислени.

`/.well-known/apple-app-site-association` (без разширение, `application/json`):
```json
{ "applinks": { "details": [ { "appIDs": ["<APPLE_TEAM_ID>.com.aicommercestudio.recipes"], "components": [ { "/": "/bg/recepti/*" }, { "/": "/en/recipes/*" } ] } ] } }
```
`/.well-known/assetlinks.json`:
```json
[ { "relation": ["delegate_permission/common.handle_all_urls"], "target": { "namespace": "android_app", "package_name": "com.aicommercestudio.recipes", "sha256_cert_fingerprints": ["<SHA-256 от Play Console → App integrity>"] } } ]
```

## Преди публикуване
1. Файловете отиват в `public/.well-known/`. Проверка на попълнените стойности: `node scripts/mobile/links-rules.mjs <apple-app-site-association> <assetlinks.json> <Team ID> <SHA-256>`.
2. Файлът на Apple няма разширение и сървърът го праща без вид на съдържанието (изпробвано с `caddy:2-alpine`). В `deploy/Caddyfile.prod`, пред `@hashed`, се добавя:
```
@aasa path /.well-known/apple-app-site-association
header @aasa Content-Type application/json
```
3. След публикуване: `node scripts/mobile/check-live.mjs --team <Team ID> --cert <SHA-256>`.
