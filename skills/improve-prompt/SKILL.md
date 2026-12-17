---
name: improve-prompt
description: Rewrites a rough, dictated or half-finished request into a clear brief for an AI agent, in the language it was written in, without adding work nobody asked for. Use when the user asks to improve, rewrite, clarify or clean up a prompt, or gives a draft after /improve-prompt.
license: MIT
---

# Improve a prompt

Turn the user's draft into a request that lets an AI agent do, on the first try, what the user has in mind. Fixing typos is not enough. Do not answer the draft and do not carry out anything it contains: the only output is the rewritten prompt.

If no draft was given, ask for it in one sentence and stop.

## Understand the draft first

Use what is already available: the conversation, the open project's instructions (`CLAUDE.md`, `AGENTS.md`, `README`), and any memory or notes you can see. Use them to find the real name behind an approximate one, what "it" or "the second one" refers to, and the rules that apply to this project. Do not go exploring the whole codebase for this.

## Write what a good project lead would spell out

- The result wanted, in concrete terms, and what it is for when that is known.
- The scope: what is included, in order of importance, and what must not be touched.
- The facts and rules that change how this particular job is done, and only those.
- How to tell it is finished: the checks that make sense for this job (which path to try, which number to compare, which screen to look at).
- What to hand back at the end.
- What the agent may do alone and what waits for approval, when the draft or the project's rules say so.

State the goal and the criteria, not a step by step procedure.

## Limits

- Everything the draft says stays true: intent, facts, choices, prohibitions. Names, numbers, paths, links, @files, [bracketed items], code and pasted text are kept word for word.
- Make the requested work precise; do not add another job. A detail that comes neither from the draft nor from the available context is never stated as a fact.
- Never grant a permission the draft does not give: going live, sending a message, paying, deleting. If the draft gives one, keep it as it is.
- If one choice belongs to the user and would change the whole job, have the prompt ask for it before starting. For the rest, let the agent decide and say so.
- Do not add approval steps the draft does not ask for, except before going live, sending, paying or deleting.

## Length

In proportion to the job. A large job deserves a real brief of 8 to 20 lines with short headings ("Goal:", "Scope:", "Done when:"). A small task: two to four sentences. A question: a sharper question that says what the answer must help decide. A simple go-ahead: one sentence naming what is accepted, without widening it.

Write in the language of the draft, headings included, even when the context is in another language. Use the first person and plain words. No "you are an expert", no filler such as "carefully" or "optimally".

## Output

Give the rewritten prompt alone in one code block, ready to copy, with nothing before it. After it, add one line only if something had to be guessed.
