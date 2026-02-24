/* game.js — Путь к успеху (Idle Clicker / Progression)
   Всё на русском, адаптив, fullscreen, сейвы, реклама, daily, оффлайн, достижения, звук/музыка.
*/

const UI = {
  levelLabel: document.getElementById("levelLabel"),
  coinsValue: document.getElementById("coinsValue"),
  incomeLine: document.getElementById("incomeLine"),
  bg: document.getElementById("bg"),
  character: document.getElementById("character"),
  characterWrap: document.getElementById("characterWrap"),
  sparkLayer: document.getElementById("sparkLayer"),
  clickHint: document.getElementById("clickHint"),
  progressText: document.getElementById("progressText"),
  progressNeed: document.getElementById("progressNeed"),
  barFill: document.getElementById("barFill"),

  btnUpgrades: document.getElementById("btnUpgrades"),
  btnFullscreen: document.getElementById("btnFullscreen"),
  btnDaily: document.getElementById("btnDaily"),
  dailyStatus: document.getElementById("dailyStatus"),
  btnRewarded: document.getElementById("btnRewarded"),
  boostTimer: document.getElementById("boostTimer"),
  btnSound: document.getElementById("btnSound"),
  btnMusic: document.getElementById("btnMusic"),

  offlineLine: document.getElementById("offlineLine"),
  btnClaimOffline: document.getElementById("btnClaimOffline"),

  achLine: document.getElementById("achLine"),
  btnAchievements: document.getElementById("btnAchievements"),

  modalBackdrop: document.getElementById("modalBackdrop"),
  modalTitle: document.getElementById("modalTitle"),
  modalBody: document.getElementById("modalBody"),
  btnCloseModal: document.getElementById("btnCloseModal"),

  toasts: document.getElementById("toasts"),
};

const LEVELS = [
  { need: 0,     name: "Простая одежда", theme: { a:"#1e2d5a", b:"#0b1220", c:"#6be4ff" } },
  { need: 100,   name: "Чистая повседневная", theme: { a:"#203b5f", b:"#0c1631", c:"#48f59a" } },
  { need: 500,   name: "Офис", theme: { a:"#2b3f6c", b:"#0b1329", c:"#8b5cff" } },
  { need: 1500,  name: "Деловой стиль", theme: { a:"#2d4a73", b:"#0d1430", c:"#ffd35a" } },
  { need: 5000,  name: "Предприниматель", theme: { a:"#2f4f7a", b:"#0b1220", c:"#ff7ad9" } },
  { need: 15000, name: "Владелица компании", theme: { a:"#2a4a84", b:"#071024", c:"#6be4ff" } },
  { need: 50000, name: "Медиа персона", theme: { a:"#1f3f7f", b:"#050a18", c:"#ff5a7a" } },
  { need: 150000,name: "Икона успеха", theme: { a:"#2b2b6f", b:"#070b14", c:"#ffd35a" } },
];

const IDLE_UNLOCK_LEVEL = 3; // после 3 уровня (Офис) открывается доход/улучшения по доходу

const PASSIVES = [
  { id:"phone",   title:"📱 Смартфон",     desc:"+1/сек",     cps:1,   cost:250,   minLevel:3 },
  { id:"laptop",  title:"💻 Ноутбук",      desc:"+5/сек",     cps:5,   cost:1200,  minLevel:3 },
  { id:"biz",     title:"🏢 Малый бизнес", desc:"+20/сек",    cps:20,  cost:6000,  minLevel:4 },
  { id:"invest",  title:"📈 Инвестиции",   desc:"+100/сек",   cps:100, cost:25000, minLevel:5 },
  { id:"corp",    title:"🏦 Корпорация",   desc:"+500/сек",   cps:500, cost:120000,minLevel:6 },
];

const UPGRADES = [
  { id:"click2",  title:"Усиление клика x2", desc:"Каждый клик даёт в 2 раза больше", baseCost:500,  type:"single" },
  { id:"autoclick", title:"Автоклик", desc:"+1 клик/сек автоматически", baseCost:1800, type:"single" },
  { id:"incomeBoost", title:"Ускорение дохода", desc:"+25% к пассивному доходу", baseCost:2500, type:"multi", max:10 },
  { id:"levelBonus", title:"Бонус за уровень", desc:"+5% монет при апе уровня", baseCost:2200, type:"multi", max:10 },
];

const ACHIEVEMENTS = [
  { id:"coins_1000", title:"Первые 1 000", desc:"Накопите 1 000 монет", test:s=>s.totalCoinsEarned>=1000 },
  { id:"coins_10000", title:"Уже серьёзно", desc:"Накопите 10 000 монет", test:s=>s.totalCoinsEarned>=10000 },
  { id:"lvl_4", title:"Деловой стиль", desc:"Достигните 4 уровня", test:s=>s.level>=4 },
  { id:"lvl_6", title:"Владелица", desc:"Достигните 6 уровня", test:s=>s.level>=6 },
  { id:"idle_100", title:"Пассив 100/сек", desc:"Пассивный доход 100/сек", test:s=>calcIncomePerSec(s)>=100 },
  { id:"clicks_5000", title:"Тренировка пальца", desc:"Сделайте 5 000 кликов", test:s=>s.totalClicks>=5000 },
];

