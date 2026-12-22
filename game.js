// 태오의 탑 오르기 시즌 2 (Teo's Tower Run Season 2)
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const startOverlay = document.getElementById('start-overlay');
const shopOverlay = document.getElementById('shop-overlay');
const startBtn = document.getElementById('start-btn');
const hud = document.getElementById('hud');
const inventory = document.getElementById('inventory');
const stageBadge = document.getElementById('stage-badge');
const timerText = document.getElementById('timer-text');
const zoneBadge = document.getElementById('zone-badge');
const heightBadge = document.getElementById('height-badge');
const coinText = document.getElementById('coin-text');
const soundBtn = document.getElementById('sound-btn');
const restartBtn = document.getElementById('restart-btn');

const slotSpeed = document.getElementById('slot-speed');
const slotGravity = document.getElementById('slot-gravity');
const slotFerrari = document.getElementById('slot-ferrari');
const slotJumppad = document.getElementById('slot-jumppad');
const slotGrenade = document.getElementById('slot-grenade');

const shopResultBadge = document.getElementById('shop-result-badge');
const shopCoinCount = document.getElementById('shop-coin-count');
const buyFerrariBtn = document.getElementById('buy-ferrari');
const buyJumppadBtn = document.getElementById('buy-jumppad');
const buyGrenadeBtn = document.getElementById('buy-grenade');
const stageBtn1 = document.getElementById('stage-btn-1');
const stageBtn2 = document.getElementById('stage-btn-2');
const stageBtn3 = document.getElementById('stage-btn-3');

// Physics constants
const GRAVITY_NORMAL = 0.55;
const GRAVITY_ZEROG = 0.33;
const JUMP_NORMAL = -12.8;
const JUMP_ZEROG = -13.6;
const JUMP_PAD_FORCE = -21.5;
const SPEED_NORMAL = 4.8;
const SPEED_FAST = 7.6;
const SPEED_FERRARI = 11.2;
const TOWER_WIDTH = 900;
const GROUND_Y = 580;

// Persistent / Meta State
let currentStage = 1;
let unlockedStage = 1;
let totalCoins = 0;
let runCoinsEarned = 0;
let ownedFerrari = false;
let ownedJumppad = false;
let grenadeCount = 0;

// Game State
let gameState = 'title'; // 'title' | 'playing' | 'celebrating' | 'troll_fall' | 'shop'
let soundEnabled = true;
let startTime = 0;
let elapsedMs = 0;
let cameraY = 0;
let celebrateTimer = 0;
let bannerText = '';
let bannerTimer = 0;
let wallHopCooldown = 0;
let ladderDetachCooldown = 0;
let grenadeMode = false;

// Input
const keys = {};
let jumpJustPressed = false;

// Audio Context (Web Audio API)
let audioCtx = null;
function initAudio() {
  if (!audioCtx) {
    const AudioContext = window.AudioContext || window.webkitAudioContext;
    audioCtx = new AudioContext();
  }
  if (audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

function playSound(type) {
  if (!soundEnabled || !audioCtx) return;
  const now = audioCtx.currentTime;

  if (type === 'keycap') {
    const osc1 = audioCtx.createOscillator();
    const gain1 = audioCtx.createGain();
    osc1.type = 'triangle';
    osc1.frequency.setValueAtTime(900 + Math.random() * 250, now);
    osc1.frequency.exponentialRampToValueAtTime(180, now + 0.045);
    gain1.gain.setValueAtTime(0.32, now);
    gain1.gain.exponentialRampToValueAtTime(0.001, now + 0.05);
    osc1.connect(gain1);
    gain1.connect(audioCtx.destination);
    osc1.start(now);
    osc1.stop(now + 0.055);
  } else if (type === 'jump') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(280, now);
    osc.frequency.exponentialRampToValueAtTime(560, now + 0.12);
    gain.gain.setValueAtTime(0.18, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.15);
  } else if (type === 'jumppad') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(220, now);
    osc.frequency.exponentialRampToValueAtTime(980, now + 0.25);
    gain.gain.setValueAtTime(0.24, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'coin') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(987.77, now);
    osc.frequency.setValueAtTime(1318.51, now + 0.05);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.16);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.17);
  } else if (type === 'explosion') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(160, now);
    osc.frequency.exponentialRampToValueAtTime(35, now + 0.35);
    gain.gain.setValueAtTime(0.32, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.38);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.4);
  } else if (type === 'checkpoint') {
    [523.25, 659.25, 783.99].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now + i * 0.07);
      gain.gain.setValueAtTime(0.2, now + i * 0.07);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.07 + 0.2);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.07);
      osc.stop(now + i * 0.07 + 0.22);
    });
  } else if (type === 'item') {
    [440, 554.37, 659.25, 880].forEach((freq, i) => {
      const osc = audioCtx.createOscillator();
      const gain = audioCtx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(freq, now + i * 0.06);
      gain.gain.setValueAtTime(0.22, now + i * 0.06);
      gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.06 + 0.25);
      osc.connect(gain);
      gain.connect(audioCtx.destination);
      osc.start(now + i * 0.06);
      osc.stop(now + i * 0.06 + 0.26);
    });
  } else if (type === 'firework') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(220 + Math.random() * 200, now);
    osc.frequency.exponentialRampToValueAtTime(55, now + 0.25);
    gain.gain.setValueAtTime(0.16, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.28);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 0.3);
  } else if (type === 'fall') {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(750, now);
    osc.frequency.exponentialRampToValueAtTime(140, now + 1.4);
    gain.gain.setValueAtTime(0.22, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 1.45);
    osc.connect(gain);
    gain.connect(audioCtx.destination);
    osc.start(now);
    osc.stop(now + 1.5);
  }
}

// Player: Round smiling face, square body, red clothes!
const player = {
  x: 100,
  y: GROUND_Y - 52,
  w: 34,
  h: 52,
  vx: 0,
  vy: 0,
  facing: 1,
  onGround: false,
  onWall: 0,
  onLadder: false,
  ignoreWallsUp: false,
  respawnX: 100,
  respawnY: GROUND_Y - 52,
  hasSpeedSpring: false,
  speedActive: false,
  hasGravitySpring: false,
  gravityActive: false,
  ferrariActive: false,
};

// Entities
let platforms = [];
let ladders = [];
let keycaps = [];
let checkpoints = [];
let items = [];
let fallingCoins = [];
let activeJumpPad = null;
let grenades = [];
let particles = [];
let floatingTexts = [];
let goalPad = null;
let TOP_Y = -4700;

