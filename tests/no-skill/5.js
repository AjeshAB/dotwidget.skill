// Flappy-style tap game — large DotWidget
// Home-screen widgets can't redraw at game frame rates, so this is a
// turn-based version: every tap advances the world one step. "Flap" pushes the
// bird up; "Glide" lets gravity pull it down. Pipes scroll toward the bird one
// column per step; score = pipes passed. It's about timing, not reflexes.
//
// Assumed DotSpec API: widget({ size, state, render(ctx) }), ctx.state (persisted),
// ctx.setState(patch), onTap / onClick props on elements, Box/Row/Column/Text.

const COLS = 8;      // grid width
const ROWS = 10;     // grid height
const BIRD_COL = 1;  // bird stays in this column
const GAP = 3;       // gap size in rows
const PIPE_EVERY = 4;

function rand(seed) {
  // small deterministic PRNG so state stays serialisable
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

function newGame(best) {
  return { bird: 4, vel: 0, pipes: [{ col: COLS - 1, gapTop: 3 }], tick: 0, score: 0, over: false, best: best || 0, seed: Date.now() % 100000 };
}

function step(s, flap) {
  if (s.over) return newGame(s.best);
  const n = { ...s, pipes: s.pipes.map((p) => ({ ...p })) };
  n.tick += 1;
  // physics: flap sets upward velocity, otherwise gravity pulls down
  n.vel = flap ? -2 : Math.min(n.vel + 1, 2);
  n.bird = Math.max(0, Math.min(ROWS - 1, n.bird + n.vel));
  // move pipes left
  for (const p of n.pipes) p.col -= 1;
  // score pipes that just passed the bird
  for (const p of n.pipes) if (p.col === BIRD_COL - 1) n.score += 1;
  n.pipes = n.pipes.filter((p) => p.col >= 0);
  // spawn
  if (n.tick % PIPE_EVERY === 0) {
    const gapTop = 1 + Math.floor(rand(n.seed + n.tick) * (ROWS - GAP - 1));
    n.pipes.push({ col: COLS - 1, gapTop });
  }
  // collisions
  const hitGround = n.bird >= ROWS - 1;
  const hitPipe = n.pipes.some((p) => p.col === BIRD_COL && (n.bird < p.gapTop || n.bird >= p.gapTop + GAP));
  if (hitGround || hitPipe) {
    n.over = true;
    n.best = Math.max(n.best, n.score);
  }
  return n;
}

widget({
  name: "Tappy Bird",
  size: "large",
  state: newGame(0),

  render(ctx) {
    const s = ctx.state;
    const tap = () => ctx.setState(step(s, true));
    const wait = () => ctx.setState(step(s, false));

    const rows = [];
    for (let r = 0; r < ROWS; r++) {
      const cells = [];
      for (let c = 0; c < COLS; c++) {
        const pipe = s.pipes.find((p) => p.col === c);
        const isPipe = pipe && (r < pipe.gapTop || r >= pipe.gapTop + GAP);
        const isBird = c === BIRD_COL && r === s.bird;
        const isGround = r === ROWS - 1;
        let bg = "#70C5CE";
        if (isGround) bg = "#DED895";
        if (isPipe) bg = "#5EBA3A";
        cells.push(
          Box({ weight: 1, fillMaxHeight: true, background: bg, contentAlignment: "center" },
            isBird ? [Text(s.over ? "💥" : "🐤", { size: 18 })] : [])
        );
      }
      rows.push(Row({ fillMaxWidth: true, weight: 1 }, cells));
    }

    return Column({ fillMaxSize: true, background: "#70C5CE" }, [
      Row({ fillMaxWidth: true, padding: 8, background: "#2B2B2B" }, [
        Text(`Score ${s.score}`, { size: 16, weight: "bold", color: "#FFFFFF" }),
        Spacer({ weight: 1 }),
        Text(`Best ${s.best}`, { size: 14, color: "#FFD54F" }),
      ]),
      // The whole play-field is the flap button
      Column({ fillMaxWidth: true, weight: 1, onTap: tap }, rows),
      Row({ fillMaxWidth: true, background: "#2B2B2B" }, [
        Box({ weight: 1, padding: 10, contentAlignment: "center", onTap: tap },
          [Text(s.over ? "Tap to restart" : "⬆ FLAP", { size: 14, weight: "bold", color: "#FFFFFF" })]),
        Box({ weight: 1, padding: 10, contentAlignment: "center", onTap: wait, background: "#3A3A3A" },
          [Text(s.over ? `Game over · ${s.score}` : "⬇ Glide", { size: 14, color: "#DDDDDD" })]),
      ]),
    ]);
  },
});
