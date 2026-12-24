// Flappy-style tap game on a dot board. In the app it runs on its own with tick and you tap Flap.
// Home screens can't tick, so there every press is one step: Flap goes up, Glide lets gravity pull.
const COLS = 18, ROWS = 14, BX = 4, GAP = 5, SPACING = 7;

function rand(s) {
  s.seed = (s.seed * 1103515245 + 12345) % 2147483648;
  return s.seed / 2147483648;
}

function newPipe(s, x) {
  return { x: x, gapY: 2 + Math.floor(rand(s) * (ROWS - GAP - 3)), scored: false };
}

function newGame(best, seed) {
  const s = { y: 6, vy: 0, pipes: [], score: 0, best: best || 0, over: false, started: false, seed: seed || 11, t: 0 };
  s.pipes = [newPipe(s, COLS + 2), newPipe(s, COLS + 2 + SPACING)];
  return s;
}

function hit(s) {
  const row = Math.round(s.y);
  if (row < 0 || row >= ROWS) return true;
  return s.pipes.some((p) => p.x === BX && (row < p.gapY || row >= p.gapY + GAP));
}

function step(s) {
  if (s.over || !s.started) return;
  s.vy = Math.min(1.2, s.vy + 0.35);
  s.y += s.vy;
  s.t++;
  s.pipes.forEach((p) => { p.x -= 1; });
  s.pipes.forEach((p) => { if (!p.scored && p.x < BX) { p.scored = true; s.score++; } });
  if (s.pipes.length && s.pipes[0].x < 0) {
    s.pipes.shift();
    s.pipes.push(newPipe(s, s.pipes[s.pipes.length - 1].x + SPACING));
  }
  if (hit(s)) {
    s.over = true;
    s.best = Math.max(s.best, s.score);
  }
}

function press(ctx, flap) {
  const s = ctx.state;
  if (s.over) { ctx.state = newGame(s.best, s.seed); return; }
  s.started = true;
  if (flap) s.vy = -1.5;
  // The app ticks on its own; on the home screen each press is also one step.
  if (!ctx.inApp) step(s);
}

widget({
  name: "Flappy Dot",
  description: "Tap to flap through the pipes. How far can you get?",
  sizes: ["large"],
  tick: 220,
  params: {
    bird: Param.color("#FACC15", { label: "Bird colour" }),
    pipe: Param.color("#22C55E", { label: "Pipe colour" }),
    bg: Param.color("#0B1220", { label: "Background" }),
  },
  theme: (ctx) => ({ bg: ctx.params.bg, fg: "#F8FAFC", accent: ctx.params.bird, muted: "#1E293B" }),
  initialState: newGame(0, 11),
  actions: {
    flap: (ctx) => press(ctx, true),
    glide: (ctx) => press(ctx, false),
    tick: (ctx) => step(ctx.state),
  },
  render(ctx) {
    const s = ctx.state;
    const cells = new Array(COLS * ROWS).fill(0);
    s.pipes.forEach((p) => {
      if (p.x < 0 || p.x >= COLS) return;
      for (let r = 0; r < ROWS; r++) if (r < p.gapY || r >= p.gapY + GAP) cells[r * COLS + p.x] = 2;
    });
    const row = Math.max(0, Math.min(ROWS - 1, Math.round(s.y)));
    cells[row * COLS + BX] = 1;
    const title = s.over ? "Game over" : !s.started ? "Tap Flap to start" : "Flappy Dot";
    const flapLabel = s.over ? "Play again" : "Flap";
    return Column({ align: "center", gap: 8 }, Modifier.padding(14),
      Row({ align: "center" }, Modifier.fillMaxWidth(),
        Text(title, { style: "title", weight: "bold", maxLines: 1 }),
        Spacer(),
        Text("Score " + s.score + "  Best " + Math.max(s.best, s.score), { style: "caption", color: "accent", maxLines: 1 })),
      Board({ cols: COLS, rows: ROWS, cells, colors: ["accent", ctx.params.pipe], cell: 13, gap: 2, shape: "square", track: "muted" }),
      Row({ gap: 8, align: "center" }, Modifier.fillMaxWidth(),
        ctx.inApp || s.over ? null : Button("Glide", action("glide"), { color: "muted", textColor: "fg", style: "title" }, Modifier.weight(1)),
        Button(flapLabel, action("flap"), { textColor: "#0B1220", style: "title", icon: s.over ? "play" : "arrow_up" }, Modifier.weight(1))));
  },
});
