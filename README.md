# DotWidget skills

Skills that teach an AI assistant to work with DotWidget, an app for making and sharing
home-screen widgets.

## dotwidget-widget-creator

Creates, changes and fixes DotWidget home-screen widgets. Every DotWidget widget is one DotSpec
JavaScript file; the skill writes it, checks it with the same DotSpec runtime the app uses (every
size, light and dark, every button, game ticks), and hands it over ready to paste into the
DotWidget editor's Code tab. API keys always go in a widget setting, never in the code.

### Install

In Claude Code:

```
/plugin install dotwidget --marketplace AjeshAB/dotwidget.skill
```

In the Claude apps (claude.ai, desktop): **Plugins > Add > Add marketplace**, then enter
`AjeshAB/dotwidget.skill` and add **DotWidget**.

For ChatGPT, Codex, Gemini CLI, Cursor and other assistants, see [INSTALL.md](INSTALL.md).

### What's here

- [skills/dotwidget-widget-creator/SKILL.md](skills/dotwidget-widget-creator/SKILL.md): the skill
- [INSTALL.md](INSTALL.md): install steps for each assistant, and how to list it in Anthropic's
  plugin directory
- [SKILL_REPORT.md](SKILL_REPORT.md): how the skill was built and tested
- `.claude-plugin/`: the plugin and marketplace manifests
- `tests/`: run `bash tests/run-tests.sh` (needs Node.js 18 or later)

### What it runs and sends

The skill sends nothing anywhere. Its checker, `scripts/validate.mjs`, runs a widget locally in
Node.js with no network access. It saves a widget to a DotWidget account only when you ask and
give your own access token, and publishes only on your yes.

### Check a widget by hand

```bash
node skills/dotwidget-widget-creator/scripts/validate.mjs my-widget.js --size medium --print
```

### License

Apache License 2.0 ([LICENSE](LICENSE)). The bundled DotSpec runtime in
`skills/dotwidget-widget-creator/scripts/vendor/dotspec` is Apache 2.0, Copyright 2026 Ajesh AB,
from https://github.com/AjeshAB/dotspec.
