#!/bin/sh
# Builds the archive an App Store upload is made from, unsigned, and looks inside
# it. Needs a Mac, and `npm run build:app` and `npx cap sync ios` before it.
#
#     sh tools/ios-archive.sh build-number out.xcarchive
#
# ios.yml runs this on every pull request; ios-release.yml signs and sends what it makes.
# Unsigned on purpose: signing here would ask Apple for a development profile, which it
# refuses to an account with no phone registered. The export signs for the shop.
set -eu
number=${1:?the build number}
out=${2:?where to put it, for example bard.xcarchive}
xcodebuild archive -project ios/App/App.xcodeproj -scheme App -destination 'generic/platform=iOS' \
  -archivePath "$out" CODE_SIGNING_ALLOWED=NO CURRENT_PROJECT_VERSION="$number" -quiet

app="$out/Products/Applications/App.app"
fail() { echo "The archive is wrong: $1" >&2; exit 1; }
says() { /usr/libexec/PlistBuddy -c "Print :$2" "$1/Info.plist"; }
[ "$(says "$app" CFBundleIdentifier)" = io.github.at3gk.wanderingbard ] || fail "app id"
[ "$(says "$app" CFBundleVersion)" = "$number" ] || fail "build number"
[ "$(says "$app" DTPlatformVersion | cut -d. -f1)" -ge 26 ] || fail "Apple takes nothing built for less than iOS 26"
# Without this entry Xcode files it as something that can't be exported as an app.
[ "$(says "$out" ApplicationProperties:ApplicationPath)" = Applications/App.app ] || fail "not an app"
[ "$(lipo -archs "$app/App")" = arm64 ] || fail "processor"
[ -f "$app/public/index.html" ] || fail "no game inside"
[ -f "$app/Assets.car" ] || fail "no icon"
[ -d "$out/dSYMs/App.app.dSYM" ] || fail "no crash symbols"
[ ! -d "$app/PlugIns" ] || fail "the test came along"
# The door the tests use (BardViewController.swift) must not be in a shop's app.
if grep -rq BARD_PROBE "$app"; then fail "the test's way in is still there"; fi
echo "Version $(says "$app" CFBundleShortVersionString), build $number, iOS SDK $(says "$app" DTPlatformVersion), $(du -sh "$app" | cut -f1 | tr -d ' ')"
