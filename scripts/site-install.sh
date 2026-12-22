#!/bin/sh
# Install everything the site is built from. CI runs this too.
#
# 1. Fetch FlintTrade at FLINTTRADE_REF (default main) into .flinttrade/.
# 2. Install the site's own dependencies from its frozen lockfile. The
#    design-system package links to the checkout from step 1.
# 3. Install the terminal and the design-system workspace package (the
#    terminal's Vite build compiles design-system source in place) inside the
#    checkout, from FlintTrade's own frozen lockfile, settings, pnpmfile and
#    pnpm pin, so the build can produce the /demo-app terminal demo. Skipped
#    when FLINTTRADE_SKIP_DEMO=1, which also skips the demo build.
set -eu

here=$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)

# Invoked through `sh` rather than executed directly: the shell scripts are
# tracked without the exec bit, so exec'ing one straight fails with
# "Permission denied".
sh "$here/fetch-flinttrade.sh"

sh "$here/site-pnpm.sh" install --frozen-lockfile --reporter=append-only

if [ "${FLINTTRADE_SKIP_DEMO:-}" = 1 ]; then
	echo "[site-install] FLINTTRADE_SKIP_DEMO=1; not installing the terminal demo."
	exit 0
fi

exec sh "$here/site-pnpm.sh" --project "$here/../.flinttrade" \
	install --frozen-lockfile --filter @flinttrade/terminal --filter @flinttrade/design-system \
	--reporter=append-only
