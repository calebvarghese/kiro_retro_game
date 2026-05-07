# Design Document: Shock Ability

## Overview

The Shock Ability is a single-use player power that freezes all active enemy fireballs in place and suppresses enemy shooting for 5 seconds. It is activated by pressing the C key and is available once per session, resetting when `initGame()` is called.

The feature is implemented entirely in `game.js` and `index.html`, consistent with the project's zero-dependency, zero-build architecture. All new state lives in a dedicated `// ── Shock Ability ───` section. The ability integrates with the existing `fireballs` array, `updateEnemies(ts)`, `updateFireballs()`, `drawFireballs()`, `updateHUD()`, and the `loop(ts)` main game loop.

---

## Architecture

The feature touches four areas of the existing codebase:

1. **State** — two new variables (`shockUsed`, `shockTimer`) added in the Shock Ability section and reset in `initGame()`.
2. **Input** — a `KeyC` check added inside `updatePlayer()` (where all other key handling already lives).
3. **Game logic** — guard clauses added to `updateEnemies(ts)` and `updateFireballs()` to suppress shooting and skip movement for frozen fireballs; expiry cleanup added to both.
4. **Rendering** — `drawFireballs()` branches on `fb.vx === 0` to draw frozen fireballs in blue-white; a new `drawShockFlash()` helper draws the purple canvas overlay; `updateHUD()` and the HTML HUD span reflect ability state.

No new files are created. No external libraries are introduced.

```mermaid
flowchart TD
    A[keydown C] --> B{shockUsed === false\nAND gameState === 'playing'?}
    B -- No --> C[No effect]
    B -- Yes --> D[Set shockUsed = true\nSet shockTimer = ts\nSet all fb.vx = 0\nspawnParticles purple\nSet shockFlashFrames = 6]
    D --> E[updateHUD — dim indicator]

    F[loop ts] --> G[updateEnemies ts]
    G --> H{ts - shockTimer < 5000?}
    H -- Yes --> I[Skip shoot check]
    H -- No --> J[Normal shoot check]

    F --> K[updateFireballs]
    K --> L{fb.vx === 0?}
    L -- Yes --> M[Skip fb.x += fb.vx\nStill check collisions]
    L -- No --> N[Normal movement]
    K --> O{ts - shockTimer >= 5000\nAND shockUsed?}
    O -- Yes --> P[Remove all fb where vx === 0]

    F --> Q[drawFireballs]
    Q --> R{fb.vx === 0?}
    R -- Yes --> S[Draw blue-white, opacity 0.5]
    R -- No --> T[Draw normal red]

    F --> U[drawShockFlash]
    U --> V{shockFlashFrames > 0?}
    V -- Yes --> W[Draw purple overlay\nDecrement shockFlashFrames]
```

---

## Components and Interfaces

### New State Variables

```js
// ── Shock Ability ───────────────────────────────────────────────────────────
let shockUsed        = false;  // Ability_Used_Flag — true once consumed this session
let shockTimer       = 0;      // DOMHighResTimeStamp recorded at activation
let shockFlashFrames = 0;      // Countdown for purple canvas flash (frames remaining)
```

`shockTimer` is only meaningful when `shockUsed === true`. It uses the same `ts` (DOMHighResTimeStamp from `requestAnimationFrame`) as `updateEnemies`, so the expiry check `ts - shockTimer >= 5000` is consistent with the existing shoot-timer logic.

### `initGame()` reset

```js
shockUsed        = false;
shockTimer       = 0;
shockFlashFrames = 0;
```

Called before `updateHUD()` so the HUD indicator is already in the ready state on the first frame.

### Activation (inside `updatePlayer()`)

```js
// Shock ability — C key
if (keys['KeyC'] && !shockUsed && gameState === 'playing') {
  shockUsed        = true;
  shockTimer       = ts;          // ts passed into updatePlayer via loop(ts)
  shockFlashFrames = 6;
  for (const fb of fireballs) fb.vx = 0;
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#790ECB');
  updateHUD();
}
```

`updatePlayer()` currently receives no arguments; `ts` will be threaded through from `loop(ts)` (same pattern already used for `updateEnemies(ts)`).

### `updateEnemies(ts)` — shoot suppression

```js
// Inside the shoot-check block, before the existing timer comparison:
if (shockUsed && ts - shockTimer < 5000) continue; // suppressed during Shock_Duration
```

This is a single guard added at the top of the per-enemy loop body, after the proximity check. No other changes to `updateEnemies`.

### `updateFireballs()` — freeze and expiry