const STORAGE_KEY = "path_to_success_save_v1";

const nowMs = ()=>Date.now();
const clamp = (v,min,max)=>Math.max(min,Math.min(max,v));

function format(n){
  // компактная запись (k, M)
  const abs = Math.abs(n);
  if (abs >= 1e9) return (n/1e9).toFixed(2).replace(/\.00$/,"")+"B";
  if (abs >= 1e6) return (n/1e6).toFixed(2).replace(/\.00$/,"")+"M";
  if (abs >= 1e3) return (n/1e3).toFixed(2).replace(/\.00$/,"")+"k";
  return String(Math.floor(n));
}
function formatFull(n){
  return Math.floor(n).toLocaleString("ru-RU");
}

function toast(msg){
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  UI.toasts.appendChild(el);
  setTimeout(()=>{ el.style.opacity="0"; el.style.transform="translateY(6px) scale(.98)"; }, 2200);
  setTimeout(()=>{ el.remove(); }, 2600);
}

/* ----------------- Audio (без файлов) ----------------- */
const AudioSys = (function(){
  let ctx = null;
  let soundOn = true;
  let musicOn = true;
  let musicNode = null;
  let musicGain = null;

  function ensure(){
    if (!ctx){
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    }
  }

  function click(){
    if (!soundOn) return;
    ensure();
    const t = ctx.currentTime;
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = "triangle";
    o.frequency.setValueAtTime(560, t);
    o.frequency.exponentialRampToValueAtTime(340, t+0.06);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.12, t+0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, t+0.08);
    o.connect(g).connect(ctx.destination);
    o.start(t);
    o.stop(t+0.09);
  }

  function startMusic(){
    if (!musicOn) return;
    ensure();
    stopMusic();

    // очень мягкий "пад" на одном осцилляторе + фильтр
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    const f = ctx.createBiquadFilter();

    o.type = "sine";
    o.frequency.value = 110;

    f.type = "lowpass";
    f.frequency.value = 600;
    f.Q.value = 0.7;

    g.gain.value = 0.0001;

    o.connect(f).connect(g).connect(ctx.destination);
    o.start();

    // плавный вход
    g.gain.linearRampToValueAtTime(0.028, ctx.currentTime + 1.2);

    musicNode = o;
    musicGain = g;
  }

  function stopMusic(){
    if (musicNode){
      try{
        const t = ctx.currentTime;
        if (musicGain){
          musicGain.gain.cancelScheduledValues(t);
          musicGain.gain.linearRampToValueAtTime(0.0001, t+0.4);
        }
        musicNode.stop(t+0.45);
      }catch{}
    }
    musicNode = null;
    musicGain = null;
  }

  function setSound(v){
    soundOn = !!v;
  }
  function setMusic(v){
    musicOn = !!v;
    if (musicOn) startMusic();
    else stopMusic();
  }
  function get(){
    return { soundOn, musicOn };
  }

  // мобильные браузеры требуют пользовательский жест
  function unlock(){
    ensure();
    if (ctx.state === "suspended") ctx.resume();
  }

  return { click, startMusic, stopMusic, setSound, setMusic, get, unlock };
})();

/* ----------------- Game State ----------------- */
let sdkReady = false;

const state = {
  coins: 0,
  level: 1,

  // пассивки: количество покупок (по 1)
  passives: { phone:0, laptop:0, biz:0, invest:0, corp:0 },

  // улучшения
  upgrades: {
    click2: false,
    autoclick: false,
    incomeBoost: 0, // 0..10
    levelBonus: 0,  // 0..10
  },

  // временный буст x2 (rewarded)
  boostX2Until: 0,

  // daily
  lastDailyClaimDay: "", // "YYYY-MM-DD"

  // оффлайн
  lastSeenAt: nowMs(),
  pendingOffline: 0,

  // статистика
  totalClicks: 0,
  totalCoinsEarned: 0,

  // достижения
  achievements: {},

  // настройки
  settings: {
    soundOn: true,
    musicOn: true,
  }
};

function todayKey(){
  const d = new Date();
  const y = d.getFullYear();
  const m = String(d.getMonth()+1).padStart(2,"0");
  const day = String(d.getDate()).padStart(2,"0");
  return `${y}-${m}-${day}`;
}

function currentLevelIndex(){
  return clamp(state.level-1, 0, LEVELS.length-1);
}
function nextLevelNeed(){
  const idx = currentLevelIndex();
  const next = LEVELS[idx+1];
  return next ? next.need : null;
}
function levelTitle(){
  const idx = currentLevelIndex();
  return LEVELS[idx]?.name || "Успех";
}

