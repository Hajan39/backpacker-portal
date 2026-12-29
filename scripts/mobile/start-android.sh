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
export PATH="$ANDROID_HOME/platform-tools:$PATH"
# Otherwise one tool makes the phone where the other does not look for it.
export ANDROID_AVD_HOME="$HOME/.android/avd"
mkdir -p "$screens" "$ANDROID_AVD_HOME"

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

timeout 420 adb wait-for-device shell \
  'while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done' || {
  echo "The emulator did not start:" >&2
  tail -40 "$screens/emulator.log" >&2
  exit 1
}
echo "The emulator runs"
adb shell settings put global window_animation_scale 0
adb install "$apk"

# Waits for a text on the screen, whatever draws it.
sees() {
  local name="$1" text="$2"
  for _ in $(seq 40); do
    if adb shell uiautomator dump /sdcard/screen.xml > /dev/null 2>&1 &&
      adb exec-out cat /sdcard/screen.xml > "$screens/$name.xml" &&
      grep -qi "$text" "$screens/$name.xml"; then
      adb exec-out screencap -p > "$screens/$name.png"
      echo "$name: found \"$text\""
      return
    fi
    sleep 3
  done
  adb exec-out screencap -p > "$screens/$name-failed.png"
  adb logcat -d > "$screens/$name-failed.log"
  echo "$name: \"$text\" did not appear. The screen says:" >&2
  grep -oE '(text|content-desc)="[^"]+"' "$screens/$name.xml" | head -40 >&2 || true
  exit 1
}
# The header must not lie under the clock, nor the menu under the bar at the bottom.
inside_the_bars() {
  local size top bottom first last
  size=$(adb shell wm size | grep -oE '[0-9]+x[0-9]+' | tail -1)
  adb shell dumpsys window | grep -oE 'type=(statusBars|navigationBars)[^}]*frame=\[[^ ]*\]' |
    sort -u > "$screens/bars.txt" || true
  top=$(grep -m1 statusBars "$screens/bars.txt" | sed -E 's/.*,([0-9]+)\]$/\1/')
  bottom=$(grep -m1 navigationBars "$screens/bars.txt" | sed -E 's/.*frame=\[[0-9]+,([0-9]+)\].*/\1/')
  adb shell uiautomator dump /sdcard/screen.xml > /dev/null
  adb exec-out cat /sdcard/screen.xml | tr '>' '\n' | grep 'clickable="true"' |
    sed -nE 's/.*bounds="\[[0-9]+,([0-9]+)\]\[[0-9]+,([0-9]+)\]".*/\1 \2/p' |
    awk '$2 > $1' > "$screens/buttons.txt"
  first=$(sort -n "$screens/buttons.txt" | head -1 | cut -d' ' -f1)
  last=$(sort -k2 -n "$screens/buttons.txt" | tail -1 | cut -d' ' -f2)
  echo "screen $size, bars end at $top and start at $bottom, buttons from $first to $last"
  # The page counts in units of 2.625 pixels here, so an edge may be off by one unit.
  if [ "$first" -lt $((top - 3)) ] || [ "$last" -gt $((bottom + 3)) ]; then
    echo "Something to tap lies under the bars of the system" >&2
    exit 1
  fi
}
open_link() {
  adb shell am start -W -a android.intent.action.VIEW -d "$1" -p "$app"
}

adb shell am start -W -n "$app/.MainActivity"
# Texts that only the one page has, here and in the titles below.
sees home 'What you can'
inside_the_bars
open_link https://www.backpackerportal.com/questions
sees link-while-running 'Questions and answers | Backpacker'
# The app does not close on the way back.
adb shell input keyevent BACK
sees back 'What you can'

adb shell am force-stop "$app"
open_link https://www.backpackerportal.com/rides
sees link-that-starts-it 'Shared rides | Backpacker'

adb shell cmd uimode night yes
adb shell am force-stop "$app"
adb shell am start -W -n "$app/.MainActivity"
sees home-dark 'What you can'

if adb logcat -d | grep -E "FATAL EXCEPTION|Refused to (load|connect|execute)"; then
  echo "The app crashed or its rules for content refused something" >&2
  exit 1
fi