function spawnText(x, y, text, color = '#fff') {
  floatingTexts.push({ x, y, text, color, life: 55, vy: -1.1 });
}

function spawnFirework(x, y) {
  const colors = ['#ff595e', '#ffca3a', '#8ac926', '#1982c4', '#6a4c93', '#ffffff'];
  const color = colors[Math.floor(Math.random() * colors.length)];
  for (let i = 0; i < 28; i++) {
    const angle = (Math.PI * 2 * i) / 28 + Math.random() * 0.2;
    const speed = 2 + Math.random() * 5;
    particles.push({
      x,
      y,
      vx: Math.cos(angle) * speed,
      vy: Math.sin(angle) * speed,
      color,
      size: 3 + Math.random() * 3,
      life: 45 + Math.random() * 25,
    });
  }
  playSound('firework');
}

function showBanner(text, duration = 150) {
  bannerText = text;
  bannerTimer = duration;
}

// Level Builder Helpers
function plat(x, y, w, h = 20, opts = {}) {
  platforms.push({ x, y, w, h, ...opts });
}
function keycap(x, y, label = '') {
  keycaps.push({ x, y: y - 14, w: 32, h: 14, label, pressed: 0, cooldown: 0 });
}
function ladder(x, y, w, h) {
  ladders.push({ x, y, w, h });
}
function flag(x, y, name) {
  checkpoints.push({ x, y: y - 48, w: 32, h: 48, active: false, name });
}
function addZigzag(startX1, startX2, startY, count, stepY, color, topColor) {
  let y = startY;
  for (let i = 0; i < count; i++) {
    const x = i % 2 === 0 ? startX1 : startX2;
    plat(x, y, 95, 18, { color, topColor, bouncy: true });
    if (i % 2 === 1) keycap(x + 32, y, '♪');
    y -= stepY;
  }
  return y;
}

