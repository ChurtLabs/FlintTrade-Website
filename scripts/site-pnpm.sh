#!/bin/sh
# Run the pnpm release a project pins, rather than whichever one is installed.
#
# Usage: site-pnpm.sh [--project DIR] <pnpm arguments>
#
# Without --project, pnpm runs in the site root against the site's own pin. With
# --project, it runs in DIR against DIR's pin; site-install.sh uses that for
# the FlintTrade checkout, whose pin is FlintTrade's to choose.
#
# pnpm will not fetch its own pin: pnpm-workspace.yaml sets `pmOnFail: error`
# deliberately, so another release refuses to run instead of resolving a
# lockfile it was never written for.
#
# `npx --package` installs the requested spec and puts *its* bin directory first
# on PATH, so the pinned pnpm shadows any other. The pin keeps a single home in
# package.json; nothing here writes the version down a second time.
#
# The `+sha512...` suffix has to be stripped, because `pnpm@<version>+sha512...`
# is not a published registry version and npx cannot resolve it. That does mean
# this lane is version-exact but no longer integrity-pinned: Corepack was the only
# thing that ever verified that digest, and this repository is deliberately
# Corepack-free. npm's own registry integrity still applies.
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