function isBoostActive(){
  return nowMs() < state.boostX2Until;
}

/* ----------------- Economy calculations ----------------- */
function calcClickValue(){
  let v = 1;
  if (state.upgrades.click2) v *= 2;
  if (isBoostActive()) v *= 2;
  return v;
}

function calcIncomePerSec(s = state){
  // базовый доход от пассивок
  let base = 0;
  for (const p of PASSIVES){
    base += (s.passives[p.id] || 0) * p.cps;
  }
  // incomeBoost: +25% за уровень
  const mult = 1 + 0.25 * (s.upgrades.incomeBoost || 0);
  let income = base * mult;

  // буст x2 влияет и на доход
  if (nowMs() < (s.boostX2Until||0)) income *= 2;

  return income;
}

function canUseIdle(){
  return state.level >= IDLE_UNLOCK_LEVEL;
}

/* ----------------- Saving / Loading ----------------- */
function toSaveObject(){
  return {
    coins: state.coins,
    level: state.level,
    passives: state.passives,
    upgrades: state.upgrades,
    boostX2Until: state.boostX2Until,
    lastDailyClaimDay: state.lastDailyClaimDay,
    lastSeenAt: state.lastSeenAt,
    pendingOffline: state.pendingOffline,
    totalClicks: state.totalClicks,
    totalCoinsEarned: state.totalCoinsEarned,
    achievements: state.achievements,
    settings: state.settings
  };
}

function applySave(obj){
  if (!obj || typeof obj !== "object") return;

  state.coins = Number(obj.coins || 0);
  state.level = Number(obj.level || 1);

  state.passives = Object.assign(state.passives, obj.passives || {});
  state.upgrades = Object.assign(state.upgrades, obj.upgrades || {});

  state.boostX2Until = Number(obj.boostX2Until || 0);
  state.lastDailyClaimDay = String(obj.lastDailyClaimDay || "");
  state.lastSeenAt = Number(obj.lastSeenAt || nowMs());
  state.pendingOffline = Number(obj.pendingOffline || 0);

  state.totalClicks = Number(obj.totalClicks || 0);
  state.totalCoinsEarned = Number(obj.totalCoinsEarned || 0);

  state.achievements = Object.assign({}, obj.achievements || {});
  state.settings = Object.assign(state.settings, obj.settings || {});
}

function saveLocal(){
  try{
    state.lastSeenAt = nowMs();
    localStorage.setItem(STORAGE_KEY, JSON.stringify(toSaveObject()));
  }catch{}
}

async function saveToYandex(){
  if (!window.YG) return;
  try{
    await window.YG.setPlayerData(toSaveObject());
  }catch{}
}

async function loadGame(){
  // 1) local
  try{
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw){
      applySave(JSON.parse(raw));
    }
  }catch{}

  // 2) yandex player (если есть) — более приоритетно
  if (window.YG){
    const data = await window.YG.getPlayerData();
    if (data && typeof data === "object"){
      applySave(data);
    }
  }
}

/* ----------------- Visuals: backgrounds & character SVG ----------------- */
function setBackgroundForLevel(){
  const t = LEVELS[currentLevelIndex()].theme;
  UI.bg.style.background =
    `radial-gradient(1200px 600px at 50% 15%, ${hexToRgba(t.c,0.16)}, transparent 55%),
     radial-gradient(900px 500px at 20% 90%, ${hexToRgba(t.a,0.20)}, transparent 55%),
     linear-gradient(180deg, ${hexToRgba(t.a,0.20)}, ${hexToRgba(t.b,0.35)})`;
}

function hexToRgba(hex, a){
  const h = hex.replace("#","");
  const r = parseInt(h.slice(0,2),16);
  const g = parseInt(h.slice(2,4),16);
  const b = parseInt(h.slice(4,6),16);
  return `rgba(${r},${g},${b},${a})`;
}

