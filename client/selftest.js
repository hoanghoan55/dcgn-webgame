/* Self-check chạy bằng Node: node selftest.js  (từ thư mục client) */
const fs = require('fs');
const path = require('path');
const { EL, CHARACTERS, BY_ID, STAGES } = require('./data.js');

const RES = path.join(__dirname, '..', 'apk', 'assets', 'res');
let fails = 0;
const ok = (cond, msg) => { if (!cond) { console.error('FAIL:', msg); fails++; } };

// 1. roster hợp lệ
const ids = CHARACTERS.map(c => c.id);
ok(new Set(ids).size === ids.length, 'roleId không trùng');
ok(CHARACTERS.length >= 30, `roster >= 30 (có ${CHARACTERS.length})`);

// 2. asset tồn tại cho từng nhân vật
for (const c of CHARACTERS) {
  ok(fs.existsSync(path.join(RES, 'friendship', `${c.id}.png`)), `thiếu sprite friendship/${c.id}.png`);
  ok(fs.existsSync(path.join(RES, 'armatures', `character_${c.id}.ExportJson`)), `thiếu armature character_${c.id}`);
  ok(c.skills.length === 4, `${c.name} phải có 4 kỹ năng`);
  ok(c.skills.every(s => s.cost >= 0 && s.cost <= 3), `${c.name} chakra cost 0..3`);
}

// 3. hệ: chu trình 5 hệ khép kín
const keys = Object.keys(EL);
ok(keys.length === 5, 'có 5 hệ');
for (const k of keys) ok(EL[EL[k].beats] && EL[EL[k].beats].beats, `hệ ${k} trỏ tới hệ hợp lệ`);

// 4. sát thương: dương và có lợi thế hệ
const elOf = k => EL[k];
const elementMult = (a, b) => (!a || !b) ? 1 : elOf(a).beats === b ? 1.3 : (elOf(b).beats === a ? 0.8 : 1);
const attacker = { atk: 300, def: 100 };
const defUnit = { def: 150, el: 'Thuy', buffDef: 0 };
const base = 300 * 2 * (130 / (130 + 150));
ok(elementMult('Loi', 'Thuy') === 1.3, 'Lôi khắc Thủy');
ok(elementMult('Thuy', 'Loi') === 0.8, 'Thủy yếu trước Lôi');
ok(base * elementMult('Loi', 'Thuy') > base * elementMult('Thuy', 'Loi'), 'lợi thế hệ tăng sát thương');

// 5. stage: địch hợp lệ + nền tồn tại
for (const st of STAGES) {
  ok(st.enemies.every(id => BY_ID[id]), `stage ${st.name}: địch hợp lệ`);
  ok(fs.existsSync(path.join(RES, 'battle', 'background', `${st.bg}.jpg`)), `stage ${st.name}: thiếu nền ${st.bg}.jpg`);
}

// 6. BGM tồn tại
for (const m of ['home', 'login', 'battle', 'pvp_battle', 'boss_battle']) {
  ok(fs.existsSync(path.join(RES, 'sound', 'music', `${m}.mp3`)), `thiếu nhạc ${m}.mp3`);
}

if (fails === 0) { console.log(`OK — ${CHARACTERS.length} nhân vật, ${STAGES.length} phó bản, mọi asset khớp.`); process.exit(0); }
console.error(`\n${fails} lỗi.`); process.exit(1);
