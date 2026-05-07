// Vanilla JS / HTML5 Canvas platformer
// Physics: gravity 0.5 | jumpPower -12 | speed 3 | friction 0.82
// Update loop runs at fixed 60Hz; render is variable-rate.

const canvas  = document.getElementById('gameCanvas');
const ctx     = canvas.getContext('2d');
const W       = canvas.width;   // 800
const H       = canvas.height;  // 480

// ── HUD refs ─────────────────────────────────────────────────────────────────
const highScoreDisplay = document.getElementById('high-score-display');
const scoreDisplay = document.getElementById('score-display');
const livesDisplay = document.getElementById('lives-display');
const shockDisplay = document.getElementById('shock-display');
const overlay      = document.getElementById('message-overlay');
const msgTitle     = document.getElementById('msg-title');
const msgBody      = document.getElementById('msg-body');
const msgBtn       = document.getElementById('msg-btn');

// ── Constants ─────────────────────────────────────────────────────────────────
const GRAVITY    = 0.5;
const JUMP_POWER = -12;
const SPEED      = 3;
const FRICTION   = 0.82;

// ── Kiro sprite ───────────────────────────────────────────────────────────────
const kiroImg = new Image();
kiroImg.src   = 'kiro-logo.png';

const badImg = new Image();
badImg.src   = 'bad-red.svg';

const goodBallImg = new Image();
goodBallImg.src   = 'good-ball.svg';

// ── Input ─────────────────────────────────────────────────────────────────────
const keys = {};
window.addEventListener('keydown', e => { keys[e.code] = true;  });
window.addEventListener('keyup',   e => { keys[e.code] = false; });

// ── Camera ────────────────────────────────────────────────────────────────────
const camera = { x: 0, y: 0 };

// ── Game state ────────────────────────────────────────────────────────────────
let score, lives, gameState; // 'playing' | 'dead' | 'win' | 'gameover'
let flashTimer = 0; // frames of red screen flash remaining
let player, platforms, collectibles, particles, enemies, fireballs, playerBalls;

// ── Shock Ability ─────────────────────────────────────────────────────────────
let shockUsed         = false; // Ability_Used_Flag — true once consumed this session
let shockTimer        = 0;     // DOMHighResTimeStamp recorded at activation
let shockFlashFrames  = 0;     // Countdown for purple canvas flash (frames remaining)
let shockKeyWasPressed = false; // Edge detection so shock only fires on fresh KeyC press

// ── High Score ────────────────────────────────────────────────────────────────
const HIGH_SCORE_KEY = 'superKiroHighScore';
const CONFETTI_COLORS = ['#790ECB', '#ffd700', '#ffffff', '#00ccff', '#ff69b4', '#ff6600'];
let highScore = 0;
let newHighScoreTriggered = false;
let confettiParticles = [];

function loadHighScore() {
  try {
    const stored = localStorage.getItem(HIGH_SCORE_KEY);
    const parsed = parseInt(stored, 10);
    highScore = isNaN(parsed) ? 0 : parsed;
  } catch (e) {
    highScore = 0;
  }
}

function saveHighScore(value) {
  try {
    localStorage.setItem(HIGH_SCORE_KEY, value);
  } catch (e) {
    // silently ignore storage errors
  }
}

function checkNewHighScore() {
  if (score > highScore && !newHighScoreTriggered) {
    highScore = score;
    saveHighScore(score);
    updateHUD();
    newHighScoreTriggered = true;
    spawnConfetti();
  }
}

function spawnConfetti() {
  const count = 80 + Math.floor(Math.random() * 41); // 80–120
  for (let i = 0; i < count; i++) {
    confettiParticles.push({
      x:       Math.random() * W,
      y:       Math.random() * (H / 3),
      vx:      (Math.random() * 6) - 3,
      vy:      (Math.random() * 5) - 6,
      w:       6 + Math.random() * 4,
      h:       3 + Math.random() * 2,
      angle:   Math.random() * Math.PI * 2,
      av:      (Math.random() * 0.3) - 0.15,
      opacity: 1.0,
      decay:   0.008 + Math.random() * 0.01,
      color:   CONFETTI_COLORS[Math.floor(Math.random() * CONFETTI_COLORS.length)],
    });
  }
}

