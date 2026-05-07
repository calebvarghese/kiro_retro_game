# Tech Stack

## Core Technologies
- **Vanilla JavaScript** (ES6+) — no frameworks, no build step
- **HTML5 Canvas API** — all game rendering via `CanvasRenderingContext2D`
- **HTML/CSS** — UI shell, HUD, and overlay styling in `index.html`

## No Build System
This is a zero-dependency, zero-build project. There is no `package.json`, bundler, or transpiler. Files are served and run directly in the browser.

## Running the Game
Open `index.html` in a browser. For local development, use any static file server to avoid CORS issues with the image asset:

```bash
# Python
python3 -m http.server 8080

# Node (npx)
npx serve .
```

Then visit `http://localhost:8080`.

## Physics Constants (game.js)
| Constant     | Value | Purpose                        |
|--------------|-------|--------------------------------|
| `GRAVITY`    | 0.5   | Downward acceleration per frame |
| `JUMP_POWER` | -12   | Initial vertical velocity on jump |
| `SPEED`      | 3     | Max horizontal speed           |
| `FRICTION`   | 0.82  | Horizontal deceleration multiplier |

## Rendering
- Canvas size: 800 × 480 px
- Target: 60 FPS via `requestAnimationFrame`
- `image-rendering: pixelated` on the canvas for crisp pixel art scaling
- Camera uses smooth lerp follow (`camera.x += (target - camera.x) * 0.1`)

## Assets
- `kiro-logo.png` — player sprite (loaded as `HTMLImageElement`, drawn with `drawImage`)
