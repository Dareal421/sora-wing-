import { CHARACTER_LIST, CHARACTERS, SPIN_COST_STARS, WHEEL_UNLOCKABLE_IDS } from './characters';
import { SoraWingEngine } from './engine';
import {
  CAMPAIGN_LEVELS,
  ENDLESS_LEVEL,
  getNextLevelId,
  LEVEL_MAP,
  MAX_CAMPAIGN_LEVEL,
} from './levels';
import { CharacterId, GameHudSnapshot } from './types';
import {
  formatCooldown,
  pickWeightedSliceIndex,
  PITY_MAX,
  resolveWheelOutcome,
  SHARDS_TO_UNLOCK,
  WHEEL_SLICES,
  WheelOutcome,
} from './wheel';

const SLICE_COUNT = WHEEL_SLICES.length;
const SLICE_ANGLE = (Math.PI * 2) / SLICE_COUNT;
type InvFilter = 'all' | 'owned' | 'shop' | 'wheel';

const root = document.getElementById('app')!;
root.innerHTML = `
  <div class="sw-wrap">
    <canvas id="sw-canvas" aria-label="Sora Wing flying game canvas"></canvas>

    <div id="sw-hud" class="sw-hud sw-hidden">
      <div class="sw-hud-left">
        <div class="sw-pill">
          <span id="sw-hearts" class="sw-hearts"></span>
          <span id="sw-hearts-txt" class="sw-meta">3/3</span>
        </div>
        <div class="sw-pill">
          <span class="sw-wind">Dash</span>
          <div class="sw-bar"><div id="sw-dash-fill" class="sw-bar-fill"></div></div>
          <span id="sw-dash-txt" class="sw-meta">Ready</span>
        </div>
      </div>
      <div class="sw-hud-right">
        <div class="sw-pill sw-score-pill">
          <span id="sw-score" class="sw-big">0</span>
          <span class="sw-sep">·</span>
          <span id="sw-dist" class="sw-meta">0 m</span>
          <span class="sw-sep">·</span>
          <span id="sw-stars" class="sw-star-txt">★ 0</span>
        </div>
        <button id="sw-mute" class="sw-icon-btn" type="button" aria-label="Mute sound">🔊</button>
        <button id="sw-pause" class="sw-icon-btn" type="button" aria-label="Pause game">⏸</button>
      </div>
    </div>

    <div id="sw-progress-wrap" class="sw-progress-wrap sw-hidden">
      <div id="sw-progress-pill" class="sw-pill sw-hidden">
        <span id="sw-lvl-label" class="sw-meta">Level 1</span>
        <div class="sw-bar"><div id="sw-lvl-fill" class="sw-bar-fill sw-gold-fill"></div></div>
        <span id="sw-lvl-dist" class="sw-meta">0/240 m</span>
      </div>
      <div id="sw-biome" class="sw-biome">Azure Morning</div>
    </div>
    <button id="sw-dash-btn" class="sw-dash-btn sw-hidden" type="button">Dash</button>
    <button id="sw-up-btn" class="sw-up-btn sw-hidden" type="button" aria-label="Jump up">▲ UP</button>

    <div id="sw-title" class="sw-overlay sw-title-bg">
      <div class="sw-top-util">
        <div id="sw-bank" class="sw-pill sw-meta">★ 0 stars</div>
        <button id="sw-title-mute" class="sw-icon-btn" type="button" aria-label="Mute sound">🔊</button>
      </div>
      <div class="sw-center">
        <div>
          <h1 class="sw-logo">Sora Wing</h1>
          <p class="sw-sub">Soar between colorful floating islands and unlock winged flyers.</p>
        </div>
        <button id="sw-play-btn" class="sw-play-btn" type="button">▶ PLAY</button>
        <div id="sw-equipped" class="sw-equipped"></div>
        <div class="sw-lvl-box">
          <div id="sw-levels" class="sw-levels"></div>
          <div id="sw-level-meta" class="sw-level-meta"></div>
        </div>
        <div class="sw-actions">
          <button id="sw-spin-btn" class="sw-spin-btn" type="button">✨ Spin Wheel</button>
        </div>
      </div>
      <div id="sw-footer" class="sw-footer">Hold Space or click to fly · Shift to dash · P to pause</div>
    </div>

    <div id="sw-inv-modal" class="sw-overlay sw-modal-bg sw-inv-modal sw-hidden">
      <div class="sw-inv-card">
        <div class="sw-inv-head">
          <div>
            <h2 class="sw-h2" style="font-size:1.35rem">Flyer Inventory</h2>
            <p id="sw-inv-sub" class="sw-wheel-hint"></p>
          </div>
          <button id="sw-inv-x" class="sw-wheel-close" style="position:static" type="button" aria-label="Close inventory">✕</button>
        </div>
        <div id="sw-inv-tabs" class="sw-inv-tabs"></div>
        <div class="sw-inv-body">
          <div id="sw-inv-preview" class="sw-inv-preview"></div>
          <div id="sw-inv-grid" class="sw-inv-grid"></div>
        </div>
      </div>
    </div>

    <div id="sw-wheel-modal" class="sw-overlay sw-modal-bg sw-wheel-modal sw-hidden">
      <div class="sw-card sw-wheel-card">
        <button id="sw-wheel-x" class="sw-wheel-close" type="button" aria-label="Close spin wheel">✕</button>
        <div>
          <h2 class="sw-h2">Sky Spin Wheel</h2>
          <p id="sw-wheel-meta" class="sw-wheel-hint"></p>
        </div>
        <div class="sw-wheel-meters">
          <div class="sw-meter sw-meter-green">
            <div class="sw-meter-top"><span>💎 Shards</span><span id="sw-shard-txt">0/5</span></div>
            <div class="sw-meter-bar"><div id="sw-shard-fill" class="sw-meter-fill"></div></div>
          </div>
          <div id="sw-pity-box" class="sw-meter sw-meter-violet">
            <div class="sw-meter-top"><span id="sw-pity-lbl">Pity</span><span id="sw-pity-txt">0/20</span></div>
            <div class="sw-meter-bar"><div id="sw-pity-fill" class="sw-meter-fill"></div></div>
          </div>
        </div>
        <canvas id="sw-wheel-canvas" width="280" height="280"></canvas>
        <div id="sw-luck-badge" class="sw-luck-badge sw-hidden">⚡ 2× Luck Active — Double flyer odds!</div>
        <div id="sw-wheel-hint" class="sw-wheel-hint"></div>
        <div id="sw-wheel-result" class="sw-wheel-result sw-hidden"></div>
        <div class="sw-row">
          <button id="sw-wheel-back" class="sw-btn-soft" type="button">Back</button>
          <button id="sw-wheel-go" class="sw-btn-gold" type="button">✨ Spin Free</button>
        </div>
      </div>
    </div>

    <div id="sw-pause-modal" class="sw-overlay sw-modal-bg sw-hidden">
      <div class="sw-card">
        <h2 class="sw-h2">Paused</h2>
        <p id="sw-pause-meta" class="sw-card-sub"></p>
        <div class="sw-stack">
          <button id="sw-resume-btn" class="sw-btn-gold" type="button">Resume</button>
          <button id="sw-restart-btn" class="sw-btn-soft" type="button">Restart Run</button>
          <button id="sw-change-btn" class="sw-btn-ghost" type="button">Levels &amp; Flyers</button>
        </div>
      </div>
    </div>

    <div id="sw-clear-modal" class="sw-overlay sw-modal-bg sw-hidden">
      <div class="sw-card">
        <div id="sw-clear-kicker" class="sw-record">Level 1 Cleared · +1 Free Spin</div>
        <h2 id="sw-clear-title" class="sw-h2">Morning Meadows</h2>
        <div id="sw-clear-stars" class="sw-clear-stars">★★★</div>
        <div class="sw-stats sw-stats-3">
          <div><div class="sw-label">Score</div><div id="sw-c-score" class="sw-val">0</div></div>
          <div><div class="sw-label">Stars</div><div id="sw-c-stars" class="sw-val sw-amber">0/12</div></div>
          <div><div class="sw-label">Hearts</div><div id="sw-c-hearts" class="sw-val sw-rose">3/3</div></div>
        </div>
        <div class="sw-stack">
          <div class="sw-row">
            <button id="sw-clear-levels" class="sw-btn-soft" type="button">Levels</button>
            <button id="sw-clear-spin" class="sw-btn-violet" type="button">✨ Spin</button>
            <button id="sw-clear-replay" class="sw-btn-soft" type="button">Replay</button>
          </div>
          <button id="sw-clear-next" class="sw-btn-gold" type="button">Next Level →</button>
        </div>
      </div>
    </div>

    <div id="sw-over-modal" class="sw-overlay sw-modal-bg sw-hidden">
      <div class="sw-card">
        <div id="sw-record" class="sw-record sw-hidden">New Best Flight</div>
        <h2 class="sw-h2">Flight Complete</h2>
        <p id="sw-over-meta" class="sw-card-sub"></p>
        <div class="sw-stats">
          <div><div class="sw-label">Score</div><div id="sw-f-score" class="sw-val">0</div></div>
          <div><div class="sw-label">Distance</div><div id="sw-f-dist" class="sw-val">0 m</div></div>
          <div><div class="sw-label">Stars</div><div id="sw-f-stars" class="sw-val sw-amber">0</div></div>
          <div><div class="sw-label">Best Score</div><div id="sw-f-best" class="sw-val">0</div></div>
        </div>
        <div class="sw-row">
          <button id="sw-over-change" class="sw-btn-soft" type="button">Levels</button>
          <button id="sw-again-btn" class="sw-btn-gold" type="button">Play Again</button>
        </div>
      </div>
    </div>
  </div>
`;

