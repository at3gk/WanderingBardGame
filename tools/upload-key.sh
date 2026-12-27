#!/bin/sh
# Makes the key that signs store uploads. The human runs this once, on their own
# computer: docs/store/release.md. It needs only openssl (on every Mac and Linux;
# on Windows it comes with Git Bash).
#
#     BARD_KEY_PASSWORD='something long' sh tools/upload-key.sh upload.p12
#
# Then upload.p12.txt is what goes into the GitHub secret. Keep both files out
# of the repository and somewhere safe. android.yml runs this with a password it
# throws away, so the steps after it are tried on every build.
set -eu
out=${1:?where to put the key, for example upload.p12}
: "${BARD_KEY_PASSWORD:?set BARD_KEY_PASSWORD first}"
export BARD_KEY_PASSWORD
[ ! -e "$out" ] || { echo "$out is already there; not replacing a key" >&2; exit 1; }
umask 077
work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
openssl req -x509 -newkey rsa:4096 -sha256 -days 10000 -subj "/CN=Wandering Bard" \
  -passout env:BARD_KEY_PASSWORD -keyout "$work/key.pem" -out "$work/cert.pem" 2> /dev/null
openssl pkcs12 -export -name upload -inkey "$work/key.pem" -in "$work/cert.pem" \
  -passin env:BARD_KEY_PASSWORD -passout env:BARD_KEY_PASSWORD -out "$out"
openssl base64 -A -in "$out" -out "$out.txt"
echo "Made $out, and $out.txt to paste into GitHub."
