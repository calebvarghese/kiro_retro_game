# Design Document: High Score & Confetti

## Overview

This feature adds a persistent high score system and a confetti celebration effect to Super Kiro World. It is implemented entirely within the existing single-file architecture (`game.js` + `index.html`) with no external dependencies, no build step, and no new files.

The design introduces four logical subsystems that integrate cleanly into the existing game loop:

1. **High_Score_Manager** — reads/writes `localStorage`, maintains the in-memory `highScore` variable
2. **Score_Tracker** — detects the New_High_Score_Event and ensures it fires exactly once per session
3. **Confetti_System** — spawns, updates, and draws confetti particles in screen space
4. **Overlay integration** — extends `showOverlay()` and `triggerWin()` / `loseLife()` to surface high-score messaging

All four subsystems follow the existing code conventions: section-header comments (`// ── Section Name ───`), `requestAnimationFrame`-driven updates, camera-offset drawing, and the Kiro brand color `#790ECB`.

---

## Architecture

The feature slots into the existing game loop without restructuring it. The diagram below shows where each new subsystem hooks in.

```mermaid
flowchart TD
    Boot["Boot: initGame()"]
    Boot --> HSM["High_Score_Manager\nloadHighScore()"]
    HSM --> HUD["updateHUD()\n+ high-score span"]

    Loop["loop(ts) — requestAnimationFrame"]
    Loop --> UP["updatePlayer()\n  score += 10 / 100"]
    UP --> ST["Score_Tracker\ncheckNewHighScore()"]
    ST -->|"first time score > highScore"| NHE["New_High_Score_Event\n  • saveHighScore()\n  • spawnConfetti()\n  • set flag"]
    ST -->|"already triggered"| Skip["no-op"]

    Loop --> UC["updateConfetti()"]
    Loop --> DC["drawConfetti()  ← screen space, no camera offset"]

    Win["triggerWin() / loseLife() → gameover"]
    Win --> SO["showOverlay()\n  • if flag: '🏆 New High Score!'\n  • else: 'Best: N'"]

    Restart["msgBtn click → initGame()"]
    Restart --> Reset["reset score, lives,\nnewHighScoreTriggered = false\nconfettiParticles = []"]
```

### Key architectural decisions

- **No new files.** All code goes into `game.js`; the single HIGH SCORE DOM element goes into `index.html`. This preserves the zero-build, single-file architecture.
- **Screen-space confetti.** Confetti particles store and draw their own `x`/`y` in viewport coordinates (0–800, 0–480), never offset by `camera.x`/`camera.y`. This matches the requirement and avoids coupling the particle system to the camera.
- **One-shot event flag.** A module-level boolean `newHighScoreTriggered` gates the New_High_Score_Event. It is reset only by `initGame()`, ensuring the confetti fires exactly once per session regardless of how many subsequent score increments occur.
- **Graceful storage failure.** All `localStorage` calls are wrapped in `try/catch`. On failure the in-memory `highScore` continues to work normally; gameplay is never interrupted.

---

## Components and Interfaces

### High_Score_Manager

```
loadHighScore()  → void
  Reads localStorage["superKiroHighScore"], parses as int, sets highScore.
  Defaults to 0 if key absent or parse fails.

saveHighScore(value: number) → void
  Writes value to localStorage["superKiroHighScore"].
  Wrapped in try/catch; silently ignores storage errors.
```

### Score_Tracker

```
checkNewHighScore() → void
  Called after every score increment (star collection, enemy defeat).
  If score > highScore AND newHighScoreTriggered === false:
    • highScore = score
    • saveHighScore(score)
    • updateHUD()
    • newHighScoreTriggered = true
    • spawnConfetti()
```

### Confetti_System

```
spawnConfetti() → void
  Creates 80–120 ConfettiParticle objects, pushes into confettiParticles[].

updateConfetti() → void
  Called each frame from loop().
  For each particle: apply vx/vy, gravity += 0.2, reduce opacity, rotate.
  Remove particles where opacity <= 0 or y > H.

drawConfetti() → void
  Called each frame from loop() after drawPlayer().
  Skipped entirely when confettiParticles.length === 0.
  Draws each particle as a filled, rotated rectangle in screen space.
```

