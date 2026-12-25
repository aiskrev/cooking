# Maestro (E2E в самото приложение) върху образа с емулатора; версията е закована с отпечатък.
ARG BASE=cooking-mobile-emulator:latest
FROM ${BASE}
RUN curl -fsSL -o /tmp/m.zip https://github.com/mobile-dev-inc/Maestro/releases/download/cli-2.14.0/maestro.zip \
 && echo "8ec4d45b57d8fe1cabac5063fba93fe8badd1b0768a01918be2c192b28b96500  /tmp/m.zip" | sha256sum -c - \
 && unzip -q /tmp/m.zip -d /opt && rm /tmp/m.zip
ENV LANG=C.UTF-8 LC_ALL=C.UTF-8 PATH=$PATH:/opt/maestro/bin MAESTRO_CLI_NO_ANALYTICS=1 MAESTRO_CLI_ANALYSIS_NOTIFICATION_DISABLED=true
