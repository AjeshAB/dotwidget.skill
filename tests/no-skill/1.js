// Bike service countdown — medium DotWidget
// Assumed DotSpec API: widget({ name, size, refresh, render(ctx) }) with
// Compose-style builders Column, Row, Box, Text, Spacer and modifier props.

const LAST_SERVICE = "2026-10-15";
const NEXT_SERVICE = "2027-01-15";
const DAY_MS = 24 * 60 * 60 * 1000;

function localMidnight(isoDate) {
  const [y, m, d] = isoDate.split("-").map(Number);
  return new Date(y, m - 1, d).getTime();
}

function todayMidnight() {
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
}

widget({
  name: "Bike Service Countdown",
  size: "medium",
  // Once an hour is plenty; the number only changes at midnight.
  refresh: { every: "1h" },

  render(ctx) {
    const start = localMidnight(LAST_SERVICE);
    const end = localMidnight(NEXT_SERVICE);
    const today = todayMidnight();

    const totalDays = Math.round((end - start) / DAY_MS);
    const elapsedDays = Math.min(totalDays, Math.max(0, Math.round((today - start) / DAY_MS)));
    const daysLeft = Math.round((end - today) / DAY_MS);
    const fraction = totalDays > 0 ? elapsedDays / totalDays : 1;
    const percent = Math.round(fraction * 100);

    const overdue = daysLeft < 0;
    const accent = overdue ? "#E5484D" : daysLeft <= 7 ? "#F5A524" : "#FF6B00"; // KTM orange

    let headline;
    if (overdue) headline = `${-daysLeft} day${daysLeft === -1 ? "" : "s"} overdue`;
    else if (daysLeft === 0) headline = "Service due today";
    else headline = `${daysLeft} day${daysLeft === 1 ? "" : "s"} to go`;

    // Progress bar built from two weighted boxes so it works without a
    // dedicated progress component.
    const filled = Math.max(0.0001, fraction);
    const empty = Math.max(0.0001, 1 - fraction);

    return Column({ padding: 16, fillMaxSize: true, background: "#121212", spacing: 8 }, [
      Text("🏍️ Next bike service", { size: 13, color: "#BBBBBB" }),
      Text(headline, { size: 26, weight: "bold", color: accent }),
      Text(`Due ${NEXT_SERVICE}`, { size: 12, color: "#888888" }),
      Spacer({ weight: 1 }),
      Row({ fillMaxWidth: true, height: 10, cornerRadius: 5, background: "#2A2A2A" }, [
        Box({ weight: filled, fillMaxHeight: true, cornerRadius: 5, background: accent }),
        Box({ weight: empty, fillMaxHeight: true }),
      ]),
      Row({ fillMaxWidth: true }, [
        Text(`Last: ${LAST_SERVICE}`, { size: 11, color: "#888888" }),
        Spacer({ weight: 1 }),
        Text(`${percent}% of interval used`, { size: 11, color: "#BBBBBB" }),
      ]),
    ]);
  },
});