// Простая, безопасная 2D-cartoon "девушка" в SVG (без сексуализации)
// Цвета меняются по уровню: одежда/аксессуары/фон карточки
function characterSVG(level){
  const idx = clamp(level-1, 0, 7);
  const themes = [
    { hair:"#2a2a2a", top:"#8bd3ff", skirt:"#4b6cff", acc:"#ffd35a" }, // 1
    { hair:"#2a2a2a", top:"#7ef2c3", skirt:"#2b7aa6", acc:"#ffd35a" }, // 2
    { hair:"#1f1f1f", top:"#a5b3ff", skirt:"#3a4fb0", acc:"#6be4ff" }, // 3
    { hair:"#1a1a1a", top:"#ffd35a", skirt:"#3b3b6f", acc:"#6be4ff" }, // 4
    { hair:"#151515", top:"#ff7ad9", skirt:"#3a2b6f", acc:"#48f59a" }, // 5
    { hair:"#101010", top:"#6be4ff", skirt:"#243a7f", acc:"#ffd35a" }, // 6
    { hair:"#0c0c0c", top:"#ff5a7a", skirt:"#1f2e6d", acc:"#6be4ff" }, // 7
    { hair:"#080808", top:"#ffd35a", skirt:"#2b2b6f", acc:"#ffffff" }, // 8
  ][idx];

  const badge = ["★","★★","★★★","★★★★","★★★★★","👑","📸","✨"][idx];

  const svg = `
  <svg width="320" height="320" viewBox="0 0 320 320" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Персонаж">
    <defs>
      <linearGradient id="card" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0" stop-color="rgba(255,255,255,0.10)"/>
        <stop offset="1" stop-color="rgba(255,255,255,0.02)"/>
      </linearGradient>
      <radialGradient id="glow" cx="35%" cy="22%" r="70%">
        <stop offset="0" stop-color="rgba(255,255,255,0.18)"/>
        <stop offset="1" stop-color="rgba(255,255,255,0)"/>
      </radialGradient>
    </defs>

    <!-- card background -->
    <rect x="14" y="14" width="292" height="292" rx="26" fill="url(#card)" stroke="rgba(255,255,255,0.14)"/>
    <rect x="14" y="14" width="292" height="292" rx="26" fill="url(#glow)"/>

    <!-- badge -->
    <g transform="translate(255 42)">
      <rect x="-34" y="-18" width="68" height="36" rx="16" fill="rgba(0,0,0,0.18)" stroke="rgba(255,255,255,0.12)"/>
      <text x="0" y="6" text-anchor="middle" font-family="system-ui,Segoe UI,Arial" font-size="16" font-weight="800" fill="rgba(255,255,255,0.92)">${badge}</text>
    </g>

    <!-- head -->
    <g transform="translate(0 8)">
      <ellipse cx="160" cy="120" rx="54" ry="62" fill="rgba(255,224,200,0.98)"/>
      <path d="M110,120 C116,75 132,55 160,55 C188,55 204,75 210,120 C210,120 197,70 160,70 C123,70 110,120 110,120Z"
            fill="${themes.hair}" opacity="0.95"/>
      <path d="M108,122 C108,152 126,166 160,166 C194,166 212,152 212,122 C212,122 204,144 160,144 C116,144 108,122 108,122Z"
            fill="${themes.hair}" opacity="0.9"/>

      <!-- face -->
      <circle cx="142" cy="120" r="6" fill="rgba(0,0,0,0.55)"/>
      <circle cx="178" cy="120" r="6" fill="rgba(0,0,0,0.55)"/>
      <path d="M148,142 C156,150 164,150 172,142" stroke="rgba(0,0,0,0.40)" stroke-width="4" fill="none" stroke-linecap="round"/>

      <!-- earrings (non-suggestive, just accessory) -->
      <circle cx="106" cy="136" r="6" fill="${themes.acc}" opacity="0.9"/>
      <circle cx="214" cy="136" r="6" fill="${themes.acc}" opacity="0.9"/>
    </g>

    <!-- body -->
    <g transform="translate(0 14)">
      <!-- shoulders -->
      <path d="M92,214 C105,182 128,168 160,168 C192,168 215,182 228,214
               C210,232 190,244 160,244 C130,244 110,232 92,214Z"
            fill="${themes.top}" opacity="0.96"/>
      <!-- jacket/vest -->
      <path d="M120,176 C132,188 144,194 160,194 C176,194 188,188 200,176
               C206,198 208,224 206,246 C190,258 176,264 160,264 C144,264 130,258 114,246
               C112,224 114,198 120,176Z"
            fill="rgba(255,255,255,0.12)"/>
      <!-- skirt/pants -->
      <path d="M112,246 C130,262 144,270 160,270 C176,270 190,262 208,246
               C214,270 212,290 206,302 C192,308 178,312 160,312 C142,312 128,308 114,302
               C108,290 106,270 112,246Z"
            fill="${themes.skirt}" opacity="0.92"/>
      <!-- tie / detail -->
      <path d="M160,192 L172,214 L160,242 L148,214 Z" fill="${themes.acc}" opacity="0.9"/>
    </g>

    <!-- subtle stars -->
    <g opacity="0.35">
      <circle cx="58" cy="78" r="3" fill="rgba(255,255,255,0.8)"/>
      <circle cx="262" cy="92" r="2.5" fill="rgba(255,255,255,0.8)"/>
      <circle cx="86" cy="270" r="2.5" fill="rgba(255,255,255,0.8)"/>
      <circle cx="252" cy="250" r="3" fill="rgba(255,255,255,0.8)"/>
    </g>
  </svg>`;
  return svg.trim();
}

function renderCharacter(){
  UI.character.innerHTML = characterSVG(state.level);
}

