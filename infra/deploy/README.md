# Внедряване на сайта с рецепти през GitHub Actions

Същият модел като `aicommercestudio`: кодът се качва в GitHub, става PR и сливане, а внедряването се пуска **от теб** с
бутон в GitHub (Actions → Release → Run workflow) след твое одобрение. Няма ръчно SSH за обновяване.

```
PR → слят в main → Actions „Release“ (на ръка)
        проверки → образ ghcr.io/aiskrev/recipes-cms:sha-<комит>
        → [одобрение в среда „production“] → SSH през Cloudflare Tunnel → recipes-deploy-gate → recipes-deploy
```

## Какво прави всяко действие

| Действие при пускане | Ефект |
| --- | --- |
| `build-only` | проверки + образ в GHCR; нищо не се пипа на сървъра |
| `deploy` | резервно копие (със съдържанието и оригиналите) → теглене на образа → код и съдържание от `main` → рестарт → проверка |
| `deploy-and-rebuild-site` | като горното + сглобяване на публичния сайт (нужно, когато са се променили `src/**` или рецептите) |

Провал на проверката след рестарта връща предишния образ автоматично. Ръчно: действието не е в Actions – влиза се
в сървъра от собственика с `recipes-deploy rollback`.

## Как е защитено

* Хранилището е частно. Сървърът **не пази** ключ или токен за GitHub: бегачът подава краткотраен токен на задачата
  (само четене на кода и на пакета) през стандартния вход на SSH; важи само докато върви задачата.
* Ключът за SSH е ограничен: `restrict,command="/usr/local/sbin/recipes-deploy-gate"`; позволени са само
  `deploy sha-<40 hex>`, `rollback`, `status`, `build-site`. Без обвивка, без Docker, без root.
* Внедряването върви само от `main`, само на ръка и само ако го е пуснал `aiskrev`. Задължителен рецензент (втори бутон „Одобрявам“) **не е наличен** в безплатния план на GitHub за частни хранилища: с план Pro/Team се включва в Settings → Environments → production.
* Бегачът стига до сървъра през Cloudflare Tunnel (service token). Не се отваря входящ порт.
* Образите са непроменяеми (`sha-<комит>`), не се презаписват.

## Еднократна настройка (изисква собственика)

Нищо от това не е направено автоматично. Всяка стъпка е промяна по сървъра, по GitHub или по Cloudflare.

**1. GitHub → Settings → Environments → `production`**
* Required reviewers: ти. Deployment branches: само `main`.
* Variables: `DEPLOY_SSH_HOST` (име на хоста през тунела) и `DEPLOY_KNOWN_HOSTS` (редът за хоста от `known_hosts`).
* Secrets: `DEPLOY_SSH_KEY` (нов частен ключ ed25519 само за този сайт), `CF_ACCESS_CLIENT_ID`, `CF_ACCESS_CLIENT_SECRET`
  (service token на Cloudflare Access; може същият като на другия сайт, но се въвежда отново – тайните не се споделят между хранилища).

**2. Сървър (като root)**
```
install -m 0755 -o root -g root infra/deploy/recipes-deploy-gate /usr/local/sbin/recipes-deploy-gate
install -m 0750 -o root -g root infra/deploy/recipes-deploy      /usr/local/sbin/recipes-deploy
useradd --create-home --shell /bin/bash recipesdeploy          # без docker група, без парола
install -d -m 0700 -o recipesdeploy -g recipesdeploy ~recipesdeploy/.ssh
echo 'restrict,command="/usr/local/sbin/recipes-deploy-gate" ssh-ed25519 AAAA… recipes-github-actions' \
  > ~recipesdeploy/.ssh/authorized_keys
chown recipesdeploy: ~recipesdeploy/.ssh/authorized_keys && chmod 0600 ~recipesdeploy/.ssh/authorized_keys
echo 'recipesdeploy ALL=(root) NOPASSWD: /usr/local/sbin/recipes-deploy' > /etc/sudoers.d/92-recipesdeploy
chmod 0440 /etc/sudoers.d/92-recipesdeploy && visudo -cf /etc/sudoers.d/92-recipesdeploy
```
Тунелът (`acs-tunnel.service`) и Access приложението вече са на сървъра и се ползват повторно; SSH потребителят
(`recipesdeploy`) е различен от този на другия сайт (`acsdeploy`).

**3. Проверка без внедряване:** пусни Release с `build-only`; после с `deploy` на същия комит – първото
внедряване трябва да е тихо, защото образът е същият като работещия.

## Бележки

* `/opt/recipes` на сървъра е работно копие на Git. Промените от администрацията (рецепти, снимки) са в него; `merge --ff-only`
  не презаписва нищо и спира с грешка, ако пътят на файл е променен и от двете страни.
* Образът носи само код. Промени по `src/**` стигат до сайта след `deploy-and-rebuild-site`.
* При `deploy` резервното копие се прави и проверява преди всичко останало; ако проверката падне, нищо не се променя.
* Тестът на скриптовете без сървър: `gate` е проверен с позволени и забранени команди; `recipes-deploy` е репетиран с подменени
  `docker` и `git` (успех, неуспех на проверката и връщане, празен токен).
