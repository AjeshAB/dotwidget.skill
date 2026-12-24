// Claude API spend this month — large DotWidget
// Uses the Anthropic Admin API cost report:
//   GET https://api.anthropic.com/v1/organizations/cost_report
// The Admin API key (sk-ant-admin...) is read from a secret setting,
// never written in this file, so the widget is safe to share.
//
// Assumed DotSpec API: widget({ settings, refresh, load(ctx), render(ctx) }),
// ctx.secrets / ctx.settings, ctx.fetch (fetch-like), ctx.data = load() result.

const API = "https://api.anthropic.com/v1/organizations/cost_report";

function monthStartUTC(now) {
  return new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
}

function money(n) {
  return "$" + n.toFixed(2);
}

async function fetchAllPages(ctx, key, startingAt) {
  const buckets = [];
  let page = null;
  for (let i = 0; i < 10; i++) {
    const params = [
      `starting_at=${encodeURIComponent(startingAt)}`,
      `bucket_width=1d`,
      `group_by[]=description`,
      `limit=31`,
    ];
    if (page) params.push(`page=${encodeURIComponent(page)}`);
    const res = await ctx.fetch(`${API}?${params.join("&")}`, {
      headers: {
        "x-api-key": key,
        "anthropic-version": "2023-06-01",
      },
    });
    if (res.status === 401 || res.status === 403) {
      throw new Error("Key rejected — it must be an Admin API key (sk-ant-admin…)");
    }
    if (!res.ok) throw new Error(`Anthropic API error ${res.status}`);
    const body = await res.json();
    buckets.push(...(body.data || []));
    if (!body.has_more || !body.next_page) break;
    page = body.next_page;
  }
  return buckets;
}

widget({
  name: "Claude API Spend",
  size: "large",
  refresh: { every: "1h" }, // cost data lags by a few minutes anyway
  settings: {
    adminKey: { type: "secret", label: "Anthropic Admin API key", placeholder: "sk-ant-admin01-…" },
    budget: { type: "number", label: "Monthly budget (USD, optional)", default: 0 },
  },

  async load(ctx) {
    const key = ctx.secrets?.adminKey ?? ctx.settings?.adminKey;
    if (!key) return { error: "Add your Admin API key in widget settings" };

    const now = new Date();
    const start = monthStartUTC(now);
    try {
      const buckets = await fetchAllPages(ctx, key, start.toISOString());
      let total = 0;
      const byDesc = {};
      const daily = [];
      for (const b of buckets) {
        let day = 0;
        for (const r of b.results || []) {
          // Amounts are decimal strings in cents (lowest currency unit).
          const usd = parseFloat(r.amount) / 100;
          if (!isFinite(usd)) continue;
          day += usd;
          const label = r.description || r.cost_type || "Other";
          byDesc[label] = (byDesc[label] || 0) + usd;
        }
        total += day;
        daily.push({ date: (b.starting_at || "").slice(0, 10), usd: day });
      }
      const top = Object.entries(byDesc).sort((a, b) => b[1] - a[1]).slice(0, 4);
      const dayOfMonth = now.getUTCDate();
      const daysInMonth = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0)).getUTCDate();
      const projected = dayOfMonth > 0 ? (total / dayOfMonth) * daysInMonth : total;
      return { total, top, daily: daily.slice(-14), projected, updated: now.toISOString() };
    } catch (e) {
      return { error: String(e.message || e) };
    }
  },

  render(ctx) {
    const d = ctx.data || {};
    const budget = Number(ctx.settings?.budget) || 0;
    const monthName = new Date().toLocaleString("en-US", { month: "long" });

    if (d.error) {
      return Column({ padding: 16, fillMaxSize: true, background: "#191919", spacing: 8 }, [
        Text("Claude API spend", { size: 14, color: "#D97757", weight: "bold" }),
        Text(d.error, { size: 13, color: "#DDDDDD" }),
      ]);
    }

    const total = d.total || 0;
    const maxDay = Math.max(0.01, ...(d.daily || []).map((x) => x.usd));

    const children = [
      Text(`Claude API · ${monthName}`, { size: 13, color: "#D97757", weight: "bold" }),
      Text(money(total), { size: 36, weight: "bold", color: "#FFFFFF" }),
      Text(`Projected month-end: ${money(d.projected || 0)}`, { size: 12, color: "#AAAAAA" }),
    ];

    if (budget > 0) {
      const frac = Math.min(1, total / budget);
      const color = frac >= 1 ? "#E5484D" : frac >= 0.8 ? "#F5A524" : "#D97757";
      children.push(
        Row({ fillMaxWidth: true, height: 8, cornerRadius: 4, background: "#333333" }, [
          Box({ weight: Math.max(0.0001, frac), fillMaxHeight: true, cornerRadius: 4, background: color }),
          Box({ weight: Math.max(0.0001, 1 - frac), fillMaxHeight: true }),
        ]),
        Text(`${Math.round((total / budget) * 100)}% of ${money(budget)} budget`, { size: 11, color: "#AAAAAA" })
      );
    }

    // Daily bars for the last 14 days
    children.push(
      Text("Last 14 days", { size: 11, color: "#888888" }),
      Row({ fillMaxWidth: true, height: 60, spacing: 3, verticalAlignment: "bottom" },
        (d.daily || []).map((x) =>
          Box({ weight: 1, height: Math.max(2, Math.round((x.usd / maxDay) * 60)), cornerRadius: 2, background: "#D97757" })
        )
      )
    );

    // Breakdown
    children.push(Text("Top costs", { size: 11, color: "#888888" }));
    for (const [label, usd] of d.top || []) {
      children.push(
        Row({ fillMaxWidth: true }, [
          Text(label, { size: 12, color: "#DDDDDD", maxLines: 1, weight: 1 }),
          Text(money(usd), { size: 12, color: "#FFFFFF" }),
        ])
      );
    }

    children.push(Spacer({ weight: 1 }),
      Text(`Updated ${new Date(d.updated).toLocaleTimeString()}`, { size: 10, color: "#666666" }));

    return Column({ padding: 16, fillMaxSize: true, background: "#191919", spacing: 6 }, children);
  },
});
