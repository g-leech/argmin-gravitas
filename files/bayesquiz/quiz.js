// "What kind of Bayesian are you?" The data (questions, kinds, tree, churches) is in data.js, loaded first.
(function () {
'use strict';
const D = window.BAYESQUIZ;
const $root = document.getElementById('bayesquiz');
if (!D || !$root) return;

const Q = D.questions;
const QI = Object.fromEntries(Q.map((q, i) => [q.id, i]));
const CORE = Q.filter(q => !q.soc);        // the doctrinal questions; the rest are sociology
const SOC = Q.filter(q => q.soc);
const optIndex = (q, key) => q.options.findIndex(o => o.k === key);

// ---------- decode the kinds ----------
// A kind's answer is "key" (holds it), "~key" (leans), "a+b" (holds both), or for a mark-each question {item: 2|1|-1|-2}.
function decode(q, code) {
  if (q.multi) return { k: 'M', v: q.options.map(o => (code[o.k] == null ? null : code[o.k])) };
  const parts = String(code).split('+').map(p => ({ lean: p[0] === '~', o: optIndex(q, p.replace(/^~/, '')) }));
  if (parts.length === 1) return { k: parts[0].lean ? 'L' : 'A', o: parts[0].o };
  const w = new Array(q.options.length).fill(0);
  parts.forEach(p => { w[p.o] = p.lean ? 4 : 5; });
  return { k: 'C', w, o: parts[0].o };
}
const KINDS = D.kinds.map(k => {
  const ans = {}, why = {};
  for (const [qid, cell] of Object.entries(k.answers)) {
    const q = Q[QI[qid]];
    if (!q) continue;
    ans[qid] = decode(q, cell[0]);
    why[qid] = cell[1] || '';
  }
  return Object.assign({}, k, { ans, why, home: D.homes[k.id] || null });
});
const BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]));   // “none of the above” joins it below

// ---------- scoring ----------
// Every answer becomes a spread of credence over the options; agreement is the overlap of two spreads.
// Yours may be given outright with the sliders, as {k: 'P', w: weights, o: the heaviest}. A mark on a mark-each item runs from -2 (no) to 2 (yes), and a slider sets it anywhere between.
const COMBO_W = [0.1, 0, 0.1, 0.3, 0.6, 1];      // unlisted, reject, lean against, neutral, lean towards, accept
function spread(a, n) {
  const v = new Array(n).fill(0);
  if (a.k === 'A') v[a.o] = 1;
  else if (a.k === 'L') { v.fill(0.25 / (n - 1)); v[a.o] = 0.75; }
  else if (a.k === 'C') {
    a.w.forEach((d, j) => { v[j] = COMBO_W[d] ?? 0; });
    const s = v.reduce((x, y) => x + y, 0);
    v.forEach((x, j) => { v[j] = x / s; });
  } else if (a.k === 'P') {
    const s = a.w.reduce((x, y) => x + y, 0);
    a.w.forEach((x, j) => { v[j] = x / s; });
  } else v.fill(1 / n);
  return v;
}
function agree(q, ua, pa) {
  const n = q.options.length;
  if (q.multi) {
    let s = 0, m = 0;
    for (let j = 0; j < n; j++) if (ua.v[j] != null && pa.v[j] != null) { s += 1 - Math.abs(ua.v[j] - pa.v[j]) / 4; m++; }
    return m ? s / m : null;
  }
  const u = spread(ua, n), p = spread(pa, n);
  let tv = 0;
  for (let j = 0; j < n; j++) tv += Math.abs(u[j] - p[j]);
  return Math.max(0, 1 - tv / 2);
}
function isReal(a) {
  if (!a || a.k === 'S') return false;
  if (a.k === 'M') return a.v.some(x => x != null);
  return true;
}

// ---------- the posterior ----------
// The hypotheses are the kinds, plus “none of the above”. Each starts at weight 1, times any tilt on the tree node it is filed under.
const P = D.prior || {};
const FID = P.fidelity == null ? 0.6 : P.fidelity;     // how far someone of a kind keeps to its recorded answers; the rest is noise
const NONE = { id: 'none', name: 'None of the above', short: 'none of the above', adj: 'sui generis', dates: '', tag: 'a variety of your own',
  blurb: 'Nobody on record predicts your answers better than chance would. Good counted 46,656 varieties; this would be one more.', ans: {}, why: {}, home: null };
const HYPS = KINDS.concat(P.none ? [NONE] : []);
if (P.none) BY_ID.none = NONE;
const homePath = k => (k.home && findPath(k.home)) || [];
const PRIOR = (() => {
  const w = HYPS.map(k => k === NONE ? P.none : homePath(k).reduce((x, n) => x * ((P.tilt || {})[n.id] || 1), 1));
  const s = w.reduce((x, y) => x + y, 0);
  return w.map(x => x / s);
})();
// What a kind is expected to answer: its recorded spread, diluted by noise. With no recorded view, anything.
function expect(q, pa) {
  const n = q.options.length;
  if (q.multi) return q.options.map((o, j) => pa && pa.v[j] != null ? FID * (pa.v[j] + 2) / 4 + (1 - FID) / 2 : 0.5);
  if (!pa) return new Array(n).fill(1 / n);
  return spread(pa, n).map(x => FID * x + (1 - FID) / n);
}
const EXPECT = HYPS.map(k => Object.fromEntries(CORE.map(q => [q.id, expect(q, k.ans[q.id])])));
// The probability of your answer under a kind. A credence short of certainty is soft evidence (Pearl’s virtual evidence):
// the kind’s chance of each option, weighted by how far you hold it. An even spread therefore says nothing.
function likelihood(q, ua, t) {
  if (q.multi) {
    let l = 1;
    ua.v.forEach((x, j) => { if (x != null) { const c = (x + 2) / 4; l *= c * t[j] + (1 - c) * (1 - t[j]); } });
    return l;
  }
  const u = spread(ua, q.options.length);
  return u.reduce((x, uj, j) => x + uj * t[j], 0);
}
const log2 = x => Math.log(x) / Math.LN2;
function rankAll(answers) {
  const qs = CORE.filter(q => isReal(answers[q.id]));
  const logp = HYPS.map((k, i) => qs.reduce((x, q) => x + Math.log(likelihood(q, answers[q.id], EXPECT[i][q.id])), Math.log(PRIOR[i])));
  const top = Math.max(...logp), z = logp.reduce((x, l) => x + Math.exp(l - top), 0);
  const rows = HYPS.map((k, i) => {
    let s = 0, n = 0;
    for (const q of qs) {
      if (!k.ans[q.id]) continue;
      const a = agree(q, answers[q.id], k.ans[q.id]);
      if (a != null) { s += a; n++; }
    }
    return { k, i, n, pct: n ? s / n : null, prior: PRIOR[i], post: Math.exp(logp[i] - top) / z };
  });
  rows.sort((a, b) => b.post - a.post || b.n - a.n);
  return { rows, answered: qs.length };
}
// How many bits an answer to q is expected to yield about which kind you are: the mutual information between kind and answer.
function infoGain(q, rows) {
  const m = q.options.length, outcomes = q.multi ? 1 << m : m;
  const like = rows.map(r => {
    const t = EXPECT[r.i][q.id];
    if (!q.multi) return t;
    const out = new Array(outcomes);
    for (let x = 0; x < outcomes; x++) { let l = 1; for (let j = 0; j < m; j++) l *= (x >> j) & 1 ? t[j] : 1 - t[j]; out[x] = l; }
    return out;
  });
  let g = 0;
  for (let x = 0; x < outcomes; x++) {
    const pred = rows.reduce((s, r, i) => s + r.post * like[i][x], 0);
    rows.forEach((r, i) => { if (r.post > 0 && like[i][x] > 0) g += r.post * like[i][x] * log2(like[i][x] / pred); });
  }
  return g;
}
// The question not yet put to you that is expected to tell most.
function mostInformative(rows, answers) {
  let best = null;
  for (const q of CORE) {
    if (answers[q.id]) continue;
    const g = infoGain(q, rows);
    if (!best || g > best.g) best = { q, g };
  }
  return best && best.g >= 0.05 ? best : null;
}
// The weight of evidence (Good’s term) that one answer lends a kind against the field, in bits; the field is the other kinds at their prior weights.
function weight(q, ua, k) {
  const i = HYPS.indexOf(k);
  let rest = 0, w = 0;
  HYPS.forEach((h, j) => { if (j !== i) { rest += PRIOR[j] * likelihood(q, ua, EXPECT[j][q.id]); w += PRIOR[j]; } });
  return log2(likelihood(q, ua, EXPECT[i][q.id]) / (rest / w));
}
// The families the board reports on: a kind belongs to the first group that names a node on its way up the tree.
const GROUPS = (P.groups || []).map(g => Object.assign({ prior: 0 }, g));
const groupOf = k => {
  if (k === NONE) return GROUPS.find(g => g.none);
  const up = homePath(k).map(n => n.id).reverse();
  for (const id of up) { const g = GROUPS.find(g => (g.under || []).includes(id)); if (g) return g; }
  return GROUPS.find(g => g.rest);
};
const GROUP_OF = HYPS.map(groupOf);
GROUP_OF.forEach((g, i) => { if (g) g.prior += PRIOR[i]; });

