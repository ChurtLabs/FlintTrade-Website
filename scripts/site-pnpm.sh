#!/bin/sh
# Run the pnpm release that package.json pins (packageManager), whichever one is
# installed. pnpm itself refuses to run under another version (pmOnFail).
set -eu
cd "$(dirname -- "$0")/.."
# npx cannot resolve the `+sha512…` suffix, so it is cut off.
pin=$(node -p "require('./package.json').packageManager.split('+')[0]")
exec npx --yes --package "$pin" -- pnpm "$@"
