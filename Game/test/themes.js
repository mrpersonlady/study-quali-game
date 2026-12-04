// Theme-level tests: does the engine ask about the big ideas of a lecture, or only slide details?
//   node test/themes.js                       tuning lectures (test/lectures)
//   node test/themes.js --heldout             held-out lectures (test/lectures_heldout)
//   node test/themes.js --print               print every unique question with its scope
//   node test/themes.js --unlabelled          print only questions that have no pass/fail label yet
//   node test/themes.js --dump out.json       write unique questions (for labelling)
//   node test/themes.js --pit path.js         test another copy of the engine
//
// Each lecture has a gold file <name>.themes.json, written BEFORE the engine was run on it:
//   themes[].keys  words that name a main theme      core[]  important concepts      trivia[]  details not worth studying
// Scope of a question (decided from the gold file and the lecture text, not by the engine):
//   TRIVIA  the question is about a trivia item or a bare number
//   THEME   it is about a theme/core concept AND its model answer draws on 2+ slides
//   CORE    it is about a theme/core concept, answer from one slide
//   DETAIL  anything else (a narrow fact or mechanism)
'use strict';
const fs = require('fs'), path = require('path');
const { autoChecks } = require('./checks');
const args = process.argv.slice(2);
const opt = k => { const i = args.indexOf(k); return i < 0 ? null : (args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : true); };
const Pit = require(path.resolve(opt('--pit') || path.join(__dirname, '..', 'public', 'pit.js')));
const DIR = path.join(__dirname, opt('--heldout') ? 'lectures_heldout' : 'lectures');
const LABF = path.join(DIR, 'labels.json');
const LABELS = fs.existsSync(LABF) ? JSON.parse(fs.readFileSync(LABF, 'utf8')) : {};
const keyOf = q => q.q + ' | ' + (q.points || []).join(' / ') + (q.options ? ' | ' + [...q.options].sort().join(' / ') : '');
const SAMPLE = r => r.seed === 101 && (r.diff === 1 || r.diff === 3 || r.diff === 5); // hand-labelled quality sample
const SEEDS = [101, 202, 303], DIFFS = [1, 2, 3, 4, 5], FMTS = ['written', 'mc'];