// ---------- the tree ----------
// Walk down from the root. At each node take the first child whose condition holds. Stop at a question not yet answered.
function holds(when, answers) {
  if (when.otherwise) return true;
  const a = answers[when.q];
  if (!a || a.k === 'S') return null;
  if (a.k !== 'A' && a.k !== 'L' && a.k !== 'C' && a.k !== 'P') return false;
  return when.in.includes(Q[QI[when.q]].options[a.o].k);
}
function route(answers) {
  let node = D.tree, pending = null, stuck = false;
  const path = [node];
  while (node.children) {
    let next = null;
    pending = null;
    for (const c of node.children) {
      const h = holds(c.when, answers);
      if (h === null) { pending = c.when.q; break; }
      if (h) { next = c; break; }
    }
    if (!next) { stuck = !pending; break; }
    node = next;
    path.push(node);
  }
  return { path, node, pending, stuck };
}
function findPath(id, node = D.tree, trail = []) {
  const t = trail.concat(node);
  if (node.id === id) return t;
  for (const c of node.children || []) { const r = findPath(id, c, t); if (r) return r; }
  return null;
}
const kindsAt = id => KINDS.filter(k => k.home === id);

// ---------- Good's eleven facets ----------
const GOOD_OWN = 'abcbcbccaca', BAYES_OWN = 'b--aaa?-b--';
function goodCode(answers) {
  return D.good.map(qid => {
    const a = answers[qid];
    if (!a || a.k === 'S') return '-';
    if (a.k === 'U') return '?';
    return Q[QI[qid]].options[a.o].g || '*';
  });
}
// Position in Good's 46,656, counting aaaaaaaaaaa as the first.
function varietyNumber(code) {
  const radix = D.good.map(qid => new Set(Q[QI[qid]].options.map(o => o.g).filter(Boolean)).size);
  let n = 0;
  for (let i = 0; i < code.length; i++) {
    const d = code[i].charCodeAt(0) - 97;
    if (d < 0 || d >= radix[i]) return null;
    n = n * radix[i] + d;
  }
  return n + 1;
}

// ---------- the churches ----------
function churchScores(answers) {
  const s = {};
  let n = 0;
  for (const q of SOC) {
    const a = answers[q.id];
    if (!a || a.k !== 'A') continue;
    n++;
    for (const [c, w] of Object.entries(q.options[a.o].votes || {})) s[c] = (s[c] || 0) + w;
  }
  const rows = Object.entries(s).sort((x, y) => y[1] - x[1]);
  return { n, rows };
}
const CHURCH = Object.fromEntries(D.churches.map(c => [c.id, c]));

// ---------- formatting ----------
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pct = x => Math.round(x * 100) + '%';
const prob = x => x < 0.005 ? '<1%' : x > 0.995 && x < 1 ? '>99%' : pct(x);
const bits = x => (x < 0 ? '−' : '+') + Math.abs(x).toFixed(1);
const MARK = { 2: 'yes', 1: 'lean yes', '-1': 'lean no', '-2': 'no' };
function fmt(q, a) {
  if (!a) return '—';
  if (a.k === 'S') return 'Skipped';
  if (a.k === 'U') return 'Undecided';
  const o = q.options;
  if (a.k === 'M') {
    const yes = [], no = [], cr = [];
    a.v.forEach((x, j) => {
      if (x == null) return;
      if (!Number.isInteger(x) || x === 0) cr.push(pct((x + 2) / 4) + ' ' + o[j].label);
      else if (x > 0) yes.push((x === 1 ? 'lean ' : '') + o[j].label); else no.push((x === -1 ? 'lean no on ' : '') + o[j].label);
    });
    return [yes.length ? 'Yes: ' + yes.join(', ') : '', no.length ? 'No: ' + no.join(', ') : '', cr.length ? 'Credences: ' + cr.join(', ') : ''].filter(Boolean).join(' · ') || 'Neutral on all';
  }
  if (a.k === 'A') return cap(o[a.o].label);
  if (a.k === 'L') return 'Lean: ' + o[a.o].label;
  if (a.k === 'P') return spread(a, o.length).map((x, j) => [x, o[j].label]).filter(x => x[0] >= 0.005).sort((x, y) => y[0] - x[0]).map(x => pct(x[0]) + ' ' + x[1]).join(', ');
  if (a.k === 'C') return a.w.map((d, j) => d === 5 ? o[j].label : d === 4 ? 'lean ' + o[j].label : null).filter(Boolean).map((s, i) => i ? s : cap(s)).join(', and ');
  return '—';
}
const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
const kindBtn = (k, text) => '<button type="button" class="name" data-cmp="' + esc(k.id) + '"' + (cmpOpen(k.id) ? ' aria-current="true"' : '') + '>' + esc(text || k.short) + '</button>';
const jumpBtn = (qid, text) => '<button type="button" class="name" data-jumpq="' + esc(qid) + '">' + esc(text || Q[QI[qid]].title) + '</button>';
const extLink = (href, text) => '<a href="' + esc(href) + '"' + (/^https?:/.test(href) ? ' target="_blank" rel="noopener"' : '') + '>' + esc(text) + '</a>';
const list = xs => xs.length > 1 ? xs.slice(0, -1).join(', ') + ' and ' + xs[xs.length - 1] : xs.join('');