function buildLevel(stage) {
  platforms = [];
  ladders = [];
  keycaps = [];
  checkpoints = [];
  items = [];
  fallingCoins = [];
  activeJumpPad = null;
  grenades = [];
  particles = [];
  floatingTexts = [];

  if (stage === 1) {
    // === STAGE 1: 초원 -> 구름 -> 우주 ===
    plat(0, GROUND_Y, 900, 60, { color: '#4caf50', topColor: '#8bc34a', protected: true });
    keycap(260, GROUND_Y, 'T');
    keycap(320, GROUND_Y, 'E');
    keycap(380, GROUND_Y, 'O');

    plat(480, GROUND_Y - 112, 42, 112, { color: '#8d6e63', topColor: '#a1887f' });
    plat(600, 440, 150, 20);
    keycap(660, 440, '!');
    plat(400, 340, 150, 20);

    // 초원 깃발 + 월홉 강습실
    plat(24, 240, 326, 20, { color: '#4caf50', topColor: '#8bc34a' });
    flag(230, 240, '초원 깃발');
    plat(36, 20, 24, 220, { wallhop: true, color: '#ff70a6', topColor: '#ff9770' });
    plat(172, 20, 24, 152, { wallhop: true, color: '#ff70a6', topColor: '#ff9770' });
    plat(196, 20, 95, 18, { color: '#ffd166', topColor: '#fff3b0' });
    keycap(228, 20, '🎓');

    // 사다리 구간
    plat(420, 160, 140, 20);
    ladder(520, -80, 36, 240);
    plat(556, -80, 180, 20);
    keycap(630, -80, '▲');

    plat(350, -180, 140, 20);
    ladder(314, -420, 36, 240);
    plat(124, -420, 190, 20);
    flag(154, -420, '사다리 깃발');

    items.push({ x: 240, y: -475, w: 38, h: 38, type: 'speed', collected: false });

    plat(450, -480, 130, 20, { color: '#00b4d8' });
    keycap(500, -480, '⚡');
    plat(680, -560, 160, 20, { color: '#00b4d8' });
    plat(420, -660, 140, 20, { color: '#00b4d8' });
    plat(150, -760, 150, 20, { color: '#00b4d8' });
    plat(380, -870, 180, 20, { color: '#00b4d8' });
    plat(520, -870 - 115, 38, 115, { color: '#8d6e63', topColor: '#a1887f' });
    plat(620, -980, 180, 20);
    flag(720, -980, '구름 입구 깃발');

    // 구름 위 월홉 구간
    plat(240, -1080, 340, 20, { color: '#ffffff', topColor: '#e0f7fa' });
    keycap(510, -1080, 'W');
    plat(240, -1720, 32, 640, { wallhop: true, color: '#ff70a6', topColor: '#ff9770' });
    plat(440, -1720, 32, 565, { wallhop: true, color: '#ff70a6', topColor: '#ff9770' });
    plat(472, -1720, 200, 22, { color: '#ffffff', topColor: '#e0f7fa' });
    flag(610, -1720, '월홉 성공 깃발');

    // 회오리점프 구간 (왼쪽 <-> 오른쪽)
    addZigzag(350, 560, -1820, 9, 100, '#ffbe0b', '#ffd166');
    plat(520, -2740, 220, 22, { color: '#ffffff', topColor: '#e0f7fa' });
    flag(620, -2740, '우주 입구 깃발');

    items.push({ x: 560, y: -2795, w: 38, h: 38, type: 'gravity', collected: false });

    plat(240, -2940, 160, 20, { color: '#9d4edd', topColor: '#c77dff' });
    plat(550, -3150, 160, 20, { color: '#9d4edd', topColor: '#c77dff' });
    plat(200, -3360, 170, 20, { color: '#9d4edd', topColor: '#c77dff' });
    plat(520, -3570, 180, 20, { color: '#9d4edd', topColor: '#c77dff' });
    flag(600, -3570, '우주 정거장 깃발');

    plat(320, -3720, 140, 20, { color: '#7209b7' });
    ladder(284, -3980, 36, 260);
    plat(104, -3980, 180, 20, { color: '#7209b7' });
    keycap(174, -3980, '★');

    plat(400, -3980, 280, 20, { color: '#7209b7' });
    plat(460, -4400, 30, 345, { wallhop: true, color: '#f72585', topColor: '#ff70a6' });
    plat(650, -4400, 30, 420, { wallhop: true, color: '#f72585', topColor: '#ff70a6' });
    plat(260, -4400, 200, 20, { color: '#7209b7' });
    flag(300, -4400, '마지막 깃발');

    // 추가 회오리점프!
    addZigzag(480, 280, -4510, 3, 95, '#ffbe0b', '#ffd166');
    TOP_Y = -4820;
    goalPad = { x: 260, y: TOP_Y, w: 380, h: 28, active: true, protected: true };
  } else if (stage === 2) {
    // === STAGE 2: 🌈 무지개 타워 (더 길고 신나는 무지개 7색 코스!) ===
    const rainbow = ['#ff595e', '#ff924c', '#ffca3a', '#8ac926', '#1982c4', '#4361ee', '#9b5de5'];
    plat(0, GROUND_Y, 900, 60, { color: rainbow[0], topColor: '#ffadad', protected: true });
    keycap(260, GROUND_Y, 'R');
    keycap(320, GROUND_Y, 'A');
    keycap(380, GROUND_Y, 'I');
    keycap(440, GROUND_Y, 'N');

    plat(520, GROUND_Y - 114, 40, 114, { color: rainbow[0] });
    plat(640, 450, 160, 20, { color: rainbow[0] });
    plat(420, 350, 150, 20, { color: rainbow[0] });
    plat(160, 250, 180, 20, { color: rainbow[1] });
    flag(200, 250, '주황 깃발');
    items.push({ x: 270, y: 195, w: 38, h: 38, type: 'speed', collected: false });

    addZigzag(360, 560, 150, 6, 98, rainbow[1], '#ffd6a5');
    plat(340, -440, 200, 20, { color: rainbow[2] });
    flag(430, -440, '노랑 깃발');

    ladder(504, -720, 36, 280);
    plat(540, -720, 190, 20, { color: rainbow[2] });
    keycap(610, -720, '☀');

    plat(240, -820, 320, 20, { color: rainbow[3] });
    plat(240, -1500, 30, 680, { wallhop: true, color: rainbow[3] });
    plat(440, -1500, 30, 605, { wallhop: true, color: rainbow[3] });
    plat(470, -1500, 210, 20, { color: rainbow[3] });
    flag(560, -1500, '초록 깃발');

    addZigzag(290, 500, -1600, 8, 100, rainbow[4], '#a0c4ff');
    plat(260, -2420, 220, 22, { color: rainbow[4] });
    flag(350, -2420, '파랑 깃발');
    items.push({ x: 410, y: -2475, w: 38, h: 38, type: 'gravity', collected: false });

    plat(540, -2640, 160, 20, { color: rainbow[5] });
    plat(220, -2860, 170, 20, { color: rainbow[5] });
    keycap(280, -2860, '★');
    plat(520, -3080, 170, 20, { color: rainbow[5] });
    plat(260, -3300, 200, 20, { color: rainbow[5] });
    flag(320, -3300, '남색 깃발');

    ladder(424, -3600, 36, 300);
    plat(460, -3600, 200, 20, { color: rainbow[6] });
    addZigzag(260, 480, -3700, 7, 100, rainbow[6], '#ffc6ff');
    plat(220, -4420, 260, 20, { color: rainbow[6] });
    flag(280, -4420, '보라 깃발');

    plat(440, -5120, 30, 625, { wallhop: true, color: '#ff595e' });
    plat(630, -5120, 30, 700, { wallhop: true, color: '#9b5de5' });
    plat(250, -5120, 190, 20, { color: rainbow[6] });
    addZigzag(460, 270, -5230, 3, 100, rainbow[2], '#fff');

    TOP_Y = -5560;
    goalPad = { x: 250, y: TOP_Y, w: 400, h: 28, active: true, protected: true };
  } else {
    // === STAGE 3: 🪐 태양계 타워 (지구 -> 달 -> 화성 -> 목성 -> 토성 -> 태양!) ===
    plat(0, GROUND_Y, 900, 60, { color: '#118ab2', topColor: '#06d6a0', protected: true });
    keycap(250, GROUND_Y, '🌍');
    keycap(320, GROUND_Y, '🚀');

    plat(480, GROUND_Y - 115, 42, 115, { color: '#073b4c' });
    plat(610, 440, 150, 20, { color: '#06d6a0' });
    addZigzag(360, 560, 340, 5, 100, '#ced4da', '#f8f9fa');
    plat(220, -180, 220, 20, { color: '#adb5bd' });
    flag(270, -180, '달 기지 깃발');
    items.push({ x: 350, y: -235, w: 38, h: 38, type: 'speed', collected: false });

    plat(480, -280, 150, 20, { color: '#e63946' });
    ladder(594, -600, 36, 320);
    plat(630, -600, 180, 20, { color: '#e63946' });
    keycap(700, -600, '♂');

    plat(250, -700, 340, 20, { color: '#e63946' });
    plat(250, -1420, 30, 720, { wallhop: true, color: '#ff6b6b' });
    plat(450, -1420, 30, 645, { wallhop: true, color: '#ff6b6b' });
    plat(480, -1420, 200, 20, { color: '#e63946' });
    flag(560, -1420, '화성 깃발');

    addZigzag(290, 510, -1530, 9, 100, '#f4a261', '#ffd166');
    plat(460, -2450, 220, 22, { color: '#e76f51' });
    flag(540, -2450, '목성 깃발');
    items.push({ x: 600, y: -2505, w: 38, h: 38, type: 'gravity', collected: false });

    plat(210, -2670, 180, 20, { color: '#e9c46a' });
    plat(530, -2890, 180, 20, { color: '#e9c46a' });
    plat(190, -3110, 180, 20, { color: '#e9c46a' });
    keycap(260, -3110, '🪐');
    plat(520, -3330, 180, 20, { color: '#e9c46a' });
    flag(590, -3330, '토성 고리 깃발');

    ladder(484, -3650, 36, 320);
    plat(300, -3650, 184, 20, { color: '#4cc9f0' });
    addZigzag(260, 480, -3760, 8, 100, '#4895ef', '#90e0ef');
    plat(240, -4580, 220, 20, { color: '#4361ee' });
    flag(310, -4580, '해왕성 깃발');

    plat(440, -4680, 280, 20, { color: '#ffb703' });
    plat(440, -5400, 30, 645, { wallhop: true, color: '#fb8500' });
    plat(630, -5400, 30, 720, { wallhop: true, color: '#ffb703' });
    plat(230, -5400, 210, 20, { color: '#fb8500' });
    flag(290, -5400, '태양 앞 깃발');

    addZigzag(460, 260, -5510, 8, 102, '#ffbe0b', '#ffffff');
    TOP_Y = -6360;
    goalPad = { x: 250, y: TOP_Y, w: 400, h: 28, active: true, protected: true };
  }
}

