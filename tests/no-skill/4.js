// KTM photo + OpenRouter credits — medium DotWidget
// The OpenRouter key is NOT in this file: it's read from a secret setting so it
// never ends up in the shared widget source. Add it in the widget's settings.
//
// Assumed DotSpec API: widget({ settings, refresh, load(ctx), render(ctx) }),
// ctx.secrets / ctx.settings, ctx.fetch, Image({ src }), Row/Column/Text/Box.

widget({
  name: "KTM + OpenRouter Credits",
  size: "medium",
  refresh: { every: "30m" },
  settings: {
    photo: { type: "image", label: "Bike photo" },
    openrouterKey: { type: "secret", label: "OpenRouter API key", placeholder: "sk-or-v1-…" },
  },

  async load(ctx) {
    const key = ctx.secrets?.openrouterKey ?? ctx.settings?.openrouterKey;
    if (!key) return { error: "Add your OpenRouter key in settings" };
    try {
      const res = await ctx.fetch("https://openrouter.ai/api/v1/credits", {
        headers: { Authorization: `Bearer ${key}` },
      });
      if (res.status === 401 || res.status === 403) return { error: "Key rejected by OpenRouter" };
      if (!res.ok) return { error: `OpenRouter error ${res.status}` };
      const body = await res.json();
      const total = Number(body?.data?.total_credits) || 0;
      const used = Number(body?.data?.total_usage) || 0;
      return { total, used, remaining: total - used, updated: Date.now() };
    } catch (e) {
      return { error: "Couldn't reach OpenRouter" };
    }
  },

  render(ctx) {
    const d = ctx.data || {};
    const photo = ctx.settings?.photo;

    const photoView = photo
      ? Image({ src: photo, contentScale: "crop", fillMaxHeight: true, weight: 1, cornerRadius: 12 })
      : Box({ weight: 1, fillMaxHeight: true, cornerRadius: 12, background: "#FF6B00", contentAlignment: "center" }, [
          Text("Pick a KTM photo\nin settings", { size: 12, color: "#000000", textAlign: "center" }),
        ]);

    let info;
    if (d.error) {
      info = [
        Text("OpenRouter", { size: 12, color: "#AAAAAA" }),
        Text(d.error, { size: 12, color: "#FFFFFF" }),
      ];
    } else {
      const frac = d.total > 0 ? Math.max(0, Math.min(1, d.remaining / d.total)) : 0;
      const low = d.remaining < 1;
      info = [
        Text("OpenRouter credits", { size: 12, color: "#AAAAAA" }),
        Text(`$${(d.remaining ?? 0).toFixed(2)}`, { size: 28, weight: "bold", color: low ? "#E5484D" : "#FFFFFF" }),
        Text(`left of $${(d.total ?? 0).toFixed(2)}`, { size: 11, color: "#AAAAAA" }),
        Row({ fillMaxWidth: true, height: 6, cornerRadius: 3, background: "#333333" }, [
          Box({ weight: Math.max(0.0001, frac), fillMaxHeight: true, cornerRadius: 3, background: "#FF6B00" }),
          Box({ weight: Math.max(0.0001, 1 - frac), fillMaxHeight: true }),
        ]),
        Text(`Used $${(d.used ?? 0).toFixed(2)}`, { size: 11, color: "#888888" }),
      ];
    }

    return Row({ padding: 10, fillMaxSize: true, background: "#111111", spacing: 12 }, [
      photoView,
      Column({ weight: 1, fillMaxHeight: true, verticalArrangement: "center", spacing: 4 }, info),
    ]);
  },
});
