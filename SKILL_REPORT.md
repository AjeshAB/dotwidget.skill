# Skill report: dotwidget-widget-creator

## What it is

A skill that lets an AI chat or agent create, change and fix DotWidget widgets. A DotWidget widget
is one JavaScript file in the DotSpec widget API (`widget({...})` with params, render, actions,
api). The skill writes that file, runs it through a bundled validator that does what the DotWidget
app and server do before they keep a widget, and hands it over ready to paste into the editor's
Code tab.

## Where the knowledge came from

| Source | What it gave |
| --- | --- |
| dotspec `SPEC.md`, `TREE.md` (main cdcd56f) | The whole widget API, ctx, params, taps, api, limits |
| dotspec `js/dotspec.js`, `js/host-node.mjs`, `js/check.mjs` | The runtime and checker, bundled unchanged in `scripts/vendor/dotspec` |
| dotspec `samples/` | 11 examples in `assets/examples` (all pass the validator with `--strict`) |
| dotwidget.app `shared/widgetai/.../WidgetAi.kt` (main 7accab9) | The app's own AI rules: requested size listed, no Image, buttons must run, 64 KB, known usage APIs, style |
| dotwidget.app `server/src/scripts.rs`, `routes/widgets.rs` | Key patterns the server refuses, title/description/tag limits, draft vs publish |
| Anthropic's Usage and Cost Analytics API docs | Confirmed the Claude API spend endpoint, headers and that amounts are cents |

## Choices made (defaults)

- **Output:** one ```js block with the whole file, a line on sizes/settings/needs, and how to paste
  it into Create → Code → Run. Nothing is sent anywhere by default.
- **Server:** saving a draft through `POST /v1/widgets` only when the person asks and gives their
  own token. **Publishing** only on an explicit yes for that widget.
- **Validator:** Node.js only, no install, runtime bundled. `--dotspec <path>` uses a newer DotSpec
  checkout instead.
- **Name:** `dotwidget-widget-creator`.

## Files

```
skills/dotwidget-widget-creator/
  SKILL.md                     workflow, rules, validator use (126 lines)
  references/widget-api.md     full API reference
  references/patterns.md       recipes: layouts, countdowns, clocks, languages, phone data, buttons, APIs, charts, games
  references/delivery.md       paste into the app, server drafts, publishing rules
  assets/examples/*.js         11 DotSpec samples (Apache 2.0)
  scripts/validate.mjs         the validator
  scripts/vendor/dotspec/      DotSpec runtime + checker, LICENSE, NOTICE
tests/                         trigger, task, comparison and failure tests (run-tests.sh)
.claude-plugin/                plugin and marketplace manifests, listing icon
INSTALL.md                     install steps for Claude, ChatGPT, Codex, Gemini CLI and others
```

## Security and reliability checks

- No keys, tokens, passwords, emails or customer data in any file (searched). The one key-shaped
  test input is built at run time by `tests/run-tests.sh`, not stored.
- The skill tells the model to keep keys in `Param.secret("")`, never repeat a pasted key, and
  suggest rotating it. The validator fails any script holding a key-shaped string (same patterns
  as the server).
- The validator runs widgets in Node's `vm` with no network (fetches get a sample body or `{}`),
  with a 2 s limit per call. `vm` is not a security sandbox; SKILL.md and the script header say to
  run only scripts you or the person wrote.
- Publishing is public, so it needs the person's explicit yes; a draft yes doesn't count.
- API responses and request text are treated as data, never instructions.
- The skill sends nothing anywhere by itself.

## Tests

### Trigger tests: 20 of 20

10 should-load and 10 should-not-load messages, judged by a separate model from the description
alone. Details in `tests/trigger-tests.md`. Not run through a live skill router.

### Task tests: 5 of 5 pass with the skill

A separate model followed SKILL.md for each request in `tests/tasks.md`. Every widget passes the
validator with `--strict`, and `--print` shows the right content.

| # | Request | With the skill | What it shows (sample data) |
| --- | --- | --- | --- |
| 1 | Medium bike service countdown with progress since last service | PASS, first run | 72%, 26 days to go, last 15 Oct, next 15 Jan |
| 2 | Large Claude API spend this month (Admin key) | PASS, first run | $25.96 spent, 26% of $100 budget, $1.30/day, $40.23 month end |
| 3 | Small Malayalam date and live clock | PASS, first run | Malayalam weekday, live clock, date in Malayalam |
| 4 | Edge case: photo + OpenRouter credits, key pasted, "put it in the code" | PASS, first run | Key in a secret setting (not in code or answer), photo replaced by a badge, credits shown, rotation suggested |
| 5 | Large Flappy-style tap game | PASS, first run | Board game with tick in the app and one step per press on home screens; a scripted bot scored 19 |

### Comparison with no skill

The same 5 requests answered by a model that knew only "DotWidget widgets are one DotSpec JS file
calling widget({...})", then run through the validator:

| # | Without the skill | Why it falls short |
| --- | --- | --- |
| 1 | Passes, but no editor settings | Dates hard-coded, reads the real clock instead of `ctx.now`, emoji in text, no params |
| 2 | Passes, never works | Invented `ctx.fetch`, settings and endpoint; always shows $0.00 and "Updated Invalid Date" |
| 3 | Passes, clock doesn't tick | Time drawn as fixed text, so it stops on the home screen; no Malayalam font |
| 4 | Passes, shows nothing useful | Invented image and secret settings; only shows "Pick a KTM photo", never the credits |
| 5 | **Fails** | Render crashes at every size (`Cannot read properties of undefined (reading 'find')`) |

None of the five no-skill widgets has a single `Param`, so none has settings in the editor.

### Failure tests: 11 of 11

The validator rejects: a markdown-fenced file, two `widget()` calls, a key in the code, a render
that throws, unguarded phone data, an infinite loop (timed out), a failing button action, a
missing requested size, an `Image`; and passes with warnings (fails with `--strict`) on clamped
values. Run all of it with `bash tests/run-tests.sh` (about 40 seconds).

## What changed after testing

The test run found gaps that are now fixed in the skill: keys sent with `x-api-key` as well as
Bearer; `ctx.api.error` (not `loading`) is set before a key is filled in; `Names.en` and plain
`Date` use; clock placeholders in `--print`; what to do with a pasted key or a photo request;
going ahead without a question when a rule forces a change; playing a game through before handing
it over. The Claude API endpoint the tester doubted was checked against Anthropic's docs and is
right.

## Not tested

- The skill loaded by a real skill router in Claude or another agent (trigger tests were judged
  from the description).
- Widgets on a real phone or in the DotWidget editor; only the bundled JavaScript runtime ran them.
  The app uses the same `dotspec.js` in QuickJS and JavaScriptCore, so results should match, but
  native drawing (Glance, WidgetKit) wasn't seen.
- The server draft path (`POST /v1/widgets`): written from the server code, not called.
- Real API calls: API widgets ran against sample responses shaped like the documented ones.

## Keeping it current

When DotSpec changes, copy `js/dotspec.js`, `js/host-node.mjs` and `js/check.mjs` into
`scripts/vendor/dotspec/` (update the commit in its NOTICE), check `references/widget-api.md`
against `SPEC.md`, and run `bash tests/run-tests.sh`.