// ---------- state ----------
const STORE = 'bayesquiz.v1';
let S = { idx: 0, answers: {}, view: 'quiz', cmp: null, about: false, srcs: false, sliders: false };
const cmpOpen = id => S.view === 'cmp' && S.cmp === id;
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (d && typeof d === 'object') {
      const answers = {};
      for (const [qid, a] of Object.entries(d.answers || {})) if (QI[qid] != null && valid(Q[QI[qid]], a)) answers[qid] = a;
      Object.assign(S, { idx: d.idx | 0, answers, about: !!d.about, srcs: !!d.srcs, sliders: !!d.sliders });
    }
  } catch (e) {}
}
function valid(q, a) {
  if (!a || typeof a !== 'object') return false;
  if (a.k === 'S' || a.k === 'U') return true;
  if (a.k === 'M') return !!q.multi && Array.isArray(a.v) && a.v.length === q.options.length && a.v.every(x => x == null || (typeof x === 'number' && x >= -2 && x <= 2));
  if (a.k === 'P') return !q.multi && !q.soc && Array.isArray(a.w) && a.w.length === q.options.length && a.w.every(x => typeof x === 'number' && x >= 0 && x <= 100)
    && a.w.some(x => x > 0) && Number.isInteger(a.o) && a.o >= 0 && a.o < q.options.length;
  return (a.k === 'A' || a.k === 'L') && !q.multi && Number.isInteger(a.o) && a.o >= 0 && a.o < q.options.length;
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ idx: S.idx, answers: S.answers, about: S.about, srcs: S.srcs, sliders: S.sliders })); } catch (e) {}
}

const $sheet = document.getElementById('bq-sheet');
const $board = document.getElementById('bq-board');

// ---------- the question ----------
// Who holds option j: [{k, lean}].
function holders(q, j) {
  const out = [];
  for (const k of KINDS) {
    const a = k.ans[q.id];
    if (!a) continue;
    if ((a.k === 'A' || a.k === 'L') && a.o === j) out.push({ k, lean: a.k === 'L' });
    else if (a.k === 'C' && a.w[j] >= 4) out.push({ k, lean: a.w[j] === 4 });
    else if (a.k === 'M' && a.v[j] != null && a.v[j] > 0) out.push({ k, lean: a.v[j] === 1 });
  }
  return out.sort((x, y) => x.lean - y.lean);
}
const against = (q, j) => KINDS.filter(k => { const a = k.ans[q.id]; return a && a.k === 'M' && a.v[j] != null && a.v[j] < 0; });
// A run of names, each kept on one line with its comma.
const commas = parts => parts.map(([html, title], i) => '<span class="nw"' + (title ? ' title="' + esc(title) + '"' : '') + '>' + html + (i < parts.length - 1 ? ',' : '') + '</span>').join(' ');
// The kinds on record for option j, as a "who?" popup after its buttons: hovering shows it, a click pins it open.
function whoTip(q, o, j) {
  const hs = holders(q, j);
  const rows = [
    [q.multi ? 'yes' : 'accept', hs.filter(h => !h.lean).map(h => h.k)],
    [q.multi ? 'lean yes' : 'lean', hs.filter(h => h.lean).map(h => h.k)],
    ['against', q.multi ? against(q, j) : []],
  ].filter(r => r[1].length);
  if (!rows.length) return '';
  return '<span class="who-wrap"><button type="button" class="whobtn" aria-expanded="false" aria-label="Who holds this: ' + esc(o.label) + '">who?</button>'
    + '<span class="whotip"><span class="qtip-box">' + rows.map(r => '<span class="p"><i>' + r[0] + ':</i> '
      + commas(r[1].map(k => [kindBtn(k), k.why[q.id] || ''])) + '</span>').join('') + '</span></span></span>';
}

function renderQuestion() {
  S.idx = Math.max(0, Math.min(S.idx, Q.length - 1));
  const q = Q[S.idx], a = S.answers[q.id];
  const answered = isReal(a);
  let h = '<p class="where">Question ' + (S.idx + 1) + ' of ' + Q.length + (q.good ? ' · Good’s facet ' + q.good : '') + '</p>';
  if (q.icon) h += '<p class="qicon" role="img" aria-label="' + esc(q.icon[1]) + '" title="' + esc(q.icon[1]) + '">' + q.icon[0] + '</p>';
  h += '<h2>' + esc(q.title) + helpTip(q) + '</h2>';
  const slide = S.sliders && !q.soc;
  h += '<p class="gloss">' + esc(q.q) + (slide ? (q.multi ? ' Give each one your credence.' : ' Weigh the options: the weights are rescaled to sum to 100%.') : q.multi ? ' Mark each one.' : '') + '</p>';
  const labels = q.multi ? ['yes', 'lean yes', 'lean no', 'no'] : q.soc ? ['this one'] : ['accept', 'lean'];
  const keys = q.multi ? [2, 1, -1, -2] : q.soc ? ['A'] : ['A', 'L'];
  h += '<ul class="opts">';
  q.options.forEach((o, j) => {
    let chosen = !!(a && a.k === 'P' && a.o === j);
    const btns = slide ? sliderHTML(q, a, o, j) : keys.map((k, c) => {
      const on = q.multi ? !!(a && a.k === 'M' && a.v[j] === k) : !!(a && a.k === k && a.o === j);
      if (on) chosen = true;
      return '<button type="button" class="pick" data-k="' + k + '" data-o="' + j + '" aria-pressed="' + on + '" aria-label="' + labels[c] + ': ' + esc(o.label) + '">' + labels[c] + '</button>';
    }).join('');
    if (slide) chosen = isChosen(q, a, j);
    h += '<li' + (chosen ? ' class="chosen"' : '') + '><span class="opt" data-pick="' + j + '">' + esc(o.label) + (o.gloss ? '<span class="og">' + esc(o.gloss) + '</span>' : '') + '</span>';
    h += '<span class="ctl">' + btns + (answered && !q.soc ? whoTip(q, o, j) : '') + '</span></li>';
  });
  h += '</ul><p class="also">';
  if (!q.multi && !q.soc) h += '<button type="button" class="pick" data-k="U" aria-pressed="' + !!(a && a.k === 'U') + '">undecided / reject the premise</button>';
  h += '<button type="button" class="pick" data-k="S" aria-pressed="' + !!(a && a.k === 'S') + '">skip</button>';
  if (!q.soc) h += '<button type="button" class="pick" data-k="sliders" aria-pressed="' + S.sliders + '">answer with credences</button>';
  h += '</p>';
  h += renderAbout(q);
  const last = S.idx === Q.length - 1;
  h += '<p class="nav"><button type="button" class="step" id="bq-prev"' + (S.idx === 0 ? ' disabled' : '') + '>← previous</button>';
  h += '<button type="button" class="step" id="bq-next">' + (last ? 'see my results →' : 'next →') + '</button></p>';
  h += renderJump();
  $sheet.innerHTML = h;
}

