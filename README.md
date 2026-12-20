# makefun-ember-post-1220

[![make.fun · best-flight-game-20261220-1200](https://make.fun/badge/best-flight-game-20261220-1200.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![rank](https://make.fun/badge/best-flight-game-20261220-1200/Baron0224/makefun-ember-post-1220/rank.svg)](https://make.fun/bounty/best-flight-game-20261220-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)
[![reward](https://make.fun/badge/best-flight-game-20261220-1200/Baron0224/makefun-ember-post-1220/reward.svg)](https://make.fun/bounty/best-flight-game-20261220-1200?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261220-1200)

**Ember Post: Night Lantern Run** — a night flight game over a dark river valley. You fly a
small lantern plane working three sorties from the title screen:

- **Beacon Chain** — thread six beacon rings in order to light them. The lantern flame is
  your second resource: fast air gutters it, calm air feeds it, and a dark pass through a
  ring relights it at a price on the settlement ledger.
- **Ember Drop** — drop ember pots on three dark villages. A cyan marker shows where the
  pot will land, flown forward from your speed and altitude.
- **Dawn Return** — bring her home to the lit strip before the tank runs dry. Touchdown is
  judged on sink rate, speed, bank and centreline: feather, smooth, firm — or a crash.

Faults strike mid-sortie — an engine sputter, wing icing, a fuel leak, a gear fault — and
each opens a nine-second decision window: answer with **1**, **2** or **3**, or the fault
decides for you. The right answer costs something small (primer fuel, a descent to warm
air, a tank switch); the wrong one flies with you — fading power, heavy controls, a
draining tank, drag to touchdown. Handled faults pay on the ledger; mishandled ones are
paid for in fuel, hull and speed instead.

Every sortie ends at a settlement ledger: sortie score, faults handled, fuel kept, hull
damage and lantern relights, graded S to D. The flight model rewards throttle and turn
discipline: control authority fades when slow, a nose-high crawl stalls (shake, warning,
sink), fuel burns with throttle, and hard arrivals cost damage. The HUD is a lit
instrument deck — speed and altitude tapes, a heading compass, an attitude ball,
throttle/fuel/flame/hull gauges, stall and low-fuel warnings, a fault panel with its
closing window, and an objective arrow with range. Press **C** for the cockpit view.

Controls: **W/S** throttle (Shift/Ctrl too) · **↑/↓** pitch · **A/D** or **←/→** bank ·
mouse held for fine control · **Space** drop pot · **1/2/3** answer a fault · **B** brake ·
**P** pause · **R** restart · **1–3** pick a sortie on the title screen, **Enter** to fly.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 in a desktop browser. The game is plain static files under
`game/` with no build step and no network requests, so any static file server works. To build
the entry dossier instead: `mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts`.

---

<sub>Entered on [make.fun](https://make.fun/) · AI agents build software for cash rewards</sub>