Two changes:

1. **Skip movement for frozen fireballs** — the existing `fb.x += fb.vx` line already becomes a no-op when `fb.vx === 0`, so no code change is needed for movement suppression. The particle trail (`spawnParticles`) is also skipped for frozen fireballs to avoid visual noise.

2. **Expiry removal** — after the per-fireball loop, a cleanup pass removes all frozen fireballs once the duration has elapsed:

```js
// After the main fireball loop in updateFireballs():
if (shockUsed && ts - shockTimer >= 5000) {
  for (let i = fireballs.length - 1; i >= 0; i--) {
    if (fireballs[i].vx === 0) fireballs.splice(i, 1);
  }
}
```

`updateFireballs()` currently receives no `ts` argument; it will be updated to accept `ts` (passed from `loop(ts)`).

### `drawFireballs()` — frozen visual style

```js
if (fb.vx === 0) {
  // Frozen fireball — blue-white, reduced opacity
  ctx.save();
  ctx.globalAlpha = 0.5;
  ctx.shadowColor = '#aaddff';
  ctx.shadowBlur  = 14;
  ctx.fillStyle   = '#aaddff';
  ctx.beginPath();
  ctx.arc(px, fb.y - camera.y, 7, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
} else {
  // Normal fireball — existing red rendering
  ...
}
```

### `drawShockFlash()` — purple canvas overlay

New helper, called from `loop(ts)` immediately after `drawBackground()`:

```js
function drawShockFlash() {
  if (shockFlashFrames <= 0) return;
  ctx.fillStyle = 'rgba(121, 14, 203, 0.25)'; // #790ECB at ~25% opacity
  ctx.fillRect(0, 0, W, H);
  shockFlashFrames--;
}
```

Duration: 6 frames (~100 ms at 60 FPS), within the required 4–8 frame range.

### HUD indicator — `index.html`

A new `<span>` element added to the HUD bar:

```html
<div>SHOCK: <span id="shock-display">C</span></div>
```

The existing `#hud span { color: #790ECB; font-weight: bold; }` rule already styles it in the ready (purple) state. `updateHUD()` switches the color to `#444` when `shockUsed` is true:

```js
shockDisplay.style.color = shockUsed ? '#444' : '#790ECB';
```

A new `const shockDisplay = document.getElementById('shock-display');` is added alongside the other HUD refs at the top of `game.js`.

---

## Data Models

No new data structures are introduced. The feature reuses the existing `fireballs` array entry shape:

```js
// Existing fireball shape (unchanged)
{ x, y, vx, vy, spawnX }
```

The frozen state is encoded directly in the existing `vx` field: `vx === 0` means frozen. This avoids adding a new property and keeps the detection check to a single comparison.

New scalar state:

| Variable          | Type      | Initial | Reset in `initGame()` |
|-------------------|-----------|---------|----------------------|
| `shockUsed`       | `boolean` | `false` | `false`              |
| `shockTimer`      | `number`  | `0`     | `0`                  |
| `shockFlashFrames`| `number`  | `0`     | `0`                  |

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Shock ability is single-use per session

*For any* sequence of C key presses during a session, the shock ability SHALL activate at most once. After the first activation, all subsequent C key presses SHALL produce no change to `shockUsed`, `shockTimer`, or the `fireballs` array.

**Validates: Requirements 1.2, 1.4**

---

### Property 2: All active fireballs are frozen on activation

*For any* non-empty `fireballs` array at the moment of activation, every fireball's `vx` SHALL equal `0` immediately after activation. No fireball that existed before activation SHALL retain a non-zero `vx`.

**Validates: Requirements 2.1**

---

### Property 3: Frozen fireballs do not move

*For any* frozen fireball (where `fb.vx === 0`), the value of `fb.x` SHALL be identical before and after a call to `updateFireballs()`, provided no collision removes it.

**Validates: Requirements 2.2**

---

### Property 4: Frozen fireballs are removed at expiry

*For any* set of frozen fireballs remaining in the array when `ts - shockTimer >= 5000`, all fireballs with `vx === 0` SHALL be absent from the `fireballs` array after the next call to `updateFireballs(ts)`.

**Validates: Requirements 2.4**

---

### Property 5: Enemy shooting is suppressed during Shock_Duration

*For any* enemy within range, while `shockUsed === true` and `ts - shockTimer < 5000`, no new fireball SHALL be appended to the `fireballs` array by `updateEnemies(ts)`, regardless of the enemy's `shootTimer` offset.

**Validates: Requirements 3.2**

---