/* ----------------- Click effects ----------------- */
function spawnFloatNumber(x, y, text){
  const el = document.createElement("div");
  el.className = "float-num";
  el.textContent = text;
  el.style.left = `${x}px`;
  el.style.top = `${y}px`;
  UI.characterWrap.appendChild(el);
  setTimeout(()=>el.remove(), 800);
}

function spawnSpark(x, y){
  const s = document.createElement("div");
  s.className = "spark";
  s.style.left = `${x}px`;
  s.style.top = `${y}px`;
  UI.sparkLayer.appendChild(s);
  setTimeout(()=>s.remove(), 650);
}

function clickPop(){
  UI.character.classList.remove("click-pop");
  void UI.character.offsetWidth;
  UI.character.classList.add("click-pop");
}

/* ----------------- Progression ----------------- */
function tryLevelUp(){
  // поднять уровень, пока хватает монет (если игрок нафармил много)
  let leveled = false;

  while(true){
    const idx = currentLevelIndex();
    const next = LEVELS[idx+1];
    if (!next) break;
    if (state.coins < next.need) break;

    // ап
    state.level += 1;
    leveled = true;

    // бонус при апе уровня (например 5% * уровень апгрейда)
    const bonusPct = 0.05 * (state.upgrades.levelBonus || 0);
    if (bonusPct > 0){
      const bonus = Math.floor(state.coins * bonusPct);
      if (bonus > 0){
        state.coins += bonus;
        state.totalCoinsEarned += bonus;
        toast(`🎉 Бонус за уровень: +${formatFull(bonus)} монет!`);
      }
    }

    // interstitial реклама (если доступна)
    if (window.YG){
      window.YG.showInterstitial(()=>{});
    }

    // визуальный эффект
    toast(`✨ Новый уровень: ${state.level} • ${levelTitle()}`);
  }

  if (leveled){
    setBackgroundForLevel();
    renderCharacter();
    checkAchievements();
  }
}

/* ----------------- Shop / UI ----------------- */
function openModal(title, htmlOrNode){
  UI.modalTitle.textContent = title;
  UI.modalBody.innerHTML = "";
  if (typeof htmlOrNode === "string"){
    UI.modalBody.innerHTML = htmlOrNode;
  }else if (htmlOrNode instanceof Node){
    UI.modalBody.appendChild(htmlOrNode);
  }
  UI.modalBackdrop.classList.remove("hidden");
}
function closeModal(){
  UI.modalBackdrop.classList.add("hidden");
}

function upgradePrice(u){
  // простая формула роста
  const owned = (u.type === "multi") ? (state.upgrades[u.id] || 0) : (state.upgrades[u.id] ? 1 : 0);
  const mult = 1.45 ** owned;
  return Math.floor(u.baseCost * mult);
}

function passivePrice(p){
  const owned = state.passives[p.id] || 0;
  return Math.floor(p.cost * (1.35 ** owned));
}

