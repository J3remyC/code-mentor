# code-mentor

Make your AI coding tool **teach you to code instead of coding for you.** It explains concepts, breaks tasks into steps, and gives you snippets to type yourself. It never edits your files.

Works with Claude Code, Gemini CLI, Codex CLI, Cursor and GitHub Copilot.

## Install (needs Node.js 16+)

```bash
npx github:j3remyC/code-mentor
```

That auto-detects Claude Code, Gemini CLI and Codex CLI and installs globally. Or install the command permanently:

```bash
npm install -g github:j3remyC/code-mentor
code-mentor
```

### Options

| Command | What it does |
|---|---|
| `code-mentor --claude` | Claude Code skill at `~/.claude/skills/code-mentor/` |
| `code-mentor --gemini` | Block in `~/.gemini/GEMINI.md` |
| `code-mentor --codex` | Block in `~/.codex/AGENTS.md` |
| `code-mentor --all` | All three, even if not detected |
| `code-mentor --project [dir]` | `AGENTS.md`, `CLAUDE.md`, `GEMINI.md`, `.github/copilot-instructions.md`, `.cursor/rules/code-mentor.mdc` in a project |
| `code-mentor uninstall [options]` | Remove what was installed |

With `npx`, put the options after the repo name, e.g. `npx github:j3remyC/code-mentor --all`. Start a new session in your tool afterwards.

Existing instruction files are never overwritten; the tool adds a marked block and removes only that block on uninstall. Re-running is safe.

## Chat apps (ChatGPT, Gemini, etc.)

Paste `content/instructions.md` into Custom Instructions, a Project, a custom GPT or a Gem.

## License

MIT
