# Implementation Tasks

## Tasks

- [x] 1. Add enemy data structures and asset loading
  - Declare `const badImg = new Image(); badImg.src = 'bad.svg';` in the asset-loading section alongside `kiroImg`
  - Declare `let enemies, fireballs;` in the game state block alongside `let particles`
  - In `buildLevel()`, add `enemies = []; fireballs = [];` at the top of the function alongside the existing `particles = []` reset
  - **Verification**: Open the browser console after loading `index.html`; confirm no errors about undefined variables and that `badImg.src` resolves to `bad.svg`

- [x] 2. Place enemies on platforms during level generation
  - Inside the floating platform loop in `buildLevel()`, after `platforms.push(...)`, add a 50% probability check (`Math.random() < 0.5`) that pushes one enemy object `{ x: fx + fw/2 - 20, y: fy - 40, w: 40, h: 40, shootTimer: Math.floor(Math.random() * 120) }` into `enemies`
  - Ensure the starting safe ground platform (the first `platforms.push` before the loop) does NOT get an enemy
  - Add `drawEnemies()` function: iterate `enemies`, cull off-screen (camera-adjusted x outside −40…840), draw each with `ctx.drawImage(badImg, px, py, 40, 40)`
  - Call `drawEnemies()` from `loop()` after `drawCollectibles(ts)` and before `drawFireballs()`
  - **Verification**: Run the game; enemies rendered as `bad.svg` sprites should appear on floating platforms but never on the starting ground

- [x] 3. Implement fireball spawning and movement
  - Add `spawnExplosion(x, y)` helper that calls `spawnParticles(x, y, '#ff6600')` and `spawnParticles(x, y, '#ffaa00')` for a 20-particle burst
  - Add `updateEnemies()`: for each enemy, if `Math.abs(player.x - enemy.x) <= 800` decrement `shootTimer`; when it reaches 0, push a fireball `{ x: enemy.x+20, y: enemy.y+20, vx: (player.x >= enemy.x ? 4 : -4), vy: 0, spawnX: enemy.x+20 }` and reset `shootTimer = 120`
  - Add `updateFireballs()`: iterate fireballs backwards; advance `x += vx`; call `spawnParticles(fireball.x, fireball.y, '#ff2200')`; cull if `Math.abs(fireball.x - fireball.spawnX) > 1600`; check AABB against each platform (call `spawnExplosion` + splice on hit); check AABB against player when `gameState === 'playing'` (call `spawnExplosion` + splice + `loseLife()` on hit)
  - Call `updateEnemies()` and `updateFireballs()` from `loop()` after `updatePlayer()` and before `updateParticles()`
  - **Verification**: Stand near an enemy; a fireball should launch toward the player every ~2 seconds; moving away should stop new spawns; existing fireballs continue until they hit something or travel 1600 px

- [x] 4. Draw fireballs with glow effect and particle trail
  - Add `drawFireballs()`: iterate `fireballs`, cull off-screen (camera-adjusted x outside −20…820); for each visible fireball `ctx.save()`, set `ctx.shadowColor = '#ff4400'` and `ctx.shadowBlur = 14`, set `ctx.fillStyle = '#ff4400'`, draw a filled circle with `ctx.arc` at radius 7, then `ctx.restore()`
  - Call `drawFireballs()` from `loop()` after `drawEnemies()` and before `drawParticles()` so explosion particles render on top and the glow appears behind the player
  - **Verification**: Fireballs should appear as glowing red circles; a red particle trail should stream behind each fireball; on collision a larger orange/red burst should appear

- [x] 5. Wire up fireball–player collision to life loss
  - Confirm the AABB check in `updateFireballs()` uses a 14 × 14 bounding box centred on the fireball: `rectOverlap(fireball.x - 7, fireball.y - 7, 14, 14, player.x, player.y, player.w, player.h)`
  - Confirm the guard `if (gameState !== 'playing') return;` (or equivalent) is at the top of `updateFireballs()` so no collision checks run during `'dead'`, `'win'`, or `'gameover'` states
  - Confirm `initGame()` results in empty `fireballs` array (covered by `buildLevel()` reset called inside `initGame()`)
  - Confirm `loseLife()` is called exactly once per fireball hit and the fireball is removed from the array in the same frame
  - **Verification**: Walk into a fireball; the player should lose one life, the HUD lives counter should decrement, the purple death particles should appear, and the fireball should disappear; repeat until game over to confirm full life-loss flow works correctly

