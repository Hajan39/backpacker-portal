#!/usr/bin/env bash
# Signs the app the workflow has built and uploads it to TestFlight for internal
# testers, with a key of App Store Connect. The build cannot be sent to outside
# testers or to the store.
# Signing starts only here, with a certificate Apple keeps. Signing earlier would
# make a new development certificate on every run, and their number is limited.
set -euo pipefail

key="$RUNNER_TEMP/AuthKey.p8"
trap 'rm -f "$key"' EXIT
(umask 077 && printf '%s' "$APPSTORE_PRIVATE_KEY" > "$key")

access=(
  -allowProvisioningUpdates
  -authenticationKeyPath "$key"
  -authenticationKeyID "$APPSTORE_KEY_ID"
  -authenticationKeyIssuerID "$APPSTORE_ISSUER_ID"
)

cat > "$RUNNER_TEMP/export.plist" <<PLIST
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>method</key><string>app-store-connect</string>
  <key>destination</key><string>upload</string>
  <key>testFlightInternalTestingOnly</key><true/>
  <key>signingStyle</key><string>automatic</string>
  <key>teamID</key><string>${APPLE_TEAM_ID}</string>
</dict>
</plist>
PLIST

xcodebuild -exportArchive -archivePath "$RUNNER_TEMP/App.xcarchive" \
  -exportOptionsPlist "$RUNNER_TEMP/export.plist" \
  -exportPath "$RUNNER_TEMP/export" "${access[@]}"