const canvas = document.getElementById('sw-canvas') as HTMLCanvasElement;
const wheelCanvas = document.getElementById('sw-wheel-canvas') as HTMLCanvasElement;
const wheelModal = document.getElementById('sw-wheel-modal')!;
const wheelMeta = document.getElementById('sw-wheel-meta')!;
const wheelHint = document.getElementById('sw-wheel-hint')!;
const wheelResult = document.getElementById('sw-wheel-result')!;
const luckBadge = document.getElementById('sw-luck-badge')!;
const shardTxt = document.getElementById('sw-shard-txt')!;
const shardFill = document.getElementById('sw-shard-fill')!;
const pityBox = document.getElementById('sw-pity-box')!;
const pityLbl = document.getElementById('sw-pity-lbl')!;
const pityTxt = document.getElementById('sw-pity-txt')!;
const pityFill = document.getElementById('sw-pity-fill')!;
const wheelGoBtn = document.getElementById('sw-wheel-go') as HTMLButtonElement;
const wheelBackBtn = document.getElementById('sw-wheel-back') as HTMLButtonElement;
const wheelXBtn = document.getElementById('sw-wheel-x') as HTMLButtonElement;

const invModal = document.getElementById('sw-inv-modal')!;
const invSub = document.getElementById('sw-inv-sub')!;
const invTabs = document.getElementById('sw-inv-tabs')!;
const invPreview = document.getElementById('sw-inv-preview')!;
const invGrid = document.getElementById('sw-inv-grid')!;
const invXBtn = document.getElementById('sw-inv-x')!;