- [x] 6. Load good-ball.svg asset and add player projectile data structure
  - Declare `const goodBallImg = new Image(); goodBallImg.src = 'good-ball.svg';` in the asset-loading section alongside `kiroImg` and `badImg`
  - Declare `let playerBalls;` in the game state block alongside `let enemies, fireballs`
  - In `buildLevel()`, add `playerBalls = [];` at the top alongside the existing array resets
  - Add a `shootCooldown` property to the player object in `spawnPlayer()`, initialised to `0` (frames until next shot allowed)
  - **Verification**: Open the browser console after loading; confirm no errors about undefined variables and that `goodBallImg.src` resolves to `good-ball.svg`

- [x] 7. Implement player shooting input and projectile movement
  - In `updatePlayer()`, handle the shoot input: when `keys['KeyF']` or `keys['ShiftLeft']` is pressed AND `player.shootCooldown <= 0`, push a new player ball `{ x: player.x + player.w/2, y: player.y + player.h/2, vx: player.facingRight ? 8 : -8, vy: 0, spawnX: player.x }` into `playerBalls` and set `player.shootCooldown = 20` (frames)
  - Decrement `player.shootCooldown` each frame (clamp to 0)
  - Add `updatePlayerBalls()`: iterate `playerBalls` backwards; advance `x += vx`; cull if `Math.abs(ball.x - ball.spawnX) > 1200`; check AABB (14 × 14 centred on ball) against each platform — on hit call `spawnExplosion(ball.x, ball.y)` and splice; skip remaining checks after platform hit
  - Call `updatePlayerBalls()` from `loop()` after `updatePlayer()` and before `updateEnemies(ts)`
  - Update the controls hint in `drawHints()` to include `F / Shift to shoot`
  - **Verification**: Press F or Shift while playing; a projectile should launch in the direction the player is facing; it should disappear with an explosion when it hits a platform

- [x] 8. Draw player balls using good-ball.svg with glow effect
  - Add `drawPlayerBalls()`: iterate `playerBalls`, cull off-screen (camera-adjusted x outside −20…820); for each visible ball `ctx.save()`, set `ctx.shadowColor = '#00ccff'` and `ctx.shadowBlur = 12`, draw `goodBallImg` centred on the ball position at 20 × 20 px (`ctx.drawImage(goodBallImg, px - 10, py - 10, 20, 20)`), then `ctx.restore()`
  - Call `drawPlayerBalls()` from `loop()` after `drawEnemies()` and before `drawFireballs()` so player balls render in the mid-layer
  - **Verification**: Shoot a ball; it should appear as the `good-ball.svg` image with a cyan glow, travelling in the direction the player faces

- [x] 9. Implement player ball–enemy collision with explosion and enemy removal
  - Inside `updatePlayerBalls()`, after the platform collision check, add an enemy collision loop: for each enemy, if AABB(`ball.x - 7, ball.y - 7, 14, 14`, `enemy.x, enemy.y, enemy.w, enemy.h`) overlaps, call `spawnExplosion(enemy.x + 20, enemy.y + 20)`, remove the enemy from the `enemies` array, splice the ball from `playerBalls`, and break out of the enemy loop
  - Ensure the enemy removal uses `enemies.splice(enemyIndex, 1)` so the array shrinks correctly and the removed enemy no longer shoots or renders
  - Guard the entire `updatePlayerBalls()` function with `if (gameState !== 'playing') return;` at the top
  - **Verification**: Shoot a ball directly at an enemy; the enemy should disappear with an orange/red explosion burst, the ball should vanish, and no further fireballs should come from that enemy

- [x] 10. Add explosion effects on all remaining collision types and polish
  - Verify `spawnExplosion` is called for every collision type: player ball → platform, player ball → enemy, enemy fireball → platform, enemy fireball → player (all should already be covered after tasks 7–9; this task confirms and fills any gaps)
  - Add a screen-flash effect on player hit: in `loseLife()`, after `spawnParticles`, briefly set a `flashTimer = 8` on a module-level variable; in `drawBackground()`, if `flashTimer > 0` draw a semi-transparent red overlay (`ctx.fillStyle = 'rgba(255,0,0,0.25)'`, `ctx.fillRect(0,0,W,H)`) and decrement `flashTimer`
  - Increase `spawnExplosion` particle count for enemy kills: create a `spawnBigExplosion(x, y)` helper that calls `spawnParticles` four times (colors `#ff6600`, `#ffaa00`, `#ffffff`, `#ff2200`) for a more dramatic 40-particle burst; use this in the player ball–enemy collision instead of `spawnExplosion`
  - **Verification**: Hit an enemy with a player ball — large multi-color explosion; get hit by an enemy fireball — red screen flash plus explosion; shoot a platform — small orange explosion; all feel distinct and satisfying