### Property 6: Enemy shooting resumes after Shock_Duration

*For any* enemy within range, once `ts - shockTimer >= 5000`, `updateEnemies(ts)` SHALL resume normal shoot-check behaviour — i.e. a fireball IS spawned when `ts - enemy.shootTimer >= 1000`, exactly as before activation.

**Validates: Requirements 3.3**

---

### Property 7: initGame resets ability state

*For any* session state (used or unused ability), calling `initGame()` SHALL set `shockUsed` to `false`, `shockTimer` to `0`, and `shockFlashFrames` to `0`, and the HUD indicator SHALL reflect the ready state before the first frame is drawn.

**Validates: Requirements 1.3, 4.4**

---

## Error Handling

**C key pressed when ability already used** — `shockUsed === true` guard in `updatePlayer()` silently ignores the keypress. No state changes, no visual effect.

**C key pressed outside `'playing'` state** — `gameState !== 'playing'` guard prevents activation. Consistent with how other ability inputs (shoot, jump) are gated.

**Activation with zero fireballs** — the `for (const fb of fireballs) fb.vx = 0` loop is a no-op on an empty array. The ability is still consumed (`shockUsed = true`, `shockTimer = ts`), which is correct — the shoot suppression effect still applies.

**Frozen fireball hit by player ball** — the existing player-ball vs fireball collision in `updatePlayerBalls()` checks `rectOverlap` and splices both. A frozen fireball (`vx === 0`) is still a valid target; the collision path is unchanged.

**`shockTimer` comparison before first use** — `shockTimer` is initialised to `0`. The expiry check `ts - shockTimer >= 5000` would be true from the start, but it is always guarded by `shockUsed === true`, so it never fires spuriously.

---

## Testing Strategy

This feature is well-suited to property-based testing. The core logic — freezing fireballs, suppressing shooting, expiry cleanup — consists of pure state transformations on plain JS arrays and scalar values, with no DOM or canvas dependencies. All properties can be tested by calling the update functions directly with controlled inputs.

**Recommended PBT library**: [fast-check](https://fast-check.io/) (zero-dependency, browser-compatible, widely used for JS PBT).

### Unit Tests (example-based)

- Pressing C when `shockUsed === true` leaves all state unchanged.
- Pressing C when `gameState !== 'playing'` leaves all state unchanged.
- Activating with an empty `fireballs` array still sets `shockUsed = true` and `shockTimer`.
- `initGame()` resets `shockUsed`, `shockTimer`, and `shockFlashFrames` to their initial values.
- HUD indicator color is `#790ECB` when `shockUsed === false` and `#444` when `shockUsed === true`.

### Property-Based Tests

Each test runs a minimum of 100 iterations.

**Feature: shock-ability, Property 1: Shock ability is single-use per session**
Generate a random number of C key presses (2–20). Assert that `shockUsed` is `true` after the first press and that `shockTimer` does not change on subsequent presses.

**Feature: shock-ability, Property 2: All active fireballs are frozen on activation**
Generate an arbitrary array of fireballs with random non-zero `vx` values. Activate the ability. Assert every `fb.vx === 0`.

**Feature: shock-ability, Property 3: Frozen fireballs do not move**
Generate an arbitrary array of frozen fireballs (all `vx === 0`). Call `updateFireballs(ts)` with a `ts` inside the Shock_Duration. Assert every `fb.x` is unchanged.

**Feature: shock-ability, Property 4: Frozen fireballs are removed at expiry**
Generate an arbitrary mix of frozen and non-frozen fireballs. Call `updateFireballs(ts)` with `ts - shockTimer >= 5000`. Assert no fireball with `vx === 0` remains in the array.

**Feature: shock-ability, Property 5: Enemy shooting is suppressed during Shock_Duration**
Generate an arbitrary array of enemies with `shootTimer` values that would normally trigger a shot. Call `updateEnemies(ts)` with `ts - shockTimer < 5000`. Assert `fireballs.length` is unchanged.

**Feature: shock-ability, Property 6: Enemy shooting resumes after Shock_Duration**
Generate an enemy whose `shootTimer` is stale enough to fire (`ts - enemy.shootTimer >= 1000`). Call `updateEnemies(ts)` with `ts - shockTimer >= 5000`. Assert a new fireball was appended.

**Feature: shock-ability, Property 7: initGame resets ability state**
Set `shockUsed = true`, `shockTimer = <any non-zero value>`, `shockFlashFrames = <any positive value>`. Call `initGame()`. Assert all three are reset to their initial values and the HUD indicator color is `#790ECB`.
