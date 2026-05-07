# Tasks

- [x] 1. Shock Ability State and Reset
  Add the three new state variables for the shock ability and wire them into `initGame()` so the ability is always ready at the start of each session.
  - [x] 1.1 Add a `// ── Shock Ability ───` section in `game.js` (near the top, after the existing `// ── Game state ───` section) declaring `let shockUsed = false;`, `let shockTimer = 0;`, and `let shockFlashFrames = 0;`.
  - [x] 1.2 In `initGame()`, reset all three variables (`shockUsed = false; shockTimer = 0; shockFlashFrames = 0;`) before the `updateHUD()` call so the HUD reflects the ready state on the first frame.
  - **Acceptance criteria:** After `initGame()` runs, `shockUsed` is `false`, `shockTimer` is `0`, and `shockFlashFrames` is `0`.

- [x] 2. HUD Indicator
  Add the SHOCK [C] indicator to the HTML HUD and keep it in sync with `shockUsed` via `updateHUD()`.
  - [x] 2.1 In `index.html`, add `<div>SHOCK: <span id="shock-display">C</span></div>` as a new child of `#hud`. The existing `#hud span { color: #790ECB; font-weight: bold; }` rule already styles it in the ready state — no new CSS needed.
  - [x] 2.2 In `game.js`, add `const shockDisplay = document.getElementById('shock-display');` alongside the other HUD refs at the top of the file.
  - [x] 2.3 In `updateHUD()`, add `shockDisplay.style.color = shockUsed ? '#444' : '#790ECB';` so the indicator dims when the ability has been consumed.
  - **Acceptance criteria:** Indicator is visible in the HUD at all times; it is purple (`#790ECB`) when `shockUsed === false` and muted (`#444`) when `shockUsed === true`; calling `initGame()` restores the purple color before the first frame.

- [x] 3. Activation Input and Freeze Logic
  Handle the C key press in `updatePlayer()`, freeze all active fireballs, record the shock timer, and trigger the visual feedback.
  - [x] 3.1 Update `updatePlayer()` to accept `ts` as a parameter (matching the pattern already used by `updateEnemies(ts)`), and update the call site in `loop(ts)` accordingly.
  - [x] 3.2 Inside `updatePlayer(ts)`, add a block that fires when `keys['KeyC'] && !shockUsed && gameState === 'playing'`: set `shockUsed = true`, set `shockTimer = ts`, set `shockFlashFrames = 6`, iterate `fireballs` and set every `fb.vx = 0`, call `spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#790ECB')`, and call `updateHUD()`.
  - [x] 3.3 Verify that pressing C when `shockUsed === true` or when `gameState !== 'playing'` produces no effect (the guard conditions in 3.2 cover this implicitly — confirm no additional code is needed).
  - **Acceptance criteria:** Pressing C once freezes all fireballs (`vx === 0`), sets `shockUsed = true`, records `shockTimer`, spawns purple particles at the player's position, and dims the HUD indicator. Pressing C again has no effect.

- [x] 4. Enemy Shoot Suppression
  Prevent enemies from spawning new fireballs during the 5-second Shock_Duration.
  - [x] 4.1 In `updateEnemies(ts)`, add a guard at the top of the per-enemy loop body (after the proximity check): `if (shockUsed && ts - shockTimer < 5000) continue;`. This skips the shoot-timer check for every enemy while the ability is active.
  - **Acceptance criteria:** No new fireballs are appended to the `fireballs` array by `updateEnemies` while `shockUsed === true` and `ts - shockTimer < 5000`. Normal shooting resumes once `ts - shockTimer >= 5000`, using each enemy's existing `shootTimer` offset without modification.

- [x] 5. Frozen Fireball Movement and Expiry
  Skip movement updates for frozen fireballs and remove them when the Shock_Duration expires.
  - [x] 5.1 Update `updateFireballs()` to accept `ts` as a parameter and update the call site in `loop(ts)` accordingly.
  - [x] 5.2 In the per-fireball loop in `updateFireballs(ts)`, wrap the `fb.x += fb.vx` line and the particle trail call (`spawnParticles`) in a check: `if (fb.vx !== 0) { fb.x += fb.vx; spawnParticles(...); }`. This makes frozen fireballs stationary and trail-free. Leave all collision checks (platform and player) unchanged so frozen fireballs are still removed on contact.
  - [x] 5.3 After the per-fireball loop in `updateFireballs(ts)`, add an expiry cleanup block: `if (shockUsed && ts - shockTimer >= 5000) { for (let i = fireballs.length - 1; i >= 0; i--) { if (fireballs[i].vx === 0) fireballs.splice(i, 1); } }`. This removes all remaining frozen fireballs the moment the duration elapses.
  - **Acceptance criteria:** Frozen fireballs (`vx === 0`) do not move and produce no particle trail. They are still removed by platform and player collisions. All frozen fireballs are removed from the array when `ts - shockTimer >= 5000`.

- [x] 6. Frozen Fireball Visual Style
  Draw frozen fireballs in blue-white at reduced opacity to distinguish them from normal fireballs.
  - [x] 6.1 In `drawFireballs()`, wrap the existing red-circle drawing code in an `else` branch and add a new `if (fb.vx === 0)` branch that draws the fireball with `ctx.globalAlpha = 0.5`, `ctx.shadowColor = '#aaddff'`, `ctx.shadowBlur = 14`, and `ctx.fillStyle = '#aaddff'` (same radius of 7, same arc path).
  - **Acceptance criteria:** Frozen fireballs render as blue-white semi-transparent circles. Normal fireballs continue to render as red glowing circles. No visual artifact remains after frozen fireballs are removed at expiry.

- [x] 7. Purple Canvas Flash
  Render a brief full-canvas purple overlay when the ability activates.
  - [x] 7.1 Add a `drawShockFlash()` function that checks `if (shockFlashFrames <= 0) return;`, then draws `ctx.fillStyle = 'rgba(121, 14, 203, 0.25)'` over the full canvas (`ctx.fillRect(0, 0, W, H)`), then decrements `shockFlashFrames--`.
  - [x] 7.2 Call `drawShockFlash()` in `loop(ts)` immediately after `drawBackground()` (so the flash sits behind platforms and sprites, matching the layering of the existing red flash in `drawBackground()`).
  - **Acceptance criteria:** A purple overlay at ~25% opacity appears for exactly 6 frames after activation, then disappears. It does not reappear unless the ability is activated again (which cannot happen in the same session).
