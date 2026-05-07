# Requirements Document

## Introduction

This feature adds fireball-shooting enemies to Super Kiro World. Enemies are placed on platforms during level generation and shoot fireballs at the player when the player is within visible range. Fireballs travel horizontally, leave a red particle trail, and explode on contact with platforms, walls, or the player. A fireball hit costs the player one life.

## Glossary

- **Enemy**: A stationary hostile character rendered using `bad.svg`, placed on a platform during level generation.
- **Fireball**: A red projectile launched horizontally by an Enemy toward the Player.
- **Explosion**: A burst of red/orange particles spawned when a Fireball collides with a solid surface or the Player.
- **Particle_Trail**: A continuous stream of small red particles emitted from the rear of a moving Fireball.
- **Visible_Range**: The horizontal distance within which an Enemy can detect the Player, equal to the canvas width (800 px).
- **Player**: The Kiro character controlled by the user.
- **Level_Generator**: The `buildLevel()` function responsible for procedurally creating platforms, collectibles, and now enemies.
- **Fireball_System**: The collection of functions responsible for spawning, updating, and drawing fireballs.
- **Collision_System**: The existing AABB collision logic extended to handle fireball–platform and fireball–player interactions.

---

## Requirements

### Requirement 1: Enemy Placement During Level Generation

**User Story:** As a player, I want enemies to appear on platforms throughout the level, so that the world feels dangerous and I have obstacles to navigate around.

#### Acceptance Criteria

1. WHEN `buildLevel()` runs, THE Level_Generator SHALL place between 1 and 3 Enemy instances on each randomly generated floating platform with a 50% probability per platform.
2. WHEN `buildLevel()` runs, THE Level_Generator SHALL place no Enemy on the starting safe ground platform (x: 0, y: 420, w: 280) to give the player a safe spawn zone.
3. WHEN `buildLevel()` runs, THE Level_Generator SHALL position each Enemy at the horizontal center of its platform, sitting on top of it (enemy y = platform.y − enemy height).
4. WHEN `initGame()` is called, THE Level_Generator SHALL reset the enemies array so that each new game starts with a freshly generated enemy layout.
5. THE Enemy SHALL use `bad.svg` as its sprite, loaded as an `HTMLImageElement` and drawn with `drawImage` at 40 × 40 px.

---

### Requirement 2: Enemy Rendering

**User Story:** As a player, I want enemies to be clearly visible on platforms so that I can identify threats and plan my movement.

#### Acceptance Criteria

1. WHEN an Enemy is within the visible canvas viewport (camera-adjusted x between −40 and 840), THE Enemy SHALL be drawn using `bad.svg` at its world position offset by `camera.x`.
2. WHEN an Enemy is outside the visible canvas viewport, THE Enemy SHALL be skipped during the draw pass to preserve rendering performance.
3. THE Enemy SHALL be drawn at 40 × 40 px, consistent with the Player sprite dimensions.
4. WHILE the game state is `'playing'`, THE Enemy SHALL remain stationary on its platform and SHALL NOT apply gravity or move horizontally.

---

### Requirement 3: Fireball Shooting Behaviour

**User Story:** As a player, I want enemies to shoot fireballs at me when I'm nearby, so that I must time my movements carefully and stay alert.

#### Acceptance Criteria

1. WHEN the Player's world x position is within 800 px of an Enemy's world x position, THE Enemy SHALL enter an active shooting state.
2. WHILE an Enemy is in the active shooting state, THE Fireball_System SHALL spawn one Fireball from the Enemy's position every 2 seconds (120 frames at 60 FPS).
3. WHEN a Fireball is spawned, THE Fireball_System SHALL set its horizontal velocity to 4 px/frame directed toward the Player's current x position (negative if Player is to the left, positive if to the right).
4. WHEN a Fireball is spawned, THE Fireball_System SHALL set its vertical velocity to 0 and SHALL NOT apply gravity, so the fireball travels in a straight horizontal line.
5. WHEN the Player moves outside the 800 px visible range of an Enemy, THE Enemy SHALL stop spawning new Fireballs but existing Fireballs SHALL continue traveling until they collide or leave the level bounds.
6. IF a Fireball travels more than 1600 px from its spawn point, THEN THE Fireball_System SHALL remove it from the active fireballs array.

---

### Requirement 4: Fireball Visual Effects

**User Story:** As a player, I want fireballs to look dramatic with a glowing red body and a particle trail, so that they are easy to spot and the game feels visually exciting.

#### Acceptance Criteria

1. THE Fireball_System SHALL draw each active Fireball as a filled red circle with radius 7 px and color `#ff4400`.
2. THE Fireball_System SHALL apply a `shadowColor` of `#ff4400` and `shadowBlur` of 14 to each Fireball to produce a glowing effect.
3. WHILE a Fireball is in motion, THE Fireball_System SHALL call `spawnParticles()` every frame at the Fireball's current position with color `#ff2200` to produce a continuous red particle trail.
4. WHEN a Fireball collides with a platform or the Player, THE Fireball_System SHALL call `spawnParticles()` at the collision point with color `#ff6600` and spawn 20 particles to produce an explosion effect distinct from the trail.
5. THE Fireball_System SHALL draw Fireballs after platforms and before the Player in the draw order so that the glow appears behind the Player sprite.

---

### Requirement 5: Fireball–Player Collision and Life Loss

**User Story:** As a player, I want a fireball hit to cost me a life, so that avoiding enemies has meaningful consequences and the game remains challenging.

#### Acceptance Criteria

1. WHEN a Fireball's bounding box (14 × 14 px centred on the fireball) overlaps the Player's bounding box using AABB collision, THE Collision_System SHALL call `loseLife()` and remove the Fireball from the active fireballs array.
2. WHEN `loseLife()` is called due to a Fireball hit, THE Collision_System SHALL spawn an explosion at the Player's centre position with color `#ff6600` before delegating to the existing `loseLife()` logic.
3. IF the game state is not `'playing'`, THEN THE Collision_System SHALL skip all fireball–player collision checks.
4. WHEN a Fireball collides with any platform (checked via AABB against each platform rectangle), THE Collision_System SHALL spawn an explosion at the Fireball's position and remove the Fireball from the active fireballs array.
5. WHEN `initGame()` is called, THE Fireball_System SHALL clear the active fireballs array so no fireballs persist across game restarts.
