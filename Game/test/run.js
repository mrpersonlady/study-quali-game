// Study Quali engine tests.
//   node test/run.js                 summary + automatic checks + marking tests
//   node test/run.js --print         also print every question
//   node test/run.js --dump out.json write every generated question (for labelling)
//   node test/run.js --pit path.js   test another copy of the engine
'use strict';
const fs = require('fs'), path = require('path');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const Pit = require(path.resolve(opt('--pit') || path.join(__dirname, '..', 'public', 'pit.js')));
const FIX = path.join(__dirname, 'fixtures');
const keyOf = q => q.q + ' | ' + (q.points || []).join(' / ') + (q.options ? ' | ' + q.options.join(' / ') : '');
const LABELS = fs.existsSync(path.join(FIX, 'labels.json')) ? JSON.parse(fs.readFileSync(path.join(FIX, 'labels.json'), 'utf8')) : {};
const files = fs.readdirSync(FIX).filter(f => f.endsWith('.txt')).sort();
const CONFIGS = [];
for (const diff of [1, 3, 5]) for (const fmtv of ['written', 'mc']) CONFIGS.push({ n: 10, diff, fmtv, mode: 'mixed', seed: 40 + diff });

const { autoChecks } = require('./checks');

// ---------- generate ----------
const rows = []; const perFix = {}; let tGen = 0;
for (const f of files) {
  const notes = fs.readFileSync(path.join(FIX, f), 'utf8');
  perFix[f] = { gen: 0, auto: 0, lab: 0, pass: 0, unjudged: 0, slides: /slides/.test(f) };
  for (const c of CONFIGS) {
    let qs = [];
    const t0 = Date.now();
    try { qs = Pit.makeQuestions(notes, c); } catch (e) { qs = []; }
    tGen += Date.now() - t0;
    qs.forEach(q => {
      const fails = autoChecks(q, qs);
      const lab = LABELS[keyOf(q)];
      rows.push({ key: keyOf(q), fixture: f, diff: c.diff, fmtv: c.fmtv, kind: q.kind, q: q.q, ideal: q.ideal, points: q.points || [], options: q.options, answer: q.answer, auto: fails, label: lab });
    });
  }
}
// unique questions per fixture (the same question appears at several settings)
const uniq = new Map();
for (const r of rows) { const k = r.fixture + '|' + r.q; if (!uniq.has(k)) uniq.set(k, r); }
for (const r of uniq.values()) {
  const s = perFix[r.fixture]; s.gen++;
  if (r.auto.length) s.auto++;
  const ok = r.auto.length === 0 && (r.label ? r.label.pass : null);
  if (r.label || r.auto.length) { s.lab++; if (ok) s.pass++; } else s.unjudged++;
}

if (opt('--print')) {
  for (const r of uniq.values()) {
    console.log(`\n[${r.fixture} d${r.diff} ${r.kind}] ${r.q}` + (r.auto.length ? '   <-- AUTO FAIL: ' + r.auto.join('; ') : '') + (r.label ? (r.label.pass ? '   (labelled pass)' : '   (labelled FAIL: ' + r.label.reason + ')') : ''));
    if (r.options) console.log('    options: ' + r.options.join(' | ') + '   (answer ' + (r.answer + 1) + ')');
    else console.log('    ideal:  ' + r.ideal + '\n    points: ' + r.points.join(' / '));
  }
}
if (opt('--dump')) fs.writeFileSync(opt('--dump'), JSON.stringify([...uniq.values()], null, 1));

// ---------- summary ----------
console.log('\nQUESTION QUALITY (unique questions per fixture)');
console.log('fixture'.padEnd(30) + 'gen  autoFail  judged  pass  unjudged  pass%');
let G = 0, J = 0, P = 0, SJ = 0, SP = 0, A = 0;
for (const [f, s] of Object.entries(perFix)) {
  G += s.gen; J += s.lab; P += s.pass; A += s.auto; if (s.slides) { SJ += s.lab; SP += s.pass; }
  console.log(f.padEnd(30) + String(s.gen).padStart(3) + String(s.auto).padStart(10) + String(s.lab).padStart(8) + String(s.pass).padStart(6) + String(s.unjudged).padStart(10) + (s.lab ? String(Math.round(100 * s.pass / s.lab)).padStart(7) + '%' : '      -'));
}
console.log(`\nTOTAL unique questions ${G}, automatic failures ${A}, judged ${J}, passed ${P} (${J ? Math.round(100 * P / J) : 0}%), messy slides ${SJ ? Math.round(100 * SP / SJ) : 0}%`);
const empty = Object.entries(perFix).filter(([, s]) => !s.gen).map(([f]) => f);
if (empty.length) console.log('No questions at all for: ' + empty.join(', '));