const hudEl = document.getElementById('sw-hud')!;
const progressWrap = document.getElementById('sw-progress-wrap')!;
const progressPill = document.getElementById('sw-progress-pill')!;
const lvlLabel = document.getElementById('sw-lvl-label')!;
const lvlFill = document.getElementById('sw-lvl-fill')!;
const lvlDist = document.getElementById('sw-lvl-dist')!;
const biomeEl = document.getElementById('sw-biome')!;
const upBtn = document.getElementById('sw-up-btn') as HTMLButtonElement;
const dashBtn = document.getElementById('sw-dash-btn') as HTMLButtonElement;
const titleEl = document.getElementById('sw-title')!;
const bankEl = document.getElementById('sw-bank')!;
const spinBtn = document.getElementById('sw-spin-btn')!;
const equippedEl = document.getElementById('sw-equipped')!;
const pauseModal = document.getElementById('sw-pause-modal')!;
const clearModal = document.getElementById('sw-clear-modal')!;
const overModal = document.getElementById('sw-over-modal')!;
const levelsEl = document.getElementById('sw-levels')!;
const levelMetaEl = document.getElementById('sw-level-meta')!;
const heartsEl = document.getElementById('sw-hearts')!;
const heartsTxt = document.getElementById('sw-hearts-txt')!;
const dashFill = document.getElementById('sw-dash-fill')!;
const dashTxt = document.getElementById('sw-dash-txt')!;
const scoreEl = document.getElementById('sw-score')!;
const distEl = document.getElementById('sw-dist')!;
const starsEl = document.getElementById('sw-stars')!;
const footerEl = document.getElementById('sw-footer')!;
const pauseMeta = document.getElementById('sw-pause-meta')!;
const overMeta = document.getElementById('sw-over-meta')!;
const recordEl = document.getElementById('sw-record')!;
const muteBtn = document.getElementById('sw-mute')!;
const titleMuteBtn = document.getElementById('sw-title-mute')!;
const pauseBtn = document.getElementById('sw-pause')!;
const clearNextBtn = document.getElementById('sw-clear-next')!;

let latestHud: GameHudSnapshot | null = null;
let wheelOpen = false;
let invOpen = false;
let invFilter: InvFilter = 'all';
let invPreviewId: CharacterId = 'aoi';
let wheelSpinning = false;
let wheelRotation = 0;
let wheelRaf: number | null = null;
let lastWheelSlice = -1;
let cooldownInterval: number | null = null;

function syncCooldownTimer() {
  const left = latestHud ? Math.max(0, latestHud.wheelCooldownUntil - Date.now()) : 0;
  if (left > 0) {
    spinBtn.textContent = `⏳ Spin (${formatCooldown(left)})`;
  } else if (latestHud) {
    spinBtn.textContent =
      latestHud.freeSpins > 0 ? `✨ Spin Wheel (${latestHud.freeSpins})` : '✨ Spin Wheel';
  }
  if (wheelOpen) updateWheelUI();

  if (left > 0 && cooldownInterval === null) {
    cooldownInterval = window.setInterval(() => {
      const rem = latestHud ? latestHud.wheelCooldownUntil - Date.now() : 0;
      if (rem <= 0 && cooldownInterval !== null) {
        window.clearInterval(cooldownInterval);
        cooldownInterval = null;
      }
      syncCooldownTimer();
    }, 1000);
  } else if (left <= 0 && cooldownInterval !== null) {
    window.clearInterval(cooldownInterval);
    cooldownInterval = null;
  }
}

function renderEquippedBar(hud: GameHudSnapshot) {
  const c = CHARACTERS[hud.selectedCharacter];
  equippedEl.innerHTML = `
    <div class="sw-eq-img"><img src="${c.portraitUrl}" alt="${c.name}" /></div>
    <div class="sw-eq-info">
      <div class="sw-eq-top">
        <span class="sw-eq-name">${c.name}</span>
        <span class="sw-rar sw-rar-${c.rarity}">${c.rarity}</span>
      </div>
      <div class="sw-eq-sub">${c.title} · ${c.trait}</div>
    </div>
    <button id="sw-open-inv" class="sw-inv-btn" type="button">🎒 Inventory (${hud.unlockedCharacters.length}/${CHARACTER_LIST.length})</button>
  `;
  document.getElementById('sw-open-inv')?.addEventListener('click', openInventory);
}

