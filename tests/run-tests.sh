#!/usr/bin/env bash
# Runs the skill's validator over the bundled examples, the widgets made with the skill, and the
# failure cases (which must fail). Needs Node.js 18+. Exit 1 if anything is not as expected.
set -u
here="$(cd "$(dirname "$0")" && pwd)"
skill="$here/../skills/dotwidget-widget-creator"
v="$skill/scripts/validate.mjs"
bad=0
pass() { if node "$v" "$@" >/dev/null 2>&1; then echo "ok    $1"; else echo "WRONG $1 (expected PASS)"; node "$v" "$@"; bad=1; fi; }
fail() { if node "$v" "$@" >/dev/null 2>&1; then echo "WRONG $1 (expected FAIL)"; bad=1; else echo "ok    $1 fails as it should"; fi; }

echo "Examples"
for f in "$skill"/assets/examples/*.js; do pass "$f" --strict; done

echo "Widgets made with the skill"
w="$here/with-skill"
pass "$w/1.js" --size medium --strict
pass "$w/2.js" --size large --strict --params '{"apiKey":"test"}' --api-response "$w/2.sample.json"
pass "$w/3.js" --size small --strict
pass "$w/4.js" --size medium --strict --params '{"apiKey":"test"}' --api-response "$w/4.sample.json"
pass "$w/5.js" --size large --strict

echo "Failure cases"
f="$here/failure"
tmp="$(mktemp -d)"
# Built here so no key-shaped string is stored in the repo.
printf 'widget({ name: "K", api: { url: "https://openrouter.ai/api/v1/key", headers: { Authorization: "Bearer sk-or-v1-%s" } }, render(ctx) { return Text("k"); } });\n' "$(printf '0123456789abcdef%.0s' 1 2)" > "$tmp/key.js"
fail "$tmp/key.js"
for c in fenced two-calls throws no-guard loop bad-action; do fail "$f/$c.js"; done
fail "$f/wrong-size.js" --size medium
fail "$f/image.js" --size medium
pass "$f/warn.js"
fail "$f/warn.js" --strict
rm -rf "$tmp"
exit $bad