// The sliders. On a pick-one question each sets a weight, and the weights are normalised; on a mark-each question each is a credence that the answer is yes.
function sliderValue(q, a, j) {
  if (!a) return null;
  if (q.multi) return a.k === 'M' && a.v[j] != null ? Math.round((a.v[j] + 2) * 25) : null;
  if (a.k === 'P') return a.w[j];
  return a.k === 'A' || a.k === 'L' ? Math.round(spread(a, q.options.length)[j] * 100) : null;
}
function credText(q, a, j) {
  const v = sliderValue(q, a, j);
  if (v == null) return '—';
  return q.multi ? v + '%' : pct(spread(a, q.options.length)[j]);
}
const isChosen = (q, a, j) => !!a && (q.multi ? a.k === 'M' && a.v[j] != null : (a.k === 'A' || a.k === 'L' || a.k === 'P') && a.o === j);
function sliderHTML(q, a, o, j) {
  const v = sliderValue(q, a, j);
  return '<input type="range" class="cred" min="0" max="100" step="1" value="' + (v == null ? (q.multi ? 50 : 0) : v) + '" data-o="' + j + '"' + (v != null ? ' data-set="1"' : '')
    + ' aria-label="' + (q.multi ? 'credence' : 'weight') + ': ' + esc(o.label) + '"><output class="credv">' + credText(q, a, j) + '</output>';
}
// Read the sliders into an answer, and bring their labels up to date without redrawing them (a redraw would end the drag).
function readSliders(t) {
  const q = Q[S.idx], els = [...$sheet.querySelectorAll('input.cred')];
  if (els.length !== q.options.length) return;
  t.dataset.set = '1';
  let a = null;
  if (q.multi) a = { k: 'M', v: els.map(el => el.dataset.set ? el.value / 25 - 2 : null) };
  else {
    const w = els.map(el => +el.value);
    if (w.some(x => x > 0)) a = { k: 'P', w, o: w.indexOf(Math.max(...w)) };
  }
  if (a) S.answers[q.id] = a; else delete S.answers[q.id];
  els.forEach((el, j) => {
    el.nextElementSibling.textContent = credText(q, a, j);
    el.closest('li').classList.toggle('chosen', isChosen(q, a, j));
  });
  $sheet.querySelectorAll('.also .pick[data-k="U"], .also .pick[data-k="S"]').forEach(b => b.setAttribute('aria-pressed', 'false'));
  renderBoard();
  settle();
}

function revealText(q, a) {
  const all = KINDS.filter(k => k.ans[q.id]).length;
  if (q.multi) return 'Each kind is listed beside the items it accepts. ' + all + ' of ' + KINDS.length + ' have a recorded view on this.';
  if (a.k === 'U') return 'Each kind is listed beside the option it holds; a name in brackets is a lean. ' + all + ' of ' + KINDS.length + ' have a recorded view on this.';
  const hs = holders(q, a.o);
  if (!all) return 'None of the kinds has a recorded view on this.';
  return '<b>' + hs.length + '</b> of the ' + all + ' kinds with a recorded view ' + (hs.length === 1 ? 'is' : 'are') + ' with you'
    + (hs.length === 0 ? ': none of them is on record for this option, which is not to say that nobody holds it.' : '. A name in brackets is a lean.');
}

function renderJump() {
  let h = '<details class="dropdown jump"><summary>All ' + Q.length + ' questions</summary>';
  let n = 0;
  for (const p of D.parts) {
    const qs = Q.filter(q => q.part === p.id);
    if (!qs.length) continue;
    h += '<h4>' + esc(p.name) + '</h4><ol start="' + (n + 1) + '">' + qs.map(q => {
      const a = S.answers[q.id], here = QI[q.id] === S.idx;
      const mark = isReal(a) ? '✓' : (a && a.k === 'S' ? '–' : '');
      return '<li' + (here ? ' class="here"' : '') + '>' + jumpBtn(q.id) + (mark ? '<span class="mark" aria-label="' + (mark === '✓' ? 'answered' : 'skipped') + '">' + mark + '</span>' : '') + '</li>';
    }).join('') + '</ol>';
    n += qs.length;
  }
  return h + '</details>';
}

// The question's explanation, as a "?" popup inside the h2. Spans only (phrasing content); "- " lines become list items.
// Escaped text, with _a phrase_ set in italics.
const em = s => esc(s).replace(/(^|[\s(“‘;])_([^_\n]+?)_(?=$|[\s).,;:!?”’&])/g, '$1<i>$2</i>');
function helpTip(q) {
  if (!q.what) return '';
  const body = q.what.split('\n').filter(l => l.trim()).map(l => l.startsWith('- ')
    ? '<span class="li">' + em(l.slice(2)) + '</span>'
    : '<span class="p">' + em(l) + '</span>').join('');
  return '&nbsp;<span class="qhelp-wrap"><button type="button" class="qhelp" aria-label="What this question asks" aria-describedby="bq-qtip" aria-expanded="false">?</button>'
    + '<span class="qtip" id="bq-qtip" role="tooltip"><span class="qtip-box">' + body + '</span></span></span>';
}
function closeHelp(except) {
  $root.querySelectorAll('.qhelp-wrap.open, .who-wrap.open').forEach(w => {
    if (w === except) return;
    w.classList.remove('open');
    w.querySelector('.qhelp, .whobtn').setAttribute('aria-expanded', 'false');
  });
}
// Two folds under the question: the case for each option, then the sources.
function renderAbout(q) {
  const fold = (cls, open, title, body) => '<details class="fold ' + cls + '"' + (open ? ' open' : '') + '><summary>&nbsp; ' + title
    + '</summary><div class="about-body">' + body + '</div></details>';
  let h = '';
  if (q.cases) h += fold('about', S.about, 'Arguments', (q.casesLabel ? '<h4>' + esc(q.casesLabel) + '</h4>' : '') + '<dl class="args">' + q.options.filter(o => q.cases[o.k]).map(o =>
    '<dt>' + esc(cap(o.label)) + '</dt><dd>' + esc(q.cases[o.k]) + '</dd>').join('') + '</dl>');
  if (q.refs && q.refs.length) h += fold('srcs', S.srcs, 'Sources', '<ul class="refs">' + q.refs.map(r => '<li>' + (r.url ? extLink(r.url, r.cite) : esc(r.cite)) + '</li>').join('') + '</ul>');
  return h;
}

// ---------- the board ----------
function treeHTML(node, path, mass) {
  const on = path.includes(node), here = kindsAt(node.id);
  let h = '<li class="' + (on ? 'on' : '') + (node === path[path.length - 1] && path.length > 1 ? ' here' : '') + '">';
  if (node.edge) h += '<span class="edge">' + esc(node.edge) + '</span> ';
  h += '<span class="node" title="' + esc(node.blurb) + '">' + esc(node.name) + '</span>';
  if (node !== D.tree) h += ' <span class="pm" title="The probability that your nearest kind is filed here or below">' + prob(mass[node.id] || 0) + '</span>';
  if (here.length) h += '<span class="who">: ' + commas(here.map(k => [kindBtn(k)])) + '</span>';
  if (node.children) h += '<ul>' + node.children.map(c => treeHTML(c, path, mass)).join('') + '</ul>';
  return h + '</li>';
}