function renderInventory() {
  if (!latestHud) return;
  const hud = latestHud;
  invSub.textContent = `${hud.unlockedCharacters.length}/${CHARACTER_LIST.length} unlocked · ★ ${hud.totalStars.toLocaleString()} stars`;

  const shopCount = CHARACTER_LIST.filter((c) => c.unlockSource === 'shop').length;
  const wheelCount = CHARACTER_LIST.filter((c) => c.unlockSource === 'wheel').length;
  const tabDefs: [InvFilter, string][] = [
    ['all', `All (${CHARACTER_LIST.length})`],
    ['owned', `Owned (${hud.unlockedCharacters.length})`],
    ['shop', `Star Shop (${shopCount})`],
    ['wheel', `Wheel (${wheelCount})`],
  ];
  invTabs.innerHTML = '';
  for (const [key, lbl] of tabDefs) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = `sw-tab${invFilter === key ? ' active' : ''}`;
    b.textContent = lbl;
    b.addEventListener('click', () => {
      invFilter = key;
      renderInventory();
    });
    invTabs.appendChild(b);
  }

  const active = CHARACTERS[invPreviewId] ?? CHARACTERS[hud.selectedCharacter];
  const unlocked = hud.unlockedCharacters.includes(active.id);
  const equipped = hud.selectedCharacter === active.id;
  const hearts = active.stats.maxHearts ?? 3;
  const magnet = active.stats.starMagnetRadius ?? 0;
  const canAfford =
    active.unlockSource === 'shop' &&
    typeof active.shopCost === 'number' &&
    hud.totalStars >= active.shopCost;

  invPreview.innerHTML = `
    <div class="sw-pv-img${unlocked ? '' : ' locked'}"><img src="${active.portraitUrl}" alt="${active.name}" /></div>
    <div style="flex:1;min-width:120px">
      <div style="display:flex;align-items:center;gap:6px">
        <span class="sw-pv-name">${active.name}</span>
        <span class="sw-rar sw-rar-${active.rarity}">${active.rarity}</span>
      </div>
      <div class="sw-pv-sub">${active.title} · ${active.wingStyle} wings</div>
      <div class="sw-pv-trait">${active.trait} · ♥ ${hearts}${magnet ? ` · Magnet ${magnet}` : ''}</div>
      ${
        active.ability
          ? `<div style="margin-top:6px;padding:7px 9px;border-radius:10px;background:#fffbeb;border:1px solid #fde68a;font-size:.69rem;color:#92400e;line-height:1.3"><strong>⚡ ${active.ability.name}:</strong> ${active.ability.description}</div>`
          : ''
      }
    </div>
    <button id="sw-pv-act" type="button" class="${unlocked ? 'sw-btn-gold' : active.unlockSource === 'shop' ? 'sw-btn-gold' : 'sw-btn-violet'}" style="width:100%;height:42px;font-size:.86rem"${active.unlockSource === 'shop' && !unlocked && !canAfford ? ' disabled' : ''}>
      ${
        unlocked
          ? equipped
            ? `Play as ${active.name}`
            : 'Equip & Play'
          : active.unlockSource === 'shop'
            ? canAfford
              ? `Unlock (${active.shopCost?.toLocaleString()} ★)`
              : `Need ${active.shopCost?.toLocaleString()} ★`
            : '✨ Win on Spin Wheel'
      }
    </button>
  `;
  document.getElementById('sw-pv-act')?.addEventListener('click', () => {
    if (unlocked) {
      engine.selectCharacter(active.id);
      closeInventory();
      engine.startGame();
    } else if (active.unlockSource === 'shop') {
      engine.unlockCharacterWithStars(active.id);
      renderInventory();
    } else {
      closeInventory();
      openWheel();
    }
  });

  invGrid.innerHTML = '';
  const list = CHARACTER_LIST.filter((c) => {
    const owned = hud.unlockedCharacters.includes(c.id);
    if (invFilter === 'owned') return owned;
    if (invFilter === 'shop') return c.unlockSource === 'shop';
    if (invFilter === 'wheel') return c.unlockSource === 'wheel';
    return true;
  });
  for (const c of list) {
    const owned = hud.unlockedCharacters.includes(c.id);
    const isEq = hud.selectedCharacter === c.id;
    const isPv = active.id === c.id;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = `sw-tile${owned ? '' : ' locked'}${isEq ? ' equipped' : ''}${isPv ? ' preview' : ''}`;
    btn.innerHTML = `
      <div class="sw-tile-img">
        <img src="${c.portraitUrl}" alt="${c.name}" />
        ${owned ? '' : '<div class="sw-tile-lock">🔒</div>'}
        ${isEq ? '<div class="sw-tile-check">✓</div>' : ''}
      </div>
      <div class="sw-tile-info">
        <div class="sw-tile-top">
          <span class="sw-tile-name">${c.name}</span>
          <span class="sw-rar sw-rar-${c.rarity}">${c.rarity[0]}</span>
        </div>
        <div class="sw-tile-sub">${owned ? c.trait : c.unlockSource === 'shop' ? `★ ${c.shopCost?.toLocaleString()}` : 'Wheel'}</div>
      </div>
    `;
    btn.addEventListener('click', () => {
      invPreviewId = c.id;
      if (owned) {
        engine.selectCharacter(c.id);
      }
      renderInventory();
    });
    invGrid.appendChild(btn);
  }
}

function openInventory() {
  engine.playUiClick();
  invOpen = true;
  if (latestHud) invPreviewId = latestHud.selectedCharacter;
  invModal.classList.remove('sw-hidden');
  renderInventory();
}

function closeInventory() {
  invOpen = false;
  invModal.classList.add('sw-hidden');
}

