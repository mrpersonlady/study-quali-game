// Study Quali — race server.
// Serves the game, runs live multiplayer races, and marks answers with the built-in engine.
// No dependencies: needs Node.js 18 or newer. Start with:  node server.js
'use strict';
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const Pit = require('./public/pit.js');

const PORT = Number(process.env.PORT) || 3000;
const PUBLIC = path.join(__dirname, 'public');

// ---- limits (protects the server from abuse) ----
const MAX_RACES = Number(process.env.MAX_RACES) || 300;
const MAX_PLAYERS = Number(process.env.MAX_PLAYERS) || 16;
const MAX_BODY = 300 * 1024;        // bytes per request
const MAX_NOTES = 100000;           // characters of notes per race
const COUNTDOWN = 4000, GRACE = 1500;
const REVEAL = Number(process.env.REVEAL_MS) || 12000; // time to watch the cars and read the explanation
const RACE_TTL = 3 * 3600 * 1000;   // races are deleted after 3 hours
const LOBBY_IDLE = 20 * 60 * 1000;  // unstarted races are deleted after 20 minutes idle

const PALETTE = ['#ff3b3b', '#3fa7ff', '#2fd35a', '#ffd23f', '#ff8a3d', '#b14bff', '#ff5fa2', '#00d1c1'];
const races = new Map();        // code -> race
const lobbyClients = new Set(); // SSE responses listening to the lobby

// ---------- helpers ----------
const clean = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
const cleanBlock = (s, n) => String(s == null ? '' : s).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f\u200b-\u200f\u2028-\u202e\u2060-\u206f\ufeff]/g, ' ').slice(0, n);
const clampInt = (v, a, b, d) => { v = Math.round(Number(v)); return Number.isFinite(v) ? Math.min(b, Math.max(a, v)) : d; };
const safeCol = c => (PALETTE.includes(c) ? c : PALETTE[0]);
const token = () => crypto.randomBytes(18).toString('base64url');
const pid = () => crypto.randomBytes(6).toString('hex');
function newCode() {
  const A = 'abcdefghjkmnpqrstuvwxyz23456789';
  for (let t = 0; t < 50; t++) {
    let c = ''; for (let i = 0; i < 5; i++) c += A[crypto.randomInt(A.length)];
    if (!races.has(c)) return c;
  }
  return null;
}
function send(res, status, obj) {
  const body = JSON.stringify(obj);
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store' });
  res.end(body);
}
function readBody(req) {
  return new Promise((resolve, reject) => {
    let size = 0; const chunks = [];
    req.on('data', c => { size += c.length; if (size > MAX_BODY) { reject(Object.assign(new Error('Request too large'), { status: 413 })); req.destroy(); } else chunks.push(c); });
    req.on('end', () => { try { resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {}); } catch (e) { reject(Object.assign(new Error('Bad JSON'), { status: 400 })); } });
    req.on('error', reject);
  });
}
function sse(res) {
  res.writeHead(200, { 'Content-Type': 'text/event-stream; charset=utf-8', 'Cache-Control': 'no-store', Connection: 'keep-alive', 'X-Accel-Buffering': 'no' });
  res.write('retry: 2000\n\n');
}
const push = (res, obj) => { try { res.write('data: ' + JSON.stringify(obj) + '\n\n'); } catch (e) { /* closed */ } };

// ---------- lobby ----------
function lobbyList() {
  const out = [];
  for (const r of races.values()) {
    if (r.status === 'done') continue;
    const host = r.players.get(r.hostId);
    out.push({ code: r.code, title: r.title, n: r.questions.length, secs: r.secs, diff: r.diff, status: r.status,
      host: host ? host.nick : 'Host', col: host ? host.col : PALETTE[0], count: [...r.players.values()].filter(p => p.role !== 'watch').length });
  }
  return out.sort((a, b) => (a.status === b.status ? 0 : a.status === 'lobby' ? -1 : 1)).slice(0, 50);
}
let lobbyTimer = null;
function lobbyChanged() {
  if (lobbyTimer) return;
  lobbyTimer = setTimeout(() => { lobbyTimer = null; const list = lobbyList(); for (const c of lobbyClients) push(c, { races: list }); }, 150);
}