function spawnFallingCoins(maxCoins) {
  fallingCoins = [];
  const topStart = TOP_Y + 80;
  const bottomEnd = GROUND_Y - 80;
  const span = bottomEnd - topStart;
  for (let i = 0; i < maxCoins; i++) {
    const t = i / maxCoins;
    const cy = topStart + t * span;
    const cx = 450 + Math.sin(i * 0.65) * 280 + (Math.random() - 0.5) * 70;
    fallingCoins.push({
      x: Math.max(50, Math.min(830, cx)),
      y: cy,
      r: 13,
      collected: false,
    });
  }
}

function startStage(stageNum) {
  initAudio();
  currentStage = stageNum;
  shopOverlay.classList.add('hidden');
  startOverlay.classList.add('hidden');
  hud.classList.remove('hidden');
  inventory.classList.remove('hidden');

  buildLevel(currentStage);
  player.x = 100;
  player.y = GROUND_Y - player.h;
  player.vx = 0;
  player.vy = 0;
  player.facing = 1;
  player.onGround = false;
  player.onWall = 0;
  player.onLadder = false;
  player.ignoreWallsUp = false;
  player.respawnX = 100;
  player.respawnY = GROUND_Y - player.h;
  player.hasSpeedSpring = false;
  player.speedActive = false;
  player.hasGravitySpring = false;
  player.gravityActive = false;
  player.ferrariActive = false;
  grenadeMode = false;
  canvas.classList.remove('aiming');

  runCoinsEarned = 0;
  updateInventoryUI();
  startTime = performance.now();
  elapsedMs = 0;
  cameraY = GROUND_Y - 480;
  gameState = 'playing';

  const names = { 1: '🏔️ 1단계', 2: '🌈 2단계 무지개', 3: '🪐 3단계 태양계' };
  stageBadge.textContent = names[currentStage];
  showBanner(`${names[currentStage]} 출발! 꼭대기까지 화이팅! 🚀`, 160);
}
window.startStage = startStage;

function openShop() {
  gameState = 'shop';
  grenadeMode = false;
  canvas.classList.remove('aiming');
  shopOverlay.classList.remove('hidden');

  shopResultBadge.textContent = `🎉 떨어지면서 ${runCoinsEarned} 코인 획득!`;
  shopCoinCount.textContent = totalCoins;

  buyFerrariBtn.disabled = ownedFerrari || totalCoins < 250;
  buyFerrariBtn.textContent = ownedFerrari ? '보유중' : '250 🪙';

  buyJumppadBtn.disabled = ownedJumppad || totalCoins < 50;
  buyJumppadBtn.textContent = ownedJumppad ? '보유중' : '50 🪙';

  buyGrenadeBtn.disabled = totalCoins < 40;
  buyGrenadeBtn.textContent = '40 🪙';

  stageBtn1.disabled = false;
  stageBtn2.disabled = unlockedStage < 2;
  stageBtn3.disabled = unlockedStage < 3;
}

function buyItem(type) {
  initAudio();
  if (type === 'ferrari' && !ownedFerrari && totalCoins >= 250) {
    totalCoins -= 250;
    ownedFerrari = true;
    playSound('item');
  } else if (type === 'jumppad' && !ownedJumppad && totalCoins >= 50) {
    totalCoins -= 50;
    ownedJumppad = true;
    playSound('item');
  } else if (type === 'grenade' && totalCoins >= 40) {
    totalCoins -= 40;
    grenadeCount += 5;
    playSound('item');
  }
  updateInventoryUI();
  openShop();
}
window.buyItem = buyItem;

function toggleSpring(type) {
  if (gameState !== 'playing') return;
  if (type === 'speed' && player.hasSpeedSpring) {
    player.speedActive = !player.speedActive;
    if (player.speedActive) player.ferrariActive = false;
    playSound('keycap');
    showBanner(player.speedActive ? '⚡ 스피드 스프링 장착!' : '⚡ 스피드 스프링 해제!', 80);
  } else if (type === 'gravity' && player.hasGravitySpring) {
    player.gravityActive = !player.gravityActive;
    playSound('keycap');
    showBanner(player.gravityActive ? '🪐 무중력 스프링 장착!' : '🪐 무중력 스프링 해제!', 80);
  }
  updateInventoryUI();
}
window.toggleSpring = toggleSpring;

function toggleFerrari() {
  if (gameState !== 'playing' || !ownedFerrari) return;
  player.ferrariActive = !player.ferrariActive;
  if (player.ferrariActive) player.speedActive = false;
  playSound('keycap');
  showBanner(player.ferrariActive ? '🏎️ 페라리 탑승! 최고 속도!' : '🏎️ 페라리 내림!', 90);
  updateInventoryUI();
}
window.toggleFerrari = toggleFerrari;

function placeJumpPad() {
  if (gameState !== 'playing' || !ownedJumppad) return;
  activeJumpPad = {
    x: player.x - 6,
    y: player.y + player.h - 12,
    w: 46,
    h: 12,
  };
  playSound('keycap');
  showBanner('🦘 점프패드 설치! 밟으면 벽을 무시하고 점프!', 110);
}
window.placeJumpPad = placeJumpPad;

function toggleGrenadeMode() {
  if (gameState !== 'playing' || grenadeCount <= 0) return;
  grenadeMode = !grenadeMode;
  canvas.classList.toggle('aiming', grenadeMode);
  playSound('keycap');
  showBanner(grenadeMode ? '💣 수류탄 조준 중! 부술 곳을 클릭하세요!' : '💣 수류탄 조준 취소!', 100);
  updateInventoryUI();
}
window.toggleGrenadeMode = toggleGrenadeMode;

function updateInventoryUI() {
  coinText.textContent = totalCoins;

  slotSpeed.classList.remove('locked', 'active');
  if (!player.hasSpeedSpring) {
    slotSpeed.classList.add('locked');
    slotSpeed.querySelector('.slot-state').textContent = '잠김';
  } else if (player.speedActive) {
    slotSpeed.classList.add('active');
    slotSpeed.querySelector('.slot-state').textContent = 'ON';
  } else {
    slotSpeed.querySelector('.slot-state').textContent = 'OFF';
  }

  slotGravity.classList.remove('locked', 'active');
  if (!player.hasGravitySpring) {
    slotGravity.classList.add('locked');
    slotGravity.querySelector('.slot-state').textContent = '잠김';
  } else if (player.gravityActive) {
    slotGravity.classList.add('active');
    slotGravity.querySelector('.slot-state').textContent = 'ON';
  } else {
    slotGravity.querySelector('.slot-state').textContent = 'OFF';
  }

  slotFerrari.classList.remove('locked', 'active');
  if (!ownedFerrari) {
    slotFerrari.classList.add('locked');
    slotFerrari.querySelector('.slot-state').textContent = '미보유';
  } else if (player.ferrariActive) {
    slotFerrari.classList.add('active');
    slotFerrari.querySelector('.slot-state').textContent = 'ON';
  } else {
    slotFerrari.querySelector('.slot-state').textContent = 'OFF';
  }

  slotJumppad.classList.remove('locked', 'active');
  if (!ownedJumppad) {
    slotJumppad.classList.add('locked');
    slotJumppad.querySelector('.slot-state').textContent = '미보유';
  } else {
    slotJumppad.querySelector('.slot-state').textContent = '설치';
  }

  slotGrenade.classList.remove('locked', 'active');
  if (grenadeCount <= 0) {
    slotGrenade.classList.add('locked');
    slotGrenade.querySelector('.slot-state').textContent = '0개';
  } else {
    if (grenadeMode) slotGrenade.classList.add('active');
    slotGrenade.querySelector('.slot-state').textContent = `${grenadeCount}개`;
  }
}

