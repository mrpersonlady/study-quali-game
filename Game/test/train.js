// Fits the question-quality scorer used by public/pit.js.
// Logistic regression (L2, batch gradient descent) on hand labels.
//   train: test/fixtures/labels.json + test/lectures/labels.json        (tuning notes and lectures)
//   test:  test/heldout/labels.json + test/lectures_heldout/labels*.json (notes the rules were not tuned on)
// Usage: node test/train.js [--write]   (--write pastes the weights into pit.js)
const fs = require('fs'), path = require('path');
const PIT = path.join(__dirname, '..', 'public', 'pit.js');
const Pit = require(PIT);

const load = f => { const j = JSON.parse(fs.readFileSync(f, 'utf8')); return Array.isArray(j) ? j : Object.values(j); };
const asQ = l => ({ kind: l.kind, q: l.q, ideal: l.ideal || '', points: l.points || [], options: l.options, mc: !!(l.options && l.options.length), broad: l.kind === 'theme' || l.scope === 'THEME', nslides: l.scope === 'THEME' ? 2 : 1, diff: 3 });
const prep = rows => rows.filter(l => l.q).map(l => ({ x: Pit._qfeat(asQ(l)), y: l.pass ? 1 : 0, l }));

const ex = f => fs.existsSync(f) ? load(f) : [];
const train = prep([...ex(path.join(__dirname, 'fixtures', 'labels.json')), ...ex(path.join(__dirname, 'lectures', 'labels.json'))]);
const test = prep([...ex(path.join(__dirname, 'heldout', 'labels.json')), ...ex(path.join(__dirname, 'lectures_heldout', 'labels_round1.json')), ...ex(path.join(__dirname, 'lectures_heldout', 'labels.json'))].map(l => Object.assign({ engine: l.engine || (l.lecture ? 'lecture' : 'notes') }, l)));

const D = train[0].x.length, sig = z => 1 / (1 + Math.exp(-z));
const pos = train.filter(r => r.y).length, neg = train.length - pos;
// balance classes so the few failures are not drowned out
const cw = y => y ? train.length / (2 * pos) : train.length / (2 * neg);
let w = new Array(D).fill(0);
const lr = 0.5, l2 = 0.01;
for (let it = 0; it < 4000; it++) {
  const g = new Array(D).fill(0);
  for (const r of train) { const p = sig(r.x.reduce((a, v, i) => a + v * w[i], 0)); const e = (p - r.y) * cw(r.y); for (let i = 0; i < D; i++) g[i] += e * r.x[i]; }
  for (let i = 0; i < D; i++) w[i] -= lr * (g[i] / train.length + (i ? l2 * w[i] : 0));
}
w = w.map(v => +v.toFixed(3));

const score = r => sig(r.x.reduce((a, v, i) => a + v * w[i], 0));
function report(name, rows, thr) {
  // "kept" = scorer says the question is good enough to ask
  let tp = 0, fp = 0, fn = 0, tn = 0;
  for (const r of rows) { const keep = score(r) >= thr; if (keep && r.y) tp++; else if (keep) fp++; else if (r.y) fn++; else tn++; }
  const prec = tp / Math.max(1, tp + fp), rec = tp / Math.max(1, tp + fn), badCaught = tn / Math.max(1, tn + fp);
  console.log(`${name.padEnd(9)} n=${rows.length} good=${tp + fn} bad=${tn + fp} | precision(kept are good) ${(100 * prec).toFixed(0)}%  recall(good kept) ${(100 * rec).toFixed(0)}%  bad filtered ${tn}/${tn + fp} (${(100 * badCaught).toFixed(0)}%)`);
}
const THR = +(process.env.THR || 0.5);
console.log('weights', JSON.stringify(w));
report('train', train, THR);
report('held-out', test, THR);
for (const e of [...new Set(test.map(r => r.l.engine))]) report(' ' + e, test.filter(r => r.l.engine === e), THR);

if (process.argv.includes('--write')) {
  const src = fs.readFileSync(PIT, 'utf8');
  const out = src.replace(/\/\*QW\*\/[\s\S]*?\/\*QW\*\//, '/*QW*/' + JSON.stringify(w) + '/*QW*/');
  fs.writeFileSync(PIT, out);
  console.log('weights written to public/pit.js');
}