function renderPlace(r, ranks) {
  const mass = {};
  for (const x of ranks.rows) for (const n of homePath(x.k)) mass[n.id] = (mass[n.id] || 0) + x.post;
  let h = '<h3>Your place on the tree</h3>';
  if (r.path.length === 1) {
    h += r.pending
      ? '<p>Answer ' + jumpBtn(r.pending) + ' to be placed.</p>'
      : '<p></p>';
  } else {
    h += '<p class="family">' + esc(r.node.name) + '</p>';
    h += '<p class="crumbs">' + r.path.slice(1).map(n => esc(n.edge)).join(' → ') + '</p>';
    h += '<p class="blurb">' + esc(r.node.blurb) + '</p>';
    const here = kindsAt(r.node.id);
    if (r.pending) h += '<p class="sub">The next fork is ' + jumpBtn(r.pending) + '.</p>';
    else if (r.stuck) h += '<p class="sub">You are undecided at this fork, so this is as far as the tree can take you.</p>';
    if (here.length) h += '<p class="sub">Filed here: ' + list(here.map(k => kindBtn(k, k.name))) + '.</p>';
  }
  h += '<details class="dropdown"><summary>The whole tree</summary><ul class="tree">' + treeHTML(D.tree, r.path, mass).replace(/^<li class="[^"]*">/, '<li class="top">') + '</ul>'
    + '<p class="sub">Each fork is one question. Hover over a family for its creed; select a name to compare yourself with it. The percentages are the posterior: the tree follows your answers, and they follow the kinds.</p></details>';
  return h;
}

// The posterior over families, as bars; a tick on each marks its prior.
function familyBars(rows) {
  if (!GROUPS.length) return '';
  const mass = new Map(GROUPS.map(g => [g, 0]));
  rows.forEach(x => { const g = GROUP_OF[x.i]; if (g) mass.set(g, mass.get(g) + x.post); });
  return '<ul class="fams">' + GROUPS.map(g => '<li title="' + esc(g.name) + ': ' + prob(mass.get(g)) + ', from a prior of ' + pct(g.prior) + '"><span class="fl">' + esc(g.name) + '</span>'
    + '<span class="bar"><span class="fill" style="width:' + (mass.get(g) * 100).toFixed(1) + '%"></span><span class="tick" style="left:' + (g.prior * 100).toFixed(1) + '%"></span></span>'
    + '<span class="fp">' + prob(mass.get(g)) + '</span></li>').join('') + '</ul>';
}
const HOW = 'Each kind begins at a prior weight, and “none of the above” is one of them. Someone of a given kind is taken to give its recorded answer most of the time ('
  + pct(FID) + ' fidelity, the rest noise), each question independently; where a kind has no recorded view, every answer is as likely as any other. Your answers then update the prior by Bayes’s rule.'
  + ' A lean, or a spread set with the sliders, is soft evidence, so an even spread moves nothing. The questions are not really independent and you are not really one of ' + KINDS.length
  + ' people, so the percentages are surer than they should be.';

function renderMatches(r, ranks) {
  const { rows, answered } = ranks;
  let h = '<h3>Closest kinds</h3>' + familyBars(rows);
  if (GROUPS.length) h += '<p class="sub">' + (answered ? 'The probability that your nearest kind is in each family, given your answers so far. The tick is the prior.' : esc(P.note || 'This is the prior, before any answer.')) + '</p>';
  const mi = mostInformative(rows, S.answers);
  if (mi) h += '<p class="sub">The question expected to tell most about you' + (answered ? ' now' : '') + ': ' + jumpBtn(mi.q.id) + ' (about ' + mi.g.toFixed(1) + ' bits).</p>';
  const how = '<details class="dropdown"><summary>How this is reckoned</summary><p class="sub">' + esc(HOW) + '</p></details>';
  if (answered < 3) {
    const left = 3 - answered;
    return h + '<p>Answer ' + left + ' more question' + (left === 1 ? '' : 's') + ' to start the ranking. There are ' + KINDS.length + ' kinds to match against, from '
      + list(['definetti', 'jaynes', 'gelman', 'friston', 'garrabrant'].map(id => BY_ID[id]).filter(Boolean).map(k => esc(k.name))) + ' to a few who are not Bayesians at all.</p>' + how;
  }
  h += '<ol class="matches">' + rows.slice(0, 8).map((x, i) =>
    '<li>' + kindBtn(x.k, x.k.name) + '<span class="pc" title="Posterior probability, from a prior of ' + (x.prior * 100).toFixed(1) + '%' + (x.n ? '; ' + pct(x.pct) + ' agreement on ' + x.n + ' shared questions' : '') + '">' + prob(x.post) + '</span><span class="sub">'
    + [esc(x.k.adj), esc(x.k.tag), x.k === NONE ? '' : x.n + ' shared question' + (x.n === 1 ? '' : 's')].filter(Boolean).join(' · ') + '</span>'
    + (i === 0 && !cmpOpen(x.k.id) ? '<button type="button" class="step" data-cmp="' + esc(x.k.id) + '">compare your answers →</button>' : '') + '</li>').join('') + '</ol>';
  const far = rows.filter(x => x.n >= 3).sort((x, y) => x.pct - y.pct)[0];
  if (far) h += '<p class="sub">Furthest: ' + kindBtn(far.k, far.k.name) + ', ' + pct(far.pct) + ' agreement on ' + far.n + ' shared questions.</p>';
  const top = rows[0].k;
  if (top.home && r.path.length > 1 && !r.pending && !r.stuck && !r.path.some(n => n.id === top.home)) {
    const home = findPath(top.home);
    if (home) h += '<p class="sub">The tree files you under ' + esc(r.node.name) + ', and ' + esc(top.name) + ' under ' + esc(home[home.length - 1].name) + ': you agree on the details and part at a fork.</p>';
  }
  const lone = loneliest();
  if (lone) h += '<p class="sub">Your loneliest position: ' + esc(lone.q.title) + ', “' + esc(lone.q.options[lone.o].label) + '” (' + (lone.n ? 'shared only with ' + list(lone.who.map(k => esc(k.short))) : 'none of the ' + KINDS.length + ' is on record for it') + ').</p>';
  return h + how;
}
// The answer of yours that the fewest kinds share, among questions on which at least five have a view.
function loneliest() {
  let best = null;
  for (const q of CORE) {
    const a = S.answers[q.id];
    if (q.multi || !a || (a.k !== 'A' && a.k !== 'L' && a.k !== 'P')) continue;
    if (KINDS.filter(k => k.ans[q.id]).length < 5) continue;
    const who = holders(q, a.o).map(x => x.k);
    if (!best || who.length < best.n) best = { q, o: a.o, n: who.length, who };
  }
  return best && best.n <= 2 ? best : null;
}

function renderGood() {
  const code = goodCode(S.answers);
  const n = code.filter(c => c !== '-').length;
  let h = '<h3>Your Good number</h3>';
  h += '<p class="goodcode" aria-label="Your category: ' + code.join(' ') + '">' + code.map((c, i) => {
    const q = Q[QI[D.good[i]]];
    return '<button type="button" class="facet' + (c === '-' ? ' blank' : '') + '" data-jumpq="' + esc(q.id) + '" title="Facet ' + (i + 1) + ': ' + esc(q.title) + '"><b>' + esc(c) + '</b><i>' + (i + 1) + '</i></button>';
  }).join('') + '</p>';
  if (!n) return h + '';
  const same = code.filter((c, i) => c === GOOD_OWN[i]).length;
  const real = code.filter(c => /[a-d]/.test(c)).length;
  h += '<p class="sub">Good’s own category was <code>' + GOOD_OWN + '</code>. You agree with him on ' + same + ' of the ' + real + ' facets you have settled.'
    + ' Thomas Bayes, so far as Good could tell, was <code>' + BAYES_OWN + '</code>.</p>';
  if (code.includes('*')) h += '<p class="sub">An asterisk marks an answer that was not on offer in 1971.</p>';
  const v = real === 11 ? varietyNumber(code) : null;
  if (v) h += '';
  else if (n < 11) h += '';
  return h;
}

