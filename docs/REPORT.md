# Đại Chiến Nhẫn Giả (NRT 2020) — Reverse-engineering report

APK: `dai-chin-nhan-gia.apk` (101.8 MB) · package `vn.daichienng.gg` · OBT SDK · Cocos2d-JS.

## 1. Engine & build

| Hạng mục | Giá trị |
|---|---|
| Engine | Cocos2d-JS / cocos2d-html5 **3.8**, native JSB |
| Runtime native | `lib/{arm64-v8a,armeabi-v7a}/libcocos2djs.so` (SpiderMonkey + JSB bindings) |
| Entry | `assets/main.jsc`, `assets/src/logic.jsc` |
| Script format | **SpiderMonkey XDR bytecode** — magic `2c c0 73 b9` (`JSXDR_MAGIC_SCRIPT`) |
| Source gốc | 1 bundle duy nhất: `/Users/chenjinlong/workspace/projects/hykp/convert-version/GOSU_VI/client/release/_temp/logic.js` |
| Hot-update | Cocos AssetManager, `engineVersion 3.8`, version `1.0.0.10` |
| CDN | `http://cdn.dcng.obt.vn/resource/update/1.0.0.10` — **đã chết (DNS không phân giải)** |

Vì `logic.jsc` là bytecode SpiderMonkey (không phải JS plaintext, không phải XXTEA), **không thể dịch ngược ra source đầy đủ** nếu không có decompiler khớp phiên bản mozjs. Tuy nhiên XDR giữ nguyên **atom table** (tên hàm/property/string), nên khôi phục được gần như toàn bộ API surface + toàn bộ string literal. Đó là nội dung `decompiled`.

## 2. Mạng / protocol

- Framework: **Pomelo** (NetEase) — `pomelonode-pomelo-jsclient-websocket`.
- Codec: `pomelo-protocol` (Package/Message/Protocol framing) + `pomelo-protobuf` (body protobuf, schema lấy từ handshake).
- Transport: WebSocket `ws://`.
- Server OBT:
  - `http://hy-obt-vi.miaomuxian.cn:20001`
  - `http://hy-obt-vi.miaomuxian.cn:20003`
  - `http://miaomuxian.cn:2001`
  - `http://192.168.0.195:20003` (dev)
- Route modules (handler.*): xem `server-routes.txt` — **224 route** pomelo.

## 3. Kiến trúc logic (từ atom table)

Các namespace chính recover được (1882 dotted atom): `server.*`, `logic.*`, `exp.*` (config/design data), `view.*`, `obj.*`, `pro.*` (nghi protocol/model), `guide.*`, `ninja.*`, `battle.*`, `dcng.*`, `rpg.*`, `shinobi.*`, `gaming.*`, `helper/sdkApi/dataApi/soundApi`, `DCAccount/DCEvent/DCItem/DCCoin`. Xem `symbols.txt`.

`exp.*` chứng minh game data-driven: `exp.ROLE.FUNS.getPower`, `exp.SKILL.FUNS.getUpgradeCost`, `exp.MAP.FUNS.checkMapCD`, `exp.ARENA.FUNS.*`, `exp.ARENA_3V3.FUNS.*`, `exp.EQUIPMENTS.FUNS.*`, `exp.DROP.FUNS.*` ...

Handler nghiệp vụ tiêu biểu: `roleHandler`, `bagHandler`, `equipmentHandler`, `skillHandler`, `mapHandler`, `arenaHandler`, `arena3v3Handler`, `unionHandler`, `unionBattleHandler`, `allServerBattleHandler`, `worshipHandler`, `worldBossHandler`, `friendHandler`, `chatHandler`, `taskHandler`, `signInHandler`, `shopHandler`, `mailHandler`, `videoHandler`, `topUpHandler` ...

## 4. Assets (dùng lại được cho client mới)

| Thư mục | Nội dung | Ghi chú |
|---|---|---|
| `res/armatures/` | **DragonBones** (`*.ExportJson` + `.plist` + `.png`) | ~140 nhân vật (`character_<roleId>`) + ~90 buff. Format DragonBones 1.6 kiểu Cocos (`armature_data`, `bone_data`, `dI/bl/cX`) |
| `res/friendship/` | 72 sprite chibi full-body `1..63,66..72,78,79.png` | **map 1:1 với role id** → dùng trực tiếp |
| `res/img/` | 699 icon (đầu nhân vật, item, UI) | |
| `res/skill/` | 289 icon kỹ năng (`<roleId><slot>.png`, vd `100101.png`) | |
| `res/battle/background/` | 62 nền chiến đấu `101..162.jpg` | 1136×640 |
| `res/ui/` | Cocos Studio UI JSON + atlas (role_panel, shop, team, union, arena...) | scale9 UI |
| `res/sound/music/` | 9 BGM: login, home, battle, boss_battle, pvp_battle, union_battle, all_server_battle, worship_battle, begin_ani | |
| `res/sound/effect/` | 534 SFX: `skill/*_atk.mp3`, `ui/*`, `word/*_touch.mp3` | |
| `res/map/`, `res/areaIcon/`, `res/unionIcon/`, `res/task/`, `res/activity/` | art bổ trợ | |

Tên nhân vật (VN client hiển thị romaji) nhúng trong logic: Naruto, Sasuke, Sakura, Kakashi, Gaara, Itachi, Hinata, Jiraiya, Tsunade, Orochimaru, Madara, Shikamaru, Minato, Killer Bee, A-Raikage, Kisame, Deidara, Sasori, Konan, Konan... (đầy đủ trong `logic_strings.txt`).

## 5. Kết luận khả thi

- Dịch full source: **không** (bytecode, server chết, CDN chết).
- Khôi phục được: route/protocol, toàn bộ string, layout UI, toàn bộ art/audio, tên nhân vật.
- "Client mới" thực tế nhất: **web client standalone** đọc thẳng asset trong APK, dựng lại vòng lặp gameplay (roster → đội hình → đấu theo lượt PvE/PvP) với chính art/âm thanh gốc. Xem `../client/`.

## 6. File trong thư mục analysis

- `logic_strings.txt` — 68.606 string literal trích từ `logic.jsc`.
- `server-routes.txt` — 224 pomelo route.
- `symbols.txt` — 1882 symbol nhóm theo namespace.
- `friendship_sheet.png` — contact sheet 72 sprite để map role id → nhân vật.
- `libcocos2djs_strings.txt` — string trong engine.
