#!/bin/sh
# Fetch FlintTrade into .flinttrade/ and install the site's own dependencies.
# CI runs this too.
set -eu
here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)
sh "$here/fetch-flinttrade.sh"
exec sh "$here/site-pnpm.sh" install --frozen-lockfile --reporter=append-only
