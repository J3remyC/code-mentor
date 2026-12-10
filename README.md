# code-mentor

Make your AI coding tool **teach you to code instead of coding for you.** It explains concepts, breaks tasks into steps, and gives you snippets to type yourself. It never edits your files.

Works with Claude Code, Gemini CLI, Codex CLI, OpenCode, Junie (JetBrains), Cursor, GitHub Copilot, Windsurf and Cline.

## Install (needs Node.js 16+)

Replace `YOUR_USERNAME` with the GitHub account hosting this repo.

```bash
<<<<<<< HEAD
npx github:YOUR_USERNAME/code-mentor
```

That opens an interactive menu. Or install the command permanently:

```bash
npm install -g github:YOUR_USERNAME/code-mentor
=======
npm install -g github:j3remyC/code-mentor
>>>>>>> f3f10c6fb1da32aa19854e17bca36f4c31e0b0d5
code-mentor
```

### Interactive menu

Run `code-mentor` with no options in a terminal and pick what you want:

```
Install for which tools?  (↑/↓ move, space select, a all, enter confirm)
 ❯ ◉ Claude Code detected
   ○ Gemini CLI
   ○ Codex CLI
   ○ OpenCode
   ○ Junie (JetBrains) project only
   ○ Cursor project only
   ○ GitHub Copilot project only
   ○ Windsurf project only
   ○ Cline project only
```

Then choose **Global** (all projects), **This project** (current folder) or **Both**. Tools detected on your machine are pre-selected. To remove it, run `code-mentor uninstall` and pick the same way.

### Flags (skip the menu)

| Flag | Meaning |
|---|---|
| `--claude --gemini --codex --opencode --junie --cursor --copilot --windsurf --cline` | choose tools |
| `--all` | every tool |
| `--global` | user-wide (Claude Code, Gemini CLI, Codex CLI, OpenCode) |
| `--project [dir]` | into a project folder (default: current directory) |
| `-y` | no menu, use detected tools |

Examples: `code-mentor --claude --global`, `code-mentor --cursor --copilot --project`, `npx github:YOUR_USERNAME/code-mentor uninstall --all --project`.

Existing instruction files are never overwritten: the tool adds a marked block and removes only that block on uninstall. Re-running is safe. Start a new session in your tool afterwards.

| Tool | Global location | Project location |
|---|---|---|
| Claude Code | `~/.claude/skills/code-mentor/` | `.claude/skills/code-mentor/` |
| Gemini CLI | `~/.gemini/GEMINI.md` | `GEMINI.md` |
| Codex CLI | `~/.codex/AGENTS.md` | `AGENTS.md` |
| OpenCode | `~/.config/opencode/AGENTS.md` | `AGENTS.md` |
| Junie (JetBrains) | - | `.junie/AGENTS.md` if it exists, otherwise `AGENTS.md` |
| Cursor | - | `.cursor/rules/code-mentor.mdc` |
| GitHub Copilot | - | `.github/copilot-instructions.md` |
| Windsurf | - | `.windsurf/rules/code-mentor.md` |
| Cline | - | `.clinerules/code-mentor.md` |

## Chat apps (ChatGPT, Gemini, etc.)

Paste `content/instructions.md` into Custom Instructions, a Project, a custom GPT or a Gem.

## License

MIT
