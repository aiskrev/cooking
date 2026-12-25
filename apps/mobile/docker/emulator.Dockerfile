# Емулатор за тестове: официалният Android emulator + системен образ API 36. Иска /dev/kvm (scripts/mobile/emulator.ps1 го включва).
ARG BASE=aics-mobile-android:latest
FROM ${BASE}
RUN apt-get update && apt-get install -y --no-install-recommends libpulse0 libnss3 libxcomposite1 libxcursor1 libxi6 libxtst6 libasound2 libx11-xcb1 libxkbfile1 libdrm2 libgbm1 libgl1 socat python3 ffmpeg && rm -rf /var/lib/apt/lists/*
RUN sdkmanager "emulator" "system-images;android-36;google_apis;x86_64" >/dev/null && ls $ANDROID_HOME/licenses
ENV PATH=$PATH:/opt/android/emulator ANDROID_AVD_HOME=/avd
