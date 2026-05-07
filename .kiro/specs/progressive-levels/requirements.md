# Requirements Document

## Introduction

This feature adds a progressive level system to Super Kiro World. Instead of ending the game when the player reaches the goal platform, the game advances to the next level. Each level is procedurally generated and progressively harder — enemy fireballs move faster, more enemies appear on platforms, and the world is longer. The current level number is shown in the HUD. Lives and score carry over between levels; the shock ability resets each level. Difficulty scales continuously with no hard cap.

## Glossary

- **Level**: A single procedurally generated world the player navigates from start to goal platform.
- **Level_Number**: A positive integer starting at 1 that increments each time the player reaches the goal platform. Displayed in the HUD.
- **Level_Transition**: The moment the player lands on the goal platform and the game advances to the next level.
- **Difficulty_Scalar**: A multiplier derived from the Level_Number used to scale fireball speed, enemy count, and world length.
- **Base_Fireball_Speed**: The fireball horizontal velocity at Level 1 (`2` units/frame, matching the current hardcoded value).
- **Base_Enemy_Count**: The expected number of enemies at Level 1, determined by the existing 50% spawn probability across 12 floating platforms (~6 enemies).
- **Base_Level_Length**: The total world width before the goal platform at Level 1 (`3200` px, matching the current `LEVEL_END` constant).
- **Goal_Platform**: The purple platform at the end of each level marked `isGoal: true`.
- **HUD**: The HTML bar rendered above the canvas containing SCORE, LIVES, SHOCK, HIGH SCORE, and now LEVEL indicators.
- **Game_Loop**: The `loop(ts)` function driven by `requestAnimationFrame` in `game.js`.
- **Player**: The Kiro character controlled by the player.
- **Enemy**: An entity in the `enemies` array that periodically shoots fireballs at the Player.
- **Fireball**: A projectile in the `fireballs` array spawned by an Enemy and directed at the Player.
- **Shock_Ability**: The single-use player power activated by pressing the C key, as defined in the shock-ability spec.
- **Session**: A full game run from `initGame()` until game over.

---

## Requirements

### Requirement 1: Level Progression on Goal

**User Story:** As a player, I want to advance to the next level when I reach the goal platform, so that the game continues with increasing challenge instead of ending.

#### Acceptance Criteria

1. WHEN the Player lands on the Goal_Platform, THE Level_System SHALL increment the Level_Number by 1 and begin a Level_Transition instead of showing the win overlay.
2. WHEN a Level_Transition begins, THE Level_System SHALL display the existing message overlay with the new Level_Number, the current score, any perfect-run bonus earned, and a "CONTINUE" button.
3. WHEN the player clicks the "CONTINUE" button during a Level_Transition, THE Level_System SHALL call `buildLevel()` to generate a new procedural world for the next level and reposition the Player at the starting spawn point.
4. WHEN a Level_Transition begins, THE Level_System SHALL clear all active fireballs, player balls, particles, and enemies from the previous level before the new level starts.
5. WHEN a new game begins via `initGame()`, THE Level_System SHALL set the Level_Number to 1.

---

### Requirement 2: Difficulty Scaling — Fireball Speed

**User Story:** As a player, I want enemy fireballs to move faster on higher levels, so that the game becomes progressively more challenging.

#### Acceptance Criteria

1. WHEN an Enemy spawns a Fireball on Level N, THE Level_System SHALL set the Fireball's horizontal speed to `Base_Fireball_Speed × Difficulty_Scalar(N)`.
2. THE Difficulty_Scalar(N) SHALL equal `1 + (N - 1) × 0.1`, producing a 10% speed increase per level (e.g. Level 1 = 1.0×, Level 2 = 1.1×, Level 5 = 1.4×).
3. THE Level_System SHALL apply the Difficulty_Scalar to both leftward and rightward fireball directions, preserving the sign of the velocity.
4. THE Level_System SHALL apply fireball speed scaling for all levels from 1 through N with no hard cap on N.

---

### Requirement 3: Difficulty Scaling — Enemy Count

**User Story:** As a player, I want more enemies to appear on higher levels, so that the game becomes progressively harder to navigate.

#### Acceptance Criteria

