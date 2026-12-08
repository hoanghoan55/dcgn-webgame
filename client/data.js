/* Đại Chiến Nhẫn Giả — Rebuild data
 * Art/audio lấy trực tiếp từ APK đã giải nén (../apk/assets/res).
 */
const ASSET = '../apk/assets/res';

const EL = {
  Hoa:  { name: 'Hỏa',  cn: '火', color: '#ff6a3c', beats: 'Phong' },
  Phong:{ name: 'Phong',cn: '風', color: '#43c46a', beats: 'Loi'   },
  Loi:  { name: 'Lôi',  cn: '雷', color: '#f0c53a', beats: 'Thuy'  },
  Thuy: { name: 'Thủy', cn: '水', color: '#3ea7f0', beats: 'Tho'   },
  Tho:  { name: 'Thổ',  cn: '土', color: '#c8894a', beats: 'Hoa'   },
};

const JUTSU = {
  Hoa:  'Hỏa Độn · Hỏa Cầu',
  Phong:'Phong Độn · Không Chưởng',
  Loi:  'Lôi Độn · Lôi Long',
  Thuy: 'Thủy Độn · Thủy Long',
  Tho:  'Thổ Độn · Thổ Long',
};

const ROLE_MULT = {
  Tank:    { hp: 1.45, atk: 0.82, def: 1.35, spd: 0.90 },
  DPS:     { hp: 0.95, atk: 1.35, def: 0.90, spd: 1.12 },
  Support: { hp: 1.05, atk: 0.92, def: 1.00, spd: 1.00 },
};
const STAR_MULT = { 3: 1.0, 4: 1.28, 5: 1.62 };

/* [roleId, tên, hệ, vai trò, sao, tuyệt kỹ] — roleId = <id>.png trong res/friendship */
const ROSTER = [
  [1,'Iruka','Tho','Support',3,'Song Đao Phong Ấn'],
  [2,'Shikamaru','Phong','Support',4,'Ảnh Bộ Chi Thuật'],
  [3,'Naruto','Phong','DPS',5,'Rasenshuriken'],
  [4,'Sakura','Tho','Support',4,'Bách Hào Chi Thuật'],
  [5,'Shino','Tho','DPS',3,'Ký Sinh Trùng Bộc'],
  [6,'Jiraiya','Hoa','DPS',5,'Rasengan Siêu Cấp'],
  [7,'Rock Lee','Tho','DPS',4,'Bát Môn · Cảnh Khai'],
  [8,'Kakashi','Loi','DPS',5,'Raikiri'],
  [9,'Gaara','Tho','Tank',5,'Sa Bộc Táng'],
  [10,'Deidara','Tho','DPS',4,'C0 · Đại Nổ'],
  [11,'Sasuke','Loi','DPS',5,'Kirin'],
  [12,'Itachi','Hoa','DPS',5,'Amaterasu'],
  [13,'Tsunade','Tho','Support',5,'Sinh Mệnh Chi Thuật'],
  [14,'Killer Bee','Loi','DPS',4,'Bát Vĩ Lôi Đao'],
  [15,'A (Raikage)','Loi','Tank',5,'Lôi Ngưu · Trọng Lực'],
  [16,'Kisame','Thuy','DPS',4,'Đại Giao Đạn'],
  [17,'Hinata','Phong','DPS',4,'Bát Quái · 64 Chưởng'],
  [19,'Orochimaru','Phong','DPS',5,'Bát Kỳ Đại Xà'],
  [20,'Sasori','Tho','DPS',4,'Tam Đại Kazekage'],
  [22,'Konan','Phong','DPS',4,'Thần Chi Chỉ'],
  [26,'Minato','Phong','DPS',5,'Phi Lôi Thần'],
  [29,'Temari','Phong','DPS',4,'Liêm Phong Chi Võ'],
  [30,'Kakuzu','Tho','Tank',4,'Địa Oán Ngu'],
  [31,'Onoki','Tho','DPS',4,'Trần Độn · Nguyên Giới'],
  [32,'Kabuto','Thuy','Support',3,'Âm Dương Độn'],
  [33,'Hidan','Tho','DPS',4,'Nghi Thức Tà Thần'],
  [35,'Obito','Hoa','DPS',5,'Kamui'],
  [38,'Hashirama','Tho','Tank',5,'Mộc Độn · Chân Số'],
  [39,'Tobirama','Thuy','DPS',5,'Phi Lôi Thần · Nhị Đoạn'],
  [41,'Karin','Thuy','Support',3,'Dây Xích Kim Cương'],
  [42,'Kurenai','Hoa','Support',3,'Ảo Thuật · Cây Huyết'],
  [43,'Guren','Thuy','DPS',3,'Thủy Tinh Độn'],
  [45,'Suigetsu','Thuy','DPS',3,'Thủy Hóa Chi Thuật'],
  [47,'Zabuza','Thuy','DPS',4,'Thủy Long Đạn'],
  [48,'Chouji','Tho','Tank',3,'Bộ Bộ Chi Thuật'],
  [51,'Kimimaro','Tho','DPS',4,'Thi Cốt Mạch'],
  [53,'Kakashi (Mangekyo)','Loi','DPS',5,'Kamui · Lôi'],
  [69,'Jiraiya (Sage)','Hoa','DPS',5,'Tiên Pháp · Dầu Lửa'],
  [78,'Naruto (Cửu Vĩ)','Hoa','DPS',5,'Vĩ Thú Ngọc'],
  [79,'Sakura (Bách Hào)','Tho','Support',5,'Bách Hào · Giải Phóng'],
];

