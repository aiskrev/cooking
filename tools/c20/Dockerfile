# Браузъри за проверките (Chromium, Firefox, WebKit) + axe. Не е част от сайта.
FROM mcr.microsoft.com/playwright:v1.66.0-noble
WORKDIR /e
RUN npm init -y >/dev/null && npm i --no-audit --no-fund playwright@1.66.0 axe-core@4 >/dev/null