function renderUpgradesModal(){
  const root = document.createElement("div");
  root.className = "list";

  // Пассивные доходы
  const idleHeader = document.createElement("div");
  idleHeader.className = "toast";
  idleHeader.textContent = canUseIdle()
    ? "Пассивный доход: покупайте источники дохода"
    : `Пассивный доход откроется на уровне ${IDLE_UNLOCK_LEVEL}`;
  root.appendChild(idleHeader);

  for (const p of PASSIVES){
    const locked = state.level < p.minLevel;
    const cost = passivePrice(p);
    const owned = state.passives[p.id] || 0;

    const item = document.createElement("div");
    item.className = "item";

    const left = document.createElement("div");
    left.className = "item-left";

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.textContent = p.title.split(" ")[0];

    const text = document.createElement("div");
    text.className = "item-text";
    text.innerHTML = `
      <div class="item-title">${p.title}</div>
      <div class="item-desc">${p.desc} • Куплено: ${owned}</div>
    `;

    left.appendChild(icon);
    left.appendChild(text);

    const right = document.createElement("div");
    right.className = "item-right";
    const price = document.createElement("div");
    price.className = "price";
    price.textContent = locked ? `Требуется уровень ${p.minLevel}` : `Цена: ${formatFull(cost)}`;

    const btn = document.createElement("button");
    btn.className = "btn small";
    btn.textContent = locked ? "Закрыто" : "Купить";
    btn.disabled = locked || state.coins < cost;
    btn.onclick = ()=>{
      if (locked) return;
      if (state.coins < cost){ toast("Не хватает монет"); return; }
      state.coins -= cost;
      state.passives[p.id] = (state.passives[p.id] || 0) + 1;
      toast(`✅ Куплено: ${p.title}`);
      checkAchievements();
      updateUI();
      renderUpgradesModal();
    };

    const badge = document.createElement("div");
    badge.className = "badge " + (locked ? "lock" : "");
    badge.textContent = locked ? "🔒" : `+${p.cps}/сек`;

    right.appendChild(price);
    right.appendChild(badge);
    right.appendChild(btn);

    item.appendChild(left);
    item.appendChild(right);
    root.appendChild(item);
  }

  // Улучшения
  const upHeader = document.createElement("div");
  upHeader.className = "toast";
  upHeader.textContent = "Улучшения: усиления клика и экономики";
  root.appendChild(upHeader);

  for (const u of UPGRADES){
    const owned = (u.type === "multi") ? (state.upgrades[u.id] || 0) : (state.upgrades[u.id] ? 1 : 0);
    const maxed = (u.type === "multi") ? (owned >= (u.max || 999)) : (owned >= 1);
    const cost = upgradePrice(u);

    const item = document.createElement("div");
    item.className = "item";

    const left = document.createElement("div");
    left.className = "item-left";

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.textContent = u.id === "click2" ? "👆" : u.id === "autoclick" ? "🤖" : u.id === "incomeBoost" ? "⚡" : "🎯";

    const text = document.createElement("div");
    text.className = "item-text";
    text.innerHTML = `
      <div class="item-title">${u.title}</div>
      <div class="item-desc">${u.desc}${u.type==="multi" ? ` • Уровень: ${owned}/${u.max}` : ""}</div>
    `;

    left.appendChild(icon);
    left.appendChild(text);

    const right = document.createElement("div");
    right.className = "item-right";

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = maxed ? "Макс." : `Цена: ${formatFull(cost)}`;

    const btn = document.createElement("button");
    btn.className = "btn small";
    btn.textContent = maxed ? "Куплено" : "Купить";
    btn.disabled = maxed || state.coins < cost;
    btn.onclick = ()=>{
      if (maxed) return;
      if (state.coins < cost){ toast("Не хватает монет"); return; }
      state.coins -= cost;

      if (u.type === "single"){
        state.upgrades[u.id] = true;
      }else{
        state.upgrades[u.id] = (state.upgrades[u.id] || 0) + 1;
      }
      toast(`✅ Улучшение: ${u.title}`);
      checkAchievements();
      updateUI();
      renderUpgradesModal();
    };

    const badge = document.createElement("div");
    badge.className = "badge";
    badge.textContent = maxed ? "Готово" : "Улучшай";

    right.appendChild(price);
    right.appendChild(badge);
    right.appendChild(btn);

    item.appendChild(left);
    item.appendChild(right);
    root.appendChild(item);
  }

  openModal("Улучшения", root);
}

function renderAchievementsModal(){
  const root = document.createElement("div");
  root.className = "list";

  for (const a of ACHIEVEMENTS){
    const done = !!state.achievements[a.id];
    const item = document.createElement("div");
    item.className = "item";

    const left = document.createElement("div");
    left.className = "item-left";

    const icon = document.createElement("div");
    icon.className = "icon";
    icon.textContent = done ? "✅" : "🏁";

    const text = document.createElement("div");
    text.className = "item-text";
    text.innerHTML = `
      <div class="item-title">${a.title}</div>
      <div class="item-desc">${a.desc}</div>
    `;

    left.appendChild(icon);
    left.appendChild(text);

    const right = document.createElement("div");
    right.className = "item-right";
    const badge = document.createElement("div");
    badge.className = "badge " + (done ? "" : "lock");
    badge.textContent = done ? "Открыто" : "В процессе";
    right.appendChild(badge);

    item.appendChild(left);
    item.appendChild(right);
    root.appendChild(item);
  }

  openModal("Достижения", root);
}

/* ----------------- Daily reward ----------------- */
function canClaimDaily(){
  return state.lastDailyClaimDay !== todayKey();
}
function dailyRewardAmount(){
  // пусть растёт с уровнем (но не слишком)
  return Math.floor(120 + (state.level-1) * 80);
}
function updateDailyUI(){
  if (canClaimDaily()){
    UI.dailyStatus.textContent = "забрать";
    UI.btnDaily.disabled = false;
  }else{
    UI.dailyStatus.textContent = "получено";
    UI.btnDaily.disabled = true;
  }
}

/* ----------------- Offline income ----------------- */
function computeOfflineIncome(){
  const last = Number(state.lastSeenAt || nowMs());
  const dt = Math.max(0, nowMs() - last);
  const seconds = Math.floor(dt / 1000);

  const income = calcIncomePerSec(state);
  if (!canUseIdle() || income <= 0 || seconds <= 10) return 0;

  // ограничим оффлайн до 8 часов
  const capped = Math.min(seconds, 8 * 3600);
  return Math.floor(income * capped);
}

function updateOfflineUI(){
  UI.offlineLine.textContent = state.pendingOffline > 0
    ? `Доступно: +${formatFull(state.pendingOffline)}`
    : "нет";
  UI.btnClaimOffline.disabled = state.pendingOffline <= 0;
}

