# 👾 Token Goblin

A little creature that lives on your desktop and reacts, in real time, to what your
Claude Code session is actually burning.

It reads the session transcripts Claude Code already writes to disk, so the numbers are
real — exact model, exact token breakdown including cache reads and writes, exact cost.
Then it throws the numbers away and shows you a blob instead: it glows when the burn rate
climbs, puts on a lab coat and glasses when you enter plan mode, gets round as the context
window fills up, and falls asleep when you stop typing. Hover it and it holds up a little
sign with the actual figures.

You can also just poke it. It doesn't like that.

> **Status: early.** The transcript reader and the character rig are being built in the
> open. Not yet usable as a released app.

## Why

`/cost` tells you what a session cost after you ask. A status line tells you a number you
stop seeing after a day. A goblin that starts sweating is hard to ignore, and it turns out
that's the useful part.

## How it works

Claude Code writes one JSONL file per session under `~/.claude/projects/`. Every assistant
turn in that file carries the model ID and a full usage breakdown. Token Goblin tails those
files, prices each turn against the current per-model rates (including the 1.25×/2× cache
write and 0.1× cache read multipliers), and derives a burn rate over a sliding window.

Claude Code hooks provide the fast path for state changes — plan mode, tool calls, and
turn completion arrive in milliseconds rather than being inferred from file writes.

Nothing leaves your machine.

## Development

```sh
npm install
npm run dev        # launches the overlay with hot reload
npm test           # pricing and parser unit tests
npm run typecheck
GOBLIN_DEBUG=1 npm run dev   # trace window lifecycle and renderer console
```

> **If you develop inside VS Code, Cursor, or Claude Code:** their integrated terminals
> export `ELECTRON_RUN_AS_NODE=1`, which makes any child Electron boot as plain Node — no
> window, and `require('electron')` returns the npm helper package instead of the built-in
> module. `npm run dev` and `npm start` go through `scripts/electron-env.mjs`, which strips
> the variable. If you invoke `electron` directly, unset it yourself.

## Roadmap

- [x] Transparent, click-through overlay window with a draggable blob
- [ ] Transcript watcher, pricing engine, burn-rate tracking
- [ ] Claude Code hook integration (plan mode, tool use, turn end)
- [ ] Full character rig: states, expressions, props, reactions
- [ ] Subscription mode — show share of the 5-hour limit instead of €
- [ ] Cost history dashboard, budget alerts, skins (Pro)
- [ ] Signed macOS build, Windows build

## Licence

MIT
