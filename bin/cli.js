#!/usr/bin/env node
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");
const readline = require("readline");

const BEGIN = "<!-- code-mentor:begin -->";
const END = "<!-- code-mentor:end -->";
const SKILL = fs.readFileSync(path.join(__dirname, "..", "content", "SKILL.md"), "utf8");
const INSTR = fs.readFileSync(path.join(__dirname, "..", "content", "instructions.md"), "utf8");
const home = os.homedir();

// kind: "skill"  = a SKILL.md folder
//       "block"  = a marked block appended to a shared instructions file (safe for existing content)
//       "file"   = a dedicated rules file owned by this tool (optional frontmatter)
const TARGETS = [
  { id: "claude",   flag: "--claude",   label: "Claude Code",     kind: "skill", global: [".claude", "skills", "code-mentor"], project: [".claude", "skills", "code-mentor"], detect: ["claude", ".claude"] },
  { id: "gemini",   flag: "--gemini",   label: "Gemini CLI",      kind: "block", global: [".gemini", "GEMINI.md"], project: ["GEMINI.md"], detect: ["gemini", ".gemini"] },
  { id: "codex",    flag: "--codex",    label: "Codex CLI",       kind: "block", global: [".codex", "AGENTS.md"], project: ["AGENTS.md"], detect: ["codex", ".codex"] },
  { id: "opencode", flag: "--opencode", label: "OpenCode",        kind: "block", global: [".config", "opencode", "AGENTS.md"], project: ["AGENTS.md"], detect: ["opencode", path.join(".config", "opencode")] },
  { id: "junie",    flag: "--junie",    label: "Junie (JetBrains)", kind: "block", global: null, project: ["AGENTS.md"],
    // Junie uses .junie/AGENTS.md exclusively when it exists, else the root AGENTS.md.
    resolve: root => exists(path.join(root, ".junie", "AGENTS.md")) ? path.join(root, ".junie", "AGENTS.md") : path.join(root, "AGENTS.md"),
    extra: root => [path.join(root, ".junie", "AGENTS.md"), path.join(root, "AGENTS.md")], detect: [".junie"] },
  { id: "cursor",   flag: "--cursor",   label: "Cursor",          kind: "file",  global: null, project: [".cursor", "rules", "code-mentor.mdc"], fm: "---\ndescription: Programming mentor mode for students learning to code\nalwaysApply: true\n---\n\n", detect: [".cursor"] },
  { id: "copilot",  flag: "--copilot",  label: "GitHub Copilot",  kind: "block", global: null, project: [".github", "copilot-instructions.md"], detect: [] },
  { id: "windsurf", flag: "--windsurf", label: "Windsurf",        kind: "file",  global: null, project: [".windsurf", "rules", "code-mentor.md"], fm: "---\ntrigger: always_on\n---\n\n", detect: [".codeium", ".windsurf"] },
  { id: "cline",    flag: "--cline",    label: "Cline",           kind: "file",  global: null, project: [".clinerules", "code-mentor.md"], fm: "", detect: [] },
];

const HELP = `code-mentor - make your AI teach you to code instead of coding for you

Usage: code-mentor [install|uninstall] [options]

With no options in a terminal, an interactive menu lets you choose which
tools to install into and whether to install globally or into a project.

Tools:    ${TARGETS.map(t => t.flag).join(" ")}  --all
Scope:    --global            user-wide (Claude Code, Gemini CLI, Codex CLI, OpenCode)
          --project [dir]     into a project folder (default: current directory)
Other:    -y, --yes           skip the menu and use detected tools
          -h, --help          show this help

Tools with no global location (Junie, Cursor, Copilot, Windsurf, Cline) always install into a project.`;

// ---------- file helpers ----------
const readIf = f => { try { return fs.readFileSync(f, "utf8"); } catch { return null; } };
const exists = p => fs.existsSync(p);

