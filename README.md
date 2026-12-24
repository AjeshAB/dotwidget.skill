# DotWidget skills

Skills that teach an AI chat or agent to work with DotWidget.

## dotwidget-widget-creator

Creates, changes and fixes DotWidget home-screen widgets: one DotSpec JavaScript file per widget,
checked with the same runtime the app uses before it is handed over.

- Skill: [dotwidget-widget-creator/SKILL.md](dotwidget-widget-creator/SKILL.md)
- Report and test results: [SKILL_REPORT.md](SKILL_REPORT.md)
- Tests: `bash tests/run-tests.sh` (needs Node.js 18 or later)

### Install

Copy the `dotwidget-widget-creator` folder into your skills folder (for Claude Code,
`~/.claude/skills/` or a project's `.claude/skills/`), or zip the folder and upload it as a skill.

### Check a widget by hand

```bash
node dotwidget-widget-creator/scripts/validate.mjs my-widget.js --size medium --print
```

The bundled DotSpec runtime in `dotwidget-widget-creator/scripts/vendor/dotspec` is Apache 2.0,
Copyright 2026 Ajesh AB, from https://github.com/AjeshAB/dotspec.