function buildSkills(ch) {
  const e = ch.element;
  const ult =
    ch.role === 'Support' ? { name: 'Hồi Phục Đội Hình', type: 'healall', cost: 3, power: 1.6, el: null,
                              desc: 'Hồi máu cho toàn bộ đồng đội.' } :
    ch.role === 'Tank'    ? { name: 'Khiên Nhẫn Thuật', type: 'buffdef', cost: 3, power: 1.5, el: null,
                              desc: 'Tăng phòng thủ toàn đội và gây sát thương nhỏ.' } :
                            { name: 'Toàn Lực · Liên Kích', type: 'all', cost: 3, power: 1.8, el: e,
                              desc: 'Tấn công toàn bộ kẻ địch.' };
  return [
    { name: 'Cận Chiến', type: 'single', cost: 0, power: 1.0, el: null, desc: 'Đòn tấn công thường, không tốn chakra.' },
    { name: JUTSU[e],    type: 'single', cost: 1, power: 1.7, el: e,    desc: 'Nhẫn thuật hệ ' + EL[e].name + ', sát thương một mục tiêu.' },
    { name: ch.signature,type: 'single', cost: 2, power: 2.6, el: e,    desc: 'Tuyệt kỹ cá nhân, sát thương lớn một mục tiêu.' },
    ult,
  ];
}

function makeCharacter(entry) {
  const [id, name, element, role, star, signature] = entry;
  const r = ROLE_MULT[role], s = STAR_MULT[star] || 1;
  const j = (id % 7) - 3; // nhiễu nhỏ theo id
  const ch = {
    id, name, element, role, star, signature,
    sprite: `${ASSET}/friendship/${id}.png`,
    stats: {
      hp:  Math.round((900 + j * 12) * r.hp  * s),
      atk: Math.round((110 + j * 3)  * r.atk * s),
      def: Math.round((55  + j * 2)  * r.def * s),
      spd: Math.round((95  + j)      * r.spd * s),
    },
  };
  ch.skills = buildSkills(ch);
  return ch;
}

const CHARACTERS = ROSTER.map(makeCharacter);
const BY_ID = Object.fromEntries(CHARACTERS.map(c => [c.id, c]));

/* Phó bản PvE — bg 101..162, dùng 1..N */
const STAGE_NAMES = [
  'Cổng Làng Lá', 'Luyện Tập Đội 7', 'Rừng Tử Vong', 'Cầu Long Kiều',
  'Sa Mạc Tử Thần', 'Hang Ổ Orchimaru', 'Thung Lũng Kết Thúc', 'Làng Cát',
  'Chiến Trường Thứ Tư', 'Akatsuki Tập Kích', 'Đỉnh Núi Hokage', 'Trận Chiến Cuối Cùng',
];
const STAGES = STAGE_NAMES.map((name, i) => ({
  id: 101 + i,
  name,
  bg: 101 + i,
  mult: 0.85 + i * 0.11,
  enemies: [
    ROSTER[(i * 3) % ROSTER.length][0],
    ROSTER[(i * 3 + 1) % ROSTER.length][0],
    ROSTER[(i * 3 + 2) % ROSTER.length][0],
  ],
}));

if (typeof module !== 'undefined') {
  module.exports = { EL, CHARACTERS, BY_ID, STAGES, ROLE_MULT, STAR_MULT };
}
