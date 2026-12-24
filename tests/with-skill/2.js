// Claude API spend this month, from the Anthropic cost API with an Admin API key.
// The key is typed in the Style tab and stays on the phone. This shows API usage only:
// Claude.ai subscription limits have no API.
function money(cents) {
  return typeof cents === "number" ? "$" + formatNumber(cents / 100, 2) : "--";
}

widget({
  name: "Claude API spend",
  description: "What your Claude API organisation has spent this month. Needs an Admin API key.",
  sizes: ["large"],
  refresh: 60,
  params: {
    apiKey: Param.secret("", { label: "Admin API key", help: "An Anthropic Admin API key. Kept on this phone only." }),
    budget: Param.number(100, { label: "Monthly budget ($)", min: 0, max: 100000, step: 5, help: "0 hides the budget bar." }),
    accent: Param.color("#D97757", { label: "Accent" }),
  },
  theme: (ctx) => ({ bg: "#1A1614", fg: "#FAF7F5", accent: ctx.params.accent, muted: "#A8A29E" }),
  api: {
    url: "https://api.anthropic.com/v1/organizations/analytics/cost",
    method: "GET",
    query: { starting_at: "{monthStart}" },
    headers: {
      "x-api-key": "{apiKey}",
      "anthropic-version": "2026-10-21",
      "anthropic-beta": "analytics-usage-cost-2026-08-24",
    },
    pick: { cents: "data[*].cost.amount | sum" },
  },
  render(ctx) {
    const a = ctx.api;
    const d = a.data || {};
    const t = ctx.time;
    const has = typeof d.cents === "number";
    const spent = has ? d.cents : null;
    const budgetCents = ctx.params.budget * 100;
    const daysGone = Math.max(1, t.day);
    const perDay = has ? spent / daysGone : null;
    const projected = has ? perDay * t.daysInMonth : null;
    const left = t.daysInMonth - t.day;
    const frac = has && budgetCents > 0 ? Math.max(0, Math.min(1, spent / budgetCents)) : 0;
    const over = has && budgetCents > 0 && spent > budgetCents;
    const barColor = over ? "#EF4444" : "accent";
    const status = a.error ? a.error : a.loading ? "Add your Admin API key in settings" : a.stale ? "Showing older data" : "Updated " + pad2(ctx.at(a.at).hour) + ":" + pad2(ctx.at(a.at).minute);

    const stat = (label, value) => Card({ color: "#FFFFFF12", radius: 14, padding: 12 }, Modifier.weight(1),
      Text(label, { style: "label", color: "muted", maxLines: 1 }),
      Text(value, { style: "title", weight: "semibold", maxLines: 1 }));

    return Column({ gap: 10 }, Modifier.padding(18),
      Row({ gap: 8, align: "center" }, Modifier.fillMaxWidth(),
        Icon("sparkle", { size: 18, color: "accent" }),
        Text("Claude API", { style: "caption", color: "muted", maxLines: 1 }),
        Spacer(),
        Text(t.monthName + " " + t.year, { style: "caption", color: "muted", maxLines: 1 })),
      Spacer(),
      Text(money(spent), { style: "display", weight: "bold", maxLines: 1 }),
      Text("spent this month", { style: "caption", color: "muted", maxLines: 1 }),
      budgetCents > 0 ? ProgressBar(frac, { color: barColor, track: "#FFFFFF1F", thickness: 8 }) : null,
      budgetCents > 0 ? Text(has ? Math.round((spent / budgetCents) * 100) + "% of " + money(budgetCents) + " budget" : "Budget " + money(budgetCents), { style: "label", color: over ? "#EF4444" : "muted", maxLines: 1 }) : null,
      Spacer(),
      Row({ gap: 8 }, Modifier.fillMaxWidth(),
        stat("Per day", money(perDay)),
        stat("Month end", money(projected)),
        stat("Days left", String(left))),
      Text(status, { style: "label", color: a.error ? "#F97316" : "muted", maxLines: 2 }));
  },
});
