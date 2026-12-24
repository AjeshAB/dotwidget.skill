#!/usr/bin/env bash
# Builds the two zip files the install guide uses, in dist/ (not committed):
#   dist/dotwidget-widget-creator.zip  one skill folder, for "Upload a skill" in Claude and ChatGPT
#   dist/dotwidget-plugin.zip          the whole plugin, for "Upload plugin" in Claude
# Needs zip. Run from anywhere: bash tools/make-zips.sh
set -euo pipefail
root="$(cd "$(dirname "$0")/.." && pwd)"
out="$root/dist"
rm -rf "$out" && mkdir -p "$out"
cd "$root/skills"
zip -qr "$out/dotwidget-widget-creator.zip" dotwidget-widget-creator -x '*.DS_Store'
cd "$root"
zip -qr "$out/dotwidget-plugin.zip" .claude-plugin skills README.md LICENSE -x '*.DS_Store' -x '.claude-plugin/marketplace.json'
ls -l "$out"