### ConfettiParticle shape

```javascript
{
  x:       number,   // screen x (0–W), randomised across canvas width
  y:       number,   // screen y, starts at 0–H/3 (top third)
  vx:      number,   // horizontal velocity, range [-3, 3]
  vy:      number,   // initial vertical velocity, range [-6, -1]
  w:       number,   // width 6–10 px
  h:       number,   // height 3–5 px
  angle:   number,   // current rotation in radians
  av:      number,   // angular velocity per frame, range [-0.15, 0.15]
  opacity: number,   // starts at 1.0
  decay:   number,   // opacity reduction per frame, range [0.008, 0.018]
  color:   string,   // one of the six palette colors
}
```

### HUD changes (index.html)

A new `<div>` is prepended inside `#hud`:

```html
<div>HIGH SCORE: <span id="high-score-display">0</span></div>
```

The `<span>` inherits the existing `#hud span` rule (`color: #790ECB; font-weight: bold`), so no new CSS is needed.

### Overlay changes

`showOverlay()` gains an optional `isNewHighScore` boolean parameter. When `true`, it appends a styled `<p>` with "🏆 New High Score!" in `#790ECB`. When `false`, it appends `"Best: {highScore}"` in the standard muted color.

---

## Data Models

### Module-level state additions to game.js

```javascript
// ── High Score ────────────────────────────────────────────────────────────────
let highScore = 0;                  // in-memory high score
let newHighScoreTriggered = false;  // fires exactly once per session
let confettiParticles = [];         // active ConfettiParticle objects

const HIGH_SCORE_KEY = 'superKiroHighScore';

const CONFETTI_COLORS = [
  '#790ECB', // Kiro brand purple
  '#ffd700', // gold
  '#ffffff', // white
  '#00ccff', // cyan
  '#ff69b4', // pink
  '#ff6600', // orange
];
```

### localStorage schema

| Key | Type | Default | Description |
|-----|------|---------|-------------|
| `superKiroHighScore` | string (integer) | absent → `"0"` | Serialised integer high score |

### initGame() reset additions

```javascript
newHighScoreTriggered = false;
confettiParticles     = [];
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: High score updates when score exceeds it

*For any* current score value that is strictly greater than the current high score, after `checkNewHighScore()` is called, the in-memory `highScore` variable should equal that score value.

**Validates: Requirements 2.2, 3.1**

---

### Property 2: High score persistence round-trip

*For any* score value that exceeds the current high score, after `checkNewHighScore()` is called, `localStorage.getItem("superKiroHighScore")` should equal the string representation of that score value.

**Validates: Requirements 2.3**

---

### Property 3: New High Score Event fires exactly once per session

*For any* sequence of score increments within a single session where at least one increment causes `score > highScore`, the `newHighScoreTriggered` flag should be `true` after the first such increment and remain `true` for all subsequent increments — meaning the confetti spawn and event fire exactly once.

**Validates: Requirements 3.2**

---

### Property 4: Confetti particle count is in range

*For any* invocation of `spawnConfetti()`, the resulting `confettiParticles` array length should be greater than or equal to 80 and less than or equal to 120.

**Validates: Requirements 4.1**

---

### Property 5: Confetti particle dimensions are in spec

*For any* particle in `confettiParticles` after `spawnConfetti()`, the particle's `w` should be in the range [6, 10] and its `h` should be in the range [3, 5].

**Validates: Requirements 4.2**

---

### Property 6: Confetti physics update is correct

*For any* confetti particle with a known state `(x, y, vx, vy, angle, av, opacity, decay)`, after one call to `updateConfetti()`, the particle's `vy` should have increased by `0.2` (gravity), `y` should have increased by the new `vy`, `angle` should have changed by `av`, and `opacity` should have decreased by `decay`.

**Validates: Requirements 4.3**

---

### Property 7: Dead particles are removed

*For any* confetti particle where `opacity <= 0` or `y > H` (canvas height), after `updateConfetti()` runs, that particle should not be present in `confettiParticles`.

**Validates: Requirements 4.4**

---

### Property 8: Confetti particle colors come from the required palette

*For any* particle spawned by `spawnConfetti()`, its `color` property should be one of the six required palette colors: `#790ECB`, `#ffd700`, `#ffffff`, `#00ccff`, `#ff69b4`, `#ff6600`.