// ---------- races ----------
function publicState(r, viewer) {
  const live = r.status === 'live';
  const q = r.k >= 0 && r.k < r.questions.length ? r.questions[r.k] : null;
  return {
    code: r.code, title: r.title, n: r.questions.length, secs: r.secs, diff: r.diff, status: r.status,
    k: r.k, phase: r.phase, remaining: r.phaseEnds ? Math.max(0, r.phaseEnds - Date.now()) : 0,
    q: live && q && (r.phase === 'answer' || r.phase === 'reveal') ? q.q : '',
    // the correct answer and everyone's marks are only revealed once answering has closed
    reveal: live && q && r.phase === 'reveal' ? q.ideal : '',
    explain: live && q && r.phase === 'reveal' ? explainOf(q) : '',
    mine: (() => { const p = viewer && r.players.get(viewer); const res = p && p.res && p.res[r.k];
      return live && r.phase === 'reveal' && res ? { k: r.k, score: res.score, feedback: res.feedback, missed: res.missed, answer: res.answer } : null; })(),
    you: viewer || null, hostId: r.hostId, note: r.note || '',
    players: [...r.players.values()].map(p => ({ pid: p.pid, nick: p.nick, col: p.col, role: p.role, ready: p.ready,
      online: p.clients.size > 0, sc: r.questions.map((_, i) => (typeof p.sc[i] === 'number' && (i < r.k || r.phase !== 'answer' || r.status !== 'live') ? p.sc[i] : null)), answered: p.answered.has(r.k) })),
  };
}
function explainOf(q) { return q.ideal + (q.points && q.points.length && q.kind !== 'cloze' ? ' Key ideas: ' + q.points.join('; ') + '.' : ''); }
function broadcast(r) {
  for (const p of r.players.values()) { if (!p.clients.size) continue; const st = publicState(r, p.pid); for (const c of p.clients) push(c, st); }
  for (const c of r.watchers) push(c, publicState(r, null));
}
function deleteRace(r, note) {
  r.timers.forEach(clearTimeout);
  if (note) { r.status = 'done'; r.note = note; broadcast(r); }
  for (const p of r.players.values()) for (const c of p.clients) { try { c.end(); } catch (e) {} }
  for (const c of r.watchers) { try { c.end(); } catch (e) {} }
  races.delete(r.code); lobbyChanged();
}
function setPhase(r, phase, ms, k) {
  r.timers.forEach(clearTimeout); r.timers = [];
  if (k != null) r.k = k;
  r.phase = phase; r.phaseEnds = ms ? Date.now() + ms : 0; r.touched = Date.now();
  broadcast(r);
  if (ms) r.timers.push(setTimeout(() => advance(r), ms));
}
function racers(r) { return [...r.players.values()].filter(p => p.role !== 'watch'); }
function advance(r) {
  if (!races.has(r.code)) return;
  if (r.phase === 'count') return setPhase(r, 'answer', r.secs * 1000 + GRACE, 0);
  if (r.phase === 'answer') {
    // anyone who didn't answer gets 0 for this sector
    for (const p of racers(r)) if (typeof p.sc[r.k] !== 'number') { p.sc[r.k] = 0; p.answered.add(r.k); }
    return setPhase(r, 'reveal', REVEAL);
  }
  if (r.phase === 'reveal') {
    if (r.k + 1 < r.questions.length) return setPhase(r, 'answer', r.secs * 1000 + GRACE, r.k + 1);
    r.status = 'done'; setPhase(r, 'done', 0); lobbyChanged();
    r.timers.push(setTimeout(() => deleteRace(r), 10 * 60 * 1000));
  }
}
function auth(r, body) {
  const p = r && r.players.get(String(body.pid || ''));
  if (!p || !body.token || typeof body.token !== 'string' || !crypto.timingSafeEqual(Buffer.from(p.token), Buffer.from(body.token.padEnd(p.token.length).slice(0, p.token.length)))) return null;
  return p;
}
function addPlayer(r, nick, col, role) {
  const used = new Set([...r.players.values()].map(x => x.col));let c = safeCol(col);if (used.has(c)) c = PALETTE.find(x => !used.has(x)) || c;
  const p = { pid: pid(), token: token(), nick: clean(nick, 16) || 'Racer', col: c, role, ready: role === 'host', sc: [], answered: new Set(), clients: new Set(), lastSeen: Date.now() };
  r.players.set(p.pid, p); return p;
}

