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
- **`/right-model improve`** followed by your draft: the same rewriting, from the very first message. The desktop app keeps the buttons of the bar inactive until a conversation has started.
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

## Exactly what it does on your computer

**Files it writes.** Only its log, one file per conversation in `~/.claude/right-model/journal/` (or `$CLAUDE_CONFIG_DIR/right-model/journal/`). Only the mod reads them, for `/right-model stats`. It never writes a build, start-up, settings or instructions file: it reads `CLAUDE.md` and `MEMORY.md` for **Improve**, and never changes them.

**Programs it starts.** One, on a Mac only: `/usr/bin/defaults read -g AppleLanguages`, once per session, because Claude Code reports `en-US` there whatever the system language is. Nowhere else does it start a program, and it never runs a shell.

**What it reads and where that goes.** It reads your request, the end of the conversation, your draft when you click **Improve**, and the files named above. All of it goes to one place: Claude models, through Claude Code's own model call, on your account, as listed in the table above. It makes no other network request.

**What it changes in each turn.**

- The model and the effort of your turns. The model you picked is the ceiling, unless you click **Stronger**.
- The model and the effort of `general-purpose`, `Explore` and `Plan` subagents. It leaves a subagent alone when the call sets its model or effort, and never gives it a stronger model than its parent's.
- When a job looks like it splits into independent parts, it adds one note to your request saying so, and leaves the decision to Claude. The note says to keep decisions, deployments and anything that needs your approval in the main conversation.
- It never changes the text of your request, Claude's replies or tool calls, and it adds no tool call. It reads Agent tool calls only to see whether they set an effort.
- It adds one command, `/right-model`, and the row above the prompt.

## Turn it off or remove it

- For the current conversation: `/right-model`, or click the dot.
- For good: `claude plugin uninstall right-model`

## Develop

Run the tests with `claude plugin test .` and the checks with `claude plugin validate .`

The code comments and the instructions given to the models are in French; they work in every language tested.

## License

MIT