// ---------- marking tests (difficulty 2 unless stated) ----------
const econ = fs.readFileSync(path.join(FIX, '01_econ_prose.txt'), 'utf8'); Pit.setCorpus(Pit.corpus(econ));
const MQ = {
  floor: { kind: 'explain', q: 'In your own words, what is a price floor?', ideal: 'A price floor is a legal minimum price; if set above equilibrium it leads to a surplus.', core: 'a legal minimum price; if set above equilibrium it leads to a surplus', points: ['legal minimum price', 'surplus'], diff: 2 },
  why: { kind: 'why', q: 'Explain why as price rises, quantity demanded falls.', ideal: 'As price rises, quantity demanded falls because consumers substitute toward cheaper goods.', core: 'consumers substitute toward cheaper goods', points: ['cheaper goods', 'consumers substitute'], diff: 2 },
  whatif: { kind: 'whatif', q: 'What happens if a price ceiling is set below equilibrium?', ideal: 'If a price ceiling is set below equilibrium, it causes a shortage.', core: 'it causes a shortage', points: ['shortage'], diff: 2 },
};
const MT = [
  ['own words', 'floor', "It's the lowest price the government allows, so if it's above equilibrium you get a surplus.", 85, 100],
  ['own words', 'why', 'Because people switch to cheaper alternatives when prices go up.', 85, 100],
  ['own words', 'whatif', 'Demand is higher than supply so there is not enough of the good.', 85, 100],
  ['short correct', 'floor', 'a minimum price set by law', 60, 80],
  ['short correct', 'whatif', 'There will be a shortage.', 60, 100],
  ['half right', 'floor', 'the lowest price allowed', 45, 70],
  ['half right', 'why', 'because people have less money', 45, 70],
  ['wrong/opposite', 'floor', 'a maximum price that causes a shortage', 0, 20],
  ['wrong/opposite', 'why', 'because producers make more', 0, 20],
  ['wrong/opposite', 'whatif', 'a surplus happens', 0, 20],
  ['empty', 'floor', '', 0, 0],
  ['i dont know', 'floor', 'i dont know', 0, 0],
  ['i dont know', 'why', "I don't know", 0, 0],
];
console.log('\nMARKING TESTS');
let mFail = 0;
for (const [lbl, k, a, lo, hi] of MT) {
  const s = Pit.grade(MQ[k], a).score, ok = s >= lo - 10 && s <= hi + 10;
  if (!ok) mFail++;
  console.log((ok ? ' ok  ' : ' FAIL') + ` ${String(s).padStart(3)} (want ${lo}-${hi}) ${lbl.padEnd(15)} ${k.padEnd(7)} "${a}"`);
}

// ---------- enough questions: asking for 6 must give at least 4 at every difficulty ----------
let cFail = 0;
for (const f of files) { const notes = fs.readFileSync(path.join(FIX, f), 'utf8');
  for (const diff of [1, 2, 3, 4, 5]) { let k = 0; try { k = Pit.makeQuestions(notes, { n: 6, diff, fmtv: 'written', mode: 'mixed', seed: 7 }).length; } catch (e) { k = 0; }
    if (k < 4) { cFail++; console.log(`TOO FEW: ${f} diff ${diff} gave ${k} of 6`); } } }
// the player picks the count: big sets must come back full
for (const f of files) { const notes = fs.readFileSync(path.join(FIX, f), 'utf8');
  for (const n of [30, 50]) for (const fmtv of ['written', 'mc', 'mix']) { let got = 0; try { got = Pit.makeQuestions(notes, { n, diff: 3, fmtv, mode: 'mixed', seed: 7 }).length; } catch (e) {}
    if (got !== n) { cFail++; console.log(`  BIG COUNT ${f} n=${n} ${fmtv}: ${got}`); } } }
console.log(`\nCOUNT CHECK ${cFail ? cFail + ' failures' : 'ok (at least 4 of 6 at every difficulty, and exactly 30 / 50 when asked)'}`);

// ---------- speed ----------
let big = ''; while (big.length < 100000) for (const f of files) big += fs.readFileSync(path.join(FIX, f), 'utf8') + '\n';
big = big.slice(0, 100000);
const t0 = Date.now(); Pit.makeQuestions(big, { n: 20, diff: 3, fmtv: 'mix', mode: 'mixed', seed: 1 }); const ms = Date.now() - t0;
console.log(`\nSPEED makeQuestions on 100,000 characters: ${ms} ms ${ms < 1000 ? 'ok' : 'TOO SLOW'}`);
console.log(`\nRESULT automatic failures ${A}, marking failures ${mFail}, too-few failures ${cFail}${ms >= 1000 ? ', too slow' : ''}`);
process.exitCode = A || mFail || cFail || ms >= 1000 ? 1 : 0;
