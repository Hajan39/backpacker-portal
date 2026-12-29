#!/usr/bin/env bash
# Starts the app on a simulator of an iPhone and reads what is on the screen.
# Without a backend: the build has a made-up address of one.
#
#   start-ios.sh App.app folder-for-screens
set -euo pipefail

app="$1"
screens="$2"
id=com.backpackerportal.app
mkdir -p "$screens"

phone="$(xcrun simctl list devices available --json |
  node -e '
    const { devices } = JSON.parse(require("node:fs").readFileSync(0, "utf8"));
    const phones = Object.values(devices).flat().filter((d) => d.name.startsWith("iPhone"));
    console.log((phones.find((d) => d.name.includes("Pro Max")) ?? phones[0]).udid);
  ')"
echo "$(date +%T) starting the simulator"
xcrun simctl boot "$phone"
xcrun simctl bootstatus "$phone" -b
echo "$(date +%T) installing"
xcrun simctl install "$phone" "$app"

# What the app writes to its console, with the errors of the page.
log="$PWD/$screens/console.log"
SIMCTL_CHILD_NSUnbufferedIO=YES xcrun simctl launch --terminate-running-process \
  --stdout="$log" --stderr="$log" "$phone" "$id"

for _ in $(seq 60); do
  grep -q 'WebView loaded' "$screens/console.log" && break
  sleep 2
done
grep -q 'WebView loaded' "$screens/console.log" || {
  cat "$screens/console.log" >&2
  exit 1
}

# Waits for a text on the screen. Every line that is printed starts with how far
# from the top the text is: the header has to be under the clock.
reader="${RUNNER_TEMP:-/tmp}/read-screen"
swiftc -o "$reader" "$(dirname "$0")/read-screen.swift"
sees() {
  local name="$1" text="$2"
  for _ in $(seq 20); do
    xcrun simctl io "$phone" screenshot "$screens/$name.png" 2> /dev/null
    "$reader" "$screens/$name.png" > "$screens/$name.txt"
    if grep -qi "$text" "$screens/$name.txt"; then
      echo "$name: found \"$text\""
      cat "$screens/$name.txt"
      return
    fi
    sleep 3
  done
  echo "$name: \"$text\" did not appear" >&2
  cat "$screens/$name.txt" "$screens/console.log" >&2
  exit 1
}
sees home 'What you can'
xcrun simctl ui "$phone" appearance dark
sees home-dark 'What you can'

if grep -E 'Refused to (load|connect|execute)|UNIMPLEMENTED|Fatal error' "$screens/console.log"; then
  echo "The app reported an error" >&2
  exit 1
fi
kill -0 "$(xcrun simctl spawn "$phone" launchctl list | awk "/$id/ { print \$1 }")"