**Validates: Requirements 4.6**

---

### Property 9: Overlay shows correct high-score message

*For any* game session, when the overlay is shown:
- If `newHighScoreTriggered === true`, the overlay message body should contain the text `"🏆 New High Score!"`.
- If `newHighScoreTriggered === false`, the overlay message body should contain the text `"Best: {highScore}"` where `{highScore}` is the current high score value.

**Validates: Requirements 5.1, 5.2**

---

## Error Handling

| Scenario | Handling |
|----------|----------|
| `localStorage.getItem` throws (e.g. private browsing, quota) | `try/catch` in `loadHighScore()`; `highScore` defaults to `0` |
| `localStorage.setItem` throws | `try/catch` in `saveHighScore()`; in-memory `highScore` is still updated; gameplay continues |
| `parseInt` returns `NaN` (corrupted storage value) | `isNaN` guard in `loadHighScore()`; defaults to `0` |
| `spawnConfetti()` called while confetti already active | New particles are appended; existing particles continue their lifecycle normally |
| Score incremented after `newHighScoreTriggered` is `true` | `checkNewHighScore()` is a no-op for the event; `highScore` and HUD still update if score keeps rising |

---

## Testing Strategy

This feature is well-suited to property-based testing for its core logic (score comparison, particle physics, event firing) and example-based tests for its DOM/rendering integration points.

### Property-based testing library

**[fast-check](https://github.com/dubzzz/fast-check)** — the standard PBT library for JavaScript. It runs in Node.js without a build step and integrates with any test runner.

Each property test is configured to run a minimum of **100 iterations**.

Tag format for each test: `Feature: high-score-confetti, Property {N}: {property_text}`

### Unit / example tests

| Test | What it verifies |
|------|-----------------|
| `loadHighScore()` with seeded localStorage | Req 2.1 — reads and parses stored value |
| `loadHighScore()` with empty localStorage | Req 2.1 — defaults to 0 |
| HUD contains HIGH SCORE label after init | Req 1.1 — DOM structure |
| HIGH SCORE span has correct CSS color | Req 1.4 — brand color applied |
| `newHighScoreTriggered` resets after `initGame()` | Req 3.3 — session reset |
| Score equal to highScore does not trigger event | Req 3.4 — boundary condition |
| `drawConfetti()` is no-op when array is empty | Req 4.7 — performance guard |
| Confetti draws in screen space (no camera offset) | Req 4.5 — viewport rendering |
| Overlay shows "🏆 New High Score!" with correct color | Req 5.3 — brand color on overlay |
| `initGame()` hides overlay and resets state | Req 5.4 — restart behavior |

### Property tests

| Property | Requirement | Iterations |
|----------|-------------|------------|
| P1: High score updates when score exceeds it | 2.2, 3.1 | 100 |
| P2: High score persistence round-trip | 2.3 | 100 |
| P3: New High Score Event fires exactly once per session | 3.2 | 100 |
| P4: Confetti particle count is in range [80, 120] | 4.1 | 100 |
| P5: Confetti particle dimensions are in spec | 4.2 | 100 |
| P6: Confetti physics update is correct | 4.3 | 100 |
| P7: Dead particles are removed after update | 4.4 | 100 |
| P8: Confetti particle colors come from required palette | 4.6 | 100 |
| P9: Overlay shows correct high-score message | 5.1, 5.2 | 100 |

### Integration / smoke tests

| Test | Type |
|------|------|
| `localStorage` unavailable — gameplay continues | Edge case (mock storage to throw) |
| Full session: score beats high score → confetti visible → overlay shows trophy | Integration (manual or headless browser) |