function stripBlock(text) {
  const s = text.indexOf(BEGIN), e = text.indexOf(END);
  if (s === -1 || e === -1 || e < s) return text;
  return (text.slice(0, s) + text.slice(e + END.length)).replace(/\n{3,}/g, "\n\n");
}
function putBlock(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const cur = stripBlock(readIf(file) || "").replace(/\s+$/, "");
  fs.writeFileSync(file, (cur ? cur + "\n\n" : "") + BEGIN + "\n" + INSTR + "\n" + END + "\n");
  console.log("  installed: " + file);
}
function dropBlock(file) {
  const cur = readIf(file);
  if (cur === null || !cur.includes(BEGIN)) return;
  const rest = stripBlock(cur);
  if (rest.trim()) fs.writeFileSync(file, rest.trim() + "\n"); else fs.rmSync(file, { force: true });
  console.log("  removed:   " + file);
}
function hasCmd(cmd) {
  const exts = process.platform === "win32" ? ["", ".exe", ".cmd", ".bat", ".ps1"] : [""];
  return (process.env.PATH || "").split(path.delimiter).some(d => exts.some(x => exists(path.join(d, cmd + x))));
}
function isDetected(t) {
  return t.detect.some(d => (d === t.id || /^[a-z]+$/.test(d)) && !d.startsWith(".") ? hasCmd(d) || exists(path.join(home, d)) : exists(path.join(home, d)));
}

function targetPath(t, scope, root) {
  if (scope === "global") return path.join(home, ...t.global);
  return t.resolve ? t.resolve(root) : path.join(root, ...t.project);
}

function apply(t, scope, root, uninstall) {
  if (uninstall && scope === "project" && t.extra) { t.extra(root).forEach(f => dropBlock(f)); return; }
  const target = targetPath(t, scope, root);
  if (t.kind === "skill") {
    if (uninstall) { if (exists(target)) { fs.rmSync(target, { recursive: true, force: true }); console.log("  removed:   " + target); } }
    else { fs.mkdirSync(target, { recursive: true }); fs.writeFileSync(path.join(target, "SKILL.md"), SKILL); console.log("  installed: " + path.join(target, "SKILL.md")); }
  } else if (t.kind === "block") {
    uninstall ? dropBlock(target) : putBlock(target);
  } else {
    if (uninstall) { if (exists(target)) { fs.rmSync(target, { force: true }); console.log("  removed:   " + target); } }
    else { fs.mkdirSync(path.dirname(target), { recursive: true }); fs.writeFileSync(target, t.fm + INSTR); console.log("  installed: " + target); }
  }
}

// ---------- tiny interactive menus (no dependencies) ----------
const C = { dim: s => `\x1b[2m${s}\x1b[0m`, cyan: s => `\x1b[36m${s}\x1b[0m`, green: s => `\x1b[32m${s}\x1b[0m`, bold: s => `\x1b[1m${s}\x1b[0m` };

function menu({ title, help, items, multi }) {
  return new Promise(resolve => {
    const state = items.map(i => !!i.checked);
    let cur = 0, drawn = 0;
    const draw = () => {
      if (drawn) process.stdout.write(`\x1b[${drawn}A\x1b[0J`);
      const lines = [C.bold(title) + "  " + C.dim(help)];
      items.forEach((it, i) => {
        const pointer = i === cur ? C.cyan("❯") : " ";
        const box = multi ? (state[i] ? C.green("◉") : "○") : (i === cur ? C.green("●") : "○");
        const label = i === cur ? C.cyan(it.label) : it.label;
        lines.push(` ${pointer} ${box} ${label}${it.hint ? " " + C.dim(it.hint) : ""}`);
      });
      process.stdout.write(lines.join("\n") + "\n");
      drawn = lines.length;
    };
    readline.emitKeypressEvents(process.stdin);
    process.stdin.setRawMode(true); process.stdin.resume();
    const done = value => {
      process.stdin.setRawMode(false); process.stdin.pause(); process.stdin.removeListener("keypress", onKey);
      resolve(value);
    };
    const onKey = (str, key) => {
      if (!key) return;
      if (key.ctrl && key.name === "c") { process.stdout.write("\n"); process.exit(130); }
      if (key.name === "up" || key.name === "k") cur = (cur + items.length - 1) % items.length;
      else if (key.name === "down" || key.name === "j") cur = (cur + 1) % items.length;
      else if (multi && key.name === "space") state[cur] = !state[cur];
      else if (multi && str === "a") { const all = state.every(Boolean); state.fill(!all); }
      else if (key.name === "return") {
        if (multi) { return done(items.map((_, i) => i).filter(i => state[i])); }
        return done(cur);
      }
      draw();
    };
    process.stdin.on("keypress", onKey);
    draw();
  });
}

