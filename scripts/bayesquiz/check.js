#!/usr/bin/env node
// Check files/bayesquiz/data.js after editing it by hand.
//   node scripts/bayesquiz/check.js            validate, and print each kind's route down the tree
//   node scripts/bayesquiz/check.js matrix     also print who holds what on every question
//
// It verifies that every answer names a real question and option, that every option has a case, that every
// kind has a reason for each answer, and that each kind's own answers lead to (or towards) its home on the tree.
const fs = require('fs'), path = require('path'), vm = require('vm');
const file = path.join(__dirname, '..', '..', 'files', 'bayesquiz', 'data.js');
const ctx = { window: {} };
vm.runInNewContext(fs.readFileSync(file, 'utf8'), ctx);
const D = ctx.window.BAYESQUIZ;
const problems = [];
const bad = m => problems.push(m);

const QM = Object.fromEntries(D.questions.map(q => [q.id, q]));
if (Object.keys(QM).length !== D.questions.length) bad('duplicate question ids');
const partIds = new Set(D.parts.map(p => p.id));
const churchIds = new Set(D.churches.map(c => c.id));
for (const q of D.questions) {
  if (!partIds.has(q.part)) bad(q.id + ': unknown part ' + q.part);
  if (new Set(q.options.map(o => o.k)).size !== q.options.length) bad(q.id + ': duplicate option keys');
  if (q.soc) { for (const o of q.options) for (const c of Object.keys(o.votes || {})) if (!churchIds.has(c)) bad(q.id + ': votes for unknown church ' + c); continue; }
  for (const o of q.options) if (!q.cases || !q.cases[o.k]) bad(q.id + ': no case for option ' + o.k);
  for (const k of Object.keys(q.cases || {})) if (!q.options.some(o => o.k === k)) bad(q.id + ': case for unknown option ' + k);
}
for (const id of D.good) if (!QM[id] || !QM[id].good) bad('good: ' + id + ' is not a facet question');
const radix = D.good.map(id => new Set(QM[id].options.map(o => o.g).filter(Boolean)).size);
if (radix.reduce((a, b) => a * b, 1) !== 46656) bad('Good’s facets multiply to ' + radix.reduce((a, b) => a * b, 1) + ', not 46656');

function validCode(q, code) {
  if (q.multi) return code && typeof code === 'object' && Object.keys(code).length > 0 && Object.entries(code).every(([k, v]) => q.options.some(o => o.k === k) && [2, 1, -1, -2].includes(v));
  return typeof code === 'string' && code.split('+').every(p => q.options.some(o => o.k === p.replace(/^~/, '')));
}
if (new Set(D.kinds.map(k => k.id)).size !== D.kinds.length) bad('duplicate kind ids');
for (const k of D.kinds) {
  for (const f of ['name', 'short', 'adj', 'dates', 'tag', 'blurb']) if (!k[f]) bad(k.id + ': missing ' + f);
  for (const [qid, cell] of Object.entries(k.answers)) {
    const q = QM[qid];
    if (!q) { bad(k.id + ': unknown question ' + qid); continue; }
    if (q.soc) bad(k.id + ': answers a sociological question, ' + qid);
    if (!Array.isArray(cell) || !validCode(q, cell[0])) bad(k.id + '.' + qid + ': bad answer ' + JSON.stringify(cell && cell[0]));
    if (!cell[1] || cell[1].length < 20) bad(k.id + '.' + qid + ': no reason given');
  }
}