function updateConfetti() {
  for (let i = confettiParticles.length - 1; i >= 0; i--) {
    const p = confettiParticles[i];
    p.vy      += 0.2; // gravity
    p.x       += p.vx;
    p.y       += p.vy;
    p.angle   += p.av;
    p.opacity -= p.decay;
    if (p.opacity <= 0 || p.y > H) {
      confettiParticles.splice(i, 1);
    }
  }
}

function drawConfetti() {
  if (confettiParticles.length === 0) return;
  for (const p of confettiParticles) {
    ctx.save();
    ctx.globalAlpha = p.opacity;
    ctx.fillStyle   = p.color;
    ctx.translate(p.x, p.y);
    ctx.rotate(p.angle);
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
}

// ── Level generation ──────────────────────────────────────────────────────────
// Procedurally generates ground chunks, floating platforms, collectibles,
// and a goal platform — all randomly placed each run.
function buildLevel() {
  platforms    = [];
  collectibles = [];
  particles    = [];
  enemies      = [];
  fireballs    = [];
  playerBalls  = [];

  const LEVEL_END = 3200; // total level width before goal

  // ── Starting safe ground (always fixed so player spawns safely) ────────────
  platforms.push({ x: 0, y: 420, w: 280, h: 20 });

  // ── Random ground chunks ───────────────────────────────────────────────────
  // Walk forward leaving random gaps between chunks
  let gx = 280 + rand(120, 200); // first gap after start platform
  while (gx < LEVEL_END - 200) {
    const gw = rand(160, 300);
    platforms.push({ x: gx, y: 420, w: gw, h: 20 });
    // Place 1–3 stars on this ground chunk
    const starCount = randInt(1, 3);
    for (let s = 0; s < starCount; s++) {
      collectibles.push({
        x: gx + rand(20, gw - 20),
        y: 395,
        r: 10, collected: false,
        angle: Math.random() * Math.PI * 2,
      });
    }
    gx += gw + rand(130, 220); // gap between ground chunks
  }

  // ── Random floating platforms ──────────────────────────────────────────────
  // Spread them across the level, varying height in reachable bands
  const FLOAT_COUNT = 12;
  const xStep = LEVEL_END / FLOAT_COUNT;

  for (let i = 0; i < FLOAT_COUNT; i++) {
    const fx = i * xStep + rand(20, xStep - 120);
    const fy = rand(160, 360); // vertical range
    const fw = rand(80, 140);
    platforms.push({ x: fx, y: fy, w: fw, h: 16 });

    // 50% chance to place an enemy on this floating platform
    if (Math.random() < 0.5) {
      enemies.push({
        x: fx + fw / 2 - 20,
        y: fy - 40,
        w: 40, h: 40,
        shootTimer: Math.random() * 1000, // ms offset so enemies don't all fire at once
      });
    }

    // 60% chance of a star on each floating platform
    if (Math.random() < 0.6) {
      collectibles.push({
        x: fx + fw / 2,
        y: fy - 20,
        r: 10, collected: false,
        angle: Math.random() * Math.PI * 2,
      });
    }
  }

  // ── Goal platform (always at the end) ─────────────────────────────────────
  platforms.push({ x: LEVEL_END + 100, y: 360, w: 200, h: 20, isGoal: true });
}

// ── Small random helpers ───────────────────────────────────────────────────────
function rand(min, max)    { return min + Math.random() * (max - min); }
function randInt(min, max) { return Math.floor(rand(min, max + 1)); }

function spawnPlayer() {
  player = {
    x: 60, y: 360,
    w: 40, h: 40,
    vx: 0, vy: 0,
    onGround: false,
    facingRight: true,
    jumpBuffer: 0,   // coyote-time / jump buffer frames
    coyoteTime: 0,
    jumpsLeft: 2,    // 2 = can still double-jump, 1 = used first jump, 0 = no jumps left
    jumpWasPressed: false, // edge-detection so holding jump doesn't consume double jump
    shootCooldown: 0,
  };
}

function initGame() {
  score      = 0;
  lives      = 3;
  newHighScoreTriggered = false;
  confettiParticles     = [];
  gameState  = 'playing';
  buildLevel();
  spawnPlayer();
  camera.x   = 0;
  camera.y   = 0;
  shockUsed        = false;
  shockTimer       = 0;
  shockFlashFrames = 0;
  shockKeyWasPressed = false;
  flashTimer       = 0;
  updateHUD();
  overlay.style.display = 'none';
}

// ── HUD ───────────────────────────────────────────────────────────────────────
function updateHUD() {
  scoreDisplay.textContent = score;
  livesDisplay.textContent = lives;
  highScoreDisplay.textContent = highScore;
  shockDisplay.textContent = shockUsed ? 'USED' : 'READY';
  shockDisplay.style.color = shockUsed ? '#444' : '#790ECB';
}

// ── Particle system ───────────────────────────────────────────────────────────
function spawnParticles(x, y, color) {
  for (let i = 0; i < 10; i++) {
    const angle = Math.random() * Math.PI * 2;
    const speed = 1.5 + Math.random() * 3;
    particles.push({
      x, y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed - 2,
      life: 1,
      decay: 0.04 + Math.random() * 0.04,
      r: 1.5 + Math.random() * 2,
      color,
    });
  }
}

function updateParticles() {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.x   += p.vx;
    p.y   += p.vy;
    p.vy  += 0.15;
    p.life -= p.decay;
    if (p.life <= 0) particles.splice(i, 1);
  }
}

