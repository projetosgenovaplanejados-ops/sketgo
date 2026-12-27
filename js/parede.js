// Desenhar paredes na planta ou em 3D: arrasta a caneta, solta, digita a medida e continua do mesmo ponto até fechar.
import { V } from './k.js'; import { fmt, parseLen } from './model.js'; import { Tool, TOOLS } from './tools.js'; import * as O from './obra.js';
const AC = '#c9630f', VD = '#2c7a3f', G = Math.PI / 180, z0 = p => [p[0], p[1], 0], dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
class Parede extends Tool {
  constructor(a) { super(a); const e = this.box = document.createElement('div'); e.id = 'cotap'; document.body.insertBefore(e, document.getElementById('top')); e.onclick = q => { const b = q.target.closest('button'); if (b) this.medida(+b.dataset.i, b._p); }; a.view.draws.add((g, v) => this.cotas(v)); }
  start() { this.al = null; this.neo = false; }
  opt() { return {}; }
  // ambiente que está sendo desenhado e o último que foi mexido
  get r() { return (this.doc.obra?.rooms || []).filter(r => !r.closed && !r.fim && r.walls.length).at(-1) || null; }
  get ult() { const R = this.doc.obra?.rooms || []; return this.r || R.find(r => r.id === this.uid && r.walls.length) || null; }
  get D() { return this.r ? O.dpts(this.r) : this.from ? [this.from] : []; }
  get topo() { const c = this.v.cam; return c.ortho && c.pitch > 1.5; }
  enter() { this.era = this.v.cam.ortho; if (this.topo) return; this.planta(); if (!this.r) this.app.toast('Toque num canto e arraste a caneta para criar a parede.'); }
  leave() { this.v.cam.ortho = !!this.era; this.v.need(); this.app.pts.fecha(); this.box.innerHTML = ''; }
  lim() { const r = this.ult, P = r ? O.pts(r) : this.from ? [this.from] : []; if (!P.length) { const b = this.doc.bounds(); if (isFinite(b[0][0])) P.push(b[0], b[1]); } return P.length ? [[Math.min(...P.map(p => p[0])), Math.min(...P.map(p => p[1]))], [Math.max(...P.map(p => p[0])), Math.max(...P.map(p => p[1]))]] : [[0, -3], [4, 0]]; }
  planta(ms) { const v = this.v, [a, b] = this.lim(), h = Math.max(2.9, (b[1] - a[1]) / 2 * 1.75, (b[0] - a[0]) / 2 * 1.75 * v.h / v.w); v.cam.ortho = true; v.fly({ ...v.cam, t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2 - h * .06, 0], yaw: -Math.PI / 2, pitch: 1.5607, d: h / Math.tan(v.cam.fov * G / 2) }, ms); this.app.ui?.modes(); }
  tres() { const v = this.v, [a, b] = this.lim(), h = this.ult?.h || 2.7, R = Math.hypot(b[0] - a[0], b[1] - a[1], h) / 2; v.cam.ortho = false; v.fly({ ...v.cam, t: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, h * .35], yaw: -2.1, pitch: .85, d: Math.max(3, R / Math.sin(v.cam.fov * G / 2) * Math.max(1, v.h / v.w) * 1.4) }); this.app.ui.modes(); }
  cabe() { const v = this.v, r = this.r; if (!r) return; const out = O.dpts(r).some(p => { const q = v.toScreen(z0(p)); return !q || q[0] < 90 || q[1] < 80 || q[0] > v.w - 90 || q[1] > v.h - 190; }); if (out) this.topo ? this.planta() : this.tres(); }
  // onde a parede termina: esquadro, alinhamento com o início e fechamento
  alvo(x, y) {
    const R = this.v.ray(x, y); if (Math.abs(R.d[2]) < 1e-5) return null; const t = -R.o[2] / R.d[2]; if (t <= 0 || t > 3000) return null; const q = V.add(R.o, V.mul(R.d, t)), px = p => { const s = this.v.toScreen(z0(p)); return s ? Math.hypot(s[0] - x, s[1] - y) : 1e9; }, D = this.D;
    if (!D.length) { let b = null; for (const r of this.doc.obra?.rooms || []) { const S = O.segs(r); for (const p of [...O.pts(r), ...S.flatMap((s, i) => O.outer(S, i, r.closed))]) { const d = px(p); if (d < 16 && (!b || d < b.d)) b = { d, p }; } } return { p: b ? [b.p[0], b.p[1]] : [Math.round(q[0] * 100) / 100, Math.round(q[1] * 100) / 100] }; }
    const E = D.at(-1), S = D[0]; if (D.length > 2 && px(S) < (this.app.pen.touch ? 30 : 24)) return { p: [...S], fim: 1, L: dist(E, S) }; const dx = q[0] - E[0], dy = q[1] - E[1]; if (Math.hypot(dx, dy) < .04) return null;
    const lk = this.app.snap.lock?.d, b0 = D.length > 1 ? Math.atan2(D[1][1] - S[1], D[1][0] - S[0]) / G : 0; let a = Math.atan2(dy, dx) / G; const rel = a - b0, pr = n => Math.round(rel / n) * n, r90 = pr(90), r45 = pr(45); if (lk && Math.abs(lk[2]) < .5) { a = Math.atan2(lk[1], lk[0]) / G; if (Math.cos(a * G) * dx + Math.sin(a * G) * dy < 0) a += 180; } else a = b0 + (this.app.parEsq || Math.abs(rel - r90) < 11 ? r90 : Math.abs(rel - r45) < 5 ? r45 : Math.round(rel));
    const d = [Math.cos(a * G), Math.sin(a * G)]; let L = dx * d[0] + dy * d[1]; if (L < .04) return null; const k = this.v.h / 2 / (this.v.cam.d * Math.tan(this.v.cam.fov * G / 2)); let al = null; D.slice(0, -1).forEach((p, i) => { const ti = (p[0] - E[0]) * d[0] + (p[1] - E[1]) * d[1], e = Math.abs(ti - L) * k; if (ti > .05 && e < (i ? 9 : 15) && (!al || (al.i && e < al.e))) al = { i, e, p, ti }; });
    L = al ? al.ti : Math.max(.05, Math.round(L * 100) / 100); const p = [E[0] + d[0] * L, E[1] + d[1] * L], fim = D.length > 2 && dist(p, S) < .02; return { p: fim ? [...S] : p, L, fim, al: al && !fim && dist(al.p, p) > .02 ? al : null };
  }
  hover(s) { this.s = s; if (this.par && Math.hypot(s.x - this.par[0], s.y - this.par[1]) < 12) { this.al = null; return; } this.par = null; this.al = this.alvo(s.x, s.y); this.app.measure(this.al?.L ? this.f(this.al.L) : ''); }
  click(s) { this.par = null; this.app.pts.fecha(); this.neo = false; if (!this.D.length && this.al) { this.from = this.al.p; this.neo = true; this.al = null; this.app.ui.modes(); } }
  drop(s) { if (s) this.hover(s); this.cria(); } tapEnd(s) { if (this.neo) { this.neo = false; return; } if (s) this.hover(s); this.cria(); }
  cria() {
    const t = this.al, d = this.doc; this.neo = false; if (!t || !t.L) return; if (d.path.length) d.path = []; let r = this.r; if (t.fim) return this.fecha(); d.obra ||= O.newObra(); if (!r) { r = O.newRoom(d.obra, d.uid('r')); r.at = [...this.from]; this.from = null; } const D = r.walls.length ? O.dpts(r) : [r.at]; O.monta(r, [...D, t.p], [...O.dwal(r), { id: d.uid('w'), len: t.L, turn: -90, ops: [], photos: [], liv: 1 }]); this.grava(r, 'Parede'); this.cabe();
  }
  grava(r, l) { this.uid = r.id; this.al = null; if (l === 'Parede' || l === 'Fechar ambiente') this.par = this.s && [this.s.x, this.s.y]; this.app.ui.rid = r.id; O.build(this.doc); this.doc.sel.clear(); this.doc.commit(l); this.app.ui.modes(); this.v.need(); }
  fecha() { const r = this.r, u = this.u; if (!r || r.walls.length < 2) return this.app.toast('Desenhe pelo menos duas paredes antes de fechar.'); O.solda(r, () => this.doc.uid('w')); this.grava(r, 'Fechar ambiente'); const g = Math.hypot(...O.gap(r)); this.app.toast('Ambiente fechado: ' + O.area(r).toFixed(2).replace('.', ',') + ' m². ' + (g > .005 ? 'Diferença de ' + fmt(g, u) + ' u nas medidas.'.replace(' u ', ' ' + u + ' ') : 'Toque em Pé-direito para levantar.')); this.topo ? this.planta() : 0; }
  para() { const r = this.r; this.from = null; if (r) { r.fim = 1; this.grava(r, 'Parar parede'); } this.app.ui.modes(); this.v.need(); }
  // medidas
  medida(i, p) { const r = this.ult, w = r?.walls[i]; if (!w) return; this.app.pts.calc('Parede ' + (i + 1), w.len, p || this.meio(), L => this.poe(i, L)); }
  poe(i, L) { const r = this.ult, u = this.u; if (!(L >= .02)) { this.app.toast('A parede precisa ter pelo menos 2 cm.', 1); return false; } const e = O.muda(r, i, L); this.grava(r, 'Medida da parede'); if (e > .005) this.app.toast('As medidas não fecham por ' + fmt(e, u) + ' ' + u + '. Confira com a trena.', 1); this.cabe(); return true; }
  meio() { return [innerWidth / 2, innerHeight - 150]; }
  pe() { const o = this.doc.obra ||= O.newObra(), r = this.ult; this.app.pts.calc('Pé-direito', r?.h || o.h, this.meio(), h => { if (!(h > .3)) { this.app.toast('Confira o pé-direito.', 1); return false; } o.h = h; if (r) { r.h = h; this.grava(r, 'Pé-direito'); this.tres(); } this.app.ui.modes(); return true; }); }
  esp() { const o = this.doc.obra ||= O.newObra(), r = this.ult; this.app.pts.calc('Espessura', r?.t || o.t, this.meio(), t => { if (!(t >= .03 && t <= 1)) { this.app.toast('Use uma espessura entre 3 cm e 1 m.', 1); return false; } o.t = t; if (r) { r.t = t; this.grava(r, 'Espessura'); } this.app.ui.modes(); return true; }); }
  value(t) { const r = this.ult, L = parseLen(t, this.u); if (!r || !(L > 0)) return false; return this.poe(r.rev ? 0 : r.walls.length - 1, L); }
  modos(c, tg) { const u = this.u, o = this.doc.obra, r = this.ult, a = this.r; return [c('Planta', this.topo || this.v.anim?.b.pitch > 1.5, () => this.planta()), c('3D', !this.topo && !(this.v.anim?.b.pitch > 1.5), () => this.tres()), tg('parEsq', 'Só 90°'), c('Espessura ' + fmt(r?.t || o?.t || .15, u, 1), false, () => this.esp()), ...(a && a.walls.length > 1 ? [c('Fechar ambiente', false, () => this.fecha())] : []), ...(a || this.from ? [c('Parar aqui', false, () => this.para())] : []), c('Pé-direito ' + fmt(r?.h || o?.h || 2.7, u, 1), !!r?.closed, () => this.pe())]; }
  // desenho
  cotas(v) {
    const on = this.app.toolId === 'parede' && !v.anim, r = on && this.ult, B = this.box; if (!r) { if (B.childElementCount) B.innerHTML = ''; return; } const S = O.segs(r), u = this.u, last = r.rev ? 0 : S.length - 1; while (B.childElementCount > S.length) B.lastChild.remove(); while (B.childElementCount < S.length) { const b = document.createElement('button'); b.dataset.i = B.childElementCount; B.append(b); }
    S.forEach((s, i) => { const b = B.children[i], m = V.lerp(z0(s.a), z0(s.b), .5), p = v.toScreen(m), q = v.toScreen(V.add(m, [s.n[0] * s.t, s.n[1] * s.t, 0])), A = v.toScreen(z0(s.a)), C = v.toScreen(z0(s.b)); b.hidden = !p || !q || !A || !C || (i !== last && Math.hypot(A[0] - C[0], A[1] - C[1]) < 46); if (b.hidden) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1, e = [(q[0] - p[0]) / l, (q[1] - p[1]) / l], k = 14 + Math.abs(e[0]) * 34 + Math.abs(e[1]) * 16; const t = fmt(s.w.len, u, 1) + '|' + u; if (b._t !== t) { b._t = t; b.innerHTML = `${t.split('|')[0]}<small>${u}</small>`; b.setAttribute('aria-label', 'Medida da parede ' + (i + 1)); } b.classList.toggle('on', i === last); const x = Math.max(98, Math.min(v.w - 104, q[0] + e[0] * k)), y = Math.max(80, Math.min(v.h - 160, q[1] + e[1] * k)); b._p = [x, y]; b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
  }
  draw(g, v) {
    const D = this.D; if (!D.length) { const t = this.al; if (t) { const s = v.toScreen(z0(t.p)); if (s) this.bola(g, s, 6, '#fff', AC); } return; } const E = D.at(-1), S = D[0], t = this.al, r = this.r, T = r?.t || this.doc.obra?.t || .15, H = r?.h || this.doc.obra?.h || 2.7;
    if (t?.L) {
      const P = t.fim ? D : [...D, t.p]; let sg = 0; P.forEach((p, i) => { const q = P[(i + 1) % P.length]; sg += p[0] * q[1] - q[0] * p[1]; }); const d = [(t.p[0] - E[0]) / t.L, (t.p[1] - E[1]) / t.L], f = sg > 1e-4 ? -1 : 1, n = [-d[1] * f * T, d[0] * f * T], b = [E, t.p, [t.p[0] + n[0], t.p[1] + n[1]], [E[0] + n[0], E[1] + n[1]]].map(z0);
      if (!this.topo) { const c = b.map(p => [p[0], p[1], H]); for (const i of [2, 3, 1, 0]) { const j = (i + 1) % 4; v.poly([b[i], b[j], c[j], c[i]], '#c9630f22', AC, 1.3); } v.poly(c, '#c9630f44', AC, 1.6); } v.poly(b, '#c9630f55', AC, 1.8); if (t.al) { v.line(z0(t.al.p), z0(t.p), VD, 1.8, [7, 5]); const s = v.toScreen(z0(t.p)); if (s) this.bola(g, s, 6, VD, '#fff'); }
      const m = v.toScreen(V.lerp(z0(E), z0(t.p), .5)), a = v.toScreen(z0(E)), c = v.toScreen(z0(t.p)); if (m && a && c) { const l = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1, w = [-(c[1] - a[1]) / l, (c[0] - a[0]) / l], k = f * 26; v.tag(m[0] + w[0] * k, m[1] + w[1] * k, this.f(t.L), { c: 1, b: 1 }); } if (t.al && !t.al.i) { const s = v.toScreen(z0(t.p)); if (s) v.tag(s[0] + 14, s[1] + 24, 'Alinhado com o início', { bg: VD, sz: 12 }); }
    }
    const s = v.toScreen(z0(S)), e = v.toScreen(z0(E)); if (s && D.length > 2) { this.bola(g, s, t?.fim ? 13 : 8, t?.fim ? VD : '#fff', VD); if (t?.fim) v.tag(s[0] + 18, s[1] - 26, 'Solte para fechar', { bg: VD, sz: 13 }); } if (e) { this.bola(g, e, 7, AC, '#fff'); g.strokeStyle = AC; g.lineWidth = 1.6; g.beginPath(); g.arc(e[0], e[1], 13, 0, 7); g.stroke(); }
  }
  bola(g, s, r, f, c) { g.beginPath(); g.arc(s[0], s[1], r, 0, 7); g.fillStyle = f; g.fill(); g.lineWidth = 2.4; g.strokeStyle = c; g.stroke(); }
}
TOOLS.parede = [Parede, 'Parede', ''];
