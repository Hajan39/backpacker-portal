#!/usr/bin/env bash
# Starts the app on an Android emulator and looks whether its pages appear, also
# from links. Without a backend: the build has a made-up address of one.
#
#   start-android.sh app.apk folder-for-screens
set -euo pipefail

apk="$1"
screens="$2"
app=com.backpackerportal.app
image='system-images;android-36;google_apis;x86_64'
tools="$ANDROID_HOME/cmdline-tools/latest/bin"
mkdir -p "$screens"

# The runner has hardware for this, only not for everybody.
echo 'KERNEL=="kvm", GROUP="kvm", MODE="0666", OPTIONS+="static_node=kvm"' |
  sudo tee /etc/udev/rules.d/99-kvm.rules > /dev/null
sudo udevadm control --reload-rules
sudo udevadm trigger --name-match=kvm

yes | "$tools/sdkmanager" --licenses > /dev/null || true
"$tools/sdkmanager" --install emulator platform-tools "$image" > /dev/null
echo no | "$tools/avdmanager" create avd --force --name phone --package "$image" --device pixel_7
"$ANDROID_HOME/emulator/emulator" -avd phone -no-window -no-audio -no-boot-anim \
  -no-snapshot -gpu swiftshader_indirect > "$screens/emulator.log" 2>&1 &

timeout 300 adb wait-for-device shell \
  'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done'
adb shell settings put global window_animation_scale 0
adb install "$apk"

# Waits for a text on the screen, whatever draws it.
sees() {
  local name="$1" text="$2"
  for _ in $(seq 40); do
    if adb shell uiautomator dump /sdcard/screen.xml > /dev/null 2>&1 &&
      adb exec-out cat /sdcard/screen.xml | grep -qi "$text"; then
      adb exec-out screencap -p > "$screens/$name.png"
      echo "$name: found \"$text\""
      return
    fi
    sleep 3
  done
  adb exec-out screencap -p > "$screens/$name-failed.png"
  adb exec-out cat /sdcard/screen.xml > "$screens/$name-failed.xml" || true
  adb logcat -d > "$screens/$name-failed.log"
  echo "$name: \"$text\" did not appear" >&2
  exit 1
}
open_link() {
  adb shell am start -W -a android.intent.action.VIEW -d "$1" -p "$app"
}

adb shell am start -W -n "$app/.MainActivity"
sees home 'Backpacker'
open_link https://www.backpackerportal.com/questions
sees link-while-running 'question'
# The app does not close on the way back.
adb shell input keyevent BACK
sees back 'Backpacker'

adb shell am force-stop "$app"
open_link https://www.backpackerportal.com/rides
sees link-that-starts-it 'ride'

adb shell cmd uimode night yes
adb shell am force-stop "$app"
adb shell am start -W -n "$app/.MainActivity"
sees home-dark 'Backpacker'

if adb logcat -d | grep -E "FATAL EXCEPTION|Refused to (load|connect|execute)"; then
  echo "The app crashed or its rules for content refused something" >&2
  exit 1
fi
