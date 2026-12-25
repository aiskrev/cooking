<# „mobile verify“ в Docker: общите правила, типове, тестове, Expo, настройките и JS пакетите за трите варианта. Спира с грешка при провал.
   ./scripts/mobile/verify.ps1          всичко (няколко минути)
   ./scripts/mobile/verify.ps1 -Quick   без JS пакетите
   -Out: папка за дневниците (по подразбиране reports/mobile-verify, извън Git) #>
param([switch]$Quick, [string]$Out)
. "$PSScriptRoot/common.ps1"
if (-not (Test-Image $Tools)) { throw 'Първо: ./scripts/mobile/setup.ps1' }
if (-not $Out) { $Out = "$Root/reports/mobile-verify" }
New-Item -ItemType Directory -Force $Out | Out-Null
$flags = if ($Quick) { '--quick' } else { '' }
# Работи в собствено копие (том cooking-mobile-verify): папките на проекта са само за четене. npm ci само при сменен package-lock.json.
$sh = @'
set -e; mkdir -p /w/apps/mobile /w/src; cd /w/apps/mobile
find . -mindepth 1 -maxdepth 1 ! -name node_modules ! -name .lock -exec rm -rf {} +; rm -rf /w/src/lib /w/src/i18n
cp -r /r/src/lib /r/src/i18n /w/src/
(cd /r/apps/mobile && tar --exclude=./node_modules --exclude=./android --exclude=./ios --exclude=./dist --exclude=./artifacts --exclude=./evidence --exclude=./.expo -cf - .) | tar xf -
if ! cmp -s package-lock.json .lock; then npm ci --no-audit --no-fund; cp package-lock.json .lock; fi
exec node scripts/verify.mjs --out /out FLAGS
'@.Replace('FLAGS', $flags).Replace("`r", '')
Invoke-Docker run --rm --init --cpus 8 --memory 14g -v "${Root}:/r:ro" -v 'cooking-mobile-verify:/w' -v 'cooking-mobile-npm:/root/.npm' -v "$((Resolve-Path $Out).Path):/out" --entrypoint bash $Tools -c $sh