canvas.addEventListener('click', (e) => {
  if (gameState !== 'playing' || !grenadeMode || grenadeCount <= 0) return;
  const rect = canvas.getBoundingClientRect();
  const clickX = ((e.clientX - rect.left) / rect.width) * canvas.width;
  const clickY = ((e.clientY - rect.top) / rect.height) * canvas.height + cameraY;

  grenadeCount--;
  if (grenadeCount <= 0) {
    grenadeMode = false;
    canvas.classList.remove('aiming');
  }
  updateInventoryUI();

  const sx = player.x + player.w / 2;
  const sy = player.y + player.h / 2;
  const dx = clickX - sx;
  const dy = clickY - sy;
  const dist = Math.hypot(dx, dy) || 1;
  const speed = 15;
  grenades.push({
    x: sx,
    y: sy,
    vx: (dx / dist) * speed,
    vy: (dy / dist) * speed,
    targetX: clickX,
    targetY: clickY,
    life: 45,
  });
  playSound('jump');
});

window.addEventListener('keydown', (e) => {
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
    e.preventDefault();
  }
  if (!keys[e.code] && (e.code === 'Space' || e.code === 'ArrowUp')) {
    jumpJustPressed = true;
  }
  keys[e.code] = true;

  if (e.code === 'Digit1') toggleSpring('speed');
  if (e.code === 'Digit2') toggleSpring('gravity');
  if (e.code === 'Digit3') toggleFerrari();
  if (e.code === 'Digit4') placeJumpPad();
  if (e.code === 'Digit5') toggleGrenadeMode();
});

window.addEventListener('keyup', (e) => {
  keys[e.code] = false;
});

startBtn.addEventListener('click', () => startStage(1));
restartBtn.addEventListener('click', () => startStage(currentStage));
soundBtn.addEventListener('click', () => {
  soundEnabled = !soundEnabled;
  soundBtn.textContent = soundEnabled ? '🔊 소리 ON' : '🔇 소리 OFF';
});

