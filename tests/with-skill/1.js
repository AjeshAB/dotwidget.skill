// Bike service countdown: days to the next service and how much of the gap since the last one has passed.
widget({
  name: "Bike service",
  description: "Days to the next bike service, with a bar for the time since the last one.",
  sizes: ["medium"],
  params: {
    title: Param.text("Bike service", { label: "Title", max: 24 }),
    last: Param.date("2026-10-15", { label: "Last service" }),
    next: Param.date("2027-01-15", { label: "Next service" }),
    icon: Param.icon("bolt", { label: "Icon" }),
    accent: Param.color("#F97316", { label: "Accent" }),
    bg: Param.color("#111111", { label: "Background" }),
  },
  theme: (ctx) => ({ bg: ctx.params.bg, fg: "#FAFAFA", accent: ctx.params.accent, muted: "#A3A3A3" }),
  render(ctx) {
    const p = ctx.params;
    const left = ctx.daysUntil(p.next);
    const since = Math.max(0, ctx.daysSince(p.last));
    const total = since + Math.max(0, left);
    const frac = total > 0 ? Math.max(0, Math.min(1, since / total)) : 1;
    const overdue = left < 0;
    const big = overdue ? String(-left) : left === 0 ? "Today" : String(left);
    const unit = Math.abs(left) === 1 ? "day" : "days";
    const caption = overdue ? unit + " overdue" : left === 0 ? "service is due" : unit + " to go";
    const color = overdue ? "#EF4444" : "accent";
    const dateText = (d) => { const [, m, day] = d.split("-").map(Number); return day + " " + Names.en.month[m - 1].slice(0, 3); };
    return Column({ gap: 8 }, Modifier.padding(16),
      Row({ gap: 6, align: "center" }, Modifier.fillMaxWidth(),
        Icon(p.icon, { size: 18, color: "accent" }),
        Text(p.title, { style: "caption", color: "muted", maxLines: 1 }),
        Spacer(),
        Text(Math.round(frac * 100) + "%", { style: "caption", color: color, weight: "semibold" })),
      Spacer(),
      Row({ gap: 8, align: "end" },
        Text(big, { style: "display", weight: "bold", maxLines: 1 }),
        Text(caption, { style: "body", color: "muted", maxLines: 1 })),
      ProgressBar(frac, { color: color, track: "#FFFFFF1F", thickness: 8 }),
      Row(Modifier.fillMaxWidth(),
        Text("Last " + dateText(p.last), { style: "label", color: "muted", maxLines: 1 }),
        Spacer(),
        Text("Next " + dateText(p.next), { style: "label", color: "muted", maxLines: 1 })));
  },
  timeline(ctx) {
    const t = ctx.time;
    return [ctx.now + ((24 * 60 - (t.hour * 60 + t.minute)) * 60 - t.second) * 1000];
  },
});