function drawWheel(angle: number) {
  const ctx = wheelCanvas.getContext('2d');
  if (!ctx) return;
  const size = 280;
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  if (wheelCanvas.width !== size * dpr) {
    wheelCanvas.width = size * dpr;
    wheelCanvas.height = size * dpr;
    wheelCanvas.style.width = `${size}px`;
    wheelCanvas.style.height = `${size}px`;
  }
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, size, size);

  const cx = size / 2;
  const cy = size / 2;
  const r = 122;
  const lockedCount = latestHud
    ? WHEEL_UNLOCKABLE_IDS.filter((id) => !latestHud!.unlockedCharacters.includes(id)).length
    : WHEEL_UNLOCKABLE_IDS.length;
  const boostRim = Boolean(
    latestHud && (latestHud.wheelLuckBoost || (latestHud.wheelPity + 1 >= PITY_MAX && lockedCount > 0))
  );

  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(angle);

  for (let i = 0; i < SLICE_COUNT; i++) {
    const slice = WHEEL_SLICES[i];
    const start = -Math.PI / 2 + i * SLICE_ANGLE - SLICE_ANGLE / 2;
    const end = start + SLICE_ANGLE;

    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.arc(0, 0, r, start, end);
    ctx.closePath();
    ctx.fillStyle = slice.color;
    ctx.fill();

    if (slice.kind === 'character') {
      ctx.save();
      ctx.beginPath();
      ctx.arc(0, 0, r - 3, start + 0.02, end - 0.02);
      ctx.strokeStyle = '#fde047';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.restore();
    }

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.stroke();

    ctx.save();
    ctx.rotate(start + SLICE_ANGLE / 2);
    ctx.textAlign = 'right';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = slice.textColor;
    ctx.font = '800 12px system-ui, -apple-system, sans-serif';
    ctx.fillText(slice.label, r - 11, -4);
    ctx.globalAlpha = 0.88;
    ctx.font = '600 9px system-ui, -apple-system, sans-serif';
    ctx.fillText(slice.subLabel, r - 11, 8.5);
    ctx.restore();
  }

  ctx.beginPath();
  ctx.arc(0, 0, r + 4, 0, Math.PI * 2);
  ctx.strokeStyle = boostRim ? '#5eead4' : '#fcd34d';
  ctx.lineWidth = 8;
  ctx.stroke();
  ctx.strokeStyle = boostRim ? '#0f766e' : '#92400e';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  for (let i = 0; i < SLICE_COUNT; i++) {
    const a = -Math.PI / 2 + i * SLICE_ANGLE - SLICE_ANGLE / 2;
    ctx.beginPath();
    ctx.arc(Math.cos(a) * (r + 4), Math.sin(a) * (r + 4), 3, 0, Math.PI * 2);
    ctx.fillStyle = i % 2 === 0 ? '#ffffff' : '#fef08a';
    ctx.fill();
  }

  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.fillStyle = '#fff9db';
  ctx.fill();
  ctx.strokeStyle = '#d97706';
  ctx.lineWidth = 4;
  ctx.stroke();

  ctx.fillStyle = '#f59e0b';
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const ang = -Math.PI / 2 + (i * Math.PI) / 5;
    const rad = i % 2 === 0 ? 10.5 : 4.5;
    if (i === 0) ctx.moveTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
    else ctx.lineTo(Math.cos(ang) * rad, Math.sin(ang) * rad);
  }
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  ctx.save();
  ctx.translate(cx, 12);
  ctx.fillStyle = '#f43f5e';
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(0, 20);
  ctx.lineTo(-13, -4);
  ctx.lineTo(13, -4);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.restore();
}

function updateWheelUI() {
  if (!latestHud) return;
  const free = latestHud.freeSpins;
  const stars = latestHud.totalStars;
  const shards = latestHud.wheelShards;
  const pity = latestHud.wheelPity;
  const luck = latestHud.wheelLuckBoost;
  const lockedCount = WHEEL_UNLOCKABLE_IDS.filter(
    (id) => !latestHud!.unlockedCharacters.includes(id)
  ).length;
  const isPityNext = pity + 1 >= PITY_MAX && lockedCount > 0;
  const cooldownLeft = Math.max(0, latestHud.wheelCooldownUntil - Date.now());
  const onCooldown = cooldownLeft > 0;
  const canSpin = !onCooldown && (free > 0 || stars >= SPIN_COST_STARS);

  wheelMeta.textContent = `${
    onCooldown
      ? `Next draw in ${formatCooldown(cooldownLeft)}`
      : free > 0
        ? `${free} free spin${free === 1 ? '' : 's'}`
        : `${SPIN_COST_STARS} stars per spin`
  } · ${stars} stars · ${lockedCount > 0 ? `${lockedCount} left` : 'All unlocked'}`;

  shardTxt.textContent = `${shards}/${SHARDS_TO_UNLOCK}`;
  shardFill.style.width = `${Math.min(100, Math.round((shards / SHARDS_TO_UNLOCK) * 100))}%`;
  pityLbl.textContent = isPityNext ? 'Guaranteed!' : 'Pity';
  pityTxt.textContent = `${pity}/${PITY_MAX}`;
  pityFill.style.width = `${isPityNext ? 100 : Math.min(100, Math.round((pity / PITY_MAX) * 100))}%`;
  pityBox.classList.toggle('sw-meter-gold', isPityNext);
  luckBadge.classList.toggle('sw-hidden', !luck || wheelSpinning);

  wheelHint.textContent = `Odds: Rare ${luck ? '12%' : '6%'} · Epic ${luck ? '6%' : '3%'} · Mythic ${luck ? '3%' : '1.5%'} · 5 Shards = Unlock`;

  wheelGoBtn.disabled = wheelSpinning || !canSpin;
  wheelBackBtn.disabled = wheelSpinning;
  wheelXBtn.disabled = wheelSpinning;
  wheelGoBtn.textContent = wheelSpinning
    ? 'Spinning...'
    : onCooldown
      ? `⏳ Wait ${formatCooldown(cooldownLeft)}`
      : free > 0
        ? isPityNext
          ? 'Guaranteed Spin'
          : '✨ Spin Free'
        : canSpin
          ? isPityNext
            ? `Guaranteed (${SPIN_COST_STARS} ★)`
            : `✨ Spin (${SPIN_COST_STARS} ★)`
          : `Need ${SPIN_COST_STARS} ★`;
}

function openWheel() {
  engine.playUiClick();
  wheelOpen = true;
  wheelModal.classList.remove('sw-hidden');
  wheelResult.classList.add('sw-hidden');
  wheelHint.classList.remove('sw-hidden');
  drawWheel(wheelRotation);
  updateWheelUI();
}