/* ----------------- Achievements ----------------- */
function checkAchievements(){
  let changed = false;
  for (const a of ACHIEVEMENTS){
    if (state.achievements[a.id]) continue;
    if (a.test(state)){
      state.achievements[a.id] = true;
      toast(`🏆 Достижение: ${a.title}`);
      changed = true;
    }
  }
  if (changed) updateAchUI();
}
function updateAchUI(){
  const total = ACHIEVEMENTS.length;
  const done = Object.values(state.achievements).filter(Boolean).length;
  UI.achLine.textContent = `${done}/${total}`;
}

/* ----------------- Main UI Update ----------------- */
function updateUI(){
  UI.coinsValue.textContent = formatFull(state.coins);

  UI.levelLabel.textContent = `Уровень ${state.level} • ${levelTitle()}`;

  const income = canUseIdle() ? calcIncomePerSec(state) : 0;
  UI.incomeLine.textContent = `Доход: +${format(income)}/сек • Клик: +${format(calcClickValue())}`;

  const nextNeed = nextLevelNeed();
  if (nextNeed === null){
    UI.progressText.textContent = "Максимальный уровень достигнут!";
    UI.progressNeed.textContent = `${formatFull(state.coins)} • TOP`;
    UI.barFill.style.width = "100%";
  }else{
    const curNeed = LEVELS[currentLevelIndex()].need;
    const span = Math.max(1, nextNeed - curNeed);
    const prog = clamp((state.coins - curNeed) / span, 0, 1);
    UI.barFill.style.width = `${Math.floor(prog * 100)}%`;
    UI.progressText.textContent = `${Math.floor(prog*100)}% до следующего уровня`;
    UI.progressNeed.textContent = `${formatFull(state.coins)} / ${formatFull(nextNeed)}`;
  }

  // Boost timer
  if (isBoostActive()){
    const sec = Math.max(0, Math.ceil((state.boostX2Until - nowMs()) / 1000));
    UI.boostTimer.textContent = `активен • ${sec}с`;
  }else{
    UI.boostTimer.textContent = "нет";
  }

  updateDailyUI();
  updateOfflineUI();
  updateAchUI();

  // кнопка rewarded — всегда доступна, но если уже активен буст, можно всё равно смотреть и продлить
  UI.btnRewarded.disabled = false;

  // подсказка
  UI.clickHint.style.opacity = (state.totalClicks < 10) ? "1" : "0";
}

/* ----------------- Fullscreen ----------------- */
async function toggleFullscreen(){
  const el = document.documentElement;
  try{
    if (!document.fullscreenElement){
      await el.requestFullscreen?.();
    }else{
      await document.exitFullscreen?.();
    }
  }catch{
    toast("Fullscreen недоступен в этом браузере");
  }
}

/* ----------------- Game Loop ----------------- */
let tickTimer = null;
let autosaveTimer = null;

function addCoins(amount){
  const a = Math.max(0, Math.floor(amount));
  if (a <= 0) return;
  state.coins += a;
  state.totalCoinsEarned += a;
}

function onClickAt(clientX, clientY){
  AudioSys.unlock();
  AudioSys.click();

  const v = calcClickValue();
  addCoins(v);
  state.totalClicks += 1;

  // эффекты
  clickPop();
  spawnFloatNumber(clientX, clientY, `+${v}`);
  // несколько искр
  for (let i=0;i<3;i++){
    const dx = (Math.random()*60 - 30);
    const dy = (Math.random()*60 - 30);
    spawnSpark(clientX + dx, clientY + dy);
  }

  tryLevelUp();
  checkAchievements();
  updateUI();
}

function startTimers(){
  // основной тик 1 сек
  tickTimer = setInterval(()=>{
    let income = canUseIdle() ? calcIncomePerSec(state) : 0;

    // автоклик: +1 клик/сек
    if (state.upgrades.autoclick){
      const v = calcClickValue();
      addCoins(v);
      state.totalClicks += 1;
      // лёгкий визуал без координат
      const rect = UI.character.getBoundingClientRect();
      const x = rect.left + rect.width*0.55 + (Math.random()*40-20);
      const y = rect.top + rect.height*0.35 + (Math.random()*40-20);
      spawnFloatNumber(x, y, `+${v}`);
      spawnSpark(x, y);
    }

    if (income > 0){
      addCoins(income);
    }

    tryLevelUp();
    checkAchievements();
    updateUI();
  }, 1000);

  // автосейв каждые 10 сек
  autosaveTimer = setInterval(async ()=>{
    saveLocal();
    await saveToYandex();
  }, 10000);
}