function drawParticles() {
  for (const p of particles) {
    ctx.save();
    ctx.globalAlpha = p.life;
    ctx.fillStyle   = p.color;
    ctx.beginPath();
    ctx.arc(p.x - camera.x, p.y - camera.y, p.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

// ── Enemy & Fireball System ───────────────────────────────────────────────────
function spawnExplosion(x, y) {
  spawnParticles(x, y, '#ff6600');
  spawnParticles(x, y, '#ffaa00');
}

function spawnBigExplosion(x, y) {
  spawnParticles(x, y, '#ff6600');
  spawnParticles(x, y, '#ffaa00');
  spawnParticles(x, y, '#ffffff');
  spawnParticles(x, y, '#ff2200');
}

function updateEnemies(ts) {
  if (gameState !== 'playing') return;
  for (const enemy of enemies) {
    if (Math.abs(player.x - enemy.x) <= 800) {
      if (shockUsed && ts - shockTimer < 5000) continue; // suppressed during Shock_Duration
      if (ts - enemy.shootTimer >= 2500) {
        const direction = player.x >= enemy.x ? 1 : -1;
        fireballs.push({
          x: enemy.x + 20,
          y: enemy.y + 20,
          vx: 2 * direction,
          vy: 0,
          spawnX: enemy.x + 20,
        });
        enemy.shootTimer = ts;
      }
    }
  }
}

function updateFireballs(ts) {
  if (gameState !== 'playing') return;
  for (let i = fireballs.length - 1; i >= 0; i--) {
    const fb = fireballs[i];
    if (fb.vx !== 0) {
      fb.x += fb.vx;
      // Particle trail every frame
      spawnParticles(fb.x, fb.y, '#ff2200');
    }

    // Range cull
    if (Math.abs(fb.x - fb.spawnX) > 1600) {
      fireballs.splice(i, 1);
      continue;
    }

    // Platform collision
    let hitPlatform = false;
    for (const plat of platforms) {
      if (rectOverlap(fb.x - 7, fb.y - 7, 14, 14, plat.x, plat.y, plat.w, plat.h)) {
        spawnExplosion(fb.x, fb.y);
        fireballs.splice(i, 1);
        hitPlatform = true;
        break;
      }
    }
    if (hitPlatform) continue;

    // Player collision (frozen fireballs are inert)
    if (fb.vx !== 0 && rectOverlap(fb.x - 7, fb.y - 7, 14, 14, player.x, player.y, player.w, player.h)) {
      spawnExplosion(player.x + 20, player.y + 20);
      fireballs.splice(i, 1);
      loseLife();
    }
  }

  // Expiry cleanup — remove all frozen fireballs when Shock_Duration elapses
  if (shockUsed && ts - shockTimer >= 5000) {
    for (let i = fireballs.length - 1; i >= 0; i--) {
      if (fireballs[i].vx === 0) fireballs.splice(i, 1);
    }
  }
}

function updatePlayerBalls() {
  if (gameState !== 'playing') return;
  for (let i = playerBalls.length - 1; i >= 0; i--) {
    const ball = playerBalls[i];
    ball.x += ball.vx;

    // Range cull
    if (Math.abs(ball.x - ball.spawnX) > 1200) {
      playerBalls.splice(i, 1);
      continue;
    }

    // Platform collision
    let hitSomething = false;
    for (const plat of platforms) {
      if (rectOverlap(ball.x - 7, ball.y - 7, 14, 14, plat.x, plat.y, plat.w, plat.h)) {
        spawnExplosion(ball.x, ball.y);
        playerBalls.splice(i, 1);
        hitSomething = true;
        break;
      }
    }
    if (hitSomething) continue;

    // Enemy collision
    for (let ei = enemies.length - 1; ei >= 0; ei--) {
      const enemy = enemies[ei];
      if (rectOverlap(ball.x - 7, ball.y - 7, 14, 14, enemy.x, enemy.y, enemy.w, enemy.h)) {
        spawnBigExplosion(enemy.x + 20, enemy.y + 20);
        enemies.splice(ei, 1);
        playerBalls.splice(i, 1);
        score += 100;
        checkNewHighScore();
        updateHUD();
        hitSomething = true;
        break;
      }
    }
    if (hitSomething) continue;

    // Enemy fireball collision — player ball cancels an enemy fireball
    for (let fi = fireballs.length - 1; fi >= 0; fi--) {
      const fb = fireballs[fi];
      if (rectOverlap(ball.x - 7, ball.y - 7, 14, 14, fb.x - 7, fb.y - 7, 14, 14)) {
        const mx = (ball.x + fb.x) / 2;
        const my = (ball.y + fb.y) / 2;
        spawnParticles(mx, my, '#ffffff');
        spawnParticles(mx, my, '#ffffff');
        fireballs.splice(fi, 1);
        playerBalls.splice(i, 1);
        hitSomething = true;
        break;
      }
    }
    if (hitSomething) continue;
  }
}

// ── AABB collision helpers ────────────────────────────────────────────────────
function rectOverlap(ax, ay, aw, ah, bx, by, bw, bh) {
  return ax < bx + bw && ax + aw > bx && ay < by + bh && ay + ah > by;
}

// ── Player update ─────────────────────────────────────────────────────────────
function updatePlayer(ts) {
  if (gameState !== 'playing') return;

  // Horizontal input
  if (keys['ArrowLeft']  || keys['KeyA']) { player.vx -= SPEED * 0.4; player.facingRight = false; }
  if (keys['ArrowRight'] || keys['KeyD']) { player.vx += SPEED * 0.4; player.facingRight = true;  }

  // Clamp horizontal speed
  player.vx = Math.max(-SPEED, Math.min(SPEED, player.vx));

  // Friction
  if (!keys['ArrowLeft'] && !keys['KeyA'] && !keys['ArrowRight'] && !keys['KeyD']) {
    player.vx *= FRICTION;
    if (Math.abs(player.vx) < 0.1) player.vx = 0;
  }

  // Jump (with coyote time + jump buffer, and double jump)
  const jumpPressed = keys['ArrowUp'] || keys['KeyW'] || keys['Space'];
  if (jumpPressed) player.jumpBuffer = 8;
  if (player.jumpBuffer > 0) player.jumpBuffer--;

  if (player.coyoteTime > 0) player.coyoteTime--;

  if (player.jumpBuffer > 0 && player.coyoteTime > 0) {
    // Normal ground jump
    player.vy         = JUMP_POWER;
    player.jumpBuffer = 0;
    player.coyoteTime = 0;
    player.onGround   = false;
    player.jumpsLeft  = 1; // used first jump; one double-jump remains
  } else if (jumpPressed && !player.jumpWasPressed && !player.onGround && player.jumpsLeft > 0 && player.coyoteTime <= 0) {
    // Double jump — fires on the fresh press while airborne
    player.vy        = JUMP_POWER * 0.85; // slightly weaker than first jump
    player.jumpsLeft = 0;
    player.jumpBuffer = 0;
    spawnParticles(player.x + player.w / 2, player.y + player.h, '#790ECB');
  }

  player.jumpWasPressed = jumpPressed;

  // Shock ability — C key (edge-detected: fires only on fresh press)
  const shockPressed = !!keys['KeyC'];
  if (shockPressed && !shockKeyWasPressed && !shockUsed && gameState === 'playing') {
    shockUsed        = true;
    shockTimer       = ts;
    shockFlashFrames = 6;
    for (const fb of fireballs) fb.vx = 0;
    spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#790ECB');
    updateHUD();
  }
  shockKeyWasPressed = shockPressed;

  // Shoot input
  if ((keys['KeyF'] || keys['ShiftLeft']) && player.shootCooldown <= 0) {
    playerBalls.push({
      x: player.x + player.w / 2,
      y: player.y + player.h / 2,
      vx: player.facingRight ? 8 : -8,
      vy: 0,
      spawnX: player.x,
    });
    player.shootCooldown = 20;
  }
  if (player.shootCooldown > 0) player.shootCooldown--;

  // Gravity
  player.vy += GRAVITY;

  // Move X
  player.x += player.vx;

  // Collide X with platforms
  for (const plat of platforms) {
    if (rectOverlap(player.x, player.y, player.w, player.h, plat.x, plat.y, plat.w, plat.h)) {
      if (player.vx > 0) player.x = plat.x - player.w;
      else if (player.vx < 0) player.x = plat.x + plat.w;
      player.vx = 0;
    }
  }

  // Move Y
  player.y += player.vy;
  player.onGround = false;

  // Collide Y with platforms
  for (const plat of platforms) {
    if (rectOverlap(player.x, player.y, player.w, player.h, plat.x, plat.y, plat.w, plat.h)) {
      if (player.vy > 0) {
        // Landing on top
        player.y        = plat.y - player.h;
        player.vy       = 0;
        player.onGround = true;
        player.coyoteTime = 8;
        player.jumpsLeft  = 2; // restore both jumps on landing

        // Goal platform check
        if (plat.isGoal) triggerWin();
      } else if (player.vy < 0) {
        // Hitting ceiling
        player.y  = plat.y + plat.h;
        player.vy = 0;
      }
    }
  }

  // Fell off the world
  if (player.y > H + 100) {
    loseLife();
    return;
  }

  // Collectibles
  for (const c of collectibles) {
    if (c.collected) continue;
    const dx = (player.x + player.w / 2) - c.x;
    const dy = (player.y + player.h / 2) - c.y;
    if (Math.sqrt(dx * dx + dy * dy) < player.w / 2 + c.r) {
      c.collected = true;
      score += 10;
      checkNewHighScore();
      updateHUD();
      spawnParticles(c.x, c.y, '#ffd700');
    }
  }

  // Smooth camera follow
  const targetX = player.x - W / 2 + player.w / 2;
  camera.x += (targetX - camera.x) * 0.1;
  camera.x  = Math.max(0, camera.x);
}

// ── Life / win logic ──────────────────────────────────────────────────────────
function loseLife() {
  lives--;
  updateHUD();
  spawnParticles(player.x + player.w / 2, player.y + player.h / 2, '#790ECB');
  flashTimer = 8;

  if (lives <= 0) {
    gameState = 'gameover';
    showOverlay('GAME OVER', `Final score: ${score}`, 'TRY AGAIN', newHighScoreTriggered);
  } else {
    // Respawn
    spawnPlayer();
  }
}

function triggerWin() {
  if (gameState !== 'playing') return;
  gameState = 'win';
  const remaining = collectibles.filter(c => !c.collected).length;
  const bonus      = remaining === 0 ? 100 : 0;
  score += bonus;
  checkNewHighScore();
  updateHUD();
  showOverlay(
    'LEVEL COMPLETE! 🎉',
    `Score: ${score}${bonus ? '  (+100 perfect bonus!)' : ''}`,
    'PLAY AGAIN',
    newHighScoreTriggered
  );
}

function showOverlay(title, body, btn, isNewHighScore = false) {
  msgTitle.textContent = title;
  msgBody.innerHTML    = body;
  msgBtn.textContent   = btn;

  // Remove any existing high-score line before adding a new one
  const existing = msgBody.querySelector('.hs-line');
  if (existing) existing.remove();

  const hsLine = document.createElement('p');
  hsLine.className = 'hs-line';
  if (isNewHighScore) {
    hsLine.textContent = '🏆 New High Score!';
    hsLine.style.color = '#790ECB';
    hsLine.style.fontWeight = 'bold';
  } else {
    hsLine.textContent = `Best: ${highScore}`;
    hsLine.style.color = '#c0b0d8';
  }
  msgBody.appendChild(hsLine);

  overlay.style.display = 'flex';
}

msgBtn.addEventListener('click', initGame);

// ── Draw helpers ──────────────────────────────────────────────────────────────
function drawBackground() {
  // Sky gradient
  const grad = ctx.createLinearGradient(0, 0, 0, H);
  grad.addColorStop(0,   '#0a0a1a');
  grad.addColorStop(1,   '#1a0a2e');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, H);

  // Parallax stars (static seed)
  ctx.fillStyle = 'rgba(255,255,255,0.5)';
  const starSeed = [
    [50,30],[120,80],[200,20],[310,60],[400,15],[500,45],[650,25],[720,70],
    [80,120],[180,100],[260,140],[370,90],[450,130],[560,110],[680,150],[760,95],
  ];
  for (const [sx, sy] of starSeed) {
    const px = ((sx - camera.x * 0.15) % W + W) % W;
    ctx.fillRect(px, sy, 2, 2);
  }

}

function drawPlatforms() {
  for (const plat of platforms) {
    const px = plat.x - camera.x;
    if (px + plat.w < 0 || px > W) continue; // cull off-screen

    if (plat.isGoal) {
      // Goal platform glows purple
      ctx.shadowColor = '#790ECB';
      ctx.shadowBlur  = 16;
      ctx.fillStyle   = '#790ECB';
      ctx.fillRect(px, plat.y - camera.y, plat.w, plat.h);
      ctx.shadowBlur  = 0;

      // "GOAL" label
      ctx.fillStyle   = '#fff';
      ctx.font        = 'bold 13px Courier New';
      ctx.textAlign   = 'center';
      ctx.fillText('★ GOAL ★', px + plat.w / 2, plat.y - camera.y - 6);
    } else {
      // Normal platform — top highlight
      ctx.fillStyle = '#3a2060';
      ctx.fillRect(px, plat.y - camera.y, plat.w, plat.h);
      ctx.fillStyle = '#5a30a0';
      ctx.fillRect(px, plat.y - camera.y, plat.w, 4);
    }
  }
}

function drawCollectibles(ts) {
  for (const c of collectibles) {
    if (c.collected) continue;
    const cx = c.x - camera.x;
    const cy = c.y - camera.y;
    if (cx < -20 || cx > W + 20) continue;

    c.angle += 0.05;
    const bob = Math.sin(ts * 0.003 + c.angle) * 4;

    // Glow
    ctx.save();
    ctx.shadowColor = '#ffd700';
    ctx.shadowBlur  = 12;
    ctx.fillStyle   = '#ffd700';
    ctx.beginPath();
    // Draw a 5-point star
    for (let i = 0; i < 10; i++) {
      const r     = i % 2 === 0 ? c.r : c.r * 0.45;
      const angle = (Math.PI / 5) * i - Math.PI / 2;
      const sx    = cx + Math.cos(angle) * r;
      const sy    = cy + bob + Math.sin(angle) * r;
      i === 0 ? ctx.moveTo(sx, sy) : ctx.lineTo(sx, sy);
    }
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

function drawEnemies() {
  for (const enemy of enemies) {
    const px = enemy.x - camera.x;
    if (px < -40 || px > 840) continue; // cull off-screen
    ctx.drawImage(badImg, px, enemy.y - camera.y, 40, 40);
  }
}

function drawFireballs() {
  for (const fb of fireballs) {
    const px = fb.x - camera.x;
    if (px < -20 || px > 820) continue; // cull off-screen
    ctx.save();
    if (fb.vx === 0) {
      // Frozen fireball — blue-white, reduced opacity
      ctx.globalAlpha = 0.5;
      ctx.shadowColor = '#aaddff';
      ctx.shadowBlur  = 14;
      ctx.fillStyle   = '#aaddff';
    } else {
      // Normal fireball — red glow
      ctx.shadowColor = '#ff4400';
      ctx.shadowBlur  = 14;
      ctx.fillStyle   = '#ff4400';
    }
    ctx.beginPath();
    ctx.arc(px, fb.y - camera.y, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function drawPlayerBalls() {
  for (const ball of playerBalls) {
    const px = ball.x - camera.x;
    if (px < -20 || px > 820) continue; // cull off-screen
    ctx.save();
    ctx.shadowColor = '#00ccff';
    ctx.shadowBlur  = 12;
    ctx.drawImage(goodBallImg, px - 10, ball.y - camera.y - 10, 20, 20);
    ctx.restore();
  }
}

function drawPlayer() {
  const px = Math.round(player.x - camera.x);
  const py = Math.round(player.y - camera.y);

  ctx.save();
  if (!player.facingRight) {
    ctx.translate(px + player.w, py);
    ctx.scale(-1, 1);
    ctx.drawImage(kiroImg, 0, 0, player.w, player.h);
  } else {
    ctx.drawImage(kiroImg, px, py, player.w, player.h);
  }

  // Subtle purple glow when in air
  if (!player.onGround) {
    ctx.shadowColor = '#790ECB';
    ctx.shadowBlur  = 18;
    ctx.drawImage(kiroImg, px, py, player.w, player.h);
  }
  ctx.restore();
}

function drawFlashes() {
  // Top-layer screen tints — red on hit, purple on shock activation.
  if (flashTimer > 0) {
    ctx.fillStyle = 'rgba(255,0,0,0.25)';
    ctx.fillRect(0, 0, W, H);
  }
  if (shockFlashFrames > 0) {
    ctx.fillStyle = 'rgba(121, 14, 203, 0.25)'; // #790ECB ~25%
    ctx.fillRect(0, 0, W, H);
  }
}

function updateTimers() {
  if (flashTimer > 0) flashTimer--;
  if (shockFlashFrames > 0) shockFlashFrames--;
}

function drawHints() {
  // Show controls hint for first 5 seconds
  if (performance.now() < 5000) {
    ctx.fillStyle   = 'rgba(255,255,255,0.45)';
    ctx.font        = '13px Courier New';
    ctx.textAlign   = 'center';
    ctx.fillText('← → / WASD move  |  ↑ / W / SPACE jump  |  F / Shift shoot  |  C shock', W / 2, H - 16);
  }
}

// ── Main loop (fixed 60Hz update, variable render) ────────────────────────────
const FIXED_DT     = 1000 / 60; // ms per physics step
const MAX_FRAME_MS = 250;       // clamp on tab regain to avoid spiral of death
let lastTs     = 0;
let accumulator = 0;

function loop(ts) {
  if (lastTs === 0) lastTs = ts;
  let frameMs = ts - lastTs;
  lastTs = ts;
  if (frameMs > MAX_FRAME_MS) frameMs = MAX_FRAME_MS;

  accumulator += frameMs;
  while (accumulator >= FIXED_DT) {
    updatePlayer(ts);
    updatePlayerBalls();
    updateEnemies(ts);
    updateFireballs(ts);
    updateParticles();
    updateConfetti();
    updateTimers();
    accumulator -= FIXED_DT;
  }

  // Draw — flashes last for top-layer overlay
  drawBackground();
  drawPlatforms();
  drawCollectibles(ts);
  drawEnemies();
  drawPlayerBalls();
  drawFireballs();
  drawParticles();
  drawPlayer();
  drawConfetti();
  drawHints();
  drawFlashes();

  requestAnimationFrame(loop);
}

// ── Boot ──────────────────────────────────────────────────────────────────────
function preloadImages(images) {
  return Promise.all(images.map(img => new Promise(resolve => {
    if (img.complete && img.naturalWidth > 0) return resolve();
    img.onload  = resolve;
    img.onerror = resolve; // start anyway on missing asset
  })));
}

preloadImages([kiroImg, badImg, goodBallImg]).then(() => {
  loadHighScore();
  initGame();
  requestAnimationFrame(loop);
});