// The tree.
const nodes = {};
(function walk(n, trail) {
  nodes[n.id] = trail.concat(n.id);
  for (const c of n.children || []) {
    if (!c.when) bad('tree: ' + c.id + ' has no condition');
    else if (!c.when.otherwise) {
      if (!QM[c.when.q]) bad('tree: ' + c.id + ' asks unknown question ' + c.when.q);
      else for (const o of c.when.in) if (!QM[c.when.q].options.some(x => x.k === o)) bad('tree: ' + c.id + ' names unknown option ' + c.when.q + '.' + o);
    }
    walk(c, nodes[n.id]);
  }
})(D.tree, []);
function route(answers) {
  let node = D.tree, pending = null;
  const trail = [node.id];
  while (node.children) {
    let next = null; pending = null;
    for (const c of node.children) {
      if (c.when.otherwise) { next = c; break; }
      const a = answers[c.when.q];
      if (!a) { pending = c.when.q; break; }
      if (c.when.in.includes(String(a[0]).split('+')[0].replace(/^~/, ''))) { next = c; break; }
    }
    if (!next) break;
    node = next; trail.push(node.id);
  }
  return { trail, pending };
}
const lines = [];
for (const k of D.kinds) {
  const home = D.homes[k.id];
  if (!home || !nodes[home]) { bad(k.id + ': no home on the tree'); continue; }
  const want = nodes[home], got = route(k.answers);
  const onTheWay = got.trail.every((x, i) => want[i] === x);
  const there = got.trail.length === want.length && onTheWay;
  if (!onTheWay) bad(k.id + ': its answers lead to ' + got.trail.join(' > ') + ', but its home is ' + home);
  lines.push((there ? 'arrives  ' : onTheWay ? 'on the way' : 'CONFLICT ').padEnd(11) + k.id.padEnd(14) + got.trail.slice(1).join(' > ') + (there ? '' : '   (home: ' + home + (got.pending ? '; no view on ' + got.pending : '') + ')'));
}
// The prior.
const P = D.prior || {};
for (const [id, w] of Object.entries(P.tilt || {})) { if (!nodes[id]) bad('prior: tilt on unknown tree node ' + id); if (!(w > 0)) bad('prior: tilt on ' + id + ' must be positive'); }
if (P.fidelity != null && !(P.fidelity > 0 && P.fidelity <= 1)) bad('prior: fidelity must be in (0, 1]');
for (const g of P.groups || []) for (const id of g.under || []) if (!nodes[id]) bad('prior: group ' + g.name + ' names unknown tree node ' + id);
if (P.groups && !P.groups.some(g => g.rest)) bad('prior: no group takes the rest');
if (P.groups && P.none && !P.groups.some(g => g.none)) bad('prior: no group for none of the above');
for (const id of Object.keys(D.homes)) if (!D.kinds.some(k => k.id === id)) bad('home given for unknown kind ' + id);
for (const [k, c] of Object.entries(D.kindChurch)) { if (!D.kinds.some(x => x.id === k)) bad('church given for unknown kind ' + k); if (!churchIds.has(c)) bad('unknown church ' + c); }
for (const [a, b] of D.descent.concat(D.influence)) if (!churchIds.has(a) || !churchIds.has(b)) bad('line between unknown churches ' + a + ', ' + b);
// The chart's popups need both texts for every church.
for (const [field, what] of [['churchWho', 'who is in it'], ['churchNotes', 'what it holds']]) {
  for (const id of churchIds) if (!(D[field] || {})[id]) bad('church ' + id + ': nothing in ' + field + ' on ' + what);
  for (const id of Object.keys(D[field] || {})) if (!churchIds.has(id)) bad(field + ' for unknown church ' + id);
}

if (process.argv[2] === 'matrix') {
  for (const q of D.questions) {
    if (q.soc) continue;
    const holders = D.kinds.filter(k => k.answers[q.id]);
    console.log('\n' + q.id + ' (' + holders.length + ')');
    for (const o of q.options) {
      const hs = [];
      for (const k of holders) {
        const c = k.answers[q.id][0];
        if (q.multi) { if (c[o.k] != null) hs.push((c[o.k] > 0 ? '+' : '-') + (Math.abs(c[o.k]) === 1 ? '~' : '') + k.id); }
        else for (const p of c.split('+')) if (p.replace(/^~/, '') === o.k) hs.push((p[0] === '~' ? '~' : '') + k.id);
      }
      console.log('  ' + o.k.padEnd(22) + hs.join(' '));
    }
  }
  console.log('');
}
const cells = D.kinds.reduce((s, k) => s + Object.keys(k.answers).length, 0);
console.log(lines.join('\n'));
console.log('\n' + D.questions.length + ' questions (' + D.questions.filter(q => !q.soc).length + ' doctrinal), ' + D.kinds.length + ' kinds, ' + cells + ' attributed positions.');
console.log(problems.length ? problems.length + ' problem' + (problems.length === 1 ? '' : 's') + ':\n  ' + problems.join('\n  ') : 'No problems.');
process.exit(problems.length ? 1 : 0);
