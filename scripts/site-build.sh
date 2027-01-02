#!/bin/sh
# Build the site into out/. CI runs this too.
set -eu
exec sh "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/site-pnpm.sh" run build
