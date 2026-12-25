#!/bin/bash
# В контейнера: чисто устройство (Pixel, API 36), софтуерна графика, без прозорец. Готово, когда Android зареди.
set -e
SERIAL=emulator-5554
if [ ! -d /avd/cook.avd ]; then
  mkdir -p /avd; echo no | avdmanager create avd -n cook -k "system-images;android-36;google_apis;x86_64" -d pixel_6 --force >/dev/null
  printf 'hw.ramSize=4096\nhw.cpu.ncore=4\ndisk.dataPartition.size=6G\nhw.keyboard=yes\nhw.lcd.density=420\n' >> /avd/cook.avd/config.ini
fi
rm -f /avd/cook.avd/*.lock
nohup emulator -avd cook -no-window -no-audio -no-boot-anim -no-snapshot -gpu swiftshader_indirect -accel on -camera-back none -camera-front none ${MODEM:--feature -ModemSimulator} -show-kernel > /tmp/emulator.log 2>&1 &
adb wait-for-device
for i in $(seq 100); do [ "$(adb shell getprop sys.boot_completed 2>/dev/null | tr -d '\r')" = 1 ] && break; sleep 1; done
adb shell getprop ro.build.version.release
# упътването за писалка на клавиатурата закрива полето при първото писане
adb shell settings put secure stylus_handwriting_enabled 0
adb shell settings put secure show_ime_with_hard_keyboard 0
adb shell svc power stayon true
# Android помни, ако Wi-Fi е бил включен в самолетен режим, и после не го спира: пробите без мрежа биха били с мрежа.
adb shell settings put secure wifi_apm_state 0; adb shell settings put secure apm_enhancement_enabled 0
adb shell input keyevent 82
echo "емулаторът е готов"
