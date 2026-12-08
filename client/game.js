/* Đại Chiến Nhẫn Giả — Rebuild client logic
 * Vanilla JS, không build step. Asset dùng trực tiếp từ APK đã giải nén.
 */
'use strict';

/* ============================ STATE ============================ */
const SAVE_KEY = 'dcng_rebuild_v1';
const DEFAULT_STATE = {
  coins: 800,
  gems: 30,
  owned: [3, 11, 4, 8, 9, 17],
  team: [3, 11, 4],
  wins: 0,
  cleared: [],
};
let S;
function loadState() {
  try { S = Object.assign({}, DEFAULT_STATE, JSON.parse(localStorage.getItem(SAVE_KEY) || '{}')); }
  catch { S = Object.assign({}, DEFAULT_STATE); }
  if (!Array.isArray(S.owned)) S.owned = DEFAULT_STATE.owned.slice();
  if (!Array.isArray(S.team)) S.team = DEFAULT_STATE.team.slice();
  if (!Array.isArray(S.cleared)) S.cleared = [];
}
function save() { try { localStorage.setItem(SAVE_KEY, JSON.stringify(S)); } catch {} }

/* ============================ AUDIO ============================ */
let bgm = null, bgmName = null;
function playMusic(name) {
  if (bgmName === name) { if (bgm && bgm.paused) bgm.play().catch(() => {}); return; }
  bgmName = name;
  if (bgm) { try { bgm.pause(); } catch {} }
  bgm = new Audio(`${ASSET}/sound/music/${name}.mp3`);
  bgm.loop = true; bgm.volume = 0.45;
  bgm.play().catch(() => {});
}
function sfx(path, vol = 0.7) {
  try { const a = new Audio(`${ASSET}/sound/effect/${path}.mp3`); a.volume = vol; a.play().catch(() => {}); } catch {}
}

/* ---- armature (DragonBones/CocoStudio) loader ---- */
const ARM_CACHE = {};
let ARM_MANIFEST = null;
async function loadManifest() {
  if (ARM_MANIFEST) return ARM_MANIFEST;
  try { const r = await fetch('assets/atlas/manifest.json'); ARM_MANIFEST = await r.json(); }
  catch (e) { console.warn('no atlas manifest', e); ARM_MANIFEST = {}; }
  return ARM_MANIFEST;
}
function loadImg(src) {
  return new Promise((res, rej) => { const i = new Image(); i.onload = () => res(i); i.onerror = rej; i.src = src; });
}
async function loadArmData(id) {
  if (!ARM_MANIFEST) await loadManifest();
  if (ARM_CACHE[id] !== undefined) return ARM_CACHE[id];
  const e = ARM_MANIFEST[id];
  if (!e) { ARM_CACHE[id] = null; return null; }
  try {
    const [ar, at, img] = await Promise.all([
      fetch('../apk/assets/res/armatures/' + e.anim).then(r => r.json()),
      fetch('assets/atlas/' + e.atlas).then(r => r.json()),
      loadImg('assets/atlas/' + e.image),
    ]);
    ARM_CACHE[id] = { anim: ar, atlas: at, image: img };
  } catch (err) { console.warn('armature load fail', id, err); ARM_CACHE[id] = null; }
  return ARM_CACHE[id];
}

/* ============================ HELPERS ============================ */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
const stars = n => '★'.repeat(n) + '☆'.repeat(5 - n);
const elOf = key => EL[key] || { name: '?', cn: '?', color: '#888' };

function toast(msg, ms = 1800) {
  const t = $('#toast'); t.textContent = msg; t.classList.add('show');
  clearTimeout(toast._t); toast._t = setTimeout(() => t.classList.remove('show'), ms);
}
function updateRes() {
  $('#uiCoins').textContent = S.coins;
  $('#uiGems').textContent = S.gems;
  $('#uiOwned').textContent = `${S.owned.length} nhẫn giả`;
}