// The chart of churches, drawn as an SVG with yours marked.
function ecumene(mine) {
  const W = 168, H = 46, GX = 44, GY = 26, PAD = 26;
  const X = c => PAD + c * (W + GX), Y = r => PAD + r * (H + GY);
  const box = {};
  for (const c of D.churches) {
    const w = c.wide ? W * 1.5 : W;
    const x = c.wide ? X(c.col) + (W - w) / 2 : X(c.col);
    box[c.id] = { x, y: Y(c.row), w, h: H, cx: x + w / 2, cy: Y(c.row) + H / 2, r: x + w, b: Y(c.row) + H };
  }
  const maxRow = Math.max(...D.churches.map(c => c.row));
  const width = X(3) + W + PAD + 18, height = Y(maxRow) + H + PAD + 4;
  const busY = box.laplace.b + GY / 2, rightX = X(3) + W + 16, underY = box.yudkowskians.b + 20;
  const line = (pts, dashed) => '<polyline class="' + (dashed ? 'inf' : 'desc') + '" points="' + pts.map(p => p.join(',')).join(' ') + '"/>';
  let s = '';
  for (const [a, b, via] of D.descent) {
    const p = box[a], c = box[b];
    if (via === 'top') s += line([[p.cx, p.b], [p.cx, busY], [c.cx, busY], [c.cx, c.y]]);
    else if (via === 'right') s += line([[p.cx, busY], [rightX, busY], [rightX, c.cy], [c.r, c.cy]]);
    else if (via === 'down') s += line([[p.cx, p.b], [c.cx, c.y]]);
    else if (via === 'left') s += line([[p.x + 16, p.b], [p.x + 16, p.b + 9], [p.x - 13, p.b + 9], [p.x - 13, c.cy], [c.x, c.cy]]);
    else if (via === 'across') s += line([[p.r, p.cy - 8], [c.x - 14, p.cy - 8], [c.x - 14, c.cy], [c.x, c.cy]]);
  }
  for (const [a, b, via] of D.influence) {
    const p = box[a], c = box[b];
    if (via === 'under') s += line([[p.cx, p.b], [p.cx, underY], [c.cx, underY], [c.cx, c.b]], true);
    else if (via === 'gap') s += line([[p.x, p.cy], [c.r + 14, p.cy], [c.r + 14, c.cy], [c.r, c.cy]], true);
  }
  for (const c of D.churches) {
    const b = box[c.id], me = c.id === mine;
    s += '<g class="ch ' + c.hue + (me ? ' me' : '') + '" data-ch="' + esc(c.id) + '" tabindex="0" role="button" aria-label="' + esc(c.name + ': ' + churchTexts(c).join(' ')) + '"><rect x="' + b.x + '" y="' + b.y + '" width="' + b.w + '" height="' + b.h + '" rx="3"/>'
      + '<text x="' + b.cx + '" y="' + (b.cy + (c.sub ? -3 : 5)) + '" text-anchor="middle">' + esc(c.name) + '</text>'
      + (c.sub ? '<text class="subt" x="' + b.cx + '" y="' + (b.cy + 13) + '" text-anchor="middle">' + esc(c.sub) + '</text>' : '') + '</g>';
  }
  const label = 'The Laplacian Ecumene: a chart of Bayesian churches by descent' + (mine ? ', with ' + CHURCH[mine].name + ' marked as yours' : '');
  return '<div class="eco"><div class="table-wrap"><svg class="ecumene' + (mine ? ' has-me' : '') + '" viewBox="0 0 ' + width + ' ' + height + '" role="group" aria-label="' + esc(label) + '">' + s
    + '</svg></div><div class="ecotip" hidden></div></div>';
}

// What a church is, for the chart's popups: who is in it, then what it holds.
const churchTexts = c => [(D.churchWho || {})[c.id], (D.churchNotes || {})[c.id]].filter(Boolean);
// Show the popup for a church's box: under the box, or over it when that would run off the bottom of the chart.
// Pointing only peeks, and the popup lets the mouse through; a click or tap pins it, so that its link can be used.
function ecoShow(g, pin) {
  const eco = g.closest('.eco'), tip = eco.querySelector('.ecotip'), c = CHURCH[g.dataset.ch];
  const here = KINDS.filter(k => D.kindChurch[k.id] === c.id);
  tip.innerHTML = '<span class="qtip-box"><span class="p"><b>' + esc(c.name) + '</b>' + (c.sub ? ' <span class="og">' + esc(c.sub) + '</span>' : '') + '</span>'
    + churchTexts(c).map(t => '<span class="p">' + esc(t) + '</span>').join('')
    + (here.length ? '<span class="p sub">In the quiz: ' + list(here.map(k => kindBtn(k, k.name))) + '</span>' : '') + '</span>';
  tip.hidden = false;
  tip.classList.toggle('pinned', !!pin);
  eco.dataset.tip = c.id;
  if (pin) eco.dataset.pin = c.id; else delete eco.dataset.pin;
  const r = g.getBoundingClientRect(), e = eco.getBoundingClientRect();
  const under = r.bottom - e.top + 6, over = r.top - e.top - 6 - tip.offsetHeight;
  tip.style.left = Math.max(0, Math.min(r.left - e.left, e.width - tip.offsetWidth)) + 'px';
  tip.style.top = (under + tip.offsetHeight > e.height && over >= 0 ? over : under) + 'px';
}
function ecoHide(eco) {
  const tip = eco.querySelector('.ecotip');
  tip.hidden = true;
  tip.classList.remove('pinned');
  delete eco.dataset.tip;
  delete eco.dataset.pin;
}

function renderChurch(ranks) {
  const { n, rows } = churchScores(S.answers);
  let h = '<h3>Your church</h3>';
  const mine = rows.length ? rows[0][0] : null;
  if (!n) {
    h += '';
  } else {
    const c = CHURCH[mine];
    h += '<p class="family">' + esc(c.name) + (c.sub ? ' <span class="og">' + esc(c.sub) + '</span>' : '') + '</p>';
    h += '<p class="blurb">' + esc(D.churchNotes[mine] || '') + '</p>';
    const also = rows.slice(1, 3).filter(x => x[1] >= rows[0][1] / 2).map(x => esc(CHURCH[x[0]].name));
    if (also.length) h += '<p class="sub">You have also been seen at the ' + list(also) + '.</p>';
    const top = ranks.answered >= 3 ? ranks.rows[0].k : null, tc = top && D.kindChurch[top.id];
    if (top && tc && tc !== mine) h += '<p class="sub">In doctrine you are closest to ' + esc(top.name) + ', who belongs to the ' + esc(CHURCH[tc].name) + '. Upbringing and conviction have come apart.</p>';
    else if (top && tc && tc === mine) h += '<p class="sub">Your closest kind, ' + esc(top.name) + ', sits in the same pew.</p>';
    if (n < SOC.length) h += '<p class="sub">On ' + n + ' of ' + SOC.length + ' sociological questions so far.</p>';
  }
  return h + ecumene(mine);
}

function renderBoard() {
  const r = route(S.answers), ranks = rankAll(S.answers);
  $board.innerHTML = '<section>' + renderPlace(r, ranks) + '</section><section>' + renderMatches(r, ranks) + '</section><section>' + renderGood() + '</section><section>' + renderChurch(ranks) + '</section>';
}