// ---------- API ----------
async function api(req, res, url) {
  const parts = url.pathname.split('/').filter(Boolean); // ['api', ...]
  const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress || '').split(',')[0].trim();

  // live lobby list
  if (req.method === 'GET' && parts[1] === 'lobby') {
    sse(res); lobbyClients.add(res); push(res, { races: lobbyList() });
    req.on('close', () => lobbyClients.delete(res)); return;
  }
  // create a race (host sends the questions the built-in engine wrote in their browser, plus the notes for marking)
  if (req.method === 'POST' && parts[1] === 'race' && parts.length === 2) {
    if (!rate(ip, 'create', 10)) return send(res, 429, { error: 'Too many races created. Try again in a minute.' });
    if (races.size >= MAX_RACES) return send(res, 503, { error: 'The server is full right now. Try again soon.' });
    const b = await readBody(req);
    const notes = cleanBlock(b.notes, MAX_NOTES);
    let questions = Array.isArray(b.questions) ? b.questions.slice(0, 20) : [];
    const diff = clampInt(b.diff, 1, 5, 3);
    questions = questions.map(q => ({ q: clean(q && q.q, 500), ideal: clean(q && q.ideal, 900), core: clean(q && q.core, 900), points: (Array.isArray(q && q.points) ? q.points : []).slice(0, 6).map(x => clean(x, 120)),
      kind: clean(q && q.kind, 12), term: clean(q && q.term, 80), broad: !!(q && q.broad), diff })).filter(q => q.q && q.ideal);
    if (!questions.length) return send(res, 400, { error: 'No questions were provided.' });
    const code = newCode(); if (!code) return send(res, 503, { error: 'Could not make a race code. Try again.' });
    const r = { code, title: clean(b.title, 60) || 'Study race', secs: clampInt(b.secs, 10, 50, 30), diff: clampInt(b.diff, 1, 5, 3), questions,
      corpus: Pit.corpus(notes || questions.map(q => q.ideal).join('\n')), status: 'lobby', k: -1, phase: null, phaseEnds: 0,
      players: new Map(), watchers: new Set(), timers: [], created: Date.now(), touched: Date.now(), hostId: null };
    const host = addPlayer(r, b.nick, b.col, 'host'); r.hostId = host.pid;
    races.set(code, r); lobbyChanged();
    return send(res, 200, { code, pid: host.pid, token: host.token });
  }
  const r = parts[1] === 'race' ? races.get(String(parts[2] || '').toLowerCase()) : null;
  const act = parts[3];
  if (parts[1] === 'race' && !r) return send(res, 404, { error: 'No race found with that code. It may have finished.' });

  // live race updates for one player (or a watcher)
  if (r && req.method === 'GET' && act === 'stream') {
    const p = r.players.get(url.searchParams.get('pid') || '');
    const ok = p && p.token === url.searchParams.get('token');
    sse(res);
    if (ok) { p.clients.add(res); p.lastSeen = Date.now(); push(res, publicState(r, p.pid)); broadcast(r); }
    else { r.watchers.add(res); push(res, publicState(r, null)); }
    const ka = setInterval(() => { try { res.write(': ping\n\n'); } catch (e) {} }, 20000);
    req.on('close', () => {
      clearInterval(ka);
      if (ok) { p.clients.delete(res); p.lastSeen = Date.now();
        // in the waiting room, someone who closes the page is removed after a short grace period
        setTimeout(() => { if (races.has(r.code) && r.status === 'lobby' && !p.clients.size && Date.now() - p.lastSeen >= 15000) {
          if (p.pid === r.hostId) deleteRace(r, 'The host left before the race started.'); else { r.players.delete(p.pid); broadcast(r); lobbyChanged(); } } }, 15500);
        broadcast(r);
      } else r.watchers.delete(res);
    });
    return;
  }
  if (r && req.method === 'POST') {
    const b = await readBody(req);
    if (act === 'join') {
      if (!rate(ip, 'join', 30)) return send(res, 429, { error: 'Too many attempts. Wait a minute.' });
      if (r.players.size >= MAX_PLAYERS) return send(res, 409, { error: 'This race is full.' });
      const p = addPlayer(r, b.nick, b.col, r.status === 'lobby' ? 'player' : 'watch');
      r.touched = Date.now(); broadcast(r); lobbyChanged();
      return send(res, 200, { pid: p.pid, token: p.token, role: p.role });
    }
    const p = auth(r, b);
    if (!p) return send(res, 403, { error: 'Not part of this race.' });
    p.lastSeen = Date.now();
    if (act === 'update') { // name, colour, ready
      if (b.nick != null) p.nick = clean(b.nick, 16) || p.nick;
      if (b.col != null) p.col = safeCol(b.col);
      if (b.ready != null && r.status === 'lobby' && p.role === 'player') p.ready = !!b.ready;
      broadcast(r); lobbyChanged(); return send(res, 200, { ok: true });
    }
    if (act === 'start') {
      if (p.pid !== r.hostId) return send(res, 403, { error: 'Only the host can start the race.' });
      if (r.status !== 'lobby') return send(res, 409, { error: 'The race has already started.' });
      r.status = 'live'; lobbyChanged(); setPhase(r, 'count', COUNTDOWN, -1);
      return send(res, 200, { ok: true });
    }
    if (act === 'answer') {
      const k = clampInt(b.k, 0, r.questions.length - 1, -1);
      if (r.status !== 'live' || r.phase !== 'answer' || k !== r.k) return send(res, 409, { error: 'Answering for this sector has closed.' });
      if (p.role === 'watch') return send(res, 403, { error: 'You’re watching this race.' });
      if (p.answered.has(k)) return send(res, 409, { error: 'You already answered this sector.' });
      const q = r.questions[k], ans = clean(b.answer, 2000);
      Pit.setCorpus(r.corpus);
      let g; try { g = Pit.grade(q, ans); } catch (e) { g = { score: 50, feedback: 'Your answer couldn’t be marked, so no time was gained or lost.', missed: '' }; }
      p.sc[k] = g.score; p.answered.add(k);
      if (!p.res) p.res = []; p.res[k] = { answer: ans, ...g };
      // everyone has answered: close this sector early
      if (racers(r).every(x => x.answered.has(k))) setPhase(r, 'reveal', REVEAL); else broadcast(r);
      return send(res, 200, { k, locked: true });
    }
    if (act === 'leave') {
      if (p.pid === r.hostId && r.status === 'lobby') { deleteRace(r, 'The host closed the race.'); return send(res, 200, { ok: true }); }
      if (r.status === 'lobby') r.players.delete(p.pid); else p.role = p.role === 'host' ? 'host' : p.role;
      broadcast(r); lobbyChanged(); return send(res, 200, { ok: true });
    }
  }
  return send(res, 404, { error: 'Not found' });
}

