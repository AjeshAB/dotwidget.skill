widget({ name: "Btn", sizes:["small"], initialState:{n:0}, actions: { go(ctx) { ctx.state.n.x.y = 1; } }, render(ctx) { return Button("Go", action("go")); } });
