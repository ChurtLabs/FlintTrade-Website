#!/bin/sh
# Put a shallow checkout of FlintTrade in .flinttrade/. The docs are read there.
#
# FLINTTRADE_REF picks a branch, a tag or a full commit SHA; the default is main.
# A symbolic link is left alone: `ln -s ../FlintTrade .flinttrade` builds the
# site from your own checkout.
set -eu
cd "$(dirname -- "$0")/.."
ref=${FLINTTRADE_REF:-main}

if [ -L .flinttrade ]; then
	echo "[fetch-flinttrade] .flinttrade is a symbolic link; using it as it is."
	exit 0
fi

rm -rf .flinttrade
git init -q .flinttrade
git -C .flinttrade fetch -q --depth 1 --no-tags https://github.com/churtlabs/FlintTrade.git "$ref"
git -C .flinttrade -c advice.detachedHead=false checkout -q --detach FETCH_HEAD
echo "[fetch-flinttrade] $ref is $(git -C .flinttrade rev-parse HEAD)"