/* ============================ NAV ============================ */
const screenMusic = { home: 'home', roster: 'home', team: 'home', stages: 'home', arena: 'home', gacha: 'home' };
function go(screen) {
  $$('.screen').forEach(s => s.classList.remove('active'));
  const el = $('#screen-' + screen); if (el) el.classList.add('active');
  $$('#nav button').forEach(b => b.classList.toggle('active', b.dataset.screen === screen));
  if (screenMusic[screen]) playMusic(screenMusic[screen]);
  if (screen === 'roster') renderRoster();
  if (screen === 'team') renderTeam();
  if (screen === 'stages') renderStages();
  if (screen === 'arena') $('#arenaWins').textContent = S.wins;
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

/* ============================ ROSTER ============================ */
function renderRoster() {
  const g = $('#rosterGrid'); g.innerHTML = '';
  for (const c of CHARACTERS) {
    const owned = S.owned.includes(c.id);
    const card = document.createElement('div');
    card.className = 'card';
    const e = elOf(c.element);
    card.innerHTML = `
      <div class="el" style="background:${e.color}">${e.cn}</div>
      <div class="role">${c.role}</div>
      <div class="thumb"><img loading="lazy" src="${c.sprite}" alt="${c.name}"></div>
      <div class="meta">
        <div class="nm">${c.name}</div>
        <div class="stars">${stars(c.star)}</div>
      </div>`;
    if (!owned) card.style.opacity = '.45';
    card.addEventListener('click', () => openDetail(c.id));
    g.appendChild(card);
  }
}

function openDetail(id) {
  const c = BY_ID[id]; if (!c) return;
  const owned = S.owned.includes(id);
  const e = elOf(c.element);
  const skills = c.skills.map(s => {
    const cost = s.cost === 0 ? 'Miễn phí' : `${s.cost} chakra`;
    const el = s.el ? `<em style="color:${elOf(s.el).color}">${elOf(s.el).name}</em>` : '';
    return `<div class="skl"><div class="h"><span>${s.name}</span><em>${cost} ${el}</em></div><p>${s.desc}</p></div>`;
  }).join('');
  $('#modalBody').innerHTML = `
    <div class="detail">
      <div class="art"><img src="${c.sprite}" alt="${c.name}">
        <div class="stars" style="color:var(--gold);font-size:15px">${stars(c.star)}</div></div>
      <div class="info">
        <h2 style="font-size:22px">${c.name}</h2>
        <div class="muted" style="margin:2px 0 8px">${c.role} · Hệ <b style="color:${e.color}">${e.name}</b></div>
        <div class="statrow">
          <div><span>Sinh lực</span><b>${c.stats.hp}</b></div>
          <div><span>Công</span><b>${c.stats.atk}</b></div>
          <div><span>Thủ</span><b>${c.stats.def}</b></div>
          <div><span>Tốc</span><b>${c.stats.spd}</b></div>
        </div>
        <div style="margin-top:6px">${skills}</div>
        ${owned
          ? `<button class="btn" style="margin-top:14px;width:100%" onclick="addToTeam(${id});closeModal()">Thêm vào đội hình</button>`
          : `<div class="muted" style="margin-top:12px">Chưa sở hữu — dùng Chiêu Mộ để triệu hồi.</div>`}
      </div>
    </div>`;
  $('#modal').classList.add('show');
  sfx('ui/panel_pop', 0.5);
}
function closeModal() { $('#modal').classList.remove('show'); }

/* ============================ TEAM ============================ */
function addToTeam(id) {
  if (!S.owned.includes(id)) { toast('Chưa sở hữu nhẫn giả này'); return; }
  if (S.team.includes(id)) return;
  if (S.team.length >= 3) { toast('Đội hình đã đủ 3 người — bỏ bớt trước'); return; }
  S.team.push(id); save(); renderTeam();
}
function removeFromTeam(id) { S.team = S.team.filter(x => x !== id); save(); renderTeam(); }

function renderTeam() {
  const wrap = $('#teamSlots'); wrap.innerHTML = '';
  for (let i = 0; i < 3; i++) {
    const id = S.team[i];
    const slot = document.createElement('div');
    slot.className = 'slot' + (id ? ' filled' : '');
    if (id) {
      const c = BY_ID[id];
      slot.innerHTML = `<div><img src="${c.sprite}" alt=""><div class="nm">${c.name}</div><div class="stars" style="color:var(--gold);font-size:11px">${stars(c.star)}</div></div>`;
      slot.addEventListener('click', () => removeFromTeam(id));
    } else {
      slot.innerHTML = `<div class="empty">＋<br>Ô trống</div>`;
    }
    wrap.appendChild(slot);
  }

  const g = $('#teamPool'); g.innerHTML = '';
  for (const id of S.owned) {
    const c = BY_ID[id]; if (!c) continue;
    const inTeam = S.team.includes(id);
    const card = document.createElement('div');
    card.className = 'card' + (inTeam ? ' sel' : '');
    const e = elOf(c.element);
    card.innerHTML = `
      <div class="el" style="background:${e.color}">${e.cn}</div>
      <div class="check">✓</div>
      <div class="thumb"><img loading="lazy" src="${c.sprite}" alt=""></div>
      <div class="meta"><div class="nm">${c.name}</div><div class="stars">${stars(c.star)}</div></div>`;
    card.addEventListener('click', () => inTeam ? removeFromTeam(id) : addToTeam(id));
    g.appendChild(card);
  }
}

/* ============================ STAGES ============================ */
function renderStages() {
  const list = $('#stageList'); list.innerHTML = '';
  for (const st of STAGES) {
    const cleared = S.cleared.includes(st.id);
    const div = document.createElement('div');
    div.className = 'stage';
    div.style.backgroundImage = `url('${ASSET}/battle/background/${st.bg}.jpg')`;
    div.innerHTML = `<div class="sv"></div><div class="sc">
        <div><b>${st.name}</b><small>Độ khó ×${st.mult.toFixed(2)} · 3 địch</small></div>
        ${cleared ? '<div class="cleared">✔ Đã phá</div>' : ''}
      </div>`;
    div.addEventListener('click', () => playStage(st));
    list.appendChild(div);
  }
}
function playStage(st) {
  if (S.team.length === 0) { toast('Hãy xếp ít nhất 1 nhẫn giả vào đội hình'); go('team'); return; }
  const reward = Math.round(120 + st.mult * 160);
  startBattle({
    title: 'Phó bản · ' + st.name,
    bg: `${ASSET}/battle/background/${st.bg}.jpg`,
    allyIds: S.team.slice(),
    enemyIds: st.enemies.slice(),
    enemyMult: st.mult,
    music: 'battle',
    reward,
    onWin: () => {
      if (!S.cleared.includes(st.id)) S.cleared.push(st.id);
      S.wins++;
      save();
    },
  });
}

/* ============================ ARENA ============================ */
function playArena() {
  if (S.team.length === 0) { toast('Hãy xếp ít nhất 1 nhẫn giả vào đội hình'); go('team'); return; }
  const pool = CHARACTERS.map(c => c.id);
  const shuffled = pool.slice().sort(() => Math.random() - 0.5);
  startBattle({
    title: 'Đấu trường 3v3',
    bg: `${ASSET}/battle/background/155.jpg`,
    allyIds: S.team.slice(),
    enemyIds: shuffled.slice(0, 3),
    enemyMult: 1.0,
    music: 'pvp_battle',
    reward: 250,
    onWin: () => { S.wins++; save(); $('#arenaWins').textContent = S.wins; },
  });
}

/* ============================ GACHA ============================ */
function gacha() {
  if (S.coins < 200) { toast('Không đủ vàng (cần 200)'); return; }
  const unowned = CHARACTERS.filter(c => !S.owned.includes(c.id));
  if (!unowned.length) { toast('Bạn đã sở hữu toàn bộ nhẫn giả!'); return; }
  S.coins -= 200;
  // trọng số sao thấp cao hơn
  const weights = unowned.map(c => c.star === 5 ? 1 : c.star === 4 ? 3 : 6);
  const total = weights.reduce((a, b) => a + b, 0);
  let r = Math.random() * total, idx = 0;
  for (; idx < unowned.length; idx++) { r -= weights[idx]; if (r <= 0) break; }
  const c = unowned[Math.min(idx, unowned.length - 1)];
  S.owned.push(c.id); save(); updateRes();
  sfx('ui/lottery_role', 0.8);
  const res = $('#gachaResult');
  res.innerHTML = `<div class="card" style="width:150px"><div class="thumb"><img src="${c.sprite}"></div>
      <div class="meta"><div class="nm">${c.name}</div><div class="stars">${stars(c.star)}</div></div></div>`;
  toast(`Triệu hồi thành công: ${c.name} (${c.star}★)`);
  renderRoster();
}

/* ============================ BATTLE ENGINE ============================ */
let B = null;

function makeUnit(charId, side, mult) {
  const c = BY_ID[charId];
  const arm = (typeof Armature !== 'undefined') ? ARM_CACHE[charId] : null;
  const u = {
    char: c, side,
    name: c.name, sprite: c.sprite, el: c.element, role: c.role,
    maxhp: Math.round(c.stats.hp * mult),
    hp: Math.round(c.stats.hp * mult),
    atk: Math.round(c.stats.atk * mult),
    def: Math.round(c.stats.def * mult),
    spd: c.stats.spd,
    chakra: 1, alive: true, buffDef: 0,
    domEl: null, hpEl: null, chkEls: null, canvas: null, ctx: null,
    player: arm ? new Armature.ArmaturePlayer(arm.anim, arm.atlas, arm.image) : null,
  };
  if (u.player) u.player.play('standby');
  return u;
}

function elementMult(a, b) {
  if (!a || !b) return 1;
  if (elOf(a).beats === b) return 1.3;
  if (elOf(b).beats === a) return 0.8;
  return 1;
}
function calcDamage(caster, target, skill) {
  const base = caster.atk * skill.power;
  const mitig = 130 / (130 + target.def);
  let dmg = base * mitig * elementMult(skill.el, target.el);
  dmg *= 0.92 + Math.random() * 0.16;
  if (target.buffDef > 0) dmg *= 0.6;
  return Math.max(1, Math.round(dmg));
}

async function startBattle(opts) {
  // preload armature (DragonBones) cho mọi nhân vật tham chiến
  await loadManifest();
  const need = [...new Set(opts.allyIds.concat(opts.enemyIds))];
  await Promise.all(need.map(loadArmData));

  const allies = opts.allyIds.map(id => makeUnit(id, 'ally', 1));
  const enemies = opts.enemyIds.map(id => makeUnit(id, 'enemy', opts.enemyMult || 1));
  B = {
    title: opts.title, allies, enemies, reward: opts.reward || 0, onWin: opts.onWin,
    order: [], turnIdx: 0, over: false, awaiting: false, pending: null, round: 0,
  };
  $('#bTitle').textContent = opts.title;
  $('#bstage').style.backgroundImage = `url('${opts.bg}')`;
  $('#battleEnd').classList.remove('show');
  $('#skillBar').innerHTML = '';
  $('#bMsg').classList.remove('show');
  const sa = $('#sideAlly'), se = $('#sideEnemy');
  sa.innerHTML = ''; se.innerHTML = '';
  allies.forEach(u => sa.appendChild(buildUnitEl(u)));
  enemies.forEach(u => se.appendChild(buildUnitEl(u)));
  renderUnits();
  $('#battle').classList.add('active');
  playMusic(opts.music || 'battle');
  B.lastT = performance.now();
  B.raf = requestAnimationFrame(battleTick);
  newRound();
}

function battleTick(now) {
  if (!B) return;
  const dt = Math.min(0.05, (now - B.lastT) / 1000);
  B.lastT = now;
  for (const u of allUnits()) {
    if (!u.player) continue;
    u.player.update(dt);
    if (u.ctx) u.player.draw(u.ctx, u.canvas.width, u.canvas.height, 8);
  }
  B.raf = requestAnimationFrame(battleTick);
}

function buildUnitEl(u) {
  const d = document.createElement('div');
  d.className = 'unit';
  const spr = u.player
    ? `<canvas class="spr-canvas" width="170" height="190"></canvas>`
    : `<img src="${u.sprite}" alt="${u.name}">`;
  d.innerHTML = `
    <div class="buff">▲</div>
    <div class="spr">${spr}</div>
    <div class="hpbar"><div class="hpfill"></div></div>
    <div class="nm2">${u.name}</div>
    <div class="chk">${'<i></i>'.repeat(5)}</div>`;
  u.domEl = d;
  u.hpEl = d.querySelector('.hpfill');
  u.chkEls = [...d.querySelectorAll('.chk i')];
  u.canvas = d.querySelector('canvas');
  if (u.canvas) u.ctx = u.canvas.getContext('2d');
  return d;
}

function renderUnits() {
  for (const u of allUnits()) {
    const pct = Math.max(0, Math.min(100, u.hp / u.maxhp * 100));
    u.hpEl.style.width = pct + '%';
    u.hpEl.style.background = pct > 55 ? 'linear-gradient(90deg,#f2c744,#3ddc84)'
      : pct > 25 ? 'linear-gradient(90deg,#ff8a3c,#f2c744)' : 'linear-gradient(90deg,#ff5252,#ff8a3c)';
    u.chkEls.forEach((e, i) => e.classList.toggle('on', i < u.chakra));
    u.domEl.classList.toggle('dead', !u.alive);
    u.domEl.classList.toggle('buffed', u.buffDef > 0);
  }
}
const allUnits = () => B ? B.allies.concat(B.enemies) : [];
const living = arr => arr.filter(u => u.alive);

function setTurnInfo(text) { $('#turnInfo').innerHTML = `<span class="dot"></span>${text}`; }
function showMsg(text) {
  const m = $('#bMsg'); m.textContent = text; m.classList.add('show');
  clearTimeout(showMsg._t); showMsg._t = setTimeout(() => m.classList.remove('show'), 900);
}

function newRound() {
  if (B.over) return;
  B.round++;
  B.order = allUnits().filter(u => u.alive).sort((a, b) => b.spd - a.spd);
  B.turnIdx = 0;
  // giảm buff đầu vòng
  for (const u of allUnits()) if (u.buffDef > 0) u.buffDef = Math.max(0, u.buffDef - 1);
  nextTurn();
}

function nextTurn() {
  if (B.over) return;
  // bỏ qua unit chết
  while (B.turnIdx < B.order.length && !B.order[B.turnIdx].alive) B.turnIdx++;
  if (B.turnIdx >= B.order.length) { newRound(); return; }

  const u = B.order[B.turnIdx];
  u.chakra = Math.min(5, u.chakra + 1);
  renderUnits();

  $$('.unit').forEach(e => e.classList.remove('acting', 'targetable'));
  u.domEl.classList.add('acting');

  if (u.side === 'ally') {
    beginPlayerTurn(u);
  } else {
    setTurnInfo(`Lượt của <b>${u.name}</b> (địch)...`);
    $('#skillBar').innerHTML = '';
    setTimeout(() => enemyAct(u), 700);
  }
}

function beginPlayerTurn(u) {
  B.awaiting = true;
  setTurnInfo(`Lượt của <b>${u.name}</b> — chọn kỹ năng`);
  const bar = $('#skillBar'); bar.innerHTML = '';
  u.char.skills.forEach((sk, i) => {
    const b = document.createElement('button');
    b.className = 'skill';
    const el = sk.el ? `<span class="sk-el" style="color:${elOf(sk.el).color}">Hệ ${elOf(sk.el).name}</span>` : '<span class="sk-el">Vật lý</span>';
    b.innerHTML = `<div class="sn">${sk.name}</div><div class="sc">${sk.cost === 0 ? 'Miễn phí' : '⚡ ' + sk.cost + ' chakra'}</div>${el}`;
    b.disabled = u.chakra < sk.cost;
    b.addEventListener('click', () => chooseSkill(u, sk));
    bar.appendChild(b);
  });
}

function chooseSkill(u, sk) {
  if (!B || !B.awaiting || B.over) return;
  if (u.chakra < sk.cost) { toast('Không đủ chakra'); return; }
  if (sk.type === 'single') {
    enterTargetMode(u, sk);
  } else {
    resolveAction(u, sk, null);
  }
}

function enterTargetMode(u, sk) {
  setTurnInfo(`Chọn mục tiêu cho <b>${sk.name}</b>`);
  $('#skillBar').innerHTML = '';
  const foes = living(B.enemies);
  foes.forEach(t => {
    t.domEl.classList.add('targetable');
    const handler = () => { cleanupTargets(); resolveAction(u, sk, t); };
    t.domEl._tempHandler = handler;
    t.domEl.addEventListener('click', handler);
  });
}
function cleanupTargets() {
  $$('.unit.targetable').forEach(e => {
    e.classList.remove('targetable');
    if (e._tempHandler) { e.removeEventListener('click', e._tempHandler); e._tempHandler = null; }
  });
}

function enemyAct(u) {
  if (B.over) return;
  const foes = living(B.allies);       // mục tiêu của địch
  const myAllies = living(B.enemies);
  const affordable = u.char.skills.filter(sk => sk.cost <= u.chakra);

  let sk;
  const hurt = myAllies.some(a => a.hp / a.maxhp < 0.5);
  if (u.role === 'Support' && hurt && u.chakra >= 3) {
    sk = u.char.skills[3]; // healall
  } else if (u.chakra >= 3 && Math.random() < 0.5) {
    sk = u.char.skills[3];
  } else if (u.chakra >= 2) {
    sk = u.char.skills[2];
  } else if (u.chakra >= 1) {
    sk = Math.random() < 0.6 ? u.char.skills[1] : u.char.skills[0];
  } else {
    sk = u.char.skills[0];
  }
  if (!sk || sk.cost > u.chakra) sk = u.char.skills[0];

  let target = null;
  if (sk.type === 'single') {
    target = foes.slice().sort((a, b) => a.hp - b.hp)[0] || foes[0];
  }
  resolveAction(u, sk, target);
}

function resolveAction(u, sk, target) {
  if (B.over) return;
  B.awaiting = false;
  $('#skillBar').innerHTML = '';
  setTurnInfo(`<b>${u.name}</b> dùng <b>${sk.name}</b>`);
  u.chakra -= sk.cost;
  u.domEl.classList.add('acting');
  if (u.player) {
    const idx = u.char.skills.indexOf(sk);
    u.player.skill(idx >= 0 ? idx : 0, () => { if (u.alive) u.player.play('standby'); });
  }
  sfx(u.side === 'ally' ? 'ui/skill_upgraded' : 'ui/on_battle', 0.55);

  setTimeout(() => {
    applySkill(u, sk, target);
    renderUnits();
    if (checkEnd()) return;
    setTimeout(() => {
      B.turnIdx++;
      nextTurn();
    }, 650);
  }, 320);
}

function applySkill(u, sk, target) {
  const foes = u.side === 'ally' ? B.enemies : B.allies;
  const friends = u.side === 'ally' ? B.allies : B.enemies;

  if (sk.type === 'single') {
    if (target && target.alive) hit(u, target, sk);
    else { const t = living(foes)[0]; if (t) hit(u, t, sk); }
  } else if (sk.type === 'all') {
    living(foes).forEach(t => hit(u, t, sk));
  } else if (sk.type === 'healall') {
    const amt = Math.round(u.atk * sk.power * 1.3);
    living(friends).forEach(fr => heal(fr, amt));
    showMsg('Hồi phục toàn đội!');
  } else if (sk.type === 'buffdef') {
    living(friends).forEach(fr => { fr.buffDef = 2; });
    living(foes).forEach(t => hit(u, t, { power: sk.power * 0.4, el: null }));
    showMsg('Tăng phòng thủ!');
  }
}

function hit(caster, target, sk) {
  const crit = Math.random() < 0.15;
  let dmg = calcDamage(caster, target, sk);
  if (crit) dmg = Math.round(dmg * 1.5);
  target.hp = Math.max(0, target.hp - dmg);
  if (target.player) {
    if (target.hp > 0) target.player.play('hit', () => { if (target.alive) target.player.play('standby'); });
    else target.player.play('death');
  }
  showDmg(target, dmg, crit ? 'crit' : '');
  sfx('ui/on_battle', 0.4);
  if (target.hp <= 0) { target.alive = false; showDmg(target, 'KO', 'crit'); }
}
function heal(target, amt) {
  target.hp = Math.min(target.maxhp, target.hp + amt);
  showDmg(target, '+' + amt, 'heal');
}
function showDmg(u, text, cls) {
  const d = document.createElement('div');
  d.className = 'dmg ' + (cls || '');
  d.textContent = text;
  u.domEl.appendChild(d);
  setTimeout(() => d.remove(), 900);
}

function checkEnd() {
  const alliesAlive = living(B.allies).length > 0;
  const enemiesAlive = living(B.enemies).length > 0;
  if (alliesAlive && enemiesAlive) return false;
  B.over = true;
  $('#skillBar').innerHTML = '';
  const win = enemiesAlive === false && alliesAlive;
  if (win) {
    B.allies.forEach(a => { if (a.player) a.player.play('win'); });
    if (B.reward) { S.coins += B.reward; }
    if (B.onWin) { try { B.onWin(); } catch {} }
    save(); updateRes();
    playMusic('home');
    sfx('ui/level_up', 0.7);
    $('#endTitle').textContent = '🏆 Chiến Thắng';
    $('#endReward').textContent = `+${B.reward} vàng`;
  } else {
    sfx('ui/recover', 0.5);
    B.enemies.forEach(e => { if (e.player) e.player.play('win'); });
    $('#endTitle').textContent = 'Thất Bại';
    $('#endReward').textContent = 'Đội hình đã gục ngã — thử lại nào!';
  }
  setTimeout(() => $('#battleEnd').classList.add('show'), 600);
  return true;
}

function closeBattle() {
  if (B && B.raf) cancelAnimationFrame(B.raf);
  $('#battle').classList.remove('active');
  $('#battleEnd').classList.remove('show');
  B = null;
  const active = $('.screen.active');
  playMusic(screenMusic[active ? active.id.replace('screen-', '') : 'home'] || 'home');
}

/* ============================ EVENTS ============================ */
function bindEvents() {
  $$('#nav button').forEach(b => b.addEventListener('click', () => go(b.dataset.screen)));
  $$('[data-go]').forEach(b => b.addEventListener('click', () => go(b.dataset.go)));
  $('#heroPlay').addEventListener('click', () => go('stages'));
  $('#heroTeam').addEventListener('click', () => go('team'));
  $('#modalClose').addEventListener('click', closeModal);
  $('#modal').addEventListener('click', e => { if (e.target.id === 'modal') closeModal(); });
  $('#arenaFight').addEventListener('click', playArena);
  $('#arenaTeam').addEventListener('click', () => go('team'));
  $('#gachaOne').addEventListener('click', gacha);
  $('#bRetreat').addEventListener('click', () => {
    if (B && !B.over && !confirm('Rút lui khỏi trận? (không nhận thưởng)')) return;
    closeBattle();
  });
  $('#endClose').addEventListener('click', closeBattle);

  // mở audio sau cử chỉ đầu tiên
  const kick = () => { playMusic('home'); window.removeEventListener('pointerdown', kick); };
  window.addEventListener('pointerdown', kick, { once: true });
}

/* ============================ INIT ============================ */
function init() {
  loadState();
  updateRes();
  bindEvents();
  renderRoster();
  updateRes();
}
init();