// ---------- main ----------
async function main(argv) {
  let uninstall = false, yes = false, scopeFlag = null, projDir = null;
  const picked = new Set();
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const t = TARGETS.find(x => x.flag === a);
    if (a === "-h" || a === "--help" || a === "help") { console.log(HELP); return 0; }
    else if (a === "uninstall") uninstall = true;
    else if (a === "install") { /* default */ }
    else if (t) picked.add(t.id);
    else if (a === "--all") TARGETS.forEach(x => picked.add(x.id));
    else if (a === "--global") scopeFlag = "global";
    else if (a === "--project") { scopeFlag = "project"; if (argv[i + 1] && !argv[i + 1].startsWith("-")) projDir = argv[++i]; }
    else if (a === "-y" || a === "--yes") yes = true;
    else { console.error("Unknown option: " + a + "\n\n" + HELP); return 1; }
  }

  const interactive = process.stdin.isTTY && process.stdout.isTTY && picked.size === 0 && !yes;
  let chosen, scope = scopeFlag;
  const verb = uninstall ? "Uninstall" : "Install";

  if (interactive) {
    console.log("\n" + C.bold("code-mentor") + " - your AI teaches you to code instead of coding for you\n");
    const idx = await menu({
      title: `${verb} for which tools?`, help: "(↑/↓ move, space select, a all, enter confirm)", multi: true,
      items: TARGETS.map(t => {
        const det = isDetected(t);
        return { label: t.label, checked: det, hint: (det ? "detected" : "") + (t.global ? "" : (det ? ", " : "") + "project only") };
      }),
    });
    chosen = idx.map(i => TARGETS[i]);
    if (!chosen.length) { console.log("Nothing selected."); return 0; }
    if (!scope && chosen.some(t => t.global)) {
      const s = await menu({
        title: "Where?", help: "(↑/↓ move, enter confirm)", multi: false,
        items: [
          { label: "Global", hint: "all your projects (Claude Code, Gemini CLI, Codex, OpenCode)", checked: true },
          { label: "This project", hint: "current folder: " + process.cwd() },
          { label: "Both" },
        ],
      });
      scope = ["global", "project", "both"][s];
    }
    console.log();
  } else {
    if (picked.size) chosen = TARGETS.filter(t => picked.has(t.id));
    else if (scope === "project") chosen = TARGETS.slice();
    else chosen = TARGETS.filter(t => t.global && isDetected(t));
    if (!chosen.length) { console.error("No supported tool detected. Run in a terminal for the menu, or pass flags (see --help)."); return 1; }
  }

  const root = path.resolve(projDir || ".");
  const doneKeys = new Set();
  console.log(uninstall ? "Uninstalling code-mentor..." : "Installing code-mentor...");
  for (const t of chosen) {
    const scopes = [];
    const s = scope || (t.global ? "global" : "project");
    if (s === "both") { if (t.global) scopes.push("global"); scopes.push("project"); }
    else if (s === "global") scopes.push(t.global ? "global" : "project");
    else scopes.push("project");
    for (const sc of scopes) {
      const key = t.kind + ":" + targetPath(t, sc, root);
      if (doneKeys.has(key)) continue; // e.g. Codex and OpenCode share project AGENTS.md
      doneKeys.add(key);
      apply(t, sc, root, uninstall);
    }
  }
  console.log("Done. Start a new session in your tool for it to take effect.");
  return 0;
}

main(process.argv.slice(2)).then(c => { process.exitCode = c; }, e => { console.error(e); process.exitCode = 1; });
