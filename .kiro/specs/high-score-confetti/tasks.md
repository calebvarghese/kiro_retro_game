# Tasks

- [x] 1. High Score HUD Display
  Add a HIGH SCORE element to the HUD and wire it to the in-memory `highScore` variable so the player always sees their best score.
  - [x] 1.1 Add `<div>HIGH SCORE: <span id="high-score-display">0</span></div>` as the first child of `#hud` in `index.html`. The existing `#hud span` CSS rule (`color: #790ECB; font-weight: bold`) already covers the new span — no new CSS needed.
  - [x] 1.2 In `game.js`, add a `const highScoreDisplay = document.getElementById('high-score-display')` HUD ref alongside the existing `scoreDisplay` and `livesDisplay` refs.
  - [x] 1.3 Extend `updateHUD()` to set `highScoreDisplay.textContent = highScore` so the display refreshes whenever `updateHUD()` is called.
  - **Acceptance criteria:** HIGH SCORE label and value are visible in the HUD before the first frame; value updates immediately when `highScore` changes during `'playing'` state; styled in `#790ECB` bold.

- [x] 2. Persistent High Score Storage
  Implement `loadHighScore()` and `saveHighScore()` so the best score survives browser restarts.
  - [x] 2.1 Add module-level state: `let highScore = 0;` and `const HIGH_SCORE_KEY = 'superKiroHighScore';` in a new `// ── High Score ───` section near the top of `game.js`.
  - [x] 2.2 Implement `loadHighScore()`: read `localStorage.getItem(HIGH_SCORE_KEY)`, parse as integer with `parseInt`, default to `0` if absent or `NaN`. Wrap in `try/catch` to handle unavailable storage.
  - [x] 2.3 Implement `saveHighScore(value)`: write `localStorage.setItem(HIGH_SCORE_KEY, value)` wrapped in `try/catch`; silently ignore errors so gameplay is never interrupted.
  - [x] 2.4 Call `loadHighScore()` at the top of `initGame()`, before `updateHUD()`, so the stored value is in memory before the first frame.
  - **Acceptance criteria:** High score persists across page reloads; defaults to 0 when no value is stored; storage errors do not throw or interrupt gameplay.

- [x] 3. New High Score Detection
  Add `checkNewHighScore()` and the one-shot session flag so the New_High_Score_Event fires exactly once per session.
  - [x] 3.1 Add module-level state: `let newHighScoreTriggered = false;` alongside `highScore`.
  - [x] 3.2 Implement `checkNewHighScore()`: if `score > highScore && !newHighScoreTriggered`, set `highScore = score`, call `saveHighScore(score)`, call `updateHUD()`, set `newHighScoreTriggered = true`, then call `spawnConfetti()` (implemented in Task 4).
  - [x] 3.3 Call `checkNewHighScore()` immediately after every `score +=` statement in `updatePlayer()` (star collection) and `updatePlayerBalls()` (enemy defeat), replacing or supplementing the existing `updateHUD()` calls at those sites.
  - [x] 3.4 Reset `newHighScoreTriggered = false` and `confettiParticles = []` inside `initGame()` so a new session can trigger the event again.
  - **Acceptance criteria:** Event fires exactly once per session on the first score increment that exceeds `highScore`; equal score does not trigger; `initGame()` resets the flag.

- [x] 4. Confetti Visual Effect
  Implement the `Confetti_System` — spawn, update, and draw — integrated into the existing game loop.
  - [x] 4.1 Add `const CONFETTI_COLORS = ['#790ECB','#ffd700','#ffffff','#00ccff','#ff69b4','#ff6600']` and `let confettiParticles = []` in the High Score section.
  - [x] 4.2 Implement `spawnConfetti()`: create 80–120 `ConfettiParticle` objects with randomised `x` (0–W), `y` (0–H/3), `vx` (−3 to 3), `vy` (−6 to −1), `w` (6–10), `h` (3–5), `angle` (0–2π), `av` (−0.15 to 0.15), `opacity` (1.0), `decay` (0.008–0.018), and `color` (random from `CONFETTI_COLORS`). Push all into `confettiParticles`.
  - [x] 4.3 Implement `updateConfetti()`: iterate `confettiParticles` in reverse; per particle apply `vy += 0.2` (gravity), `x += vx`, `y += vy`, `angle += av`, `opacity -= decay`; splice out particles where `opacity <= 0` or `y > H`.
  - [x] 4.4 Implement `drawConfetti()`: skip entirely if `confettiParticles.length === 0`; otherwise for each particle `ctx.save()`, translate to `(particle.x, particle.y)` (screen space — no camera offset), rotate by `particle.angle`, draw a filled rectangle centred at origin with `particle.w × particle.h`, set `ctx.globalAlpha = particle.opacity` and `ctx.fillStyle = particle.color`, then `ctx.restore()`.
  - [x] 4.5 Add `updateConfetti()` to `loop()` alongside the other update calls, and add `drawConfetti()` after `drawPlayer()` (so confetti renders on top of everything).
  - **Acceptance criteria:** 80–120 particles spawn on new high score; particles fall with gravity, fade out, and rotate; removed when off-screen or fully transparent; drawn in screen space regardless of camera position; six required colors used.

- [x] 5. High Score Overlay Acknowledgement
  Extend `showOverlay()`, `triggerWin()`, and `loseLife()` to surface the high-score result in the end-of-game overlay.
  - [x] 5.1 Update `showOverlay(title, body, btn)` to accept an optional fourth parameter `isNewHighScore` (boolean, default `false`). When `true`, append a `<span>` or second `<p>` inside `#msg-body` with the text `"🏆 New High Score!"` styled `color: #790ECB`. When `false`, append `"Best: {highScore}"` in the standard muted color (`#c0b0d8`).
  - [x] 5.2 Update the `showOverlay(...)` call in `triggerWin()` to pass `newHighScoreTriggered` as the fourth argument, and include the high-score line in the body string or via the new parameter.
  - [x] 5.3 Update the `showOverlay(...)` call in `loseLife()` (the `gameover` branch) to pass `newHighScoreTriggered` as the fourth argument.
  - [x] 5.4 Verify that `initGame()` (called on restart button click) hides the overlay (`overlay.style.display = 'none'`) and resets `newHighScoreTriggered` — both already handled by Tasks 3.4 and the existing `initGame()` body.
  - **Acceptance criteria:** Overlay shows "🏆 New High Score!" in `#790ECB` when a new high score was set; shows "Best: N" otherwise; restart resets all session state.
