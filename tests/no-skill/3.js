// Malayalam date + live clock — small DotWidget
// Assumed DotSpec API: widget({ size, refresh, render(ctx) }), Column/Text.
// Names are hard-coded because Intl "ml-IN" may not exist in the widget's JS engine.

const WEEKDAYS_ML = [
  "ഞായറാഴ്ച", "തിങ്കളാഴ്ച", "ചൊവ്വാഴ്ച", "ബുധനാഴ്ച", "വ്യാഴാഴ്ച", "വെള്ളിയാഴ്ച", "ശനിയാഴ്ച",
];
const MONTHS_ML = [
  "ജനുവരി", "ഫെബ്രുവരി", "മാർച്ച്", "ഏപ്രിൽ", "മേയ്", "ജൂൺ",
  "ജൂലൈ", "ഓഗസ്റ്റ്", "സെപ്റ്റംബർ", "ഒക്ടോബർ", "നവംബർ", "ഡിസംബർ",
];

function pad(n) {
  return n < 10 ? "0" + n : "" + n;
}

widget({
  name: "മലയാളം തീയതി",
  size: "small",
  // Re-render every second so the clock ticks. If DotSpec caps refresh rates,
  // the Clock element below (native clock) keeps ticking regardless.
  refresh: { every: "1s" },

  render(ctx) {
    const now = new Date();
    const date = `${now.getDate()} ${MONTHS_ML[now.getMonth()]} ${now.getFullYear()}`;
    const time = `${pad(now.getHours())}:${pad(now.getMinutes())}:${pad(now.getSeconds())}`;

    return Column(
      { padding: 12, fillMaxSize: true, background: "#0F172A", horizontalAlignment: "center", verticalArrangement: "center", spacing: 4 },
      [
        Text(WEEKDAYS_ML[now.getDay()], { size: 17, weight: "bold", color: "#FBBF24", maxLines: 1 }),
        Text(date, { size: 13, color: "#E2E8F0" }),
        // Prefer a native ticking clock if the API has one; fall back to text.
        typeof Clock === "function"
          ? Clock({ format: "HH:mm:ss", size: 22, weight: "bold", color: "#FFFFFF" })
          : Text(time, { size: 22, weight: "bold", color: "#FFFFFF", fontFamily: "monospace" }),
      ]
    );
  },
});