/* ----------------- Rewarded / Interstitial ----------------- */
function watchRewarded(){
  AudioSys.unlock();
  const durationSec = 60; // x2 на 60 секунд

  if (window.YG){
    window.YG.showRewarded(
      ()=>{
        // onReward
        state.boostX2Until = Math.max(state.boostX2Until, nowMs()) + durationSec*1000;
        toast(`🚀 Бонус x2 на ${durationSec} секунд!`);
        updateUI();
      },
      (ok)=>{
        if (!ok){
          // даже если не ок, заглушка могла выдать reward — UI уже обновлён
        }
      }
    );
  }else{
    // если вообще нет YG (не должен случиться), но на всякий:
    state.boostX2Until = Math.max(state.boostX2Until, nowMs()) + durationSec*1000;
    toast(`🚀 Бонус x2 на ${durationSec} секунд!`);
    updateUI();
  }
}

/* ----------------- Init ----------------- */
async function init(){
  // SDK init
  if (window.YG){
    await window.YG.init();
    sdkReady = true;
  }

  await loadGame();

  // оффлайн доход — посчитаем и положим в pending
  const offline = computeOfflineIncome();
  if (offline > 0){
    state.pendingOffline = (state.pendingOffline || 0) + offline;
    toast(`⏳ Оффлайн доход доступен: +${formatFull(offline)}`);
  }

  // применим настройки аудио
  AudioSys.setSound(state.settings.soundOn);
  AudioSys.setMusic(state.settings.musicOn);
  if (state.settings.musicOn){
    // стартуем музыку после первого взаимодействия (policy), поэтому просто готовим флаг
  }

  // визуал
  setBackgroundForLevel();
  renderCharacter();
  checkAchievements();
  updateUI();

  // события
  UI.character.addEventListener("pointerdown", (e)=>{
    UI.character.setPointerCapture?.(e.pointerId);
    onClickAt(e.clientX, e.clientY);
  });
  UI.character.addEventListener("keydown", (e)=>{
    if (e.key === "Enter" || e.key === " "){
      const rect = UI.character.getBoundingClientRect();
      onClickAt(rect.left + rect.width/2, rect.top + rect.height/2);
    }
  });

  UI.btnUpgrades.onclick = ()=> renderUpgradesModal();
  UI.btnCloseModal.onclick = closeModal;
  UI.modalBackdrop.addEventListener("pointerdown",(e)=>{
    if (e.target === UI.modalBackdrop) closeModal();
  });

  UI.btnFullscreen.onclick = toggleFullscreen;

  UI.btnDaily.onclick = ()=>{
    AudioSys.unlock();
    if (!canClaimDaily()){
      toast("Daily уже получен сегодня");
      return;
    }
    const reward = dailyRewardAmount();
    addCoins(reward);
    state.lastDailyClaimDay = todayKey();
    toast(`🎁 Daily reward: +${formatFull(reward)} монет!`);
    tryLevelUp();
    checkAchievements();
    updateUI();
  };

  UI.btnRewarded.onclick = ()=>{
    watchRewarded();
  };

  UI.btnClaimOffline.onclick = ()=>{
    AudioSys.unlock();
    if (state.pendingOffline <= 0){
      toast("Оффлайн дохода нет");
      return;
    }
    addCoins(state.pendingOffline);
    toast(`✅ Забрано: +${formatFull(state.pendingOffline)} монет`);
    state.pendingOffline = 0;
    tryLevelUp();
    checkAchievements();
    updateUI();
  };

  UI.btnAchievements.onclick = ()=> renderAchievementsModal();

  UI.btnSound.onclick = ()=>{
    AudioSys.unlock();
    state.settings.soundOn = !state.settings.soundOn;
    AudioSys.setSound(state.settings.soundOn);
    UI.btnSound.textContent = state.settings.soundOn ? "🔊" : "🔇";
    toast(state.settings.soundOn ? "Звук включён" : "Звук выключен");
    saveLocal();
  };

  UI.btnMusic.onclick = ()=>{
    AudioSys.unlock();
    state.settings.musicOn = !state.settings.musicOn;
    AudioSys.setMusic(state.settings.musicOn);
    UI.btnMusic.textContent = state.settings.musicOn ? "🎵" : "🚫🎵";
    toast(state.settings.musicOn ? "Музыка включена" : "Музыка выключена");
    saveLocal();
  };

  // выставим иконки
  UI.btnSound.textContent = state.settings.soundOn ? "🔊" : "🔇";
  UI.btnMusic.textContent = state.settings.musicOn ? "🎵" : "🚫🎵";

  // запуск музыки после первого клика по документу (чтобы не блокировалось)
  const firstGesture = ()=>{
    document.removeEventListener("pointerdown", firstGesture);
    if (state.settings.musicOn) AudioSys.startMusic();
  };
  document.addEventListener("pointerdown", firstGesture, { once:true });

  // уход со страницы — записать lastSeenAt
  window.addEventListener("visibilitychange", ()=>{
    if (document.hidden){
      saveLocal();
      saveToYandex();
    }
  });
  window.addEventListener("beforeunload", ()=>{
    saveLocal();
  });

  startTimers();
}

init();