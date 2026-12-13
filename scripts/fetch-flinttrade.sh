#!/bin/sh
# Fetch the FlintTrade source the site is built from into .flinttrade/.
#
# The site lives in its own repository, but its docs, brand copy, repository
# identity and the terminal demo all come from ChurtLabs/FlintTrade. This script
# puts one shallow checkout of that public repository at a single ref next to
# the site, and everything else reads from there.
#
# FLINTTRADE_REF picks the ref: a branch, a tag or a full commit SHA. It
# defaults to main. Set it in the Vercel project (or the shell) to build against
# a pinned commit instead.
#
# If .flinttrade is a symbolic link, it is left alone. That is the way to work
# against a local FlintTrade checkout: `ln -s ../FlintTrade .flinttrade`.
set -eu

site_root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
dest="$site_root/.flinttrade"
ref=${FLINTTRADE_REF:-main}
url=https://github.com/ChurtLabs/FlintTrade.git

if [ -L "$dest" ]; then
	echo "[fetch-flinttrade] .flinttrade is a symbolic link; using it as is."
	exit 0
fi

rm -rf "$dest"
git init -q "$dest"
git -C "$dest" remote add origin "$url"
# One commit, no tags: the site needs the tree at this ref and its commit date,
# not the history.
git -C "$dest" -c protocol.version=2 fetch -q --depth 1 --no-tags origin "$ref"
git -C "$dest" -c advice.detachedHead=false checkout -q --detach FETCH_HEAD

echo "[fetch-flinttrade] $ref -> $(git -C "$dest" rev-parse HEAD)"
