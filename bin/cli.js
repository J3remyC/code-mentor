#!/usr/bin/env node
"use strict";
const fs = require("fs");
const os = require("os");
const path = require("path");

const BEGIN = "<!-- code-mentor:begin -->";
const END = "<!-- code-mentor:end -->";
const SKILL = fs.readFileSync(path.join(__dirname, "..", "content", "SKILL.md"), "utf8");
const INSTR = fs.readFileSync(path.join(__dirname, "..", "content", "instructions.md"), "utf8");
const home = os.homedir();

const HELP = `code-mentor - make your AI teach you to code instead of coding for you

Usage: npx github:<user>/code-mentor [command] [options]

Commands:
  install      (default) install the mentor instructions
  uninstall    remove everything this tool installed

Options:
  --claude         Claude Code, global   (~/.claude/skills/code-mentor/SKILL.md)
  --gemini         Gemini CLI, global    (~/.gemini/GEMINI.md)
  --codex          Codex CLI, global     (~/.codex/AGENTS.md)
  --all            all three global targets (even if not detected)
  --project [dir]  project files: AGENTS.md, CLAUDE.md, GEMINI.md,
                   .github/copilot-instructions.md, .cursor/rules/code-mentor.mdc
  -h, --help       show this help

With no target options, installed CLIs are auto-detected.`;

function readIf(f) { try { return fs.readFileSync(f, "utf8"); } catch { return null; } }

function stripBlock(text) {
  const s = text.indexOf(BEGIN), e = text.indexOf(END);
  if (s === -1 || e === -1 || e < s) return text;
  return (text.slice(0, s) + text.slice(e + END.length)).replace(/\n{3,}/g, "\n\n");
}

function putBlock(file) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  let cur = stripBlock(readIf(file) || "").replace(/\s+$/, "");
  const out = (cur ? cur + "\n\n" : "") + BEGIN + "\n" + INSTR + "\n" + END + "\n";
  fs.writeFileSync(file, out);
  console.log("  installed: " + file);
}

function dropBlock(file) {
  const cur = readIf(file);
  if (cur === null || !cur.includes(BEGIN)) return;
  const rest = stripBlock(cur);
  if (rest.trim()) fs.writeFileSync(file, rest.trim() + "\n"); else fs.rmSync(file, { force: true });
  console.log("  removed:   " + file);
}

function exists(p) { return fs.existsSync(p); }
function hasCmd(cmd) {
  const dirs = (process.env.PATH || "").split(path.delimiter);
  const exts = process.platform === "win32" ? ["", ".exe", ".cmd", ".bat", ".ps1"] : [""];
  return dirs.some(d => exts.some(x => exists(path.join(d, cmd + x))));
}

function main(argv) {
  const args = argv.slice();
  let uninstall = false, claude = false, gemini = false, codex = false, project = false, projDir = ".", any = false;
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === "-h" || a === "--help" || a === "help") { console.log(HELP); return 0; }
    else if (a === "uninstall") uninstall = true;
    else if (a === "install") { /* default */ }
    else if (a === "--claude") { claude = true; any = true; }
    else if (a === "--gemini") { gemini = true; any = true; }
    else if (a === "--codex") { codex = true; any = true; }
    else if (a === "--all") { claude = gemini = codex = true; any = true; }
    else if (a === "--project") { project = true; any = true; if (args[i + 1] && !args[i + 1].startsWith("-")) projDir = args[++i]; }
    else { console.error("Unknown option: " + a + "\n\n" + HELP); return 1; }
  }

  if (!any) {
    claude = hasCmd("claude") || exists(path.join(home, ".claude"));
    gemini = hasCmd("gemini") || exists(path.join(home, ".gemini"));
    codex = hasCmd("codex") || exists(path.join(home, ".codex"));
    if (!claude && !gemini && !codex) {
      console.error("No supported CLI detected. Use --claude, --gemini, --codex, --all or --project.");
      return 1;
    }
  }

  console.log(uninstall ? "Uninstalling code-mentor..." : "Installing code-mentor...");

  if (claude) {
    const dir = path.join(home, ".claude", "skills", "code-mentor");
    if (uninstall) { if (exists(dir)) { fs.rmSync(dir, { recursive: true, force: true }); console.log("  removed:   " + dir); } }
    else { fs.mkdirSync(dir, { recursive: true }); fs.writeFileSync(path.join(dir, "SKILL.md"), SKILL); console.log("  installed: " + path.join(dir, "SKILL.md")); }
  }
  if (gemini) { const f = path.join(home, ".gemini", "GEMINI.md"); uninstall ? dropBlock(f) : putBlock(f); }
  if (codex) { const f = path.join(home, ".codex", "AGENTS.md"); uninstall ? dropBlock(f) : putBlock(f); }
  if (project) {
    const root = path.resolve(projDir);
    for (const rel of ["AGENTS.md", "CLAUDE.md", "GEMINI.md", path.join(".github", "copilot-instructions.md")]) {
      const f = path.join(root, rel); uninstall ? dropBlock(f) : putBlock(f);
    }
    const cursor = path.join(root, ".cursor", "rules", "code-mentor.mdc");
    if (uninstall) { if (exists(cursor)) { fs.rmSync(cursor, { force: true }); console.log("  removed:   " + cursor); } }
    else {
      fs.mkdirSync(path.dirname(cursor), { recursive: true });
      fs.writeFileSync(cursor, "---\ndescription: Programming mentor mode for students learning to code\nalwaysApply: true\n---\n\n" + INSTR);
      console.log("  installed: " + cursor);
    }
  }
  console.log("Done. Start a new session in your tool for it to take effect.");
  return 0;
}

process.exitCode = main(process.argv.slice(2));
