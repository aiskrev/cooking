# Инструменти за компилиране на Android: Node 24, JDK 17, Android SDK 36/37, NDK 27. Лицензът на Google се приема изрично от човека.
FROM node:24-bookworm
ENV ANDROID_HOME=/opt/android JAVA_HOME=/usr/lib/jvm/java-17-openjdk-amd64 GRADLE_USER_HOME=/gradle EXPO_NO_TELEMETRY=1
ENV PATH=$PATH:/opt/android/cmdline-tools/latest/bin:/opt/android/platform-tools
RUN apt-get update && apt-get install -y --no-install-recommends openjdk-17-jdk-headless ca-certificates curl unzip git ccache && rm -rf /var/lib/apt/lists/*
ARG CMDLINE_TOOLS=17093898
RUN curl -fsSLo /tmp/t.zip "https://dl.google.com/android/repository/commandlinetools-linux-${CMDLINE_TOOLS}_latest.zip" && mkdir -p $ANDROID_HOME/cmdline-tools && unzip -q /tmp/t.zip -d $ANDROID_HOME/cmdline-tools && mv $ANDROID_HOME/cmdline-tools/cmdline-tools $ANDROID_HOME/cmdline-tools/latest && rm /tmp/t.zip
ARG ACCEPT_ANDROID_LICENSE=no
RUN test "$ACCEPT_ANDROID_LICENSE" = yes || (echo "Лицензът на Android SDK не е приет (setup.ps1 -AcceptAndroidLicense)."; exit 1)
RUN yes | sdkmanager "platform-tools" "platforms;android-36" "platforms;android-37.0" "build-tools;36.0.0" "build-tools;37.0.0" "ndk;27.1.12297006" "cmake;3.22.1" >/dev/null
# Кешът на компилатора прави следващите компилирания пъти по-бързи
ENV CMAKE_C_COMPILER_LAUNCHER=ccache CMAKE_CXX_COMPILER_LAUNCHER=ccache CCACHE_DIR=/gradle/ccache CCACHE_MAXSIZE=4G CCACHE_SLOPPINESS=pch_defines,time_macros,include_file_mtime,include_file_ctime
WORKDIR /work
