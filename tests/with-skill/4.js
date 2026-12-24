// OpenRouter credits with a KTM look. The key goes in the Style tab (Param.secret) and stays on
// the phone; DotWidget can't show photos yet, so the bike is a name and an orange badge.
widget({
  name: "KTM x OpenRouter",
  description: "OpenRouter credits used and left, in KTM orange.",
  sizes: ["medium"],
  refresh: 30,
  params: {
    apiKey: Param.secret("", { label: "OpenRouter key", help: "Starts with sk-or-. Kept on this phone only." }),
    bike: Param.text("KTM", { label: "Bike name", max: 20 }),
    tagline: Param.text("Ready to race", { label: "Tagline", max: 24 }),
    accent: Param.color("#FF6600", { label: "Accent" }),
  },
  theme: (ctx) => ({ bg: "#0D0D0D", fg: "#FAFAFA", accent: ctx.params.accent, muted: "#A3A3A3" }),
  api: {
    url: "https://openrouter.ai/api/v1/key",
    headers: { Authorization: "Bearer {apiKey}" },
    pick: {
      used: "data.usage",
      today: "data.usage_daily",
      month: "data.usage_monthly",
      limit: "data.limit",
      left: "data.limit_remaining",
    },
  },
  render(ctx) {
    const p = ctx.params;
    const a = ctx.api;
    const d = a.data || {};
    const money = (v) => (typeof v === "number" ? "$" + formatNumber(v, 2) : "--");
    const hasLimit = typeof d.limit === "number" && d.limit > 0;
    const big = hasLimit ? money(d.left) : money(d.month);
    const caption = hasLimit ? "left of " + money(d.limit) : "spent this month";
    const status = a.error ? a.error : a.loading ? "Add your key in settings" : "Today " + money(d.today) + " · all time " + money(d.used);
    const bar = hasLimit ? ProgressBar(Math.max(0, Math.min(1, 1 - d.left / d.limit)), { color: "accent", thickness: 6, track: "#FFFFFF1F" }) : null;

    const badge = Column({ align: "center", arrange: "center", gap: 2 },
      Modifier.width(110).fillMaxHeight().background(Gradient([p.accent, p.accent + "66"], 135)).cornerRadius(18),
      Icon("bolt", { size: 30, color: "#0D0D0D" }),
      Text(p.bike, { style: "title", weight: "black", color: "#0D0D0D", align: "center", maxLines: 1 }),
      Text(p.tagline, { style: "label", color: "#0D0D0D", align: "center", maxLines: 2 }));

    const info = Column({ gap: 4 }, Modifier.weight(1),
      Text("OpenRouter", { style: "caption", color: "muted", maxLines: 1 }),
      Spacer(),
      Text(big, { style: "headline", weight: "bold", maxLines: 1 }),
      Text(caption, { style: "caption", color: "muted", maxLines: 1 }),
      bar,
      Text(status, { style: "label", color: a.error ? "#F97316" : "muted", maxLines: 2 }));

    return Row({ gap: 14 }, Modifier.padding(14), badge, info);
  },
});
