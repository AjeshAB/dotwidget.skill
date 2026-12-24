#!/usr/bin/env node
// Checks DotWidget widget scripts the way the DotWidget app and server do before they keep one.
//
//   node scripts/validate.mjs widget.js [more.js ...] [options]
//
// Options:
//   --size small|medium|large   The home-screen size the person asked for; it must be in `sizes`.
//   --params '{"key":"value"}'  Param values to run with (for example a dummy API key, never a real one).
//   --api-response file.json    A sample JSON body that every fetch and `api` request gets back.
//   --dotspec <path>            Use the runtime and checker from a dotspec checkout instead of the
//                               copy in scripts/vendor/dotspec.
//   --strict                    Treat warnings (clamped or dropped values) as failures.
//   --json                      Print one JSON report instead of text.
//   --print                     Also print the texts the widget draws at --size (or its first size),
//                               with the given params and API sample, to check what it shows.
//
// Exit code 0 when every file passes, 1 when any fails, 2 on bad usage.
//
// What it checks, on top of DotSpec's own checker (every size, light and dark, larger text, days
// ahead, every button, game ticks, load and timeline):
//   - the file is JavaScript that calls widget({...}) once, under 64 KB (the app and server limit)
//   - no real-looking API key or token is written in the code (the server refuses those)
//   - the requested size is listed in `sizes` (the app's AI maker refuses otherwise)
//   - no Image() node at any size (DotWidget has no pictures to give them yet)
//   - it still draws when phone data it `uses` is missing (ctx.system fields can be undefined)
//
// The widget runs in Node's vm module with no network: fetches get --api-response or "{}". vm is
// not a security sandbox, so only run scripts you or the person you work for wrote.
import { readFileSync, existsSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const here = dirname(fileURLToPath(import.meta.url));
const SIZES = ["small", "medium", "large"];
const MAX_SCRIPT = 64 * 1024;
const BASE = Date.UTC(2026, 11, 20, 9, 30);

// Kept in step with holds_key() in dotwidget.app server/src/scripts.rs.
const KEYS = [
  [/sk-ant-[A-Za-z0-9_-]{20,}/, "an Anthropic API key"],
  [/sk-or-[A-Za-z0-9_-]{20,}/, "an OpenRouter key"],
  [/\bsk-(proj-|svcacct-|admin-)?[A-Za-z0-9_-]{24,}/, "an OpenAI key"],
  [/\bgh[pousr]_[A-Za-z0-9]{30,}/, "a GitHub token"],
  [/\bgithub_pat_[A-Za-z0-9_]{30,}/, "a GitHub token"],
  [/\bAKIA[0-9A-Z]{16}\b/, "an AWS key"],
  [/\bAIza[0-9A-Za-z_-]{35}/, "a Google API key"],
  [/\bxox[abposr]-[A-Za-z0-9-]{10,}/, "a Slack token"],
  [/bearer\s+[A-Za-z0-9._~+/-]{24,}/i, "a bearer token"],
];

function usage(msg) {
  if (msg) console.error(msg);
  console.error("usage: node validate.mjs widget.js [more.js ...] [--size small|medium|large] [--params JSON] [--api-response file.json] [--dotspec path] [--strict] [--json]");
  process.exit(2);
}

function parseArgs(argv) {
  const o = { files: [], size: null, params: {}, apiBody: null, dotspec: null, strict: false, json: false, print: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => (i + 1 < argv.length ? argv[++i] : usage(`${a} needs a value`));
    if (a === "--size") { o.size = next(); if (!SIZES.includes(o.size)) usage(`--size must be one of ${SIZES.join(", ")}`); }
    else if (a === "--params") { try { o.params = JSON.parse(next()); } catch { usage("--params must be a JSON object"); } }
    else if (a === "--api-response") { const f = next(); if (!existsSync(f)) usage(`no file ${f}`); o.apiBody = readFileSync(f, "utf8"); }
    else if (a === "--dotspec") o.dotspec = next();
    else if (a === "--strict") o.strict = true;
    else if (a === "--json") o.json = true;
    else if (a === "--print") o.print = true;
    else if (a.startsWith("--")) usage(`unknown option ${a}`);
    else o.files.push(a);
  }
  if (!o.files.length) usage();
  return o;
}

function walk(node, visit, path = "$.root") {
  visit(node, path);
  (node.children || []).forEach((c, i) => walk(c, visit, `${path}.children[${i}]`));
}

// Calls of widget( that aren't inside a comment or a string are hard to count exactly without a
// parser; this strips comments and strings first, which is close enough for generated files.
function widgetCalls(src) {
  const code = src
    .replace(/\/\*[\s\S]*?\*\//g, "")
    .replace(/(^|[^:])\/\/.*$/gm, "$1")
    .replace(/`(?:\\[\s\S]|[^`\\])*`|"(?:\\.|[^"\\\n])*"|'(?:\\.|[^'\\\n])*'/g, '""');
  return (code.match(/(^|[^.\w$])widget\s*\(/g) || []).length;
}

async function main() {
  const o = parseArgs(process.argv.slice(2));
  const root = o.dotspec ? resolve(o.dotspec, "js") : join(here, "vendor", "dotspec");
  if (!existsSync(join(root, "check.mjs"))) usage(`no check.mjs in ${root}`);
  const { checkWidget } = await import(pathToFileURL(join(root, "check.mjs")).href);
  const { loadWidget } = await import(pathToFileURL(join(root, "host-node.mjs")).href);
  const fetchImpl = async () => ({ status: 200, body: o.apiBody ?? "{}" });

  const reports = [];
  for (const file of o.files) {
    const problems = [];
    let warnings = [];
    let info = null;
    let src = "";
    let shown = null;
    try { src = readFileSync(file, "utf8"); } catch (e) { problems.push(`can't read the file: ${e.message}`); }

    if (src) {
      if (/^\s*```/.test(src)) problems.push("The file starts with a ``` fence: save only the JavaScript, without markdown.");
      const calls = widgetCalls(src);
      if (calls === 0) problems.push("The script never calls widget({...}).");
      if (calls > 1) problems.push(`The script calls widget(...) ${calls} times; call it once.`);
      const bytes = Buffer.byteLength(src, "utf8");
      if (bytes > MAX_SCRIPT) problems.push(`The script is ${bytes} bytes; DotWidget keeps scripts under ${MAX_SCRIPT}.`);
      for (const [re, kind] of KEYS) {
        if (re.test(src)) { problems.push(`The script holds what looks like ${kind}. Put keys in a Param.secret("") instead; the server refuses scripts with keys.`); break; }
      }
    }

    if (src && !problems.some((p) => p.startsWith("The file starts"))) {
      // DotSpec's own checker, with the params and API sample given.
      const r = await checkWidget(src, {
        fetchImpl: async (url, opts) => fetchImpl(url, opts),
      });
      info = r.info;
      problems.push(...r.problems);
      warnings = r.warnings;

      if (info) {
        if (o.size && !info.sizes.includes(o.size)) problems.push(`List "${o.size}" in sizes: the widget is for a ${o.size} home-screen slot.`);
        // Extra runs: with the given params, and with phone data missing.
        let w;
        try { w = loadWidget(src, { fetchImpl }); } catch (e) { problems.push(`The script failed to load: ${e.message}`); }
        if (w) {
          let state = info.initialState;
          if (info.hasLoad) {
            try { state = (await w.load({ size: info.sizes[0], now: BASE, zone: "Asia/Kolkata", lang: "en", params: o.params, state })).state; }
            catch (e) { problems.push(`load with the given params failed: ${e.message}`); }
          }
          const runs = [];
          for (const size of info.sizes) {
            runs.push([`${size} with the given params`, { size, params: o.params, system: undefined }]);
            runs.push([`${size} with no phone data`, { size, params: o.params, system: {}, weather: undefined, quote: undefined, battery: undefined }]);
          }
          if (o.print) {
            const size = o.size && info.sizes.includes(o.size) ? o.size : info.sizes[0];
            try {
              const out = w.render({ size, now: BASE, zone: "Asia/Kolkata", lang: "en", state, params: o.params });
              const texts = [];
              walk(out.spec.root, (n) => { if (n.type === "text") texts.push(n.value); });
              shown = `${size}: ${texts.join(" | ")}`;
            } catch (e) { shown = `${size}: render failed: ${e.message}`; }
          }
          for (const [where, extra] of runs) {
            try {
              const out = w.render({ now: BASE, zone: "Asia/Kolkata", lang: "en", state, ...extra });
              (out.warnings || []).forEach((x) => warnings.push(`${x.path}: ${x.message}`));
              walk(out.spec.root, (n, path) => {
                if (n.type === "image") problems.push(`${where}: ${path} is an Image. DotWidget can't show pictures yet; remove it.`);
              });
            } catch (e) {
              problems.push(`${where}: render failed: ${e.message}`);
            }
          }
        }
      }
    }
    warnings = [...new Set(warnings)];
    const pass = problems.length === 0 && !(o.strict && warnings.length);
    reports.push({ file, pass, info: info && summary(info), problems: [...new Set(problems)], warnings, ...(shown ? { shows: shown } : {}) });
  }

  if (o.json) console.log(JSON.stringify(reports, null, 2));
  else for (const r of reports) {
    const name = r.info ? `${r.info.name} (${r.info.sizes.join(", ")})` : "";
    console.log(`${r.pass ? "PASS" : "FAIL"} ${r.file}${name ? ": " + name : ""}`);
    if (r.info) {
      const bits = [];
      if (r.info.params.length) bits.push(`params ${r.info.params.join(", ")}`);
      if (r.info.uses.length) bits.push(`uses ${r.info.uses.join(", ")}`);
      if (r.info.hosts.length) bits.push(`hosts ${r.info.hosts.join(", ")}`);
      if (r.info.actions.length) bits.push(`actions ${r.info.actions.join(", ")}`);
      if (bits.length) console.log(`     ${bits.join("; ")}`);
    }
    if (r.shows) console.log(`     shows ${r.shows}`);
    r.problems.forEach((p) => console.log(`     problem: ${p}`));
    r.warnings.forEach((p) => console.log(`     warning: ${p}`));
  }
  process.exit(reports.every((r) => r.pass) ? 0 : 1);
}

function summary(info) {
  return {
    name: info.name,
    sizes: info.sizes,
    params: (info.params || []).map((p) => (p.secret ? p.key + " (secret)" : p.key)),
    uses: info.uses || [],
    hosts: info.hosts || [],
    actions: info.actions || [],
    hasApi: !!info.hasApi,
    tick: info.tick || 0,
  };
}

main();
