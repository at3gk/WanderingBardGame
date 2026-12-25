#!/bin/sh
# Signs an archive from ios-archive.sh for the App Store and uploads it to App Store
# Connect. Only ios-release.yml runs this, and only the human starts that.
#
#     TEAM=... KEY_ID=... ISSUER=... KEY="$(cat AuthKey_....p8)" sh tools/ios-send.sh bard.xcarchive
#
# Apple makes and keeps the certificate (cloud signing), so there is none to look after.
set -eu
archive=${1:?the archive}
: "${TEAM:?}" "${KEY_ID:?}" "${ISSUER:?}" "${KEY:?}"
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
mkdir "$work/keys"
key="$work/keys/AuthKey_$KEY_ID.p8"
printf '%s\n' "$KEY" > "$key"
plutil -create xml1 "$work/options.plist"
plutil -insert method -string app-store-connect "$work/options.plist"
plutil -insert destination -string export "$work/options.plist"
plutil -insert signingStyle -string automatic "$work/options.plist"
plutil -insert teamID -string "$TEAM" "$work/options.plist"
plutil -insert manageAppVersionAndBuildNumber -bool false "$work/options.plist"
xcodebuild -exportArchive -archivePath "$archive" -exportPath "$work/out" \
  -exportOptionsPlist "$work/options.plist" -allowProvisioningUpdates \
  -authenticationKeyPath "$key" -authenticationKeyID "$KEY_ID" -authenticationKeyIssuerID "$ISSUER"
API_PRIVATE_KEYS_DIR="$work/keys" xcrun altool --upload-app --type ios --file "$work/out/App.ipa" \
  --apiKey "$KEY_ID" --apiIssuer "$ISSUER"
echo "Sent. App Store Connect shows it under TestFlight in about 15 minutes."