1. WHEN `buildLevel()` generates floating platforms on Level N, THE Level_System SHALL increase the probability that each floating platform spawns an enemy according to the Difficulty_Scalar(N).
2. THE enemy spawn probability SHALL be `min(0.5 × Difficulty_Scalar(N), 1.0)`, capped at 100% so every platform has an enemy at sufficiently high levels (Level 6 and above at 10% scaling).
3. THE Level_System SHALL apply enemy count scaling for all levels from 1 through N with no hard cap on N.

---

### Requirement 4: Difficulty Scaling — World Length

**User Story:** As a player, I want each level to be longer than the last, so that I have more ground to cover and more obstacles to navigate.

#### Acceptance Criteria

1. WHEN `buildLevel()` generates a level for Level N, THE Level_System SHALL set the world length to `Base_Level_Length + (N - 1) × 400` pixels.
2. THE Goal_Platform SHALL always be placed at the end of the scaled world length, ensuring the player must traverse the full level.
3. THE Level_System SHALL apply world length scaling for all levels from 1 through N with no hard cap on N.

---

### Requirement 5: Persistent Lives Across Levels

**User Story:** As a player, I want my lives to carry over between levels, so that I am not reset to full health when I advance.

#### Acceptance Criteria

1. WHEN a Level_Transition occurs, THE Level_System SHALL preserve the current `lives` value without modification.
2. WHEN a Level_Transition occurs, THE Level_System SHALL NOT reset `lives` to any default value.
3. IF the Player loses all lives during any level, THEN THE Level_System SHALL trigger the game over state exactly as it does today.

---

### Requirement 6: Persistent Score Across Levels

**User Story:** As a player, I want my score to accumulate across all levels, so that reaching higher levels is rewarded.

#### Acceptance Criteria

1. WHEN a Level_Transition occurs, THE Level_System SHALL preserve the current `score` value without modification.
2. WHEN a Level_Transition occurs, THE Level_System SHALL NOT reset `score` to zero.
3. WHEN the Player collects a star or defeats an enemy on any level, THE Level_System SHALL add points to the running total using the existing scoring rules (+10 per star, +100 per enemy).
4. WHEN a Level_Transition begins and the Player collected every star on that level, THE Level_System SHALL award the perfect-run bonus of +100 points before displaying the transition overlay.

---

### Requirement 7: Shock Ability Reset Per Level

**User Story:** As a player, I want my shock ability to be available again at the start of each new level, so that I always have a tool to deal with the increased difficulty.

#### Acceptance Criteria

1. WHEN a Level_Transition occurs, THE Level_System SHALL reset the `shockUsed` flag to `false`.
2. WHEN a Level_Transition occurs, THE Level_System SHALL reset `shockTimer` to `0` and `shockFlashFrames` to `0`.
3. WHEN a Level_Transition occurs, THE HUD SHALL update the shock indicator to the ready state (color `#790ECB`, text `READY`) before the first frame of the new level is drawn.
4. WHEN a new game begins via `initGame()`, THE Level_System SHALL set the shock ability to the ready state as it does today.

---

### Requirement 8: Level Number HUD Display

**User Story:** As a player, I want to see the current level number on screen at all times, so that I know how far I have progressed.

#### Acceptance Criteria

1. THE HUD SHALL display a level indicator showing the current Level_Number at all times while the game is in the `'playing'` state.
2. WHEN the Level_Number changes, THE HUD SHALL update the level indicator immediately before the first frame of the new level is drawn.
3. THE level indicator SHALL use the same font, color scheme, and styling as the existing HUD elements (white label, `#790ECB` accent for the value).
4. WHEN a new game begins via `initGame()`, THE HUD SHALL display Level_Number 1.

---

### Requirement 9: Level Transition Visual Feedback

**User Story:** As a player, I want a clear visual cue when I advance to the next level, so that the transition feels satisfying and I know a new level has started.

#### Acceptance Criteria

1. WHEN a Level_Transition begins, THE Level_System SHALL display the existing message overlay showing the new Level_Number, the current score, and any perfect-run bonus earned.
2. THE overlay SHALL include a "CONTINUE" button that the player clicks to start the next level.
3. WHEN the "CONTINUE" button is clicked, THE Level_System SHALL hide the overlay and begin the next level in the `'playing'` state.
4. WHILE the transition overlay is displayed, THE Game_Loop SHALL set `gameState` to a non-`'playing'` value so player input is not processed.
