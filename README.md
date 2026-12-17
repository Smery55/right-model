# right-model

**The right Claude model and effort for each request, chosen for you.** A Claude Code mod: Haiku for a quick question, Opus for real work, and you always see what was picked.

[Français](docs/README.fr.md) · [Español](docs/README.es.md) · [Português](docs/README.pt.md) · [Deutsch](docs/README.de.md) · [日本語](docs/README.ja.md) · [한국어](docs/README.ko.md) · [简体中文](docs/README.zh.md)

![The bar above the prompt after three requests: Haiku at low effort for a question, Opus at high effort for a bug, Opus at very high effort for a large audit](assets/bar.png)

## Install

At the prompt of a Claude Code session in a terminal:

```
/plugin install right-model --marketplace Smery55/right-model
```

From a regular shell:

```
claude plugin install right-model --marketplace Smery55/right-model
```

In the desktop app: click **+** next to the prompt box, then **Plugins**, **Add marketplace** with `Smery55/right-model`, then **Add plugin**.

Then start a new conversation. Tested on Windows with Claude Code 2.1.319 and 2.1.345; also used on a Mac.

## What it does

- **Model**: chosen on the first request of a conversation. After that it can go up but never down, because switching models makes Claude reread the whole conversation. The model you picked in Claude's selector stays the ceiling, unless your request asks for a specific one.
- **Effort**: adjusted on every request.
- **Subagents**: each one gets its own model and effort, and Claude is encouraged to split large jobs.
- **Bar above the prompt**: shows the current model and effort. Click the dot to turn automatic selection on or off.
- **Lighter / Stronger**: correct the choice. The mod learns from your last 12 corrections.
- **✦ Improve**: rewrites your draft into a clear, complete request, using your project's instructions and the conversation. Nothing is ever sent for you, and **Undo** brings your text back.
- **`/right-model stats`**: what the mod changed over the last 30 days, counted against the model and effort you had picked.

In a terminal, press `ctrl+x` then `tab` to reach the bar with the keyboard.

## Your language

The interface follows your computer's language. 36 are included: Arabic, Bengali, Bulgarian, Catalan, Chinese (simplified and traditional), Croatian, Czech, Danish, Dutch, English, Finnish, French, German, Greek, Hebrew, Hindi, Hungarian, Indonesian, Italian, Japanese, Korean, Malay, Norwegian, Persian, Polish, Portuguese, Romanian, Russian, Slovak, Spanish, Swedish, Thai, Turkish, Ukrainian and Vietnamese. Any other language is translated once by Claude, then kept on your computer.

You can write your requests in any language. On a test of 144 requests in 18 languages (December 2026), Haiku sorted 142 as expected.

Spotted a clumsy translation? Each language is one block in [`hooks/textes.ts`](hooks/textes.ts), and corrections are welcome.

## Settings

Set them when you install, or later in `/config` in a terminal.

| Setting | Values |
| --- | --- |
| `profile` | `balanced` (default), `savings` for lighter models, `quality` for more thinking |
| `language` | `auto` (default) or a language code such as `fr`, `ja` or `pt` |

| Request | `savings` | `balanced` | `quality` |
| --- | --- | --- | --- |
| Quick question | Haiku, low | Haiku, low | Sonnet, low |
| Everyday task | Sonnet, medium | Opus, medium | Opus, high |
| Demanding work | Opus, medium | Opus, high | Opus, very high |
| Hard problem | Opus, high | Fable, very high | Fable, very high |

Subagents use lighter settings. The full table is in [`hooks/reglages.ts`](hooks/reglages.ts).

## The improve-prompt skill

The same rewriting is also available as a skill, for places where mods do not run. In Claude Code it comes with the mod: `/right-model:improve-prompt` followed by your draft. For other agents that read `SKILL.md` files:

```
npx skills add Smery55/right-model
```

## What it costs and what it reads

Everything goes through your own Claude Code session. There is no other server and no telemetry.

| When | Model called | What it receives |
| --- | --- | --- |
| Each request | Haiku | your request, the end of the previous answer, your last 12 corrections |
| Each subagent it configures | Haiku | the subagent's instructions, your last 12 corrections |
| **Improve** | Opus, or Sonnet if Opus is not available | your draft, the end of the conversation, `CLAUDE.md` and the project's memory index (`MEMORY.md`) if they exist |
| Once, if your language is not included | Sonnet | the interface texts |

These calls count toward your usage. Sorting a request takes about a second.

On your computer, the mod keeps:

- a log in `~/.claude/right-model/journal/` (or under `CLAUDE_CONFIG_DIR` if you set it): model, effort, duration and tokens of each turn, never the text of your requests. It is also written while automatic selection is off;
- if your language is not included, its translation;
- your last 12 corrections, with the first 300 characters of each corrected request.

On a Mac, it runs `/usr/bin/defaults read -g AppleLanguages` when a session starts, to know your language. It runs no other command.

If the sorting fails or takes more than 8 seconds, your request goes out with the model and effort you picked.

## Turn it off or remove it

- For the current conversation: `/right-model`, or click the dot.
- For good: `claude plugin uninstall right-model`

## Develop

Run the tests with `claude plugin test .` and the checks with `claude plugin validate .`

The code comments and the instructions given to the models are in French; they work in every language tested.

## License

MIT