function rectsOverlap(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

function formatTime(ms) {
  const totalSec = ms / 1000;
  const mins = Math.floor(totalSec / 60);
  const secs = Math.floor(totalSec % 60);
  const tenths = Math.floor((ms % 1000) / 100);
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}.${tenths}`;
}

function explodeGrenade(gx, gy) {
  playSound('explosion');
  for (let i = 0; i < 24; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 2 + Math.random() * 6;
    particles.push({
      x: gx,
      y: gy,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      color: i % 2 === 0 ? '#ff595e' : '#ffca3a',
      size: 5,
      life: 30,
    });
  }
  const radius = 85;
  const before = platforms.length;
  platforms = platforms.filter((p) => {
    if (p.protected) return true;
    const closestX = Math.max(p.x, Math.min(gx, p.x + p.w));
    const closestY = Math.max(p.y, Math.min(gy, p.y + p.h));
    return Math.hypot(gx - closestX, gy - closestY) > radius;
  });
  if (platforms.length < before) {
    spawnText(gx, gy - 14, '쾅! 부쉈다!', '#ffca3a');
  }
}

function update() {
  if (gameState === 'title' || gameState === 'shop') return;

  if (bannerTimer > 0) bannerTimer--;
  if (wallHopCooldown > 0) wallHopCooldown--;
  if (ladderDetachCooldown > 0) ladderDetachCooldown--;

  particles = particles.filter((p) => {
    p.x += p.vx;
    p.y += p.vy;
    p.vy += 0.12;
    p.life--;
    return p.life > 0;
  });
  floatingTexts = floatingTexts.filter((t) => {
    t.y += t.vy;
    t.life--;
    return t.life > 0;
  });

  if (gameState === 'celebrating') {
    celebrateTimer++;
    if (celebrateTimer % 18 === 0) {
      spawnFirework(180 + Math.random() * 540, TOP_Y - 120 - Math.random() * 160);
    }
    if (celebrateTimer > 165) {
      gameState = 'troll_fall';
      goalPad.active = false;
      const maxCoins = currentStage === 1 ? 50 : currentStage === 2 ? 100 : 150;
      spawnFallingCoins(maxCoins);
      playSound('fall');
      showBanner(`어?! 바닥이 사라졌다! ← → 로 코인(${maxCoins}개)을 먹자! 🪙`, 240);
    }
    jumpJustPressed = false;
    return;
  }

  if (gameState === 'troll_fall') {
    const left = keys['ArrowLeft'] || keys['KeyA'];
    const right = keys['ArrowRight'] || keys['KeyD'];
    if (left && !right) {
      player.x -= 8.0;
      player.facing = -1;
    } else if (right && !left) {
      player.x += 8.0;
      player.facing = 1;
    }
    player.x = Math.max(20, Math.min(TOWER_WIDTH - 20 - player.w, player.x));

    player.vy = Math.min(player.vy + 0.5, 13.5);
    player.y += player.vy;
    cameraY += (player.y - 260 - cameraY) * 0.25;

    const px = player.x + player.w / 2;
    const py = player.y + player.h / 2;
    for (const c of fallingCoins) {
      if (!c.collected && Math.hypot(px - c.x, py - c.y) < c.r + 24) {
        c.collected = true;
        totalCoins++;
        runCoinsEarned++;
        coinText.textContent = totalCoins;
        playSound('coin');
        spawnText(c.x, c.y - 10, '+1 🪙', '#ffd166');
      }
    }

    if (player.y + player.h >= GROUND_Y) {
      player.y = GROUND_Y - player.h;
      unlockedStage = Math.max(unlockedStage, Math.min(3, currentStage + 1));
      openShop();
    }
    jumpJustPressed = false;
    return;
  }

  elapsedMs = performance.now() - startTime;
  timerText.textContent = formatTime(elapsedMs);

  grenades = grenades.filter((g) => {
    g.x += g.vx;
    g.y += g.vy;
    g.life--;
    const hitTarget = Math.hypot(g.x - g.targetX, g.y - g.targetY) < 16 || g.life <= 0;
    if (hitTarget) {
      explodeGrenade(g.x, g.y);
      return false;
    }
    return true;
  });

  const moveSpeed = player.ferrariActive ? SPEED_FERRARI : player.speedActive ? SPEED_FAST : SPEED_NORMAL;
  const gravity = player.gravityActive ? GRAVITY_ZEROG : GRAVITY_NORMAL;
  const jumpForce = player.gravityActive ? JUMP_ZEROG : JUMP_NORMAL;

  const left = keys['ArrowLeft'] || keys['KeyA'];
  const right = keys['ArrowRight'] || keys['KeyD'];
  const down = keys['ArrowDown'] || keys['KeyS'];
  const up = keys['ArrowUp'] || keys['KeyW'];

  if (wallHopCooldown <= 0) {
    if (left && !right) {
      player.vx = -moveSpeed;
      player.facing = -1;
    } else if (right && !left) {
      player.vx = moveSpeed;
      player.facing = 1;
    } else {
      player.vx *= 0.72;
      if (Math.abs(player.vx) < 0.2) player.vx = 0;
    }
  }

  let activeLadder = null;
  if (ladderDetachCooldown <= 0) {
    for (const lad of ladders) {
      if (rectsOverlap(player, lad)) {
        activeLadder = lad;
        break;
      }
    }
  }
  player.onLadder = !!activeLadder;

  if (player.onLadder) {
    const nearTop = player.y + player.h <= activeLadder.y + 4;
    if (up || (!nearTop && (left || right))) {
      if (player.y + player.h <= activeLadder.y) {
        player.y = activeLadder.y - player.h;
        player.vy = 0;
      } else {
        player.vy = -4.8;
      }
      if (!nearTop) {
        const ladCenter = activeLadder.x + activeLadder.w / 2;
        const playerCenter = player.x + player.w / 2;
        player.vx = (ladCenter - playerCenter) * 0.25;
      }
    } else if (down) {
      player.vy = 4.6;
      player.vx = 0;
    } else {
      player.vy = 0;
      if (!nearTop) player.vx = 0;
    }
  } else {
    player.vy += gravity;
    if (player.vy > 14) player.vy = 14;
  }

  player.x += player.vx;
  if (player.x < 16) {
    player.x = 16;
    player.vx = 0;
  }
  if (player.x + player.w > TOWER_WIDTH - 16) {
    player.x = TOWER_WIDTH - 16 - player.w;
    player.vx = 0;
  }

  player.onWall = 0;
  const allSolids = goalPad && goalPad.active ? [...platforms, goalPad] : platforms;

  if (!player.ignoreWallsUp) {
    for (const p of allSolids) {
      if (rectsOverlap(player, p)) {
        if (player.vx > 0) {
          player.x = p.x - player.w;
          player.vx = 0;
          if (p.wallhop) player.onWall = 1;
        } else if (player.vx < 0) {
          player.x = p.x + p.w;
          player.vx = 0;
          if (p.wallhop) player.onWall = -1;
        }
      }
    }
  }

  if (player.onWall === 0 && !player.onGround && !player.ignoreWallsUp) {
    for (const p of platforms) {
      if (!p.wallhop) continue;
      if (player.y + player.h > p.y + 4 && player.y < p.y + p.h - 4) {
        if (Math.abs(player.x + player.w - p.x) <= 3) player.onWall = 1;
        else if (Math.abs(player.x - (p.x + p.w)) <= 3) player.onWall = -1;
      }
    }
  }

  if (player.onWall !== 0 && player.vy > 1.8) {
    player.vy = 1.8;
  }

  player.y += player.vy;
  player.onGround = false;
  if (player.vy >= 0) player.ignoreWallsUp = false;

  for (const p of allSolids) {
    if (rectsOverlap(player, p)) {
      if (player.vy > 0) {
        player.y = p.y - player.h;
        player.vy = 0;
        player.onGround = true;

        if (p === goalPad && goalPad.active) {
          gameState = 'celebrating';
          celebrateTimer = 0;
          // Teo Games 홈페이지 랭킹용: 단계별 완주 시간(ms)
          dispatchEvent(new CustomEvent('teogames:score', { detail: { board: `stage${currentStage}`, value: Math.round(elapsedMs) } }));
          spawnFirework(450, TOP_Y - 120);
          showBanner(`🎉 ${currentStage}단계 클리어! 기록: ${formatTime(elapsedMs)}`, 200);
        }
      } else if (player.vy < 0 && !player.ignoreWallsUp) {
        player.y = p.y + p.h;
        player.vy = 0;
      }
    }
  }

  if (activeJumpPad && rectsOverlap(player, activeJumpPad) && player.vy >= 0) {
    player.vy = JUMP_PAD_FORCE;
    player.onGround = false;
    player.ignoreWallsUp = true;
    playSound('jumppad');
    spawnText(player.x + player.w / 2, player.y, '슈웅! 벽 무시 점프!', '#06d6a0');
  }

  if (jumpJustPressed) {
    if (player.onLadder) {
      player.vy = jumpForce;
      player.onLadder = false;
      ladderDetachCooldown = 14;
      if (left) player.vx = -moveSpeed;
      else if (right) player.vx = moveSpeed;
      playSound('jump');
    } else if (player.onGround) {
      player.vy = jumpForce;
      player.onGround = false;
      playSound('jump');
    } else if (player.onWall !== 0) {
      player.vy = -12.2;
      player.vx = -player.onWall * 6.8;
      player.facing = -player.onWall;
      wallHopCooldown = 10;
      playSound('jump');
      spawnText(player.x + player.w / 2, player.y, '월홉!', '#ff70a6');
    }
  }
  jumpJustPressed = false;

  for (const kc of keycaps) {
    if (kc.cooldown > 0) kc.cooldown--;
    if (kc.pressed > 0) kc.pressed--;
    if (rectsOverlap(player, kc) && kc.cooldown === 0) {
      kc.pressed = 12;
      kc.cooldown = 22;
      playSound('keycap');
      spawnText(kc.x + 16, kc.y - 6, '타닥!', '#ffd166');
    }
  }

  for (const cp of checkpoints) {
    if (!cp.active && rectsOverlap(player, cp)) {
      cp.active = true;
      player.respawnX = cp.x;
      player.respawnY = cp.y + cp.h - player.h;
      playSound('checkpoint');
      showBanner(`🚩 ${cp.name} 저장 완료!`, 110);
      spawnText(cp.x + 16, cp.y - 10, '세이브!', '#06d6a0');
    }
  }

  for (const it of items) {
    if (!it.collected && rectsOverlap(player, it)) {
      it.collected = true;
      playSound('item');
      if (it.type === 'speed') {
        player.hasSpeedSpring = true;
        player.speedActive = true;
        player.ferrariActive = false;
        showBanner('⚡ 스피드 스프링 획득! [1]번 키로 꼈다 뺐다!', 160);
      } else if (it.type === 'gravity') {
        player.hasGravitySpring = true;
        player.gravityActive = true;
        showBanner('🪐 무중력 스프링 획득! [2]번 키로 꼈다 뺐다!', 160);
      }
      updateInventoryUI();
    }
  }

  if (player.y > player.respawnY + 620 && player.respawnY < GROUND_Y - 120) {
    player.x = player.respawnX;
    player.y = player.respawnY;
    player.vx = 0;
    player.vy = 0;
    player.ignoreWallsUp = false;
    showBanner('앗! 체크포인트로 돌아왔어요!', 90);
  }

  const targetCamY = Math.min(GROUND_Y - 480, player.y - 340);
  cameraY += (targetCamY - cameraY) * 0.12;

  const progress = Math.max(0, Math.min(100, Math.round(((GROUND_Y - player.h - player.y) / (GROUND_Y - TOP_Y)) * 100)));
  heightBadge.textContent = `📏 ${progress}%`;

  if (currentStage === 1) {
    zoneBadge.textContent = player.y > -900 ? '🌱 초원 구역' : player.y > -2700 ? '☁️ 구름 하늘' : '🌌 우주 구역';
  } else if (currentStage === 2) {
    zoneBadge.textContent = '🌈 무지개 타워';
  } else {
    zoneBadge.textContent =
      player.y > -200 ? '🌍 지구~달' : player.y > -1500 ? '🔴 화성' : player.y > -3400 ? '🪐 목성~토성' : '☀️ 태양!';
  }
}

function drawBackground() {
  const hRatio = Math.max(0, Math.min(1, (-cameraY + 100) / Math.abs(TOP_Y)));
  const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);

  if (currentStage === 1) {
    if (hRatio < 0.45) {
      grad.addColorStop(0, '#4ea8de');
      grad.addColorStop(1, '#caf0f8');
    } else if (hRatio < 0.78) {
      grad.addColorStop(0, '#3a0ca3');
      grad.addColorStop(1, '#72efdd');
    } else {
      grad.addColorStop(0, '#0b0914');
      grad.addColorStop(1, '#240046');
    }
  } else if (currentStage === 2) {
    grad.addColorStop(0, '#9b5de5');
    grad.addColorStop(0.35, '#00bbf9');
    grad.addColorStop(0.7, '#fee440');
    grad.addColorStop(1, '#f15bb5');
  } else {
    grad.addColorStop(0, '#090717');
    grad.addColorStop(0.6, '#1a103d');
    grad.addColorStop(1, hRatio > 0.75 ? '#7f1d1d' : '#0f172a');
  }

  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (currentStage === 3 || (currentStage === 1 && hRatio > 0.45)) {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    for (let i = 0; i < 45; i++) {
      const sx = (i * 197) % canvas.width;
      const sy = ((i * 131 - cameraY * 0.15) % canvas.height + canvas.height) % canvas.height;
      ctx.fillRect(sx, sy, (i % 3) + 1.5, (i % 3) + 1.5);
    }
  }

  if (currentStage === 3) {
    const drawPlanet = (x, worldY, r, color, ring = false) => {
      const sy = worldY - cameraY * 0.35;
      if (sy < -120 || sy > canvas.height + 120) return;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.arc(x, sy, r, 0, Math.PI * 2);
      ctx.fill();
      if (ring) {
        ctx.strokeStyle = 'rgba(255, 230, 150, 0.75)';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.ellipse(x, sy, r * 1.7, r * 0.45, -0.25, 0, Math.PI * 2);
        ctx.stroke();
      }
    };
    drawPlanet(740, -100, 42, 'rgba(230, 57, 70, 0.45)');
    drawPlanet(160, -700, 62, 'rgba(244, 162, 97, 0.4)');
    drawPlanet(730, -1200, 48, 'rgba(233, 196, 106, 0.45)', true);
    drawPlanet(450, -2000, 90, 'rgba(255, 183, 3, 0.5)');
  }

  ctx.fillStyle = '#2b2d42';
  ctx.fillRect(0, 0, 16, canvas.height);
  ctx.fillRect(TOWER_WIDTH - 16, 0, 16, canvas.height);
}

function drawPlayer() {
  const px = player.x;
  const py = player.y;

  if (player.speedActive) {
    ctx.strokeStyle = '#00f5d4';
    ctx.lineWidth = 3;
    ctx.strokeRect(px - 4, py - 4, player.w + 8, player.h + 8);
  }
  if (player.gravityActive) {
    ctx.strokeStyle = '#e0aaff';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(px + player.w / 2, py - 8, 16, 5, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.fillStyle = '#e63946';
  ctx.fillRect(px + 2, py + 24, player.w - 4, 24);
  ctx.strokeStyle = '#9b2226';
  ctx.lineWidth = 2;
  ctx.strokeRect(px + 2, py + 24, player.w - 4, 24);

  if (player.ferrariActive) {
    ctx.fillStyle = '#d90429';
    ctx.beginPath();
    ctx.roundRect(px - 14, py + 34, player.w + 28, 16, 6);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(player.facing === 1 ? px + player.w + 8 : px - 12, py + 37, 5, 5);
    ctx.fillStyle = '#111';
    ctx.beginPath();
    ctx.arc(px - 4, py + 50, 6, 0, Math.PI * 2);
    ctx.arc(px + player.w + 4, py + 50, 6, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.fillStyle = '#1d3557';
    ctx.fillRect(px + 6, py + 46, 8, 6);
    ctx.fillRect(px + 20, py + 46, 8, 6);
  }

  const cx = px + player.w / 2;
  const cy = py + 13;
  ctx.fillStyle = '#ffd166';
  ctx.beginPath();
  ctx.arc(cx, cy, 13, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#e09f3e';
  ctx.lineWidth = 2;
  ctx.stroke();

  const eyeOffset = player.facing * 2;
  ctx.fillStyle = '#1d3557';
  ctx.beginPath();
  ctx.arc(cx - 4 + eyeOffset, cy - 2, 2.2, 0, Math.PI * 2);
  ctx.arc(cx + 4 + eyeOffset, cy - 2, 2.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#1d3557';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx + eyeOffset, cy + 1, 6, 0.15 * Math.PI, 0.85 * Math.PI);
  ctx.stroke();
}

function draw() {
  drawBackground();

  ctx.save();
  ctx.translate(0, -cameraY);

  for (const lad of ladders) {
    ctx.fillStyle = '#ffb703';
    ctx.fillRect(lad.x, lad.y, 6, lad.h);
    ctx.fillRect(lad.x + lad.w - 6, lad.y, 6, lad.h);
    ctx.fillStyle = '#fb8500';
    for (let ry = lad.y + 14; ry < lad.y + lad.h; ry += 20) {
      ctx.fillRect(lad.x + 4, ry, lad.w - 8, 6);
    }
  }

  for (const p of platforms) {
    ctx.fillStyle = p.color || '#577590';
    ctx.fillRect(p.x, p.y, p.w, p.h);
    ctx.fillStyle = p.topColor || 'rgba(255,255,255,0.28)';
    ctx.fillRect(p.x, p.y, p.w, 5);
    if (p.wallhop) {
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.strokeRect(p.x, p.y, p.w, p.h);
    }
  }

  if (activeJumpPad) {
    ctx.fillStyle = '#06d6a0';
    ctx.fillRect(activeJumpPad.x, activeJumpPad.y, activeJumpPad.w, activeJumpPad.h);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(activeJumpPad.x + 4, activeJumpPad.y - 4, activeJumpPad.w - 8, 4);
  }

  if (goalPad && goalPad.active) {
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(goalPad.x, goalPad.y, goalPad.w, goalPad.h);
    ctx.fillStyle = '#ef476f';
    ctx.font = 'bold 18px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(`🏆 ${currentStage}단계 꼭대기 도착 지점 🏆`, goalPad.x + goalPad.w / 2, goalPad.y - 12);
  }

  if (currentStage === 1) {
    ctx.fillStyle = 'rgba(18, 22, 41, 0.8)';
    ctx.beginPath();
    ctx.roundRect(28, -26, 225, 32, 10);
    ctx.fill();
    ctx.fillStyle = '#ffd166';
    ctx.font = 'bold 13px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('🏫 월홉 강습실 (벽에 붙어 스페이스!)', 140, -5);
  }

  for (const kc of keycaps) {
    const pressOffset = kc.pressed > 0 ? 5 : 0;
    ctx.fillStyle = '#adb5bd';
    ctx.fillRect(kc.x, kc.y + 8, kc.w, 6);
    ctx.fillStyle = kc.pressed > 0 ? '#ffd166' : '#f8f9fa';
    ctx.fillRect(kc.x + 2, kc.y + pressOffset, kc.w - 4, 10);
    ctx.strokeStyle = '#495057';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(kc.x + 2, kc.y + pressOffset, kc.w - 4, 10);
    if (kc.label) {
      ctx.fillStyle = '#212529';
      ctx.font = 'bold 9px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(kc.label, kc.x + kc.w / 2, kc.y + pressOffset + 8);
    }
  }

  for (const cp of checkpoints) {
    ctx.fillStyle = '#e9ecef';
    ctx.fillRect(cp.x + 4, cp.y, 4, cp.h);
    ctx.fillStyle = cp.active ? '#06d6a0' : '#ef476f';
    ctx.beginPath();
    ctx.moveTo(cp.x + 8, cp.y + 2);
    ctx.lineTo(cp.x + 32, cp.y + 12);
    ctx.lineTo(cp.x + 8, cp.y + 22);
    ctx.closePath();
    ctx.fill();
  }

  const bob = Math.sin(performance.now() / 220) * 5;
  for (const it of items) {
    if (it.collected) continue;
    ctx.fillStyle = it.type === 'speed' ? '#00f5d4' : '#c77dff';
    ctx.fillRect(it.x, it.y + bob, it.w, it.h);
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = 3;
    ctx.strokeRect(it.x, it.y + bob, it.w, it.h);
    ctx.font = '20px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(it.type === 'speed' ? '⚡' : '🪐', it.x + it.w / 2, it.y + bob + 26);
  }

  for (const c of fallingCoins) {
    if (c.collected) continue;
    ctx.fillStyle = '#ffd166';
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#f4a261';
    ctx.lineWidth = 3;
    ctx.stroke();
    ctx.fillStyle = '#b5651d';
    ctx.font = 'bold 12px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('C', c.x, c.y + 4);
  }

  for (const g of grenades) {
    ctx.fillStyle = '#212529';
    ctx.beginPath();
    ctx.arc(g.x, g.y, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ff595e';
    ctx.beginPath();
    ctx.arc(g.x + 3, g.y - 6, 3, 0, Math.PI * 2);
    ctx.fill();
  }

  drawPlayer();

  for (const p of particles) {
    ctx.fillStyle = p.color;
    ctx.fillRect(p.x, p.y, p.size, p.size);
  }

  for (const t of floatingTexts) {
    ctx.fillStyle = t.color;
    ctx.font = 'bold 15px sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(t.text, t.x, t.y);
  }

  ctx.restore();

  if (bannerTimer > 0 && bannerText) {
    ctx.fillStyle = 'rgba(18, 22, 41, 0.85)';
    ctx.beginPath();
    const big = window.TEO_TOUCH ? 1.75 : 1; // 작은 화면에서는 안내 글씨를 크게
    ctx.roundRect(canvas.width / 2 - 245 * big, 62, 490 * big, 40 * big, 20 * big);
    ctx.fill();
    ctx.strokeStyle = '#ffd166';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.fillStyle = '#fff';
    ctx.font = `bold ${15 * big}px sans-serif`;
    ctx.textAlign = 'center';
    ctx.fillText(bannerText, canvas.width / 2, 62 + 25 * big);
  }
}

let lastFrame = performance.now();
let frameDebt = 0;
function loop(now = performance.now()) {
  if (window.TEO_TOUCH) {
    // 120Hz 휴대폰에서도 게임 속도가 1초에 60번으로 같게 한다
    frameDebt = Math.min(frameDebt + (now - lastFrame) * 0.06, 4);
    lastFrame = now;
    for (; frameDebt >= 0.99; frameDebt--) update();
    if (frameDebt < 0) frameDebt = 0;
  } else {
    update();
  }
  draw();
  requestAnimationFrame(loop);
}

buildLevel(1);
cameraY = GROUND_Y - 480;
loop();
