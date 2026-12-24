# Install the DotWidget skill

The skill teaches an AI assistant to write DotWidget home-screen widgets (one DotSpec JavaScript
file each) and to check them with the DotSpec runtime before handing them over. It lives in
[`skills/dotwidget-widget-creator`](skills/dotwidget-widget-creator), and the repository is also a
Claude plugin marketplace.

| Where | How | Can it run the widget checker? |
| --- | --- | --- |
| [Claude Code](#claude-code) | Plugin marketplace, one command | Yes (needs Node.js 18+) |
| [Claude apps](#claude-apps-web-desktop-mobile) (claude.ai, desktop, mobile) | Add the marketplace, or upload a zip | Yes, with code execution on |
| [Anthropic's plugin directory](#publish-to-anthropics-plugin-directory) | Submitted by the owner, then one click for users | As in the Claude apps |
| [ChatGPT](#chatgpt) | Skills (Business, Enterprise, Edu), or a custom GPT | Not documented; treat widgets as unchecked |
| [Codex](#codex) | Copy the folder into a skills folder | Yes (needs Node.js 18+) |
| [Gemini CLI](#gemini-cli) | Copy the folder into a skills folder | Yes (needs Node.js 18+) |
| [Cursor and other Agent Skills tools](#cursor-and-other-agent-skills-tools) | Copy the folder into the tool's skills folder | Yes, where the tool runs commands |
| [Any other chat](#any-other-ai-chat-gemini-app-copilot-and-others) (Gemini app, Copilot...) | Paste the instructions, attach the references | No |

Wherever the checker can't run, the skill tells the AI to say so. The DotWidget app checks
every widget again when you tap **Run** in the editor's **Code** tab, so a broken widget never
reaches a home screen.

The zip files mentioned below come from `bash tools/make-zips.sh` (needs `zip`), which writes
them to `dist/`:

- `dist/dotwidget-widget-creator.zip`: the skill folder alone
- `dist/dotwidget-plugin.zip`: the whole plugin

## Claude Code

Inside a Claude Code session (version 2.1.275 or later):

```
/plugin install dotwidget --marketplace AjeshAB/dotwidget.skill
```

Or from your shell, in two steps:

```bash
claude plugin marketplace add AjeshAB/dotwidget.skill
claude plugin install dotwidget@dotwidget-skills
```

Run `/reload-plugins` or start a new session. Then ask for a widget ("make a medium DotWidget
countdown to Onam"), or run the skill yourself with `/dotwidget:dotwidget-widget-creator`.

- **Update:** `claude plugin update dotwidget@dotwidget-skills`
- **Remove:** `claude plugin uninstall dotwidget@dotwidget-skills`
- **Without the marketplace:** copy `skills/dotwidget-widget-creator` into `~/.claude/skills/`
  (every project) or a project's `.claude/skills/` (that project only).

## Claude apps (web, desktop, mobile)

Skills need code execution: turn it on in **Settings > Capabilities**. Custom skills work on
Free, Pro, Max, Ultra, Team and Enterprise plans; on Team and Enterprise an Owner can limit which
plugins and sources members can add.

**Option 1, add the marketplace (gets updates):**

1. On claude.ai or in the desktop app, open **Plugins** in the sidebar (or **Customize > Plugins**).
2. Select **Add > Add marketplace** and enter `AjeshAB/dotwidget.skill`.
3. Find **DotWidget** in the list and select **Add**.

**Option 2, upload the plugin:** select **Add > Upload plugin** and choose
`dist/dotwidget-plugin.zip`. GitHub's **Code > Download ZIP** of this repository also works,
because it holds one `.claude-plugin/plugin.json`.

**Option 3, upload just the skill:** in **Customize > Skills**, select **+**, then
**Create skill > Upload a skill**, and choose `dist/dotwidget-widget-creator.zip`.

Plugins and skills you add are saved to your account, so they also work in Cowork and in Claude
Code (as a synced plugin) and on the mobile app. Ask for a widget in any chat, or type `/` and
pick the skill.

## Publish to Anthropic's plugin directory

The directory is what people browse on claude.ai and in Cowork ([claude.ai/directory](https://claude.ai/directory)).
Listing there is the repository owner's step, because it publishes the plugin under their name:

1. Use a paid claude.ai plan (on Team or Enterprise, a role that can submit, such as Owner).
2. Open the developer portal at [claude.ai/directory/manage](https://claude.ai/directory/manage)
   and select **Submit new > Plugin bundle**.
3. Enter the repository `AjeshAB/dotwidget.skill`, with the plugin folder at the root, and select
   **Validate**.
4. Fix anything marked **Blocking**, then submit. Anthropic runs a security scan and a person
   reviews a new listing before it goes live.

Already checked in this repository: `claude plugin validate . --profile directory --strict`
passes (name, README, license, icon, file sizes and types). The portal runs more checks and a
policy review that the local command doesn't.

## ChatGPT

**Skills (ChatGPT Business, Enterprise, Healthcare and Edu, where the workspace allows them):**

1. Open **Plugins** in the sidebar, then the **Skills** tab.
2. Select **Create > Upload from your computer**, and upload
   `dist/dotwidget-widget-creator.zip` (or the folder, if it asks for one).
3. Use it by asking for a DotWidget widget, or type `@` and pick it.

OpenAI scans uploaded skills; some are marked **Needs Review** before they can be used. OpenAI's
help pages don't say whether ChatGPT can run a skill's Node.js script, so treat widgets from
ChatGPT as unchecked and let the DotWidget editor check them.

**Custom GPT (any plan that can make GPTs):**

1. Open **GPTs > Create > Configure**.
2. **Instructions:** paste the text of `skills/dotwidget-widget-creator/SKILL.md` below its
   `---` header, and add: "The reference files and examples are attached as knowledge; read them
   instead of the paths in the text. You can't run scripts/validate.mjs, so say the widget is not
   checked."
3. **Knowledge:** upload `references/widget-api.md`, `references/patterns.md`,
   `references/delivery.md` and four or five examples from `assets/examples/` (the countdown,
   tally counter, phone status, OpenRouter credits and snake are a good spread).
4. Leave web browsing off; the skill needs no internet.

## Codex

Copy the skill folder into a skills folder Codex reads, then start a new session:

```bash
git clone --depth 1 https://github.com/AjeshAB/dotwidget.skill
mkdir -p ~/.agents/skills
cp -r dotwidget.skill/skills/dotwidget-widget-creator ~/.agents/skills/
```

For one project only, copy it into `.agents/skills/` in that repository instead. Codex can run the
validator with Node.js 18 or later. In Codex, type `$` and pick the skill, or just ask for a
DotWidget widget.

## Gemini CLI

```bash
git clone --depth 1 https://github.com/AjeshAB/dotwidget.skill
mkdir -p ~/.gemini/skills
cp -r dotwidget.skill/skills/dotwidget-widget-creator ~/.gemini/skills/
```

For one project only, use `.gemini/skills/` in that project. Gemini CLI also reads
`~/.agents/skills/`, so one copy there serves both Codex and Gemini CLI. Type `/skills` in a
session to see it; Gemini CLI asks before it activates a skill.

## Cursor and other Agent Skills tools

Many coding tools now read the same `SKILL.md` folders (Cursor, GitHub Copilot, Windsurf,
OpenCode and others). Copy `skills/dotwidget-widget-creator` into the skills folder your tool's
own documentation names; many read the shared `.agents/skills/` folder in a project. This guide
hasn't been checked against each of those tools' current docs.

## Any other AI chat (Gemini app, Copilot and others)

Chats without skill support can still use the instructions:

1. Start a project, Gem or custom assistant if the app has one (for a Gemini Gem: **Gems >
   New Gem**).
2. Paste the text of `SKILL.md` below its `---` header as its instructions, with the same note as
   for a custom GPT above.
3. Attach `references/widget-api.md` and two or three examples as files.

These assistants can't run the checker. Paste each widget into the DotWidget editor's Code tab
and tap Run; if it reports a problem, paste the problem back to the assistant.

## What the skill does and doesn't do

- It writes widget code. It sends nothing anywhere by itself.
- It saves a draft to a DotWidget account only when you ask and give your own access token, and
  publishes only when you say yes to that widget.
- API keys always go in a widget setting (`Param.secret`), never in the code.
- The checker runs widgets locally in Node.js with no network access.