function closeWheel() {
  if (wheelSpinning) return;
  wheelOpen = false;
  wheelModal.classList.add('sw-hidden');
  if (wheelRaf !== null) {
    cancelAnimationFrame(wheelRaf);
    wheelRaf = null;
  }
}

function showWheelOutcome(outcome: WheelOutcome) {
  const wonChar = outcome.unlockedCharId ? CHARACTERS[outcome.unlockedCharId] : null;
  wheelHint.classList.add('sw-hidden');
  wheelResult.classList.remove('sw-hidden');
  wheelResult.className = 'sw-wheel-result';
  if (outcome.isMiss) wheelResult.classList.add('miss');
  else if (outcome.shardsWon > 0 && !wonChar) wheelResult.classList.add('shard');
  else if (outcome.luckActivated) wheelResult.classList.add('luck');
  else if (outcome.bonusSpinsWon > 0) wheelResult.classList.add('bonus');
  wheelResult.innerHTML = '';

  const imgBox = document.createElement('div');
  imgBox.className = 'sw-wr-img';
  if (wonChar) {
    imgBox.innerHTML = `<img src="${wonChar.portraitUrl}" alt="${wonChar.name}" />`;
  } else if (outcome.isMiss) {
    imgBox.classList.add('miss');
    imgBox.textContent = '✕';
  } else if (outcome.shardsWon > 0) {
    imgBox.classList.add('shard');
    imgBox.textContent = '💎';
  } else if (outcome.luckActivated) {
    imgBox.classList.add('luck');
    imgBox.textContent = '⚡';
  } else if (outcome.bonusSpinsWon > 0) {
    imgBox.classList.add('bonus');
    imgBox.textContent = '↻';
  } else {
    imgBox.classList.add('star');
    imgBox.textContent = '★';
  }

  const info = document.createElement('div');
  info.className = 'sw-wr-info';
  info.innerHTML = `<div class="sw-wr-title">${outcome.headline}</div><div class="sw-wr-sub">${outcome.detail}</div>`;

  wheelResult.appendChild(imgBox);
  wheelResult.appendChild(info);

  if (wonChar) {
    const play = document.createElement('button');
    play.type = 'button';
    play.className = 'sw-wr-play';
    play.textContent = 'Play';
    play.addEventListener('click', () => {
      closeWheel();
      engine.startGame();
    });
    wheelResult.appendChild(play);
  }
}