// ---------- simple rate limiting per IP ----------
const hits = new Map();
function rate(ip, kind, perMin) {
  const key = kind + ':' + ip, now = Date.now(); const h = (hits.get(key) || []).filter(t => now - t < 60000);
  if (h.length >= perMin) { hits.set(key, h); return false; } h.push(now); hits.set(key, h); return true;
}

// ---------- static files ----------
const TYPES = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.json': 'application/json' };
function serveStatic(req, res, url) {
  let p = decodeURIComponent(url.pathname); if (p === '/') p = '/index.html';
  const file = path.normalize(path.join(PUBLIC, p));
  if (!file.startsWith(PUBLIC)) { res.writeHead(403); return res.end(); }
  fs.readFile(file, (err, data) => {
    if (err) { res.writeHead(404, { 'Content-Type': 'text/plain' }); return res.end('Not found'); }
    res.writeHead(200, { 'Content-Type': TYPES[path.extname(file)] || 'application/octet-stream', 'Cache-Control': p.endsWith('.html') ? 'no-cache' : 'public, max-age=3600',
      'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'same-origin' });
    res.end(data);
  });
}

const server = http.createServer(async (req, res) => {
  const url = new URL(req.url, 'http://local');
  try {
    if (url.pathname === '/health') return send(res, 200, { ok: true, races: races.size });
    if (url.pathname.startsWith('/api/')) return await api(req, res, url);
    if (req.method !== 'GET' && req.method !== 'HEAD') { res.writeHead(405); return res.end(); }
    serveStatic(req, res, url);
  } catch (e) {
    if (!res.headersSent) send(res, e.status || 500, { error: e.status ? e.message : 'Server error' });
    if (!e.status) console.error(e);
  }
});
server.requestTimeout = 0; // live streams stay open
server.headersTimeout = 30000;

// housekeeping: remove old or abandoned races
setInterval(() => {
  const now = Date.now();
  for (const r of races.values()) {
    if (now - r.created > RACE_TTL) deleteRace(r, 'This race expired.');
    else if (r.status === 'lobby' && now - r.touched > LOBBY_IDLE) deleteRace(r, 'This race closed after being idle.');
  }
  for (const [k, v] of hits) if (!v.some(t => now - t < 60000)) hits.delete(k);
}, 60000).unref();

const HOST = '0.0.0.0'; // all interfaces, so Render can reach it
server.listen(PORT, HOST, () => console.log('Study Quali running on http://localhost:' + PORT));
