/* CocoStudio Armature (DragonBones 1.6 / cocos "mov_data") player — port chính xác
 * công thức cocos2d-x TransformHelp::nodeToMatrix + Bone::update, render bằng Canvas2D.
 * Không phụ thuộc DOM ở phần toán để có thể test bằng Node.
 */
(function (global) {
  'use strict';

  // affine 2x3 [a,b,c,d,e,f] : x'=a*x+c*y+e ; y'=b*x+d*y+f
  function mul(A, B) {
    var a=A[0],b=A[1],c=A[2],d=A[3],e=A[4],f=A[5];
    var a2=B[0],b2=B[1],c2=B[2],d2=B[3],e2=B[4],f2=B[5];
    return [a*a2+c*b2, b*a2+d*b2, a*c2+c*d2, b*c2+d*d2, a*e2+c*f2+e, b*e2+d*f2+f];
  }
  function apply(M, x, y) { return [M[0]*x + M[2]*y + M[4], M[1]*x + M[3]*y + M[5]]; }

  // TransformHelp::nodeToMatrix
  function nodeMatrix(x, y, sx, sy, kx, ky) {
    var a, b, c, d;
    if (Math.abs(kx + ky) < 1e-5) {
      var s = Math.sin(kx), co = Math.cos(kx);
      a = sx * co; b = sx * (-s); c = sy * s; d = sy * co;
    } else {
      a = sx * Math.cos(ky); b = sx * Math.sin(ky);
      c = sy * Math.sin(kx); d = sy * Math.cos(kx);
    }
    return [a, b, c, d, x, y];
  }

  function lerp(a, b, u) { return a + (b - a) * u; }
  function lerpAngle(a, b, u) {
    var d = b - a;
    while (d > Math.PI) d -= Math.PI * 2;
    while (d < -Math.PI) d += Math.PI * 2;
    return a + d * u;
  }

  // base frame transform (delta) tại thời điểm t
  function frameState(frames, t) {
    if (!frames || !frames.length) return null;
    var i = 0;
    while (i + 1 < frames.length && frames[i + 1].fi <= t + 1e-6) i++;
    var a = frames[i];
    if (i + 1 >= frames.length || !a.tweenFrame) return a;
    var b = frames[i + 1];
    var span = b.fi - a.fi;
    if (span <= 0) return a;
    var u = (t - a.fi) / span;
    if (u <= 0) return a;
    if (u >= 1) return b;
    return {
      x: lerp(a.x, b.x, u), y: lerp(a.y, b.y, u),
      cX: lerp(a.cX, b.cX, u), cY: lerp(a.cY, b.cY, u),
      kX: lerpAngle(a.kX, b.kX, u), kY: lerpAngle(a.kY, b.kY, u),
      dI: a.dI, tweenFrame: a.tweenFrame, fi: a.fi,
    };
  }

  var VFX = /(j1|jiuwei)/;
  var VFX2 = { 'h3_b1.png': 1, 'h3_b2.png': 1, 'h3_b3.png': 1 };

  // trả về { ops:[{name, M(a..f map crop px -> world), crop:[x,y,w,h]}], bbox:[minx,miny,maxx,maxy] }
  function computePose(anim, atlas, moveName, t) {
    var arm = anim.armature_data[0];
    var bones = {}, i;
    for (i = 0; i < arm.bone_data.length; i++) bones[arm.bone_data[i].name] = arm.bone_data[i];
    var anim0 = anim.animation_data[0];
    var moves = {};
    for (i = 0; i < anim0.mov_data.length; i++) moves[anim0.mov_data[i].name] = anim0.mov_data[i];
    var move = moves[moveName] || moves['standby'] || anim0.mov_data[0];
    if (!move) return { ops: [], bbox: [0, 0, 0, 0] };
    var abMap = {};
    for (i = 0; i < move.mov_bone_data.length; i++) abMap[move.mov_bone_data[i].name] = move.mov_bone_data[i];

    var wi = {};
    function boneInfo(name) {
      if (wi[name]) return wi[name];
      var b = bones[name], info;
      var parent = b.parent || '';
      var fx = 0, fy = 0, fcx = 1, fcy = 1, fkx = 0, fky = 0;
      var ab = abMap[name];
      var st = ab ? frameState(ab.frame_data, t) : null;
      if (st) { fx = st.x || 0; fy = st.y || 0; fcx = (st.cX == null ? 1 : st.cX); fcy = (st.cY == null ? 1 : st.cY); fkx = st.kX || 0; fky = st.kY || 0; }
      var lx = (b.x || 0) + fx, ly = (b.y || 0) + fy;
      var lsx = (b.cX == null ? 1 : b.cX) + fcx - 1;
      var lsy = (b.cY == null ? 1 : b.cY) + fcy - 1;
      var lkx = (b.kX || 0) + fkx, lky = (b.kY || 0) + fky;
      if (parent && bones[parent]) {
        var P = boneInfo(parent);
        var PM = nodeMatrix(P.x, P.y, P.sx, P.sy, P.kx, P.ky);
        info = {
          x: lx * PM[0] + ly * PM[2] + P.x,
          y: lx * PM[1] + ly * PM[3] + P.y,
          sx: lsx * P.sx, sy: lsy * P.sy,
          kx: lkx + P.kx, ky: lky + P.ky,
        };
      } else {
        info = { x: lx, y: ly, sx: lsx, sy: lsy, kx: lkx, ky: lky };
      }
      wi[name] = info;
      return info;
    }
    function boneWorld(name) {
      var I = boneInfo(name);
      return nodeMatrix(I.x, I.y, I.sx, I.sy, I.kx, I.ky);
    }

    var ops = [], minx = 1e9, miny = 1e9, maxx = -1e9, maxy = -1e9;
    var bd = arm.bone_data;
    for (i = 0; i < bd.length; i++) {
      var b = bd[i];
      var dd = b.display_data; if (!dd || !dd.length) continue;
      var d0 = dd[0]; var nm = d0.name;
      var fr = atlas.frames[nm]; if (!fr) continue;
      var animated = !!abMap[b.name];
      var st2 = animated ? frameState(abMap[b.name].frame_data, t) : null;
      if (st2 && st2.dI === -1) continue;
      if ((VFX.test(nm) || VFX2[nm]) && !animated) continue;
      var skin = (d0.skin_data && d0.skin_data[0]) || {};
      var skinM = nodeMatrix(skin.x || 0, skin.y || 0, skin.cX == null ? 1 : skin.cX,
                             skin.cY == null ? 1 : skin.cY, skin.kX || 0, skin.kY || 0);
      var Mdisp = mul(boneWorld(b.name), skinM);
      var fw = fr.w, fh = fr.h, oW = fr.ow, oH = fr.oh, offX = fr.ox, offY = fr.oy;
      var pX = 0.5, pY = 0.5;
      var lcx = offX + fw / 2 - pX * oW;
      var lcy = (oH / 2) - (offY + fh / 2);
      // (u,v) crop px -> display local (y-up)
      var cropM = [1, 0, 0, -1, lcx - fw / 2, lcy + fh / 2];
      var Mall = mul(Mdisp, cropM);
      ops.push({ name: nm, M: Mall, crop: [fr.x, fr.y, fw, fh], z: b.z || 0 });
      // bbox
      var corners = [[0, 0], [fw, 0], [fw, fh], [0, fh]];
      for (var k = 0; k < 4; k++) {
        var p = apply(Mall, corners[k][0], corners[k][1]);
        if (p[0] < minx) minx = p[0]; if (p[0] > maxx) maxx = p[0];
        if (p[1] < miny) miny = p[1]; if (p[1] > maxy) maxy = p[1];
      }
    }
    ops.sort(function (a, b) { return a.z - b.z; });
    if (minx === 1e9) { minx = miny = maxx = maxy = 0; }
    return { ops: ops, bbox: [minx, miny, maxx, maxy] };
  }

  function ArmaturePlayer(anim, atlas, image) {
    this.anim = anim; this.atlas = atlas; this.image = image;
    this.moveName = 'standby'; this.t = 0; this.loop = true; this.done = false;
    this.fps = 30; this._onEnd = null;
    this.byName = {};
    var md = anim.animation_data[0].mov_data, i;
    for (i = 0; i < md.length; i++) this.byName[md[i].name] = md[i];
    // khung cơ sở từ standby t=0 để cố định tỉ lệ/neo
    this.base = computePose(anim, atlas, 'standby', 0).bbox;
    this.skillMoves = md.filter(function (m) { return m.name.indexOf('skill_') === 0; }).map(function (m) { return m.name; });
  }
  ArmaturePlayer.prototype.moveInfo = function (name) { return this.byName[name] || this.byName['standby'] || null; };
  ArmaturePlayer.prototype.play = function (name, onEnd) {
    var mi = this.moveInfo(name); if (!mi) return;
    this.moveName = mi.name; this.t = 0; this.done = false;
    this.loop = !!mi.lp; this._onEnd = onEnd || null;
  };
  ArmaturePlayer.prototype.skill = function (index, onEnd) {
    var n = this.skillMoves[index] || this.skillMoves[0] || 'standby';
    this.play(n, onEnd);
  };
  ArmaturePlayer.prototype.update = function (dt) {
    var mi = this.moveInfo(this.moveName); if (!mi) return;
    var dr = mi.dr || 1;
    this.t += dt * this.fps;
    if (this.t >= dr) {
      if (this.loop) { this.t = this.t % dr; }
      else {
        this.t = dr - 0.001;
        if (!this.done) { this.done = true; var cb = this._onEnd; this._onEnd = null; if (cb) cb(); }
      }
    }
  };
  ArmaturePlayer.prototype.currentPose = function () { return computePose(this.anim, this.atlas, this.moveName, this.t); };
  ArmaturePlayer.prototype.draw = function (ctx, cw, ch, pad) {
    ctx.clearRect(0, 0, cw, ch);
    var bb = this.base;
    var bw = Math.max(1, bb[2] - bb[0]), bh = Math.max(1, bb[3] - bb[1]);
    pad = pad == null ? 6 : pad;
    var S = Math.min((cw - pad * 2) / bw, (ch - pad * 2) / bh);
    var cxmid = (bb[0] + bb[2]) / 2;
    var ox = cw / 2 - S * cxmid;
    var oy = ch - pad + S * bb[1];
    var T = [S, 0, 0, -S, ox, oy];
    var pose = this.currentPose();
    for (var i = 0; i < pose.ops.length; i++) {
      var op = pose.ops[i], fr = op.crop;
      var Mc = mul(T, op.M);
      ctx.save();
      ctx.setTransform(Mc[0], Mc[1], Mc[2], Mc[3], Mc[4], Mc[5]);
      ctx.drawImage(this.image, fr[0], fr[1], fr[2], fr[3], 0, 0, fr[2], fr[3]);
      ctx.restore();
    }
  };

  var API = { mul: mul, apply: apply, nodeMatrix: nodeMatrix, frameState: frameState, computePose: computePose, ArmaturePlayer: ArmaturePlayer };

  if (typeof module !== 'undefined' && module.exports) module.exports = API;
  else global.Armature = API;
})(typeof window !== 'undefined' ? window : this);
