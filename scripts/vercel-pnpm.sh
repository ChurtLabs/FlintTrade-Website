#!/bin/sh
# Run the pnpm release a project pins, rather than the one Vercel's image ships.
#
# Usage: vercel-pnpm.sh [--project DIR] <pnpm arguments>
#
# Without --project, pnpm runs in the site root against the site's own pin. With
# --project, it runs in DIR against DIR's pin; vercel-install.sh uses that for
# the FlintTrade checkout, whose pin is FlintTrade's to choose.
#
# Vercel's build image carries its own pnpm and does not honour the
# package.json `packageManager` pin, because Corepack is not enabled there. pnpm
# will not fetch its own pin either: pnpm-workspace.yaml sets `pmOnFail: error`
# deliberately, which turns the resulting mismatch into a hard error. The image's
# pnpm therefore refuses to run at all — which is the correct outcome, since the
# alternative is a lockfile resolved by a version it was never written for.
#
# `npx --package` installs the requested spec and puts *its* bin directory first
# on PATH, so the pinned pnpm shadows the image's. The pin keeps a single home in
# package.json; nothing here writes the version down a second time.
#
# The `+sha512...` suffix has to be stripped, because `pnpm@<version>+sha512...`
# is not a published registry version and npx cannot resolve it. That does mean
# this lane is version-exact but no longer integrity-pinned: Corepack was the only
# thing that ever verified that digest, and this repository is deliberately
# Corepack-free. npm's own registry integrity still applies.
#
# This lives in a script rather than inline in vercel.json because Vercel caps
# buildCommand and installCommand at 256 characters, and the derivation does not
# fit.
set -eu

project=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
if [ "${1:-}" = "--project" ]; then
	project=$(CDPATH= cd -- "$2" && pwd)
	shift 2
fi

cd "$project"

# A relative require from inside the project, rather than an absolute path
# interpolated into the JS string, which would break on any path node cannot
# resolve verbatim, or one carrying a quote or a backslash.
pin=$(node -p "const v=(require('./package.json').packageManager||'').split('+')[0];if(!v.startsWith('pnpm@'))throw new Error('package.json must pin pnpm in its packageManager field');v")

exec npx --yes --package "$pin" -- pnpm "$@"