// ---------- comparison with one kind ----------
function renderCompare() {
  const k = BY_ID[S.cmp];
  if (!k) { S.view = 'quiz'; return renderQuestion(); }
  const { rows } = rankAll(S.answers);
  const rk = rows.findIndex(x => x.k.id === k.id), r = rows[rk];
  const lines = [];
  for (const q of CORE) {
    const ua = S.answers[q.id], pa = k.ans[q.id];
    if (!isReal(ua) || !pa) continue;
    const ag = agree(q, ua, pa);
    if (ag != null) lines.push({ q, ua, pa, ag, w: weight(q, ua, k) });
  }
  const agreeN = lines.filter(l => l.ag >= 0.75).length;
  const partN = lines.filter(l => l.ag >= 0.4 && l.ag < 0.75).length;
  const diffN = lines.filter(l => l.ag < 0.4).length;
  let h = '<p class="back"><button type="button" class="step" id="bq-back">← back to the questions</button></p>';
  h += '<p class="where">' + (rk === 0 ? 'Your closest kind' : 'Kind ' + (rk + 1) + ' of ' + rows.length) + '</p>';
  h += '<h2>' + esc(k.name) + '</h2>';
  h += '<p class="gloss">' + esc([k.adj, k.dates, k.tag].filter(Boolean).join(' · ')) + '</p>';
  h += '<blockquote>' + esc(k.blurb) + '</blockquote>';
  const home = k.home && findPath(k.home);
  if (home && home.length > 1) h += '<p class="sub">On the tree: ' + home.slice(1).map(n => esc(n.name)).join(' → ') + '.' + (D.kindChurch[k.id] ? ' Church: ' + esc(CHURCH[D.kindChurch[k.id]].name) + '.' : '') + '</p>';
  h += '<p class="score"><span class="big">' + prob(r.post) + '</span> probability that this is your nearest kind, from a prior of ' + (r.prior * 100).toFixed(1) + '%.'
    + (r.n ? ' You agree ' + pct(r.pct) + ' across the ' + r.n + ' question' + (r.n === 1 ? '' : 's') + ' on which you both have a view.' : k === NONE ? '' : ' You share no answered question with ' + esc(k.short) + ' so far.')
    + (k.wiki ? ' ' + extLink('https://en.wikipedia.org/wiki/' + encodeURIComponent(k.wiki.replace(/ /g, '_')), 'Wikipedia article') + '.' : '') + '</p>';
  if (lines.length) h += '<p class="sub">✓ agree ' + agreeN + ' · ~ partly ' + partN + ' · ✗ disagree ' + diffN + '. Bits are the weight of evidence each answer lends ' + esc(k.short) + ' against the field: +1 doubles the odds, −1 halves them.</p>';
  const mark = ag => ag >= 0.75 ? ['yes', '✓'] : ag >= 0.4 ? ['part', '~'] : ['no', '✗'];
  const table = ls => '<div class="table-wrap"><table><thead><tr><th>Question</th><th>You</th><th>' + esc(k.short) + '</th><th class="wt">Bits</th><th><span class="sr">Verdict</span></th></tr></thead><tbody>' + ls.map(l => {
    const [cls, sym] = mark(l.ag);
    return '<tr' + (l.ag < 0.4 ? ' class="diff"' : '') + '><td class="q">' + jumpBtn(l.q.id) + '</td><td>' + esc(fmt(l.q, l.ua)) + '</td><td>' + esc(fmt(l.q, l.pa))
      + (k.why[l.q.id] ? '<span class="why">' + esc(k.why[l.q.id]) + '</span>' : '') + '</td><td class="wt">' + bits(l.w) + '</td><td class="mk ' + cls + '" title="' + pct(l.ag) + ' agreement">' + sym + '</td></tr>';
  }).join('') + '</tbody></table></div>';
  if (diffN) h += '<h3>Where you part ways</h3>' + table(lines.slice().sort((x, y) => x.ag - y.ag).filter(l => l.ag < 0.4));
  if (lines.length) h += '<h3>Every shared question</h3>' + table(lines);
  const rest = CORE.filter(q => k.ans[q.id] && !isReal(S.answers[q.id]));
  if (rest.length) h += '<h3>Where ' + esc(k.short) + ' has a view and you have not said</h3><div class="table-wrap"><table><thead><tr><th>Question</th><th>' + esc(k.short) + '</th></tr></thead><tbody>'
    + rest.map(q => '<tr><td class="q">' + jumpBtn(q.id) + '</td><td>' + esc(fmt(q, k.ans[q.id])) + (k.why[q.id] ? '<span class="why">' + esc(k.why[q.id]) + '</span>' : '') + '</td></tr>').join('') + '</tbody></table></div>';
  if (k.works && k.works.length) h += '<h3>Where to read them</h3><ul class="refs">' + k.works.map(w => '<li>' + (w.url ? extLink(w.url, w.cite) : esc(w.cite)) + '</li>').join('') + '</ul>';
  $sheet.innerHTML = h;
}

// ---------- export ----------
function exportText() {
  const r = route(S.answers), ranks = rankAll(S.answers), code = goodCode(S.answers), ch = churchScores(S.answers);
  const L = ['What kind of Bayesian are you? My answers', location.origin + location.pathname, 'Exported ' + new Date().toISOString().slice(0, 10), ''];
  L.push('PLACE ON THE TREE', r.path.length > 1 ? r.node.name + ' (' + r.path.slice(1).map(n => n.edge).join(' → ') + ')' : 'Not yet placed.', '');
  L.push('CLOSEST KINDS (posterior probability)');
  if (ranks.answered < 3 || !ranks.rows.length) L.push('Answer at least 3 questions to get matches.');
  else {
    ranks.rows.slice(0, 8).forEach((x, i) => L.push((i + 1) + '. ' + x.k.name + ', ' + prob(x.post) + (x.n ? ' (' + pct(x.pct) + ' agreement on ' + x.n + ' shared questions)' : '')));
  }
  L.push('', 'GOOD NUMBER', code.join('') + '   (Good himself: ' + GOOD_OWN + ')', '');
  L.push('CHURCH', ch.rows.length ? CHURCH[ch.rows[0][0]].name : 'Unassigned.', '');
  const done = Q.filter(q => isReal(S.answers[q.id]));
  L.push('MY ANSWERS (' + done.length + ' of ' + Q.length + ')', '');
  done.forEach(q => L.push((QI[q.id] + 1) + '. ' + q.title + ': ' + fmt(q, S.answers[q.id])));
  const url = URL.createObjectURL(new Blob([L.join('\n') + '\n'], { type: 'text/plain;charset=utf-8' }));
  const a = Object.assign(document.createElement('a'), { href: url, download: 'bayesquiz-answers.txt' });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}

function render() {
  if (S.view === 'cmp') renderCompare(); else renderQuestion();
  renderBoard();
  settle();
}
function settle() {
  document.getElementById('bq-erase').disabled = !Object.keys(S.answers).length;
  document.getElementById('bq-export').disabled = !Object.values(S.answers).some(isReal);
  save();
}

