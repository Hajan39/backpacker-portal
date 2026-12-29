#!/usr/bin/env bash
# Starts the app on a simulator of an iPhone and takes pictures, also of a link.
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
xcrun simctl boot "$phone"
xcrun simctl bootstatus "$phone" -b
xcrun simctl install "$phone" "$app"

# What the app writes to its console, with the errors of the page.
xcrun simctl launch --console-pty --terminate-running-process "$phone" "$id" \
  > "$screens/console.log" 2>&1 &

for _ in $(seq 60); do
  grep -q 'WebView loaded' "$screens/console.log" && break
  sleep 2
done
grep -q 'WebView loaded' "$screens/console.log"
sleep 15
xcrun simctl io "$phone" screenshot "$screens/home.png"
xcrun simctl ui "$phone" appearance dark
sleep 3
xcrun simctl io "$phone" screenshot "$screens/home-dark.png"

if grep -E 'Refused to (load|connect|execute)|UNIMPLEMENTED|Fatal error' "$screens/console.log"; then
  echo "The app reported an error" >&2
  exit 1
fi
kill -0 "$(xcrun simctl spawn "$phone" launchctl list | awk "/$id/ { print \$1 }")"
