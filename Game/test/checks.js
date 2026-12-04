// Automatic checks shared by run.js and themes.js.
'use strict';
// ---------- automatic checks: failures detectable by rule ----------
const UNIT = /\b\d+(?:\.\d+)?\s*(?:k|m|M|G|µ|u|n)?(?:V|A|W|Pa|N|J|Hz|°C|K|mol|g|L|m|s|%|mm|cm|km|kg)\b(?![a-z])/;
function subjectOf(q) {
  const m = q.match(/^(?:In your own words, )?(?:what (?:is|are) |what (?:does|do) |explain what |describe |compare )(.+?)(?: do| is| are|\?|\.|:|, and| and why)/i);
  return m ? m[1] : '';
}
function autoChecks(q, all) {
  const out = [], s = subjectOf(q.q), text = q.q + ' ' + q.ideal;
  if (/https?|www\.|\.(com|org|net|jpe?g|png|svg|gif|pdf)\b/i.test(text)) out.push('link or file name');
  if (/\b(blueprint question|slide \d|what is source|image credit|figure \d)/i.test(text) || /22 V Reality/i.test(q.q)) out.push('known junk (regression)');
  if (s && (/(^|\s)\d/.test(s) || UNIT.test(s))) out.push('number/unit as subject: ' + s);
  if (s && /\b(lecture|week|slide|figure|source|credit|case|practice|problem|ex)\b/i.test(s)) out.push('slide furniture as subject: ' + s);
  if (!q.mc && q.kind !== 'cloze') {
    if (/[·•]|\?\?|\s[-–]\s.*\s[-–]\s/.test(q.ideal)) out.push('fragment-list ideal');
    if (q.ideal.split(/\s+/).length < 5) out.push('ideal too short');
  }
  for (const p of q.points || []) {
    const w = p.split(/\s+/);
    if (new Set(w).size < w.length) out.push('repeated word in key idea: ' + p);
    if (w.some(x => x.length === 1 && !/^[0-9A-Z]$/.test(x)) || /^\d/.test(p) || UNIT.test(p)) out.push('broken key idea: ' + p);
  }
  if (/\s{2,}|\b(\w+) \1\b/i.test(q.q)) out.push('doubled word or spacing');
  if (q.mc) {
    if (new Set(q.options.map(o => o.toLowerCase())).size !== q.options.length) out.push('duplicate MC options');
    if (!(q.answer >= 0 && q.answer < q.options.length)) out.push('bad MC answer index');
    if (q.options.some(o => /https?|www\.|\d+\s*(V|Pa)\b/.test(o))) out.push('junk MC option');
    { const up = o => /^[A-Z]/.test(o), a = q.options[q.answer], others = q.options.filter((_, i) => i !== q.answer);
      if (others.every(o => up(o) !== up(a))) out.push('MC answer given away by capitalisation'); }
  }
  if (all.filter(x => x.q === q.q).length > 1) out.push('duplicate question');
  return out;
}

module.exports = { autoChecks, subjectOf, UNIT };
