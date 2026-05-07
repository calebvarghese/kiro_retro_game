# Project Structure

```
/
├── index.html        # Game shell — canvas, HUD, overlay UI, and all CSS
├── game.js           # All game logic (single file)
├── kiro-logo.png     # Player sprite
└── .kiro/
    ├── steering/     # AI assistant context files
    └── skills/       # Kiro skills
```

## Architecture: Single-File Game Logic

All gameplay code lives in `game.js`, organized into clearly commented sections:

| Section              | Responsibility                                              |
|----------------------|-------------------------------------------------------------|
| Constants            | `GRAVITY`, `JUMP_POWER`, `SPEED`, `FRICTION`               |
| Input                | `keys` map updated by `keydown`/`keyup` listeners          |
| Game state           | `score`, `lives`, `gameState`, `player`, `platforms`, etc. |
| Level generation     | `buildLevel()` — procedural platforms and collectibles     |
| Player update        | `updatePlayer()` — physics, collision, collectibles        |
| Particle system      | `spawnParticles()`, `updateParticles()`, `drawParticles()` |
| Draw helpers         | `drawBackground()`, `drawPlatforms()`, `drawCollectibles()`, `drawPlayer()` |
| HUD / Overlay        | `updateHUD()`, `showOverlay()`                             |
| Main loop            | `loop(ts)` via `requestAnimationFrame`                     |

## Conventions
- Section headers use `// ── Section Name ───` comment style for easy scanning
- Game state string enum: `'playing' | 'dead' | 'win' | 'gameover'`
- All drawing is offset by `camera.x` / `camera.y` for scrolling
- Off-screen objects are culled before drawing (check `px < 0 || px > W`)
- Kiro brand color `#790ECB` (purple-500) is used for primary accents throughout
- `Courier New` monospace font used for all in-game and HUD text
