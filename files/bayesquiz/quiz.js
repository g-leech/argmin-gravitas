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
const BY_ID = Object.fromEntries(KINDS.map(k => [k.id, k]));

// ---------- scoring ----------
// Every answer becomes a spread of support over the options; agreement is the overlap of two spreads.
const COMBO_W = [0.1, 0, 0.1, 0.3, 0.6, 1];      // unlisted, reject, lean against, neutral, lean towards, accept
function spread(a, n) {
  const v = new Array(n).fill(0);
  if (a.k === 'A') v[a.o] = 1;
  else if (a.k === 'L') { v.fill(0.25 / (n - 1)); v[a.o] = 0.75; }
  else if (a.k === 'C') {
    a.w.forEach((d, j) => { v[j] = COMBO_W[d] ?? 0; });
    const s = v.reduce((x, y) => x + y, 0);
    v.forEach((x, j) => { v[j] = x / s; });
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
const PRIOR_N = 3;       // shrinks a match towards 50% when it rests on few shared questions
function rankAll(answers) {
  const qs = CORE.filter(q => isReal(answers[q.id]));
  const rows = [];
  for (const k of KINDS) {
    let s = 0, n = 0;
    for (const q of qs) {
      const pa = k.ans[q.id];
      if (!pa) continue;
      const a = agree(q, answers[q.id], pa);
      if (a == null) continue;
      s += a; n++;
    }
    if (n < 3) continue;
    rows.push({ k, n, pct: s / n, score: (s + 0.5 * PRIOR_N) / (n + PRIOR_N) });
  }
  rows.sort((a, b) => b.score - a.score || b.n - a.n);
  return { rows, answered: qs.length };
}

// ---------- the tree ----------
// Walk down from the root. At each node take the first child whose condition holds. Stop at a question not yet answered.
function holds(when, answers) {
  if (when.otherwise) return true;
  const a = answers[when.q];
  if (!a || a.k === 'S') return null;
  if (a.k !== 'A' && a.k !== 'L' && a.k !== 'C') return false;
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
const MARK = { 2: 'yes', 1: 'lean yes', '-1': 'lean no', '-2': 'no' };
function fmt(q, a) {
  if (!a) return '—';
  if (a.k === 'S') return 'Skipped';
  if (a.k === 'U') return 'Undecided';
  const o = q.options;
  if (a.k === 'M') {
    const yes = [], no = [];
    a.v.forEach((x, j) => { if (x > 0) yes.push((x === 1 ? 'lean ' : '') + o[j].label); else if (x < 0) no.push((x === -1 ? 'lean no on ' : '') + o[j].label); });
    return [yes.length ? 'Yes: ' + yes.join(', ') : '', no.length ? 'No: ' + no.join(', ') : ''].filter(Boolean).join(' · ') || 'Neutral on all';
  }
  if (a.k === 'A') return cap(o[a.o].label);
  if (a.k === 'L') return 'Lean: ' + o[a.o].label;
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
let S = { idx: 0, answers: {}, view: 'quiz', cmp: null, about: false, srcs: false };
const cmpOpen = id => S.view === 'cmp' && S.cmp === id;
function load() {
  try {
    const d = JSON.parse(localStorage.getItem(STORE) || 'null');
    if (d && typeof d === 'object') {
      const answers = {};
      for (const [qid, a] of Object.entries(d.answers || {})) if (QI[qid] != null && valid(Q[QI[qid]], a)) answers[qid] = a;
      Object.assign(S, { idx: d.idx | 0, answers, about: !!d.about, srcs: !!d.srcs });
    }
  } catch (e) {}
}
function valid(q, a) {
  if (!a || typeof a !== 'object') return false;
  if (a.k === 'S' || a.k === 'U') return true;
  if (a.k === 'M') return !!q.multi && Array.isArray(a.v) && a.v.length === q.options.length;
  return (a.k === 'A' || a.k === 'L') && !q.multi && Number.isInteger(a.o) && a.o >= 0 && a.o < q.options.length;
}
function save() {
  try { localStorage.setItem(STORE, JSON.stringify({ idx: S.idx, answers: S.answers, about: S.about, srcs: S.srcs })); } catch (e) {}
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
  h += '<p class="gloss">' + esc(q.q) + (q.multi ? ' Mark each one.' : '') + '</p>';
  const labels = q.multi ? ['yes', 'lean yes', 'lean no', 'no'] : q.soc ? ['this one'] : ['accept', 'lean'];
  const keys = q.multi ? [2, 1, -1, -2] : q.soc ? ['A'] : ['A', 'L'];
  h += '<ul class="opts">';
  q.options.forEach((o, j) => {
    let chosen = false;
    const btns = keys.map((k, c) => {
      const on = q.multi ? !!(a && a.k === 'M' && a.v[j] === k) : !!(a && a.k === k && a.o === j);
      if (on) chosen = true;
      return '<button type="button" class="pick" data-k="' + k + '" data-o="' + j + '" aria-pressed="' + on + '" aria-label="' + labels[c] + ': ' + esc(o.label) + '">' + labels[c] + '</button>';
    }).join('');
    h += '<li' + (chosen ? ' class="chosen"' : '') + '><span class="opt" data-pick="' + j + '">' + esc(o.label) + (o.gloss ? '<span class="og">' + esc(o.gloss) + '</span>' : '') + '</span>';
    h += '<span class="ctl">' + btns + (answered && !q.soc ? whoTip(q, o, j) : '') + '</span></li>';
  });
  h += '</ul><p class="also">';
  if (!q.multi && !q.soc) h += '<button type="button" class="pick" data-k="U" aria-pressed="' + !!(a && a.k === 'U') + '">undecided / reject the premise</button>';
  h += '<button type="button" class="pick" data-k="S" aria-pressed="' + !!(a && a.k === 'S') + '">skip</button></p>';
  if (answered && !q.soc) h += '';
  h += renderAbout(q);
  const last = S.idx === Q.length - 1;
  h += '<p class="nav"><button type="button" class="step" id="bq-prev"' + (S.idx === 0 ? ' disabled' : '') + '>← previous</button>';
  h += '<button type="button" class="step" id="bq-next">' + (last ? 'see my results →' : 'next →') + '</button></p>';
  h += renderJump();
  $sheet.innerHTML = h;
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
function treeHTML(node, path) {
  const on = path.includes(node), here = kindsAt(node.id);
  let h = '<li class="' + (on ? 'on' : '') + (node === path[path.length - 1] && path.length > 1 ? ' here' : '') + '">';
  if (node.edge) h += '<span class="edge">' + esc(node.edge) + '</span> ';
  h += '<span class="node" title="' + esc(node.blurb) + '">' + esc(node.name) + '</span>';
  if (here.length) h += '<span class="who">: ' + commas(here.map(k => [kindBtn(k)])) + '</span>';
  if (node.children) h += '<ul>' + node.children.map(c => treeHTML(c, path)).join('') + '</ul>';
  return h + '</li>';
}

// The unanswered question on which the two leading kinds differ most.
function tiebreak(rows) {
  if (rows.length < 2) return null;
  const a = rows[0].k, b = rows[1].k;
  let best = null, gap = 0;
  for (const q of CORE) {
    if (S.answers[q.id]) continue;
    const x = a.ans[q.id], y = b.ans[q.id];
    if (!x || !y) continue;
    const g = 1 - agree(q, x, y);
    if (g > gap + 1e-9) { gap = g; best = q; }
  }
  return best && gap >= 0.5 ? { q: best, a, b } : null;
}

function renderPlace(r) {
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
  h += '<details class="dropdown"><summary>The whole tree</summary><ul class="tree">' + treeHTML(D.tree, r.path).replace(/^<li class="[^"]*">/, '<li class="top">') + '</ul>'
    + '<p class="sub">Each fork is one question. Hover over a family for its creed; select a name to compare yourself with it.</p></details>';
  return h;
}

function renderMatches(r, ranks) {
  const { rows, answered } = ranks;
  let h = '<h3>Closest kinds</h3>';
  if (answered < 3) {
    const left = 3 - answered;
    return h + '<p>Answer ' + left + ' more question' + (left === 1 ? '' : 's') + ' to start the ranking. There are ' + KINDS.length + ' kinds to match against, from '
      + list(['definetti', 'jaynes', 'gelman', 'friston', 'garrabrant'].map(id => BY_ID[id]).filter(Boolean).map(k => esc(k.name))) + ' to a few who are not Bayesians at all.</p>';
  }
  if (!rows.length) return h + '<p class="sub">No kind shares three of your answers yet.</p>';
  h += '<ol class="matches">' + rows.slice(0, 8).map((x, i) =>
    '<li>' + kindBtn(x.k, x.k.name) + '<span class="pc" title="' + pct(x.pct) + ' agreement on ' + x.n + ' shared questions, before allowing for how few that is">' + pct(x.score) + '</span><span class="sub">' + [esc(x.k.adj), esc(x.k.tag), x.n + ' shared question' + (x.n === 1 ? '' : 's')].filter(Boolean).join(' · ') + '</span>'
    + (i === 0 && !cmpOpen(x.k.id) ? '<button type="button" class="step" data-cmp="' + esc(x.k.id) + '">compare your answers →</button>' : '') + '</li>').join('') + '</ol>';
  if (rows.length > 8) { const far = rows[rows.length - 1]; h += '<p class="sub">Furthest: ' + kindBtn(far.k, far.k.name) + ' ' + pct(far.score) + '</p>'; }
  const top = rows[0].k;
  if (top.home && r.path.length > 1 && !r.pending && !r.stuck && !r.path.some(n => n.id === top.home)) {
    const home = findPath(top.home);
    if (home) h += '<p class="sub">The tree files you under ' + esc(r.node.name) + ', and ' + esc(top.name) + ' under ' + esc(home[home.length - 1].name) + ': you agree on the details and part at a fork.</p>';
  }
  const t = tiebreak(rows);
  if (t) h += '<p class="sub">To tell ' + esc(t.a.short) + ' from ' + esc(t.b.short) + ', answer ' + jumpBtn(t.q.id) + '.</p>';
  const lone = loneliest();
  if (lone) h += '<p class="sub">Your loneliest position: ' + esc(lone.q.title) + ', “' + esc(lone.q.options[lone.o].label) + '” (' + (lone.n ? 'shared only with ' + list(lone.who.map(k => esc(k.short))) : 'none of the ' + KINDS.length + ' is on record for it') + ').</p>';
  return h;
}
// The answer of yours that the fewest kinds share, among questions on which at least five have a view.
function loneliest() {
  let best = null;
  for (const q of CORE) {
    const a = S.answers[q.id];
    if (q.multi || !a || (a.k !== 'A' && a.k !== 'L')) continue;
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
    const top = ranks.rows[0] && ranks.rows[0].k, tc = top && D.kindChurch[top.id];
    if (top && tc && tc !== mine) h += '<p class="sub">In doctrine you are closest to ' + esc(top.name) + ', who belongs to the ' + esc(CHURCH[tc].name) + '. Upbringing and conviction have come apart.</p>';
    else if (top && tc && tc === mine) h += '<p class="sub">Your closest kind, ' + esc(top.name) + ', sits in the same pew.</p>';
    if (n < SOC.length) h += '<p class="sub">On ' + n + ' of ' + SOC.length + ' sociological questions so far.</p>';
  }
  return h + ecumene(mine);
}

function renderBoard() {
  const r = route(S.answers), ranks = rankAll(S.answers);
  $board.innerHTML = '<section>' + renderPlace(r) + '</section><section>' + renderMatches(r, ranks) + '</section><section>' + renderGood() + '</section><section>' + renderChurch(ranks) + '</section>';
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
    if (ag != null) lines.push({ q, ua, pa, ag });
  }
  const agreeN = lines.filter(l => l.ag >= 0.75).length;
  const partN = lines.filter(l => l.ag >= 0.4 && l.ag < 0.75).length;
  const diffN = lines.filter(l => l.ag < 0.4).length;
  let h = '<p class="back"><button type="button" class="step" id="bq-back">← back to the questions</button></p>';
  h += '<p class="where">' + (rk === 0 ? 'Your closest kind' : rk > 0 ? 'Kind ' + (rk + 1) + ' of ' + rows.length : 'Comparison') + '</p>';
  h += '<h2>' + esc(k.name) + '</h2>';
  h += '<p class="gloss">' + esc([k.adj, k.dates, k.tag].filter(Boolean).join(' · ')) + '</p>';
  h += '<blockquote>' + esc(k.blurb) + '</blockquote>';
  const home = k.home && findPath(k.home);
  if (home && home.length > 1) h += '<p class="sub">On the tree: ' + home.slice(1).map(n => esc(n.name)).join(' → ') + '.' + (D.kindChurch[k.id] ? ' Church: ' + esc(CHURCH[D.kindChurch[k.id]].name) + '.' : '') + '</p>';
  if (r) h += '<p class="score"><span class="big">' + pct(r.pct) + '</span> agreement across the ' + r.n + ' questions on which you both have a view' + (pct(r.score) !== pct(r.pct) ? ', which ranks as ' + pct(r.score) + ' once allowance is made for how few that is.' : '.')
    + (k.wiki ? ' ' + extLink('https://en.wikipedia.org/wiki/' + encodeURIComponent(k.wiki.replace(/ /g, '_')), 'Wikipedia article') + '.' : '') + '</p>';
  else h += '<p class="score">You share fewer than three answered questions with ' + esc(k.short) + ' so far.</p>';
  if (lines.length) h += '<p class="sub">✓ agree ' + agreeN + ' · ~ partly ' + partN + ' · ✗ disagree ' + diffN + '</p>';
  const mark = ag => ag >= 0.75 ? ['yes', '✓'] : ag >= 0.4 ? ['part', '~'] : ['no', '✗'];
  const table = ls => '<div class="table-wrap"><table><thead><tr><th>Question</th><th>You</th><th>' + esc(k.short) + '</th><th><span class="sr">Verdict</span></th></tr></thead><tbody>' + ls.map(l => {
    const [cls, sym] = mark(l.ag);
    return '<tr' + (l.ag < 0.4 ? ' class="diff"' : '') + '><td class="q">' + jumpBtn(l.q.id) + '</td><td>' + esc(fmt(l.q, l.ua)) + '</td><td>' + esc(fmt(l.q, l.pa))
      + (k.why[l.q.id] ? '<span class="why">' + esc(k.why[l.q.id]) + '</span>' : '') + '</td><td class="mk ' + cls + '" title="' + pct(l.ag) + ' agreement">' + sym + '</td></tr>';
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
  L.push('CLOSEST KINDS');
  if (ranks.answered < 3 || !ranks.rows.length) L.push('Answer at least 3 questions to get matches.');
  else {
    ranks.rows.slice(0, 8).forEach((x, i) => L.push((i + 1) + '. ' + x.k.name + ', ' + pct(x.score) + ' (' + pct(x.pct) + ' agreement on ' + x.n + ' shared questions)'));
    if (ranks.rows.length > 8) { const far = ranks.rows[ranks.rows.length - 1]; L.push('Furthest: ' + far.k.name + ', ' + pct(far.score)); }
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
    const top = rankAll(S.answers).rows[0];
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
  if (t.dataset.k) return pick(t.dataset.k, t.dataset.o != null ? +t.dataset.o : null);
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
window.BAYESQUIZ_API = { route, rankAll, goodCode, churchScores, decode, agree, KINDS, Q };
})();
