# Requirements Document

## Introduction

This feature adds a single-use shock ability to Super Kiro World. When the player presses the C key, all currently active enemy fireballs are frozen in place and all enemies stop shooting for 5 seconds. The ability can only be used once per session. It is implemented entirely in `game.js` and `index.html` with no external dependencies, consistent with the project's zero-build, vanilla JS architecture.

## Glossary

- **Shock_Ability**: The single-use player power activated by pressing the C key that freezes fireballs and suppresses enemy shooting.
- **Shock_Duration**: The 5-second window (5000 ms) during which enemies are prevented from shooting after the Shock_Ability is activated.
- **Frozen_Fireball**: An enemy fireball whose velocity has been set to zero as a result of the Shock_Ability being activated.
- **Shock_Timer**: The timestamp recorded at activation used to track when the Shock_Duration expires.
- **Ability_Used_Flag**: A boolean session variable that tracks whether the Shock_Ability has already been consumed this session.
- **HUD**: The HTML bar rendered above the canvas containing SCORE, LIVES, and ability status indicators.
- **Game_Loop**: The `loop(ts)` function driven by `requestAnimationFrame` in `game.js`.
- **Player**: The Kiro character controlled by the player.
- **Enemy**: An entity in the `enemies` array that periodically shoots fireballs at the Player.
- **Fireball**: A projectile in the `fireballs` array spawned by an Enemy and directed at the Player.

---

## Requirements

### Requirement 1: Shock Ability Activation

**User Story:** As a player, I want to press C to activate a shock ability, so that I can freeze enemy fireballs and stop enemies from shooting in a dangerous moment.

#### Acceptance Criteria

1. WHEN the player presses the C key and the Ability_Used_Flag is `false` and the game is in the `'playing'` state, THE Shock_Ability SHALL activate immediately.
2. WHEN the Shock_Ability activates, THE Shock_Ability SHALL set the Ability_Used_Flag to `true` so it cannot be used again in the same session.
3. WHEN `initGame()` is called, THE Shock_Ability SHALL reset the Ability_Used_Flag to `false` so the ability is available again in the new session.
4. IF the player presses the C key and the Ability_Used_Flag is `true`, THEN THE Shock_Ability SHALL produce no effect.
5. IF the player presses the C key while the game is in any state other than `'playing'`, THEN THE Shock_Ability SHALL produce no effect.

---

### Requirement 2: Fireball Freeze

**User Story:** As a player, I want all active enemy fireballs to stop moving when I activate the shock ability, so that I can safely navigate past them.

#### Acceptance Criteria

1. WHEN the Shock_Ability activates, THE Shock_Ability SHALL set the `vx` of every Fireball currently in the `fireballs` array to `0`.
2. WHILE a Frozen_Fireball remains in the `fireballs` array, THE Game_Loop SHALL not apply any movement update to it (i.e. `fb.x` SHALL not change while `fb.vx` is `0`).
3. WHEN a Frozen_Fireball collides with a platform or the Player, THE Shock_Ability SHALL allow normal collision handling to proceed (the fireball is removed on contact as usual).
4. WHEN the Shock_Duration expires, THE Shock_Ability SHALL remove all remaining Frozen_Fireballs from the `fireballs` array immediately.

---

### Requirement 3: Enemy Shoot Suppression

**User Story:** As a player, I want enemies to stop shooting for 5 seconds after I activate the shock ability, so that I have a window to advance through a dangerous area.

#### Acceptance Criteria

1. WHEN the Shock_Ability activates, THE Shock_Ability SHALL record the current timestamp as the Shock_Timer.
2. WHILE the elapsed time since the Shock_Timer is less than 5000 ms, THE `updateEnemies` function SHALL skip the shoot check for every Enemy, preventing any new Fireball from being spawned.
3. WHEN the elapsed time since the Shock_Timer reaches or exceeds 5000 ms, THE `updateEnemies` function SHALL resume normal shoot-check behaviour for all Enemies.
4. WHEN the Shock_Duration expires, THE Shock_Ability SHALL not reset enemy `shootTimer` values; each Enemy resumes shooting based on its existing `shootTimer` offset.

---

### Requirement 4: HUD Ability Indicator

**User Story:** As a player, I want to see whether my shock ability is available or has been used, so that I can make informed decisions about when to activate it.

#### Acceptance Criteria

1. THE HUD SHALL display a shock ability indicator labelled `SHOCK [C]` at all times while the game is in the `'playing'` state.
2. WHILE the Ability_Used_Flag is `false`, THE HUD SHALL render the indicator using the brand accent color `#790ECB` to signal the ability is ready.
3. WHEN the Ability_Used_Flag is `true`, THE HUD SHALL render the indicator in a muted color (e.g. `#444`) to signal the ability has been consumed.
4. WHEN `initGame()` is called, THE HUD SHALL update the indicator to the ready state immediately before the first frame is drawn.

---

### Requirement 5: Shock Activation Visual Feedback

**User Story:** As a player, I want a clear visual effect when I activate the shock ability, so that I know the ability fired successfully.

#### Acceptance Criteria

1. WHEN the Shock_Ability activates, THE Game_Loop SHALL render a brief full-canvas flash overlay in the brand color `#790ECB` at low opacity (approximately `0.25`) for no fewer than 4 and no more than 8 frames.
2. WHEN the Shock_Ability activates, THE Shock_Ability SHALL spawn a burst of purple particles at the Player's current position using the existing `spawnParticles` function with color `#790ECB`.
3. WHILE the Shock_Duration is active, THE Game_Loop SHALL render each Frozen_Fireball with a visually distinct style — specifically a blue-white color (`#aaddff`) and reduced opacity (`0.5`) — to distinguish frozen fireballs from normal ones.
4. WHEN the Shock_Duration expires, THE Game_Loop SHALL remove all remaining Frozen_Fireballs, so no revert of visual style is needed.