// ---------- text matching ----------
const STOPW = new Set('a an the of and or to in on for with by as is are be at from into its it that this these those how what why which who when do does'.split(' '));
const norm = t => String(t || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[‘’]/g, "'").replace(/[‐-―−]/g, '-').replace(/×/g, 'x');
const toks = t => norm(t).split(/[^a-z0-9+']+/).map(w => w.replace(/'s$|'/g, '')).filter(w => w && !STOPW.has(w));
const stems = t => toks(t).map(w => Pit._stem(w));
function hasKey(text, key) {
  const k = norm(key).trim(), n = norm(text);
  if (/[0-9$%]/.test(k) || /[^a-z0-9\s'-]/.test(k)) return n.includes(k);              // numbers, symbols: literal
  if (k.replace(/[^a-z]/g, '').length <= 4 && !/\s/.test(k)) return new RegExp('(^|[^a-z0-9])' + k.replace(/[-]/g, '\\-') + 's?([^a-z0-9]|$)').test(n);
  const have = new Set(stems(text)), need = stems(k);
  return need.length > 0 && need.every(s => have.has(s));
}
const anyKey = (text, keys) => keys.some(k => hasKey(text, k));

// ---------- lectures ----------
const lectures = fs.readdirSync(DIR).filter(f => f.endsWith('.txt')).sort().map(f => {
  const text = fs.readFileSync(path.join(DIR, f), 'utf8');
  const gold = JSON.parse(fs.readFileSync(path.join(DIR, f.replace(/\.txt$/, '.themes.json')), 'utf8'));
  const slides = text.split(/\n[ \t]*\n/).map(s => new Set(stems(s).filter(x => x.length >= 3)));
  // acronyms defined in the notes ("Net primary production (NPP)") count as the long name
  const add = [];
  for (const m of text.matchAll(/([A-Za-z][A-Za-z -]{3,60}?)\s*\(([A-Z][A-Za-z0-9]{1,6})\)/g)) {
    const long = m[1].trim().toLowerCase(), ac = m[2].toLowerCase();
    const hit = k => long.endsWith(norm(k)) || norm(k) === long;
    [gold.core || [], ...gold.themes.map(t => t.keys)].forEach(list => { if (list.some(hit) && !list.includes(ac)) add.push([list, ac]); });
  }
  add.forEach(([list, ac]) => list.push(ac));
  return { f, text, gold, slides };
});

function sourceSlides(L, ideal) {
  const out = new Set();
  String(ideal || '').split(/(?<=[.!?;])\s+/).forEach(s => {
    const st = [...new Set(stems(s).filter(x => x.length >= 3))]; if (st.length < 3) return;
    let best = -1, bi = -1;
    L.slides.forEach((sl, i) => { const sc = st.filter(x => sl.has(x)).length / st.length; if (sc > best) { best = sc; bi = i; } });
    if (best >= 0.6) out.add(bi);
  });
  return out;
}
function subjectText(q) {
  const base = q.q.replace(/[“"][^”"]*[”"]/g, ' ').replace(/_____/g, ' ');
  if (/^Which key term completes this/.test(q.q)) return q.mc ? q.options[q.answer] || '' : q.ideal; // fill-in: the answer is the subject
  return q.mc ? base + ' ' + (q.options[q.answer] || '') : base;
}
function scopeOf(L, q) {
  const subj = subjectText(q), g = L.gold;
  const nsl = sourceSlides(L, q.ideal).size;
  const themeKeys = g.themes.flatMap(t => t.keys), coreKeys = g.core || [];
  if (anyKey(subj, g.trivia || []) || /(^|[\s(])\d+(?:[.,]\d+)?%?(?=[\s).,?]|$)/.test(subj)) return { scope: 'TRIVIA', nsl };
  const important = anyKey(subj, themeKeys) || anyKey(subj, coreKeys);
  if (important && nsl >= 2) return { scope: 'THEME', nsl };
  if (important) return { scope: 'CORE', nsl };
  return { scope: 'DETAIL', nsl };
}

// ---------- generate ----------
const rows = []; const perDiff = {}; const perLec = {}; let tGen = 0;
for (const d of DIFFS) perDiff[d] = { n: 0, THEME: 0, CORE: 0, DETAIL: 0, TRIVIA: 0, multi: 0, cov: 0, sets: 0, empty: 0 };
for (const L of lectures) {
  perLec[L.f] = { d1: { n: 0, THEME: 0, cov: 0, sets: 0 }, d5: { n: 0, THEME: 0, TRIVIA: 0 } };
  for (const diff of DIFFS) for (const fmtv of FMTS) for (const seed of SEEDS) {
    let qs = []; const t0 = Date.now();
    try { qs = Pit.makeQuestions(L.text, { n: 10, diff, fmtv, mode: 'mixed', seed }); } catch (e) { qs = []; }
    tGen += Date.now() - t0;
    const P = perDiff[diff]; P.sets++; if (!qs.length) P.empty++;
    const covered = new Set();
    qs.forEach(q => {
      const sc = scopeOf(L, q), fails = autoChecks(q, qs);
      P.n++; P[sc.scope]++; if (sc.nsl >= 2) P.multi++;
      if (sc.scope === 'THEME' || sc.scope === 'CORE') L.gold.themes.forEach((t, i) => { if (anyKey(subjectText(q), t.keys)) covered.add(i); });
      if (diff === 1) { perLec[L.f].d1.n++; if (sc.scope === 'THEME') perLec[L.f].d1.THEME++; }
      if (diff === 5) { perLec[L.f].d5.n++; if (sc.scope === 'THEME') perLec[L.f].d5.THEME++; if (sc.scope === 'TRIVIA') perLec[L.f].d5.TRIVIA++; }
      rows.push({ key: keyOf(q), lecture: L.f, messy: !!L.gold.messy, diff, fmtv, seed, kind: q.kind, q: q.q, ideal: q.ideal, points: q.points || [], options: q.options, answer: q.answer, scope: sc.scope, nsl: sc.nsl, auto: fails, label: LABELS[keyOf(q)] });
    });
    const cov = covered.size / L.gold.themes.length; P.cov += cov;
    if (diff === 1) { perLec[L.f].d1.cov += cov; perLec[L.f].d1.sets++; }
  }
}

// unique questions in the quality sample (seed 101, diff 1/3/5, both formats), counted once
const uniq = new Map();
for (const r of rows.filter(SAMPLE)) { const k = r.lecture + '|' + r.key; if (!uniq.has(k)) uniq.set(k, Object.assign({ diffs: new Set() }, r)); uniq.get(k).diffs.add(r.diff); }
const U = [...uniq.values()];
if (opt('--print') || opt('--unlabelled')) {
  for (const r of U) {
    if (opt('--unlabelled') && (r.label || r.auto.length)) continue;
    console.log(`\n[${r.lecture.slice(0, 3)} d${[...r.diffs].join('')} ${r.kind} ${r.scope}/${r.nsl}] ${r.q}` + (r.auto.length ? '   <-- AUTO FAIL: ' + r.auto.join('; ') : '') + (r.label ? (r.label.pass ? '  (pass)' : '  (FAIL: ' + r.label.reason + ')') : ''));
    if (r.options) console.log('   options: ' + r.options.join(' | ') + '  (answer ' + (r.answer + 1) + ')');
    else console.log('   ideal: ' + r.ideal + '\n   points: ' + r.points.join(' / '));
  }
}
if (opt('--dump')) fs.writeFileSync(opt('--dump'), JSON.stringify(U.map(r => Object.assign({}, r, { diffs: [...r.diffs] })), null, 1));

// ---------- report ----------
const pct = (a, b) => b ? Math.round(100 * a / b) : 0;
console.log(`\nTHEME TESTS on ${path.basename(DIR)} (${lectures.length} lectures, ${SEEDS.length} seeds x ${FMTS.length} formats x 10 questions per difficulty)`);
console.log('diff  qs   THEME  CORE  DETAIL  TRIVIA  multi-slide  coverage  empty-sets');
for (const d of DIFFS) {
  const P = perDiff[d];
  console.log(`${String(d).padStart(3)} ${String(P.n).padStart(4)}   ${String(pct(P.THEME, P.n)).padStart(4)}%  ${String(pct(P.CORE, P.n)).padStart(3)}%  ${String(pct(P.DETAIL, P.n)).padStart(5)}%  ${String(pct(P.TRIVIA, P.n)).padStart(5)}%  ${String(pct(P.multi, P.n)).padStart(9)}%  ${String(Math.round(100 * P.cov / P.sets)).padStart(7)}%  ${P.empty}`);
}
console.log('\nper lecture         d1 THEME  d1 coverage  d5 THEME  d5 TRIVIA');
for (const [f, s] of Object.entries(perLec)) console.log(f.slice(0, 22).padEnd(22) + String(pct(s.d1.THEME, s.d1.n)).padStart(6) + '%' + String(Math.round(100 * s.d1.cov / Math.max(1, s.d1.sets))).padStart(11) + '%' + String(pct(s.d5.THEME, s.d5.n)).padStart(10) + '%' + String(pct(s.d5.TRIVIA, s.d5.n)).padStart(10) + '%');

// quality (well-formed & answerable): automatic checks + hand labels
let J = 0, Pq = 0, MJ = 0, MP = 0, A = 0, UJ = 0;
for (const r of U) {
  if (r.auto.length) A++;
  if (!r.label && !r.auto.length) { UJ++; continue; }
  const ok = !r.auto.length && r.label && r.label.pass;
  J++; if (ok) Pq++; if (r.messy) { MJ++; if (ok) MP++; }
}
console.log(`\nQUALITY unique ${U.length}, automatic failures ${A}, judged ${J}, pass ${pct(Pq, J)}%, messy ${pct(MP, MJ)}%, unlabelled ${UJ}`);

// ---------- marking tests for big-picture questions ----------
const MT_FILE = path.join(__dirname, 'lectures', 'L1_bio_respiration.txt');
Pit.setCorpus(Pit.corpus(fs.readFileSync(MT_FILE, 'utf8')));
const TQ = {
  ferm: { kind: 'theme', broad: true, q: 'Explain the main idea of fermentation.', diff: 1,
    ideal: 'Fermentation regenerates NAD+ so glycolysis can continue. Fermentation produces only 2 ATP per glucose, from glycolysis. Aerobic respiration produces far more ATP than fermentation because it fully oxidizes glucose. Without oxygen, cells use fermentation, which yields much less ATP.',
    points: ['regenerates NAD+', 'glycolysis can continue', 'without oxygen', 'much less ATP', 'fully oxidizes glucose'] },
  etc: { kind: 'relate', broad: true, q: 'How is the electron transport chain related to oxygen?', diff: 3,
    ideal: 'Electrons from NADH and FADH2 move down the chain, releasing energy. Oxygen accepts electrons at the end of the chain and combines with H+ to form water. Without oxygen, electrons cannot leave the chain, so the chain stops and NADH cannot be recycled.',
    points: ['oxygen accepts electrons', 'end of the chain', 'form water', 'chain stops'] },
};
TQ.etc.core = TQ.etc.ideal; TQ.ferm.core = TQ.ferm.ideal;
const TMT = [
  ['big picture, own words', 'ferm', "When there's no oxygen, cells switch to fermentation. It recycles NAD+ so glycolysis can keep making a little ATP, but it gives far less energy than aerobic respiration.", 80, 100],
  ['thin but correct', 'ferm', 'It lets cells make ATP without oxygen but gives less ATP.', 50, 75],
  ['one narrow detail', 'ferm', 'Fermentation produces only 2 ATP per glucose.', 25, 50],
  ['wrong', 'ferm', 'Fermentation needs oxygen and makes more ATP than aerobic respiration.', 0, 20],
  ['empty', 'ferm', '', 0, 0],
  ['i dont know', 'ferm', "I don't know", 0, 0],
  ['big picture, own words', 'etc', 'Oxygen is the final electron acceptor at the end of the chain; it takes the electrons and forms water. Without it the chain backs up and stops, so no more ATP is made.', 80, 100],
  ['thin but correct', 'etc', 'Oxygen accepts the electrons at the end of the chain.', 50, 75],
  ['one narrow detail', 'etc', 'Water is formed.', 25, 50],
  ['wrong', 'etc', 'Glucose is split into pyruvate in the cytoplasm.', 0, 20],
  ['empty', 'etc', '', 0, 0],
];
console.log('\nMARKING TESTS (big-picture questions, within 10 points of the range)');
let mFail = 0;
for (const [lbl, k, a, lo, hi] of TMT) {
  const sc = Pit.grade(TQ[k], a).score, ok = sc >= lo - 10 && sc <= hi + 10; if (!ok) mFail++;
  console.log((ok ? ' ok  ' : ' FAIL') + ` ${String(sc).padStart(3)} (want ${lo}-${hi}) ${lbl.padEnd(24)} ${k.padEnd(5)} "${a.slice(0, 70)}"`);
}

// ---------- targets ----------
const T = [], g = (d, k) => pct(perDiff[d][k], perDiff[d].n), gc = d => Math.round(100 * perDiff[d].cov / perDiff[d].sets);
for (const d of [1, 2]) {
  T.push([`d${d} THEME >= 60%`, g(d, 'THEME') >= 60]);
  T.push([`d${d} THEME+CORE >= 90%`, g(d, 'THEME') + g(d, 'CORE') >= 90]);
  T.push([`d${d} TRIVIA = 0%`, perDiff[d].TRIVIA === 0]);
  T.push([`d${d} coverage >= 70%`, gc(d) >= 70]);
}
T.push(['d3 THEME >= 40%', g(3, 'THEME') >= 40], ['d3 DETAIL <= 20%', g(3, 'DETAIL') <= 20], ['d3 TRIVIA <= 5%', g(3, 'TRIVIA') <= 5]);
for (const d of [4, 5]) T.push([`d${d} TRIVIA <= 10%`, g(d, 'TRIVIA') <= 10], [`d${d} THEME >= 30%`, g(d, 'THEME') >= 30]);
T.push(['big-picture marking tests', mFail === 0]);
T.push(['quality >= 90%', pct(Pq, J) >= 90], ['messy quality >= 80%', pct(MP, MJ) >= 80], ['no automatic failures', A === 0]);
console.log('\nTARGETS');
let miss = 0; for (const [n, ok] of T) { if (!ok) miss++; console.log((ok ? ' ok   ' : ' MISS ') + n); }
console.log(`\nRESULT ${miss} target(s) missed, ${UJ} unlabelled, generation ${tGen} ms total`);
process.exitCode = miss ? 1 : 0;
