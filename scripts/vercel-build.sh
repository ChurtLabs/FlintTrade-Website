#!/bin/sh
# Vercel's buildCommand for the site. CI runs it too.
#
# `pnpm run` trips the same strict-version gate as `pnpm install`, so this has to
# go through the pinned pnpm too — fixing only the install command moves the
# failure one step later rather than removing it.
set -eu

# Through `sh`, not executed directly — these scripts are tracked without the
# exec bit, matching the rest of the repository's shell scripts.
exec sh "$(CDPATH= cd -- "$(dirname -- "$0")" && pwd)/vercel-pnpm.sh" run build
