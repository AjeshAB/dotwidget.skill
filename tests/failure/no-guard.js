widget({ name: "B", sizes:["small"], uses: ["battery"], render(ctx) { return Text(ctx.system.battery.level + "%"); } });
