# DotSpec widget API (runtime version 5)

Condensed from DotSpec's `SPEC.md` and the rules DotWidget's own AI maker uses
(`shared/widgetai/WidgetAi.kt` in dotwidget.app). When this file and the validator disagree, the
validator (the real runtime) wins.

## Contents

- [The file](#the-file)
- [widget() keys](#widget-keys)
- [Params](#params)
- [UI functions](#ui-functions)
- [Modifier](#modifier)
- [Taps](#taps)
- [ctx](#ctx)
- [Phone data (uses)](#phone-data-uses)
- [API requests (api)](#api-requests-api)
- [load and fetch](#load-and-fetch)
- [Limits](#limits)
- [What DotWidget adds on top](#what-dotwidget-adds-on-top)

## The file

```js
// Helpers and constants may come first.
widget({
  name: "Countdown",
  sizes: ["small", "medium"],
  params: {
    title: Param.text("Onam", { label: "Event", max: 24 }),
    date: Param.date("2027-08-26", { label: "Date" }),
    accent: Param.color("#FBBF24", { label: "Accent" }),
  },
  theme: (ctx) => ({ bg: "#1C1917", fg: "#FFFFFF", accent: ctx.params.accent, muted: "#A8A29E" }),
  render(ctx) {
    const days = Math.max(0, ctx.daysUntil(ctx.params.date));
    return Column({ gap: 4 }, Modifier.padding(16),
      Icon("sparkle", { size: 22, color: "accent" }),
      Spacer(),
      Text(String(days), { style: "display" }),
      Text("days to " + ctx.params.title, { style: "caption", color: "muted" }));
  },
});
```

All the functions (`widget`, `Param`, `Column`, `Modifier`, `action`, `pad2`...) are globals the
runtime provides. There are no imports, no `require`, no DOM, no `Intl`. Plain JavaScript
(`Math`, `JSON`, arrays, `Date.UTC` for arithmetic) works, but don't read the clock with
`Date.now()` or format with `Date`: use `ctx.now` and `ctx.time`, so the widget draws the moment
the host asks for.

## widget() keys

| Key | Type | Default | Notes |
| --- | --- | --- | --- |
| `name` | string | `"Widget"` | Up to 40 characters. |
| `description` | string | none | Up to 120 characters. |
| `sizes` | list of `small`, `medium`, `large` | all three | `small` 2x2 (about 160x160 dp), `medium` 4x2 (about 340x160), `large` 4x4 (about 340x340). |
| `params` | object of `Param.*` | `{}` | Editor settings. See Params. |
| `uses` | list of capabilities | `[]` | Phone data it reads. It sees only what it lists. |
| `hosts` | list of domain names | `[]` | Hosts `fetch` may reach, https only, up to 4. `api`'s own host and `Param.url` hosts are added for you. |
| `api` | object or `(ctx) => object` | none | One JSON API request per refresh. See API requests. |
| `refresh` | minutes | 60 with `load` or `api`, else 0 | 15 to 1440. Phones may refresh less often. |
| `tick` | ms | 0 | Games: the app runs the `tick` action this often (100 to 5000). Home screens can't tick. |
| `theme` | object or `(ctx) => object` | dark default | `bg`, `fg`, `accent`, `muted` (hex), `font`, `radius` (0 to 32), `pill`. |
| `initialState` | JSON | `{}` | State before any action. At most 64 KB as JSON. |
| `load(ctx)` | async function | none | Runs on refresh; may `fetch` and change `ctx.state`. |
| `render(ctx)` | function | required | Returns the UI. Quick, pure, never fetches. |
| `actions` | object of functions | `{}` | `name(ctx, args)` changes `ctx.state` (or returns `{ state }`); may be async. |
| `timeline(ctx)` | function | none | Epoch-ms moments within two days (up to 48) to redraw, like the next midnight. |

Theme fonts: `sans`, `serif`, `mono`, `condensed`, `noto_sans_malayalam`, `noto_sans_devanagari`,
`noto_sans_tamil`. Colours are `#RRGGBB` or `#RRGGBBAA` (so `accent + "33"` is a 20% tint).
Keep `fg` readable on `bg` (the checker warns under 3:1 contrast).

## Params

| Param | Value | Options |
| --- | --- | --- |
| `Param.text(default, o)` | string | `max` (default 40) |
| `Param.color(default, o)` | hex or theme token | |
| `Param.toggle(default, o)` | boolean | |
| `Param.number(default, o)` | number | `min`, `max`, `step` |
| `Param.choice(default, options, o)` | one option's `value` | `[{ value, label }]` or a list of strings, up to 12 |
| `Param.date(default, o)` | `YYYY-MM-DD` | |
| `Param.zone(default, o)` | IANA zone like `Asia/Kolkata` | |
| `Param.icon(default, o)` | icon name | |
| `Param.secret("", o)` | string, default always `""` | `max` (512). An API key or token; kept on the phone, never published, drawn as `••••`. |
| `Param.url(default, o)` | `https://` address with a domain, or `""` | `max` (512). `fetch` may reach its host. |

Every param takes `label` and `help`. At most 24 params. A missing or bad value falls back to the
default, so `render` can rely on `ctx.params.x` having the right type.

## UI functions

Containers take any mix of a props object, a `Modifier` and children (UI, strings, numbers,
nested arrays). `null`, `false` and `true` children are skipped, so `cond ? X : null` works.

| Function | Props |
| --- | --- |
| `Column(...)`, `Row(...)` | `gap` (0 to 24), `align` (`start`, `center`, `end`), `arrange` (`start`, `center`, `end`, `space_between`) |
| `Box(...)` | `align` (`top_start`, `top`, `top_end`, `start`, `center`, `end`, `bottom_start`, `bottom`, `bottom_end`). Children overlay, first at the back. |
| `Card(...)` | A column with a background (`color`, default `muted`), `radius` 16, `padding` 12. |
| `Spacer(size?)` | Fixed size, or shares the leftover space with no size. |
| `Text(value, props)` | `style` (`display` 44, `headline` 28, `title` 20, `body` 15, `caption` 12, `label` 11), `color`, `weight` (`thin`, `light`, `regular`, `medium`, `semibold`, `bold`, `black`), `size` (8 to 120), `maxLines` (1 to 4), `align`, `font`, `strike`. |
| `Icon(name, props)` | `size` (12 to 64), `color`. |
| `Progress(v, props)`, `ProgressBar`, `ProgressRing`, `ProgressArc` | `v` 0 to 1; `kind` for `Progress` (`bar`, `ring`, `arc`), `thickness` (2 to 16), `segments`, `track`, `color`, `size`. |
| `Chart(values, props)` | `kind` (`bar`, `line`, `area`), 2 to 32 numbers, `height`, `gap`, `radius`, `color`, `highlight`. |
| `Grid(props)` | Dot grids and heatmaps: `rows` (1 to 16), `cols` (1 to 32), 400 cells at most, exactly one of `progress` or `values` (0 to 1), `cell`, `gap`, `shape`, `color`, `track`. |
| `Board(props)` | Game boards: `rows` (up to 16), `cols` (up to 32), 400 cells at most, `cells` (whole numbers, 0 empty, n = `colors[n-1]`), `colors` (up to 8), `cell`, `gap`, `shape` (`dot`, `square`), `track`. |
| `DotMatrix(text, props)` | Dot-matrix text; `DotMatrix(null, { format: "hm" })` is a live dot clock. `dot`, `gap`, `color`, `off`. |
| `TextClock(props)` | Live clock text that keeps ticking on home screens without JavaScript: `format` (`"hm"`, `"{hm}"`, `"{hm12} {ampm}"`), `zone`, plus Text props. |
| `AnalogClock(props)` | Live analog clock: `zone`, `size`, `face`, `hands`, `ticks`, `tickColor`. |
| `Divider(props)`, `Dot(props)`, `Rect(props)` | `color`, `thickness`, `length`, `size`, `width`, `height`, `radius`, `fill`. |
| `Button(label, onClick, props)` | Filled button: `color` (default `accent`), `textColor`, `icon`, `style`, `radius`, `padH`, `padV`. |
| `IconButton(icon, onClick, props)` | Round icon button: `color`, `iconColor`. |
| `Image(...)` | **Don't use in DotWidget** (no pictures yet; the validator fails it). |

Colours anywhere: `"bg"`, `"fg"`, `"accent"`, `"muted"` or hex.

Icons: `sun`, `moon`, `cloud`, `rain`, `snow`, `bolt`, `drop`, `battery`, `heart`, `star`,
`sparkle`, `check`, `clock`, `calendar`, `pin`, `music`, `play`, `pause`, `plus`, `arrow_up`,
`arrow_down`, `arrow_right`, `circle`, `check_circle`, `flame`, `mail`, `wifi`, `bell`, `home`,
`lock`, `person`, `bed`. Unknown names are dropped with a warning.

Text is cleaned: `{{` is split, dots in anything that looks like a domain are swapped for a
lookalike (so web addresses never become links), control characters are removed, and text is cut
at 120 characters.

## Modifier

Chains like Compose: `Modifier.padding(16)` or `padding({ horizontal, vertical, start, top, end,
bottom })`, `.size(w, h?)`, `.width(w)`, `.height(h)`, `.fillMaxWidth()`, `.fillMaxHeight()`,
`.fillMaxSize()`, `.weight(1)`, `.background(color | Gradient(["#c1", "#c2"], angle))`,
`.cornerRadius(r)` (or `.clip(r)`), `.pill()`, `.border(width, color)`, `.clickable(tap)`.

## Taps

`Modifier.clickable(tap)` or a button's `onClick` takes:

| Tap | Does |
| --- | --- |
| `action(name, args?)` | Runs `actions[name](ctx, args)`, saves state, draws again. `args` is a small object (256 characters as JSON). |
| `sheet({ title, text, rows: [{ label, value }] })` | The app shows a details sheet. |
| `openApp({ android: "com.package", ios: "scheme", title })` | Opens another app. Give both platforms. |
| `openWidget()` | Opens the widget in DotWidget. |
| `noTap()` | Taps do nothing. |

## ctx

| Field | What it is |
| --- | --- |
| `size`, `width`, `height` | The size being drawn and its size in dp/points. |
| `now`, `zone`, `time` | Epoch ms, the zone, and date parts: `year`, `month`, `day`, `hour`, `minute`, `second`, `weekday` (1 = Monday), `hm`, `hour12`, `pm`, `date` (`YYYY-MM-DD`), `weekdayName`, `weekdayShort`, `monthName`, `monthShort`, `dayOfYear`, `daysInMonth`, `daysInYear`, `dayProgress`, `monthProgress`, `yearProgress`, `offset`. |
| `at(ms, zone?)` | The same parts for another moment or zone. |
| `daysUntil(date)`, `daysSince(date)`, `nextDate("MM-DD")` | Whole days by the calendar in `zone`. `nextDate("12-25")` is the days until the next 25 December (0 on the day), for yearly dates like birthdays. |
| `lang`, `locale`, `names` | Language (`en`, `ml`, `hi`, `ta`) and its weekday and month names; the global `Names` has all of them: `Names.en`, `Names.ml`, `Names.hi`, `Names.ta` (`Names.ml.weekday[0]` is Monday, `Names.ml.month[0]` January). |
| `dark`, `fontScale`, `platform`, `inApp` | How and where it is drawn. `inApp` is false on home screens. |
| `params`, `state` | Param values and the widget's state. |
| `system`, `battery` | Phone data listed in `uses`. |
| `weather`, `quote` | App-supplied data when listed in `uses`: `weather { temp, high, low, condition, icon, place }`, `quote { text, author }`. |
| `loadError` | Why the last `load` failed, if it did. |
| `api` | The last `api` response. See API requests. |

Helpers: `pad2(n)`, `formatNumber(n, decimals)` (thousands separators), `pick(json, path,
fallback)`, `console.log`, and `fetch` inside `load` only.

## Phone data (uses)

| Capability | `ctx.system` field | Android | iPhone |
| --- | --- | --- | --- |
| `battery` | `battery { level, fraction, charging, plugged, saver }` | Yes | Yes (widget extensions may get none) |
| `storage` | `storage { totalBytes, freeBytes, usedBytes, usedFraction }` | Yes | Yes |
| `memory` | `memory { totalBytes, availBytes, usedFraction, low }` | Yes | Total only |
| `network` | `network { connected, type, metered, vpn }` | Yes | Yes |
| `power` | `power { saver, thermal }` | Yes | Yes |
| `device` | `device { platform, model, os, osVersion, uptimeMs }` | Yes | Yes |
| `audio` | `audio { ringer, volume }` | Yes | No |
| `alarm` | `alarm { next }`: epoch ms of the next alarm, or none (`ctx.at(next)` gives its parts) | Yes | No |
| `dnd` | `dnd { on }` | Yes | No |
| `weather`, `quote` | `ctx.weather`, `ctx.quote` | From the app | From the app |

Any field can be `undefined`. For an Android-only capability, show a sensible line on iPhone
(`ctx.platform`), for example "Alarms show on Android".

## API requests (api)

```js
params: { apiKey: Param.secret("", { label: "API key" }) },
api: {
  url: "https://api.example.com/v1/stats",
  method: "GET",                       // or "POST"
  query: { since: "{monthStart}" },
  headers: { Authorization: "Bearer {apiKey}" },
  body: { ... },                       // POST only; an object is sent as JSON
  pick: { used: "data.usage", left: "data.remaining" },
},
refresh: 30,
```

- `{name}` in `url`, `query`, `headers` and `body` is filled from params and built-ins: `now`,
  `nowUnix`, `today`, `dayStart`, `dayStartUnix`, `weekStart`, `weekStartUnix`, `monthStart`,
  `monthStartUnix` (UTC midnights). A `Param.url` goes in as it is: `"{base}/v1/stats"`.
- `pick` paths: `data.items[0].name`, `items[-1]`, `data["a b"]`, `rows[*].cost.amount` (a list),
  and an ending `| sum`, `| count`, `| first`, `| last`, `| min`, `| max`, `| avg`, `| number`.
- `ctx.api` in render: `loading` (no refresh has run yet), `ok`, `stale` (last
  refresh failed, `data` is older), `status`, `at`, `error` (one readable line), `data`,
  `get(path, fallback)`.
- Always draw three states: the `error` line when there is one (before a secret or URL param is
  filled in, no request is made and `error` says which setting to fill in), a short "Add your key
  in settings" line while `loading`, and the data (kept when `stale`). Check `error` first.
- `api` may be a function `(ctx) => ({...})` when the request depends on params in other ways;
  then its hosts must come from `hosts` or a `Param.url`.

Known usage APIs (use only these for AI spend widgets, never invent an endpoint):

- **OpenRouter:** `GET https://openrouter.ai/api/v1/key`, `Authorization: Bearer {apiKey}`;
  `data.usage`, `data.usage_daily`, `data.usage_monthly`, `data.limit`, `data.limit_remaining`
  (US dollars). Any key works.
- **Claude API spend:** `GET https://api.anthropic.com/v1/organizations/analytics/cost`, query
  `starting_at: "{monthStart}"`, headers `x-api-key` (an Admin API key), `anthropic-version:
  "2026-10-21"`, `anthropic-beta: "analytics-usage-cost-2026-08-24"`; `"data[*].cost.amount | sum"`
  is cents, as decimal strings with six decimals. With no `group_by[]` and no `time_bucket_width`
  the answer is one row totalling the whole range, so there is no paging to handle. Data can lag
  a few hours. Checked against Anthropic's Usage and Cost Analytics API docs on 2026-12-24.
- **OpenAI API spend:** `GET https://api.openai.com/v1/organization/costs`, query `start_time:
  "{monthStartUnix}"`, `limit: "31"`, `Authorization: Bearer` an admin key;
  `"data[*].results[*].amount.value | sum"` is dollars.
- Claude.ai and ChatGPT subscription limits have **no API**: say so in the description and show
  API usage only.

For any other API, use the endpoint and fields the person gives you or its public docs; don't
guess field names. Test with `--api-response` and a sample body shaped like the real one.

## load and fetch

For APIs `api` can't describe (several requests, history), use `hosts` and `async load(ctx)`:
`fetch(url, { method, headers, body })` returns `{ status, ok, text(), json() }`. https only,
`GET` or `POST`, no redirects, no cookies, 16 KB request bodies, 256 KB responses, 4 fetches per
load. Save what render needs in `ctx.state`; render never fetches.

## Limits

- Tree: 80 nodes, depth 8, 10 children per container, text 120 characters.
- Script: under 64 KB. State: under 64 KB as JSON.
- Runtime: 16 MB memory, 2 s per call, 15 s per load (QuickJS on Android and the server).
- Mistakes don't stop a widget: bad values are clamped or dropped with a warning. A script that
  throws, loops forever or uses too much memory fails.

## What DotWidget adds on top

The app's AI maker and the server refuse a widget when:

- the size the person asked for isn't in `sizes`;
- it draws an `Image` (no pictures yet);
- it doesn't load, draw every listed size in light and dark, or a button's action fails;
- the script holds something that looks like a real API key or token;
- the script is over 64 KB.

When posting through the server: title 1 to 60 characters, description up to 280, up to 5 tags of
2 to 24 lowercase letters, digits or dashes. See [delivery.md](delivery.md).
