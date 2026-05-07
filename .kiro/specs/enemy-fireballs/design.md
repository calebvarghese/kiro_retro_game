# Design Document: Enemy Fireballs

## Overview

This feature adds stationary fireball-shooting enemies to Super Kiro World. All code lives in `game.js` following the existing single-file architecture. No new files are needed beyond the already-present `bad.svg` asset. The implementation adds three new data arrays (`enemies`, `fireballs`), one new image asset reference (`badImg`), and a set of functions that slot into the existing `buildLevel → update → draw` loop.

---

## Architecture

### Fits Into Existing Structure

The feature follows the established section pattern in `game.js`:

```
// ── Enemy & Fireball System ───────────────────────────────────────────────────
```

This section is inserted after the existing Particle System section and before the Player update section.

### New State Variables

```js
const badImg = new Image();
badImg.src   = 'bad.svg';

let enemies;   // array of enemy objects
let fireballs; // array of active fireball objects
```

Both arrays are declared alongside the existing `particles` variable in the game state block and reset inside `buildLevel()` and `initGame()`.

---

## Data Structures

### Enemy Object

```js
{
  x: Number,          // world x (platform centre − 20)
  y: Number,          // world y (platform.y − 40)
  w: 40,              // width px
  h: 40,              // height px
  shootTimer: Number, // frames until next fireball (0–120)
}
```

### Fireball Object

```js
{
  x: Number,          // world x (centre)
  y: Number,          // world y (centre)
  vx: Number,         // horizontal velocity (±4 px/frame)
  vy: 0,              // always 0 — no gravity
  spawnX: Number,     // world x at spawn, used for range culling
}
```

---

## Functions

### `buildLevel()` changes

Inside the floating platform loop, after pushing a platform, add:

```js
// 50% chance to place an enemy on this floating platform
if (Math.random() < 0.5) {
  enemies.push({
    x: fx + fw / 2 - 20,
    y: fy - 40,
    w: 40, h: 40,
    shootTimer: Math.floor(Math.random() * 120), // stagger initial shots
  });
}
```

The starting ground platform is excluded by only running this inside the floating platform loop.

### `updateEnemies()`

Called once per frame from `loop()` when `gameState === 'playing'`.

```
for each enemy:
  dx = player.x − enemy.x
  if |dx| <= 800:
    decrement enemy.shootTimer
    if enemy.shootTimer <= 0:
      spawnFireball(enemy, dx)
      enemy.shootTimer = 120
```

### `spawnFireball(enemy, dx)`

```
direction = dx >= 0 ? 1 : -1
fireballs.push({
  x: enemy.x + 20,          // centre of enemy
  y: enemy.y + 20,
  vx: 4 * direction,
  vy: 0,
  spawnX: enemy.x + 20,
})
```

### `updateFireballs()`

Called once per frame from `loop()` when `gameState === 'playing'`.

```
for each fireball (iterate backwards for safe splice):
  fireball.x += fireball.vx

  // Trail particle every frame
  spawnParticles(fireball.x, fireball.y, '#ff2200')  // uses 1 particle call

  // Range cull
  if |fireball.x − fireball.spawnX| > 1600:
    remove fireball; continue

  // Platform collision
  for each platform:
    if AABB(fireball bounding box 14×14, platform):
      spawnExplosion(fireball.x, fireball.y)
      remove fireball; break

  // Player collision (only if still alive)
  if AABB(fireball bounding box 14×14, player):
    spawnExplosion(player.x + 20, player.y + 20)
    remove fireball
    loseLife()
```

### `spawnExplosion(x, y)`

A thin wrapper that calls `spawnParticles` twice to produce a larger burst:

```js
function spawnExplosion(x, y) {
  spawnParticles(x, y, '#ff6600');
  spawnParticles(x, y, '#ffaa00');
}
```

This reuses the existing particle system and produces 20 particles (2 × 10) matching the requirement.

### `drawEnemies()`

```
for each enemy:
  px = enemy.x − camera.x
  if px < −40 || px > 840: continue  // cull
  ctx.drawImage(badImg, px, enemy.y − camera.y, 40, 40)
```

### `drawFireballs()`

```
for each fireball:
  px = fireball.x − camera.x
  if px < −20 || px > 820: continue  // cull
  ctx.save()
  ctx.shadowColor = '#ff4400'
  ctx.shadowBlur  = 14
  ctx.fillStyle   = '#ff4400'
  ctx.beginPath()
  ctx.arc(px, fireball.y − camera.y, 7, 0, Math.PI * 2)
  ctx.fill()
  ctx.restore()
```

---

## Integration Points

### `buildLevel()` — reset + populate enemies

```js
enemies   = [];
fireballs = [];
// ... existing platform generation ...
// inside floating platform loop → enemy placement
```

### `initGame()` — no extra reset needed

`buildLevel()` already resets both arrays; `initGame()` calls `buildLevel()`, so this is covered.

### `loop(ts)` — updated call order

```js
function loop(ts) {
  updatePlayer();
  updateEnemies();    // ← new
  updateFireballs();  // ← new
  updateParticles();

  drawBackground();
  drawPlatforms();
  drawCollectibles(ts);
  drawEnemies();      // ← new (before fireballs)
  drawFireballs();    // ← new (after enemies, before player)
  drawParticles();
  drawPlayer();
  drawHints();

  requestAnimationFrame(loop);
}
```

Fireballs are drawn before the player so the glow appears behind the player sprite. Particles are drawn after fireballs so explosion particles render on top.

---

## Edge Cases

| Scenario | Handling |
|---|---|
| Player dies mid-fireball flight | `gameState !== 'playing'` guard in `updateFireballs()` skips collision checks |
| Multiple fireballs in flight | Each is an independent object in the array; no shared state |
| Enemy shoot timer stagger | Initialised to `Math.random() * 120` so enemies don't all fire simultaneously |
| Fireball hits goal platform | Treated as a normal platform collision — explosion + removal |
| `bad.svg` not yet loaded | `drawImage` silently draws nothing until the image loads; no crash |

---

## Correctness Properties

| # | Criterion | Type | Rationale |
|---|---|---|---|
| 1 | No enemy on starting platform | Example | Deterministic — starting platform is always fixed |
| 2 | Enemy count per platform is 0 or 1 | Example | Probability check, not input-varying logic |
| 3 | Fireball velocity direction matches player position | Example | Simple sign check |
| 4 | Fireball removed after 1600 px travel | Example | Deterministic distance threshold |
| 5 | Fireball–player AABB collision triggers loseLife | Example | Single representative case sufficient |
| 6 | Fireball–platform AABB collision triggers explosion | Example | Single representative case sufficient |
| 7 | fireballs array is empty after initGame | Example | Deterministic reset |
| 8 | Particle trail spawned every frame per fireball | Example | Frame-by-frame deterministic call |