// ---------- interactions ----------
function setAnswer(q, a) {
  if (a) S.answers[q.id] = a; else delete S.answers[q.id];
  render();
  // render() rebuilt the button, so the flash starts afresh on every answer.
  document.getElementById('bq-next')?.classList.add('flash');
}
function pick(k, j, shift) {
  const q = Q[S.idx], cur = S.answers[q.id];
  if (q.multi) {
    if (k === 'S') return setAnswer(q, cur && cur.k === 'S' ? null : { k: 'S' });
    const v = cur && cur.k === 'M' ? cur.v.slice() : new Array(q.options.length).fill(null);
    const val = Number(k);
    v[j] = v[j] === val ? null : val;
    return setAnswer(q, v.some(x => x != null) ? { k: 'M', v } : null);
  }
  if (k === 'U' && q.soc) return;
  if (k === 'U' || k === 'S') return setAnswer(q, cur && cur.k === k ? null : { k });
  if (q.soc) k = 'A'; else if (shift && k === 'A') k = 'L';
  if (cur && cur.k === k && cur.o === j) return setAnswer(q, null);
  setAnswer(q, { k, o: j });
}
function go(d) {
  const n = S.idx + d;
  if (n >= Q.length) {
    const ranks = rankAll(S.answers), top = ranks.answered >= 3 && ranks.rows[0];
    if (top) { S.view = 'cmp'; S.cmp = top.k.id; render(); scrollTop(); }
    else $board.scrollIntoView({ block: 'start', behavior: smooth() });
    return;
  }
  S.idx = Math.max(0, n);
  render();
}
const smooth = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth';
function scrollTop() {
  if ($sheet.getBoundingClientRect().top < 0) $sheet.scrollIntoView({ block: 'start', behavior: smooth() });
}

$root.addEventListener('click', (e) => {
  // Tapping "?" or "who?" pins its popup open or shut (touch screens have no hover); any other click closes it.
  const wrap = e.target.closest('.qhelp-wrap, .who-wrap');
  closeHelp(wrap);
  const tip = e.target.closest('.qhelp, .whobtn');
  if (tip) {
    const open = wrap.classList.toggle('open');
    tip.setAttribute('aria-expanded', String(open));
    return;
  }
  // A church on the chart: a click pins its popup, a second click lets go of it, and a click anywhere else dismisses it.
  const ch = e.target.closest('.ecumene .ch');
  if (ch) {
    const eco = ch.closest('.eco'), was = eco.dataset.pin === ch.dataset.ch;
    if (was && !matchMedia('(hover: hover)').matches) ecoHide(eco); else ecoShow(ch, !was);
    return;
  }
  if (!e.target.closest('.ecotip')) $root.querySelectorAll('.eco').forEach(eco => { if (eco.dataset.pin) ecoHide(eco); });
  const t = e.target.closest('button, .opt');
  if (!t) return;
  if (t.dataset.jumpq != null) { S.view = 'quiz'; S.idx = QI[t.dataset.jumpq]; render(); $sheet.scrollIntoView({ block: 'start', behavior: smooth() }); return; }
  if (t.dataset.cmp) { S.view = 'cmp'; S.cmp = t.dataset.cmp; render(); $sheet.scrollIntoView({ block: 'start', behavior: smooth() }); return; }
  if (t.id === 'bq-back') { S.view = 'quiz'; render(); return; }
  if (t.id === 'bq-export') return exportText();
  if (t.id === 'bq-erase') {
    if (confirm('Erase all your answers? This cannot be undone.')) { Object.assign(S, { idx: 0, answers: {}, view: 'quiz', cmp: null }); render(); scrollTop(); }
    return;
  }
  if (t.id === 'bq-prev') return go(-1);
  if (t.id === 'bq-next') return go(1);
  if (t.dataset.pick != null) return Q[S.idx].multi ? pick(2, +t.dataset.pick) : pick('A', +t.dataset.pick, e.shiftKey);
  if (t.dataset.k === 'sliders') { S.sliders = !S.sliders; render(); return; }
  if (t.dataset.k) return pick(t.dataset.k, t.dataset.o != null ? +t.dataset.o : null);
});
// A slider moves: take the answer as it goes, and redraw the question only once it is let go.
$root.addEventListener('input', (e) => { if (e.target.matches && e.target.matches('input.cred')) readSliders(e.target); });
$root.addEventListener('change', (e) => {
  if (!e.target.matches || !e.target.matches('input.cred')) return;
  const o = e.target.dataset.o;
  render();
  $sheet.querySelector('input.cred[data-o="' + o + '"]')?.focus();
  document.getElementById('bq-next')?.classList.add('flash');
});
// Remember whether each fold is open, so it stays that way from question to question ('toggle' does not bubble).
$root.addEventListener('toggle', (e) => {
  const t = e.target;
  if (!t.matches) return;
  for (const key of ['about', 'srcs']) if (t.matches('details.' + key) && S[key] !== t.open) { S[key] = t.open; save(); }
}, true);
// Pointing at a church on the chart, or tabbing to it, peeks at its popup; leaving takes the popup away unless it is pinned.
for (const [on, off] of [['mouseover', 'mouseout'], ['focusin', 'focusout']]) {
  $board.addEventListener(on, (e) => {
    const g = e.target.closest && e.target.closest('.ecumene .ch');
    if (!g) return;
    const eco = g.closest('.eco');
    if (!eco.dataset.pin && eco.dataset.tip !== g.dataset.ch) ecoShow(g, false);
  });
  $board.addEventListener(off, (e) => {
    const g = e.target.closest && e.target.closest('.ecumene .ch');
    if (!g || (e.relatedTarget && g.contains(e.relatedTarget))) return;
    const eco = g.closest('.eco');
    if (!eco.dataset.pin) ecoHide(eco);
  });
}
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') {
    closeHelp(null);
    $root.querySelectorAll('.eco').forEach(ecoHide);
    if (document.activeElement && document.activeElement.matches('.qhelp, .whobtn')) document.activeElement.blur();
    return;
  }
  const ch = e.target.closest && e.target.closest('.ecumene .ch');
  if (ch && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); ch.dispatchEvent(new MouseEvent('click', { bubbles: true })); return; }
  if (S.view !== 'quiz' || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.target.closest && e.target.closest('input, textarea, select, [contenteditable]')) return;
  const q = Q[S.idx];
  if (e.key === 'ArrowRight') { e.preventDefault(); go(1); return; }
  if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); return; }
  if ((e.key === 'u' || e.key === 'U') && !q.multi && !q.soc) { pick('U'); return; }
  const m = /^Digit([1-9])$/.exec(e.code || '');
  if (m && !q.multi) {
    const j = +m[1] - 1;
    if (j < q.options.length) pick(e.shiftKey ? 'L' : 'A', j);
  }
});

// ---------- boot ----------
function varieties() {
  let n = 1n;
  for (const q of CORE) n *= q.multi ? 2n ** BigInt(q.options.length) : BigInt(q.options.length);
  return n;
}
function fill(id, text) { const el = document.getElementById(id); if (el) el.textContent = text; }
load();
fill('bq-nq', String(Q.length));
fill('bq-ncore', String(CORE.length));
fill('bq-nkinds', String(KINDS.length));
try { fill('bq-varieties', varieties().toLocaleString('en-GB')); } catch (e) {}
render();
window.BAYESQUIZ_API = { route, rankAll, infoGain, mostInformative, weight, goodCode, churchScores, decode, agree, KINDS, HYPS, PRIOR, GROUPS, Q };
})();
