#!/bin/sh
# Start the page that receives problem reports as Cloudflare would, on this
# computer and with an empty database, and send it one report.
set -eu
cd "$(dirname -- "$0")/.."

at=http://127.0.0.1:8799
kept=$(mktemp -d)
wrangler=node_modules/.bin/wrangler
"$wrangler" d1 execute flinttrade-reports --local --persist-to "$kept" \
	--config reports/wrangler.jsonc --file reports/schema.sql >/dev/null
"$wrangler" dev --config reports/wrangler.jsonc --persist-to "$kept" --port 8799 >"$kept/log" 2>&1 &
started=$!
trap 'kill "$started" 2>/dev/null || true; rm -rf "$kept"' EXIT
for _ in $(seq 60); do curl -so /dev/null "$at/" && break; sleep 1; done

expect() {
	got=$(curl -s -o /dev/null -w '%{http_code}' "$@") || got=none
	if [ "$got" != "$want" ]; then
		cat "$kept/log"
		echo "expected $want, got $got: $*" >&2
		exit 1
	fi
}
report='FlintTrade report: 0000-1111-2222-3333
Version: 0.1.0
System: linux, x86_64
What: a problem
'
want=201 expect --data-binary "$report" "$at/"
want=200 expect --data-binary "$report" "$at/"
want=400 expect --data-binary "something else" "$at/"
want=405 expect "$at/"
echo "The page takes a report, keeps it once and refuses anything else."
