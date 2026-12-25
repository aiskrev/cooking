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
