// Malayalam weekday and date with a clock that keeps ticking on the home screen.
widget({
  name: "Malayalam clock",
  description: "Today's weekday and date in Malayalam with a live clock.",
  sizes: ["small"],
  params: {
    twelve: Param.toggle(false, { label: "12-hour clock" }),
    accent: Param.color("#F59E0B", { label: "Accent" }),
    bg: Param.color("#14110F", { label: "Background" }),
  },
  theme: (ctx) => ({ bg: ctx.params.bg, fg: "#FFF7ED", accent: ctx.params.accent, muted: "#A8A29E", font: "noto_sans_malayalam", radius: 24 }),
  render(ctx) {
    const t = ctx.time;
    const n = Names.ml;
    return Column({ align: "center", arrange: "center", gap: 2 }, Modifier.padding(14).fillMaxSize(),
      Text(n.weekday[t.weekday - 1], { style: "title", color: "accent", weight: "semibold", align: "center", maxLines: 1 }),
      TextClock({ format: ctx.params.twelve ? "{hm12} {ampm}" : "hm", style: "headline", weight: "bold", align: "center", maxLines: 1, size: 34 }),
      Text(t.day + " " + n.month[t.month - 1] + " " + t.year, { style: "caption", color: "muted", align: "center", maxLines: 1 }));
  },
  timeline(ctx) {
    const t = ctx.time;
    return [ctx.now + ((24 * 60 - (t.hour * 60 + t.minute)) * 60 - t.second) * 1000];
  },
});
