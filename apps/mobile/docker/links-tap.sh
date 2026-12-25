#!/usr/bin/env bash
# Докосване на връзка от друго приложение (Контакти): сайтът е записан като адрес на пробен контакт в емулатора.
# „Контакти“ на Google подава адреса без #stapka-3, затова се очаква рецептата отгоре. Стъпката се проверява с device-check.sh links.
P=com.aicommercestudio.recipes.preview; H=recipes.ai-commercestudio.com
adb shell pm set-app-links-user-selection --user 0 --package $P true $H
adb shell "content insert --uri content://com.android.contacts/raw_contacts --bind account_type:n: --bind account_name:n:"
id=$(adb shell "content query --uri content://com.android.contacts/raw_contacts --projection _id" | tr -d '\r' | grep -oE '_id=[0-9]+' | tail -1 | cut -d= -f2)
adb shell "content insert --uri content://com.android.contacts/data --bind raw_contact_id:i:$id --bind mimetype:s:vnd.android.cursor.item/name --bind data1:s:Proba"
adb shell "content insert --uri content://com.android.contacts/data --bind raw_contact_id:i:$id --bind mimetype:s:vnd.android.cursor.item/website --bind data1:s:'https\\://$H/bg/recepti/tikvenik/#stapka-3'"
for how in студено топло; do [ $how = студено ] && adb shell am force-stop $P
adb shell am start -a android.intent.action.VIEW -d content://com.android.contacts/raw_contacts/$id >/dev/null; sleep 6
b=; for _ in 1 2 3; do adb shell uiautomator dump /sdcard/c.xml >/dev/null 2>&1; b=$(adb shell cat /sdcard/c.xml | tr '>' '\n' | grep "text=\"https://$H" | grep -oE 'bounds="[^"]*"' | head -1); [ -n "$b" ] && break; adb shell input swipe 540 1700 540 900 200; sleep 2; done
[ -z "$b" ] && { echo "$how: адресът не се вижда"; adb exec-out screencap -p > evidence/contact.png; break; }
set -- $(echo "$b" | grep -oE '[0-9]+'); adb shell input tap $((($1+$3)/2)) $((($2+$4)/2)); sleep 9
echo "$how, докосване в Контакти → $(adb shell dumpsys activity activities | grep -m1 topResumedActivity | grep -oE 'com\.[a-z.]+' | head -1); $(adb shell uiautomator dump /sdcard/c.xml >/dev/null 2>&1; adb shell cat /sdcard/c.xml | grep -oE 'resource-id="(recipe|step-[0-9]+|home)"' | sort -u | tr '\n' ' ')"
adb exec-out screencap -p > evidence/contact-$how.png; done
adb shell "content delete --uri content://com.android.contacts/raw_contacts/$id"; adb shell pm set-app-links-user-selection --user 0 --package $P false $H
