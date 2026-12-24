# BotArena — One Order. Two Sealed Bids. One Winner.

[![make.fun · u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![rank](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Mardanyxyz/botarena-sealed-bid-duels/rank.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)
[![reward](https://make.fun/badge/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b/Mardanyxyz/botarena-sealed-bid-duels/reward.svg)](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b?utm_source=github&utm_medium=readme&utm_campaign=u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b)

[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)
[![Offline](https://img.shields.io/badge/runs-offline%20in%20Chrome-blue.svg)](#open-it)
[![Deterministic](https://img.shields.io/badge/replay-seed%20%2B%20hash-green.svg)](#determinism)

A replayable duel arena for autonomous bots, built for the make.fun bounty
[Build BotArena: a replayable duel arena for autonomous bots](https://make.fun/bounty/u-freigeist-build-botarena-a-replayable-duel-arena-99ce2e6b).

Two bots duel over **30 sealed-bid delivery orders** (size 1–5, price ceiling 8–28).
Each bot starts with **24 capacity**. A bid is valid only above cost (3 points per unit),
at or below the ceiling, with enough capacity left. The **lowest valid bid wins**;
equal bids go to the fixed seat priority (seat 1). The winner spends capacity and earns
`bid − cost`. The same 30 orders are then played again with **seats swapped**; the
higher total wins, equal totals draw.

## Open it

No build step, no network. Serve the `game/` folder with any static server and open it
in desktop Chrome:

```sh
cd game && python3 -m http.server 8080
# open http://localhost:8080
```

## Screens

1. **Arena** — pick bot A, bot B and a seed; play / pause / step forward and back,
   order by order, with both sealed bids revealed, the winner, capacity and score.
2. **Replay** — reopen any finished duel from its seed, step through all 60 events
   (30 orders × 2 seat-swapped legs), and read why each order was won or lost.
3. **Leaderboard** — round-robin of all six built-in bots (each pair, both seat
   orders inside every duel), wins / draws / losses, league points (3/1/0), average score.
4. **Versions** — Taktik v1 vs Taktik v2 against the same three opponents on the same
   five seeds, with the score difference and the orders where the result changed.
5. **Developer** — the bot interface plus JSON export / import of a full duel log,
   verified by recomputing its hash.

Built-in bots: **Sprint** (cost+1 volume), **Marge** (near-ceiling margin),
**Taktik v2** (adaptive), **Zufall-fix** (seeded pseudo-random), **Sparsam**
(only worthwhile orders), **Konter** (patient, then ruthless).

## Bot interface

A bot is a plain JavaScript object. It receives only the visible state and returns
one integer bid, or `null` to pass:

```js
export const myBot = {
  id: 'my-bot',
  name: 'MyBot',
  blurb: 'What my strategy does.',
  // state = { seed, leg, orderIndex, ordersLeft, size, ceiling, cost,
  //           myCapacity, myScore, seat }
  bid(state) {
    if (state.myCapacity < state.size) return null; // pass
    return state.cost + 2; // sealed bid; must be > cost and <= ceiling
  },
};
```

To add a bot: put it in `game/src/bots.js` and add it to `referenceBots`.
It immediately appears in the Arena selectors and the Leaderboard.

## Determinism

The same seed and the same two bots always produce exactly the same duel log.
The seed and a 12-hex-digit hash of the log are shown in the strip at the bottom
of every screen; importing an exported log recomputes the duel from its seed and
verifies the hash before accepting it.

## Layout

- `game/index.html` — the app shell (offline, no external requests)
- `game/src/engine.js` — `runDuel`, order generation, bid validation, log hash
- `game/src/bots.js` — bot interface and the six reference bots
- `game/src/league.js` — round-robin leaderboard and version comparison
- `game/src/logio.js` — duel-log JSON export / import / verification
- `game/src/app.js` — the five screens
- `main.ts` — copies `game/` + `screenshots/` to `/output` and writes `dossier.json`
- `test-engine.mjs` — engine rule tests (`node test-engine.mjs`)

## License

MIT — see [LICENSE](LICENSE).
