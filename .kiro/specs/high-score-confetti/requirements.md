# Requirements Document

## Introduction

This feature adds a persistent high score system and a confetti visual effect to Super Kiro World. The high score is displayed in the HUD at all times, saved across browser sessions using `localStorage`, and a burst of confetti particles is rendered on the canvas whenever the player beats their previous best score. The feature is implemented entirely in `game.js` and `index.html` with no external dependencies, consistent with the project's zero-build, vanilla JS architecture.

## Glossary

- **HUD**: The HTML bar rendered above the canvas containing SCORE and LIVES counters.
- **High_Score**: The highest score value ever achieved by the player, persisted in `localStorage`.
- **Score**: The current in-session score tracked by the `score` variable in `game.js`.
- **Confetti_System**: The canvas-based particle subsystem responsible for spawning, updating, and drawing confetti pieces.
- **Confetti_Particle**: A single rectangular particle with randomised color, rotation, velocity, and lifetime used by the Confetti_System.
- **New_High_Score_Event**: The moment during a session when `score` first exceeds the stored `High_Score`.
- **Storage**: The browser's `localStorage` API used for persistence.
- **Game_Loop**: The `loop(ts)` function driven by `requestAnimationFrame` in `game.js`.
- **Overlay**: The `#message-overlay` HTML element shown on level complete or game over.

---

## Requirements

### Requirement 1: High Score HUD Display

**User Story:** As a player, I want to see my all-time high score in the HUD while I play, so that I always know what score I am trying to beat.

#### Acceptance Criteria

1. THE HUD SHALL display a HIGH SCORE label and its numeric value in the top-left position of the `#hud` bar.
2. WHEN the game initialises, THE HUD SHALL render the High_Score value loaded from Storage before the first frame is drawn.
3. WHILE the game is in the `'playing'` state, THE HUD SHALL update the displayed High_Score value immediately whenever the High_Score changes.
4. THE HUD SHALL style the High_Score value using the brand accent color `#790ECB` and `font-weight: bold`, consistent with the existing SCORE and LIVES display style.

---

### Requirement 2: Persistent High Score Storage

**User Story:** As a player, I want my high score to be saved between sessions, so that my best run is remembered even after I close the browser.

#### Acceptance Criteria

1. WHEN the game initialises, THE High_Score_Manager SHALL read the stored value from Storage under the key `"superKiroHighScore"` and parse it as an integer; IF no value exists, THE High_Score_Manager SHALL default to `0`.
2. WHEN the current Score exceeds the High_Score at any point during the `'playing'` state, THE High_Score_Manager SHALL update the in-memory High_Score to equal the current Score.
3. WHEN the High_Score is updated, THE High_Score_Manager SHALL write the new High_Score value to Storage under the key `"superKiroHighScore"` synchronously.
4. IF Storage is unavailable or throws an exception, THEN THE High_Score_Manager SHALL continue operating with the in-memory High_Score value and SHALL NOT interrupt gameplay.

---

### Requirement 3: New High Score Detection

**User Story:** As a player, I want the game to recognise the exact moment I beat my high score, so that a celebration effect can be triggered at the right time.

#### Acceptance Criteria

1. WHEN the Score increases (via star collection or enemy defeat), THE Score_Tracker SHALL compare the updated Score against the current High_Score.
2. WHEN the updated Score first exceeds the High_Score within a session, THE Score_Tracker SHALL emit a New_High_Score_Event exactly once per session until the game is restarted via `initGame()`.
3. WHEN `initGame()` is called, THE Score_Tracker SHALL reset the new-high-score-triggered flag so the New_High_Score_Event can fire again in the new session.
4. IF the Score equals the High_Score but does not exceed it, THEN THE Score_Tracker SHALL NOT emit a New_High_Score_Event.

---

### Requirement 4: Confetti Visual Effect

**User Story:** As a player, I want to see a burst of colourful confetti when I beat my high score, so that the achievement feels rewarding and exciting.

#### Acceptance Criteria

1. WHEN a New_High_Score_Event is emitted, THE Confetti_System SHALL spawn no fewer than 80 and no more than 120 Confetti_Particle objects distributed across the full width of the canvas.
2. THE Confetti_System SHALL render each Confetti_Particle as a small filled rectangle (width 6–10 px, height 3–5 px) rotated by the particle's current angle.
3. WHILE a Confetti_Particle is alive, THE Confetti_System SHALL update its position each frame by applying its velocity and a downward gravity of `0.2` px/frame², reduce its opacity linearly, and rotate it by a per-particle angular velocity.
4. WHEN a Confetti_Particle's opacity reaches `0` or its `y` position exceeds the canvas height, THE Confetti_System SHALL remove it from the active particle list.
5. THE Confetti_System SHALL draw Confetti_Particle objects in screen space (not offset by `camera.x` / `camera.y`) so the effect fills the visible viewport regardless of camera position.
6. THE Confetti_System SHALL use a palette of at least six distinct colors including the brand color `#790ECB`, gold `#ffd700`, white `#ffffff`, cyan `#00ccff`, pink `#ff69b4`, and orange `#ff6600`.
7. WHERE the Confetti_System has no active Confetti_Particle objects, THE Game_Loop SHALL skip the confetti draw call to avoid unnecessary canvas operations.

---

### Requirement 5: High Score Acknowledgement in Overlay

**User Story:** As a player, I want the end-of-game overlay to tell me when I set a new high score, so that the achievement is clearly confirmed at the end of a run.

#### Acceptance Criteria

1. WHEN the Overlay is shown after a `'win'` or `'gameover'` state and a New_High_Score_Event was emitted during that session, THE Overlay SHALL include the text "🏆 New High Score!" in the message body.
2. WHEN the Overlay is shown and no New_High_Score_Event was emitted during that session, THE Overlay SHALL display the current High_Score value in the message body in the format `"Best: {value}"`.
3. THE Overlay SHALL render the "🏆 New High Score!" text using the brand accent color `#790ECB` to visually distinguish it from the standard score line.
4. WHEN the player clicks the restart button and `initGame()` is called, THE Overlay SHALL be hidden and all session-level high-score state SHALL be reset ready for the next run.