function spinWheel() {
  if (wheelSpinning || !latestHud) return;
  const paid = engine.consumeSpinCharge();
  if (!paid) return;

  wheelSpinning = true;
  wheelResult.classList.add('sw-hidden');
  wheelHint.classList.remove('sw-hidden');
  updateWheelUI();

  const spinState = {
    unlockedCharacters: [...latestHud.unlockedCharacters],
    shards: latestHud.wheelShards,
    pity: latestHud.wheelPity,
    luckBoost: latestHud.wheelLuckBoost,
  };
  const targetIndex = pickWeightedSliceIndex(spinState);
  const resolved = resolveWheelOutcome(targetIndex, spinState);

  const currentMod = ((wheelRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
  const desiredMod =
    ((Math.PI * 2 - targetIndex * SLICE_ANGLE) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2);
  const deltaMod = (desiredMod - currentMod + Math.PI * 2) % (Math.PI * 2);
  const jitter = (Math.random() - 0.5) * SLICE_ANGLE * 0.42;
  const startAngle = wheelRotation;
  const endAngle = startAngle + 7 * Math.PI * 2 + deltaMod + jitter;
  const duration = 4800;
  const startTs = performance.now();
  lastWheelSlice = -1;

  const step = (ts: number) => {
    const t = Math.min(1, (ts - startTs) / duration);
    const eased = 1 - Math.pow(1 - t, 4.2);
    wheelRotation = startAngle + (endAngle - startAngle) * eased;
    drawWheel(wheelRotation);

    const norm = ((-wheelRotation % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    const sliceAtTop = Math.floor((norm + SLICE_ANGLE / 2) / SLICE_ANGLE) % SLICE_COUNT;
    if (sliceAtTop !== lastWheelSlice) {
      lastWheelSlice = sliceAtTop;
      engine.playWheelTick();
    }

    if (t < 1) {
      wheelRaf = requestAnimationFrame(step);
    } else {
      wheelRaf = null;
      wheelSpinning = false;
      engine.applyWheelOutcome(resolved);
      drawWheel(wheelRotation);
      showWheelOutcome(resolved);
      updateWheelUI();
    }
  };

  wheelRaf = requestAnimationFrame(step);
}

let levelPage = 0;
let lastSyncedLevelId = '';

function renderLevels(hud: GameHudSnapshot) {
  const maxPage = Math.ceil(MAX_CAMPAIGN_LEVEL / 4) - 1;
  const activeLvl = LEVEL_MAP[hud.selectedLevel] ?? CAMPAIGN_LEVELS[0];
  if (lastSyncedLevelId !== hud.selectedLevel) {
    lastSyncedLevelId = hud.selectedLevel;
    if (!activeLvl.isEndless && activeLvl.index >= 1) {
      levelPage = Math.floor((activeLvl.index - 1) / 4);
    }
  }
  levelsEl.innerHTML = '';

  const prevBtn = document.createElement('button');
  prevBtn.type = 'button';
  prevBtn.className = 'sw-lvl-btn';
  prevBtn.disabled = levelPage <= 0;
  prevBtn.textContent = '‹';
  prevBtn.addEventListener('click', () => {
    levelPage = Math.max(0, levelPage - 1);
    renderLevels(hud);
  });
  levelsEl.appendChild(prevBtn);

  const pageLevels = [
    ...CAMPAIGN_LEVELS.slice(levelPage * 4, levelPage * 4 + 4),
    ENDLESS_LEVEL,
  ];
  for (const lvl of pageLevels) {
    const locked = !lvl.isEndless && lvl.index > hud.unlockedLevelIndex;
    const selected = hud.selectedLevel === lvl.id;
    const earned = hud.levelStars[lvl.id] || 0;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.disabled = locked;
    btn.className = `sw-lvl-btn${locked ? ' locked' : selected ? ' active' : ''}`;
    if (locked) {
      btn.innerHTML = `<span>🔒</span><span>${lvl.index}</span>`;
    } else if (lvl.isEndless) {
      btn.innerHTML = `<strong>∞</strong><span>Free</span>`;
    } else {
      btn.innerHTML = `<strong>${lvl.index}</strong><span class="sw-mini-stars">${'★'.repeat(earned)}${'☆'.repeat(3 - earned)}</span>`;
    }
    btn.addEventListener('click', () => engine.selectLevel(lvl.id));
    levelsEl.appendChild(btn);
  }

  const nextBtn = document.createElement('button');
  nextBtn.type = 'button';
  nextBtn.className = 'sw-lvl-btn';
  nextBtn.disabled = levelPage >= maxPage;
  nextBtn.textContent = '›';
  nextBtn.addEventListener('click', () => {
    levelPage = Math.min(maxPage, levelPage + 1);
    renderLevels(hud);
  });
  levelsEl.appendChild(nextBtn);

  levelMetaEl.textContent = activeLvl.isEndless
    ? 'Endless Sky · Islands speed up the farther you fly'
    : `Lv ${activeLvl.index}/${MAX_CAMPAIGN_LEVEL} · ${activeLvl.name} · ${activeLvl.targetDistance} m · ${activeLvl.starGoal}★ for 3/3`;
}

const engine = new SoraWingEngine(canvas, (hud) => {
  latestHud = hud;
  const activeLvl = LEVEL_MAP[hud.selectedLevel];
  const isTitle = hud.state === 'TITLE_MENU';
  const isPlaying = hud.state === 'PLAYING';
  titleEl.classList.toggle('sw-hidden', !isTitle);
  hudEl.classList.toggle('sw-hidden', isTitle);
  progressWrap.classList.toggle('sw-hidden', !isPlaying);
  progressPill.classList.toggle('sw-hidden', activeLvl.isEndless);
  upBtn.classList.toggle('sw-hidden', !isPlaying);
  dashBtn.classList.toggle('sw-hidden', !isPlaying);
  pauseModal.classList.toggle('sw-hidden', hud.state !== 'PAUSED');
  clearModal.classList.toggle('sw-hidden', hud.state !== 'LEVEL_COMPLETE');
  overModal.classList.toggle('sw-hidden', hud.state !== 'GAME_OVER');

  const muteIcon = hud.muted ? '🔇' : '🔊';
  muteBtn.textContent = muteIcon;
  titleMuteBtn.textContent = muteIcon;
  pauseBtn.textContent = hud.state === 'PAUSED' ? '▶' : '⏸';

  heartsEl.textContent = '♥'.repeat(hud.hearts) + '♡'.repeat(Math.max(0, hud.maxHearts - hud.hearts));
  heartsTxt.textContent = `${hud.hearts}/${hud.maxHearts}`;
  const dashReady = hud.dashCharge >= 100 && !hud.isDashing;
  dashFill.style.width = `${hud.isDashing ? 100 : hud.dashCharge}%`;
  dashFill.style.background = hud.isDashing ? '#fff' : dashReady ? '#fcd34d' : '#7dd3fc';
  dashTxt.textContent = hud.isDashing ? 'Dash' : dashReady ? 'Ready' : `${hud.dashCharge}%`;
  dashBtn.disabled = !dashReady;
  dashBtn.classList.toggle('ready', dashReady);

  scoreEl.textContent = hud.score.toLocaleString();
  distEl.textContent = `${hud.distance} m`;
  starsEl.textContent = `★ ${hud.stars}`;

  bankEl.textContent =
    hud.freeSpins > 0
      ? `★ ${hud.totalStars} stars · ${hud.freeSpins} free spin${hud.freeSpins === 1 ? '' : 's'}`
      : `★ ${hud.totalStars} stars`;
  syncCooldownTimer();

  if (!activeLvl.isEndless) {
    const pct = Math.min(100, Math.round((hud.distance / Math.max(1, hud.targetDistance)) * 100));
    lvlLabel.textContent = `Level ${activeLvl.index}`;
    lvlFill.style.width = `${pct}%`;
    lvlDist.textContent = `${Math.min(hud.distance, hud.targetDistance)}/${hud.targetDistance} m`;
  }
  const labelText = activeLvl.isEndless ? hud.biome : activeLvl.name;
  biomeEl.textContent = hud.combo >= 2 ? `${labelText} · Streak x${hud.combo}` : labelText;

  if (isTitle) {
    renderEquippedBar(hud);
    renderLevels(hud);
    footerEl.textContent =
      hud.bestScore > 0
        ? `Hold Space or click to fly · Shift to dash · Best ${hud.bestScore.toLocaleString()} pts (${hud.bestDistance} m)`
        : 'Hold Space or click to fly · Shift to dash · P to pause';
  } else if (hud.state === 'PAUSED') {
    const ch = CHARACTERS[hud.selectedCharacter]?.name ?? 'Aoi';
    pauseMeta.textContent = `${ch} · ${hud.distance} m · ${hud.score.toLocaleString()} pts`;
  } else if (hud.state === 'LEVEL_COMPLETE') {
    document.getElementById('sw-clear-kicker')!.textContent =
      `Level ${activeLvl.index} Cleared · +1 Free Spin`;
    document.getElementById('sw-clear-title')!.textContent = activeLvl.name;
    document.getElementById('sw-clear-stars')!.innerHTML =
      `<span class="sw-star-on">${'★'.repeat(hud.earnedStars)}</span><span class="sw-star-off">${'★'.repeat(3 - hud.earnedStars)}</span>`;
    document.getElementById('sw-c-score')!.textContent = hud.score.toLocaleString();
    document.getElementById('sw-c-stars')!.textContent = `${hud.stars}/${hud.starGoal}`;
    document.getElementById('sw-c-hearts')!.textContent = `${hud.hearts}/${hud.maxHearts}`;
    clearNextBtn.textContent = getNextLevelId(hud.selectedLevel) ? 'Next Level →' : 'Endless Sky';
  } else if (hud.state === 'GAME_OVER') {
    const ch = CHARACTERS[hud.selectedCharacter]?.name ?? 'Aoi';
    recordEl.classList.toggle('sw-hidden', !hud.newRecord);
    overMeta.textContent = `${ch} · ${activeLvl.isEndless ? hud.biome : activeLvl.name}`;
    document.getElementById('sw-f-score')!.textContent = hud.score.toLocaleString();
    document.getElementById('sw-f-dist')!.textContent = `${hud.distance} m`;
    document.getElementById('sw-f-stars')!.textContent = String(hud.stars);
    document.getElementById('sw-f-best')!.textContent = hud.bestScore.toLocaleString();
  }

  if (invOpen) renderInventory();
  if (wheelOpen) updateWheelUI();
});

engine.start();

document.getElementById('sw-play-btn')!.addEventListener('click', () => engine.startGame());
spinBtn.addEventListener('click', openWheel);
document.getElementById('sw-clear-spin')!.addEventListener('click', openWheel);
invXBtn.addEventListener('click', closeInventory);
wheelBackBtn.addEventListener('click', closeWheel);
wheelXBtn.addEventListener('click', closeWheel);
wheelGoBtn.addEventListener('click', spinWheel);
document.getElementById('sw-resume-btn')!.addEventListener('click', () => engine.togglePause());
document.getElementById('sw-restart-btn')!.addEventListener('click', () => engine.startGame());
document.getElementById('sw-again-btn')!.addEventListener('click', () => engine.startGame());
document.getElementById('sw-clear-replay')!.addEventListener('click', () => engine.startGame());
document.getElementById('sw-clear-levels')!.addEventListener('click', () => engine.returnToTitle());
clearNextBtn.addEventListener('click', () => {
  if (latestHud && getNextLevelId(latestHud.selectedLevel)) {
    engine.startNextLevel();
  } else {
    engine.selectLevel('endless');
    engine.startGame();
  }
});
document.getElementById('sw-change-btn')!.addEventListener('click', () => engine.returnToTitle());
document.getElementById('sw-over-change')!.addEventListener('click', () => engine.returnToTitle());
muteBtn.addEventListener('click', () => engine.toggleMute());
titleMuteBtn.addEventListener('click', () => engine.toggleMute());
pauseBtn.addEventListener('click', () => engine.togglePause());
upBtn.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  upBtn.setPointerCapture(e.pointerId);
  engine.pressFlap();
});
upBtn.addEventListener('pointerup', (e) => {
  e.stopPropagation();
  engine.releaseFlap();
});
upBtn.addEventListener('pointercancel', () => engine.releaseFlap());
upBtn.addEventListener('pointerleave', () => engine.releaseFlap());
dashBtn.addEventListener('pointerdown', (e) => {
  e.stopPropagation();
  engine.triggerDash();
});

canvas.addEventListener('pointerdown', (e) => {
  if (latestHud?.state !== 'PLAYING' || wheelOpen || invOpen) return;
  if (e.button === 2) {
    engine.triggerDash();
    return;
  }
  engine.pressFlap();
});
canvas.addEventListener('pointerup', () => engine.releaseFlap());
canvas.addEventListener('pointercancel', () => engine.releaseFlap());
window.addEventListener('contextmenu', (e) => e.preventDefault());
window.addEventListener('resize', () => engine.resize());
window.addEventListener('blur', () => engine.releaseFlap());

window.addEventListener('keydown', (e) => {
  if (e.repeat) return;
  if (wheelOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeWheel();
    }
    return;
  }
  if (invOpen) {
    if (e.code === 'Escape') {
      e.preventDefault();
      closeInventory();
    }
    return;
  }
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    e.preventDefault();
    engine.pressFlap();
  } else if (e.code === 'Enter') {
    if (latestHud?.state === 'TITLE_MENU' || latestHud?.state === 'GAME_OVER') {
      e.preventDefault();
      engine.startGame();
    } else if (latestHud?.state === 'LEVEL_COMPLETE') {
      e.preventDefault();
      engine.startNextLevel();
    }
  } else if (['ShiftLeft', 'ShiftRight', 'KeyD', 'ArrowRight', 'KeyE'].includes(e.code)) {
    e.preventDefault();
    engine.triggerDash();
  } else if (e.code === 'KeyP' || e.code === 'Escape') {
    e.preventDefault();
    engine.togglePause();
  } else if (e.code === 'KeyM') {
    e.preventDefault();
    engine.toggleMute();
  }
});

window.addEventListener('keyup', (e) => {
  if (e.code === 'Space' || e.code === 'ArrowUp' || e.code === 'KeyW') {
    engine.releaseFlap();
  }
});
