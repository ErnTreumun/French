{
'use strict';
/* ================= Utilities ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
/* French typography on the whole page : the space before : ; ! ? » and after « never ends a line (not in what the learner writes) */
{
  const nb = n => { const t = n.data, u = t.replace(/ (?=[:;!?»])/g, '\u00a0').replace(/« /g, '«\u00a0'); if (u !== t && !/^(TEXTAREA|SCRIPT|STYLE)$/.test((n.parentElement || {}).tagName)) n.data = u; };
  new MutationObserver(l => { for (const m of l) for (const x of m.addedNodes) if (x.nodeType === 3) nb(x); else if (x.nodeType === 1) { const w = document.createTreeWalker(x, 4); while (w.nextNode()) nb(w.currentNode); } }).observe(document.body, { childList: true, subtree: true });
}
const typo = s => String(s ?? '').replace(/[ \t]+([;:!?»])/g, ' $1').replace(/«[ \t]+/g, '« ');
const rich = s => esc(typo(s)).replace(/\*\*(.+?)\*\*/g, '<b>$1</b>').replace(/\*(.+?)\*/g, '<i>$1</i>');
const norm = s => String(s ?? '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[’ʼ`]/g, "'").replace(/\s+/g, ' ').trim();
const slug = s => norm(s).replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 80) || 'x';
const pad = n => String(n).padStart(2, '0');
const ymd = (d = new Date()) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const dayIdx = (d = new Date()) => Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 864e5);
const TODAY = () => dayIdx();
const frDate = (s, opt = { weekday: 'long', day: 'numeric', month: 'long' }) => { const [y, m, d] = String(s).split('-').map(Number); return new Date(y, (m || 1) - 1, d || 1).toLocaleDateString('fr-FR', opt); };
const shuffle = a => { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[Math.floor(Math.random() * a.length)];
const clone = o => JSON.parse(JSON.stringify(o));
const safeUrl = u => /^https:\/\//i.test(String(u || '')) ? String(u) : null;
const stripArt = s => String(s || '').replace(/^(un|une|des|le|la|les)\s+/i, '').replace(/^l['’]/i, '').trim();
const stripSe = s => String(s || '').replace(/^(se\s+|s['’]\s*)/i, '').trim();
const stripPart = s => String(s || '').replace(/^(du|de la|de l['’])\s*/i, '').trim();
/* the app can be open twice on this device (two tabs, or a tab and the installed app) : these keys are shared, and raw is what this
   page last read or wrote there */
const SHARED = ['words', 'state', 'errs', 'writings', 'txt', 'claudeNews'];
const LS = {
  raw: {},
  get(k, d) { try { const v = localStorage.getItem('carnet:' + k); if (SHARED.includes(k)) LS.raw[k] = v; return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { if (!LS.trySet(k, v)) full(); },
  trySet(k, v) { try { const t = JSON.stringify(v); localStorage.setItem('carnet:' + k, t); if (SHARED.includes(k)) LS.raw[k] = t; return true; } catch { return !/^draft/.test(k) && LS.room() ? LS.trySet(k, v) : false; } },
  // the memory is full : the text that this page keeps apart can go, if the list has it too
  room() { try { const d = JSON.parse(localStorage.getItem('carnet:' + LS.draft) || 'null'), x = d && (JSON.parse(localStorage.getItem('carnet:' + d.k)) || {})[d.o.id]; if (!x || (x.upd || 0) < (d.o.upd || 0)) return false; LS.del(LS.draft); return true; } catch { return false; } },
  del(k) { try { localStorage.removeItem('carnet:' + k); } catch { } },
  // what another page saved since (null : nothing)
  other(k) { try { const v = localStorage.getItem('carnet:' + k); if (v == null || v === LS.raw[k]) return null; LS.raw[k] = v; const x = JSON.parse(v); return x && typeof x === 'object' ? x : null; } catch { return null; } },
};
const PWA = !!window.CARNET_PWA;
const use = n => (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use(n)).catch(() => null) : Promise.resolve(null);
const ico = {
  speak: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9.5v5h4l5 4v-13l-5 4z"/><path d="M16.5 9a4 4 0 0 1 0 6M19 6.5a7.5 7.5 0 0 1 0 11"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>',
  close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  gear: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/></svg>',
  minus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M5 12h14"/></svg>',
  star: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
  edit: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>',
  starOn: '<svg viewBox="0 0 24 24" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linejoin="round"><path d="M12 3.6l2.6 5.3 5.8.8-4.2 4.1 1 5.8-5.2-2.7-5.2 2.7 1-5.8-4.2-4.1 5.8-.8z"/></svg>',
};
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, Math.max(2600, msg.length * 65)); }
/* the installed app has only this memory : say it (once a minute) when it is full */
let fullAt = 0;
function full() { if (!PWA || Date.now() - fullAt < 60000) return; fullAt = Date.now(); toast('La mémoire de cet appareil est pleine, tes changements ne sont plus enregistrés : supprime d’anciens textes.'); }

/* ================= State ================= */
const defState = () => ({ settings: { dir: 'both', newPerDay: 20, newOrder: 'mix', fs: 19, rate: 0.9 }, grammar: {}, stats: { days: {} }, read: {}, favs: {}, pos: {}, exos: {}, trad: {}, vol: {}, upd: 0 });
const S = {
  decks: [], deckById: {}, lessons: [], lessonById: {}, stories: [], news: [], newsDb: [], newsImported: [],
  words: LS.get('words', {}),
  state: (() => { const s = Object.assign(defState(), LS.get('state', {})); s.settings = Object.assign(defState().settings, s.settings); s.stats = Object.assign({ days: {} }, s.stats); for (const k of ['favs', 'pos', 'exos', 'trad', 'vol']) if (!s[k] || typeof s[k] !== 'object') s[k] = {}; return s; })(),
  errs: LS.get('errs', {}), writings: LS.get('writings', {}), txt: LS.get('txt', {}), sujets: [], dossiers: [],
  db: null, uid: null, sample: null, tts: null, cloud: 'local', loaded: false,
  tab: 'aujourdhui', lire: 'actu', mots: 'mes', ecr: 'atelier', wkind: 'essai', storyTheme: 'tous', newsDate: null, breveDate: null, homeStory: {}, q: '', sort: 'recent', from: 'all', wall: false, deckList: new Set(),
};
const liveWords = () => Object.values(S.words).filter(w => w && !w.deleted);
const alive = k => Object.values(S[k]).filter(x => x && !x.deleted);
// the pasted texts and the invented stories, newest first
Object.defineProperty(S, 'texts', { get: () => alive('txt').sort((a, b) => (b.created || 0) - (a.created || 0)) });
document.documentElement.style.setProperty('--fs', S.state.settings.fs + 'px');

/* ---- persistence: localStorage first, db when signed in ---- */
const dirty = new Set(LS.get('dirty', []));
const persistDirty = () => LS.set('dirty', [...dirty]);
/* a word whose French form was corrected (base form of a verb…) moves to the id of the new form, so that tapping that
   form later finds it ; RENAMED keeps track of the old ids for the cards and questions already on screen */
const RENAMED = {};
const liveId = id => { for (let k = 0; k < 8 && RENAMED[id] && !(S.words[id] && !S.words[id].deleted); k++) id = RENAMED[id]; return id; };
// gender from the article (le/un, la/une) or from the nature (n.m., n.f.) : '' when unknown
const genOf = (fr, pos) => { const a = /^(le|un|la|une)\s/i.exec(String(fr || '').trim()); if (a) return /^(le|un)$/i.test(a[1]) ? 'm' : 'f'; const p = String(pos || '').trim(); return /^n\.m\.(?!\s*et)/.test(p) ? 'm' : /^n\.f\./.test(p) ? 'f' : ''; };
function storeEdited(old, n) {
  const nid = wordId(n.fr);
  // same form, or a word from a deck (the deck finds its words by the id of its own form) : the word stays where it is
  if (nid === 'w_' || nid === old.id || norm(n.fr) === norm(old.fr) || old.deck) { saveWord(n); return 'Enregistré'; }
  const other = S.words[nid];
  if (other && !other.deleted) {
    // le mémoire / la mémoire, une tâche / une tache : same id, two different words → no merge
    if (!sameWord(other, n.fr, n.pos)) { saveWord(n); return 'Enregistré'; }
    const m = clone(other); m.ex = m.ex || [];
    for (const e of n.ex || []) if (!m.ex.some(x => norm(x.fr) === norm(e.fr))) m.ex.push(e);
    m.ex = m.ex.slice(0, 6);
    // what was just typed wins ; otherwise what the word already had
    for (const k of ['es', 'pos', 'note']) if (n[k] && (n[k] !== (old[k] || '') || !m[k])) m[k] = n[k];
    m.srs = m.srs || {};
    for (const d of ['f', 'r']) { const a = (n.srs || {})[d], b = m.srs[d]; if (a && (!b || (a.reps || 0) > (b.reps || 0))) m.srs[d] = a; }
    saveWord(m); saveWord({ id: old.id, deleted: true }); delete RENAMED[nid]; RENAMED[old.id] = nid;
    return `Fusionné avec « ${m.fr} », déjà dans ton carnet`;
  }
  n.id = nid; saveWord(n); saveWord({ id: old.id, deleted: true }); delete RENAMED[nid]; RENAMED[old.id] = nid;
  return 'Enregistré';
}
// (a device whose clock is behind still writes the latest version)
const later = (o, l) => Math.max(Date.now(), ((l && l.upd) || 0) + 1);
function storeWords() { pull('words'); const ok = LS.trySet('words', S.words); if (!ok) full(); return ok; }
/* what a word says (form, meaning, note, contexts) and its reviews change apart ; ed : when what it says was changed */
const says = w => { const c = clone(w); for (const k of ['srs', 'upd', 'ed']) delete c[k]; return sig(c); };
/* two versions of a word : the later one, plus the note or the reviews that only the other one has (null : there is nothing to add) */
function joinWord(l, r) {
  const [a, b] = (r.upd || 0) > (l.upd || 0) ? [r, l] : [l, r]; if (a.deleted || b.deleted || (a.added || 0) !== (b.added || 0)) return null;
  const said = (b.ed || 0) > (a.ed || 0) && says(a) !== says(b), srs = clone(a.srs || {}); let more = said;
  for (const [d, c] of Object.entries(b.srs || {})) if (c && (c.last || 0) > ((srs[d] || {}).last || 0)) { srs[d] = clone(c); more = true; }
  return more ? Object.assign(clone(said ? b : a), { srs, upd: (a.upd || 0) + 1 }) : null;
}
function saveWord(w) { pull('words'); const l = S.words[w.id]; w.upd = later(w, l); if (!l || says(l) !== says(w)) w.ed = w.upd; S.words[w.id] = w; LS.set('words', S.words); dirty.add(w.id); persistDirty(); pushWord(w.id); updateBadge(); }
/* the account gets a few documents at a time (a whole deck is more than a hundred) ; what fails is tried again later */
const PUTS = { on: 0, wait: [], again: 0, n: 0 };
function turn(fn) {
  return new Promise((ok, ko) => { PUTS.wait.push(() => Promise.resolve().then(fn).then(x => { PUTS.n = 0; ok(x); }, ko).finally(() => { PUTS.on--; nextPut(); })); nextPut(); });
}
const put = (ref, data) => turn(() => ref.set(data()));
function nextPut() { while (PUTS.on < 8 && PUTS.wait.length) { PUTS.on++; PUTS.wait.shift()(); } }
/* a write that failed is tried again by this timer only (8 s, 16 s… 5 min), or as soon as the connection is back */
const FAILED = new Set();
function retry() { clearTimeout(PUTS.again); PUTS.again = 0; flushDirty(true); for (const k of Object.keys(BOX)) pushBox(k, true); if (FAILED.has('state')) pushState(); }
function putFailed(key, e, what) {
  const c = (e && e.code) || ''; FAILED.add(key); if (c === 'quota_exceeded') toast('Stockage plein : supprime ' + what); if (c === 'invalid_argument') toast('Trop long pour ton compte : gardé sur cet appareil seulement.');
  if (/^(quota_exceeded|invalid_argument|revoked|not_granted)$/.test(c) || PUTS.again) return;
  PUTS.again = setTimeout(retry, Math.min(300000, 8000 * 2 ** Math.min(6, PUTS.n++)));
}
window.addEventListener('online', () => { PUTS.n = 0; if (FAILED.size) retry(); });
/* a copy kept from an earlier visit can be older than what another device wrote : the texts and the state wait until the
   account has answered once (30 s at most : a very large collection is never announced as complete) */
const HEARD = {}; let waited = false; setTimeout(() => { waited = true; }, 30000);   // (not the clock : it can be put back)
const heard = k => !!HEARD[k] || waited;
const writing = {};
function wordsCol() { return S.db.doc('data/users/' + S.uid + '/carnet').collection('words'); }
async function pushWord(id) {
  if (!S.db || !S.uid || !heard('words')) return;
  if (writing[id]) { writing[id].again = true; return; }
  writing[id] = { again: false };
  try {
    // the connection was lost : another device may have a later review of this word
    const ref = wordsCol().doc(id), r = FAILED.has('words/' + id) || !HEARD.words ? await turn(() => seenNow(ref)) : null, l = S.words[id], m = r && l && joinWord(l, r), old = !m && r && (r.upd || 0) > ((l || {}).upd || 0);
    if (m || old) { S.words[id] = m || clone(r); storeWords(); shown('words'); }
    if (!old) do { writing[id].again = false; if (S.words[id]) await put(ref, () => clone(S.words[id])); } while (writing[id].again);
    FAILED.delete('words/' + id); dirty.delete(id); persistDirty();
  } catch (e) { putFailed('words/' + id, e, 'des mots anciens.'); }
  finally { delete writing[id]; }
}
function flushDirty(all) { for (const id of [...dirty]) if (!writing[id] && (all || !FAILED.has('words/' + id))) pushWord(id); }
let stT = 0, stBusy = false, stAgain = false, stSent = '', stAt = 0, stN = 0;
/* the content of an object, whatever the order of its keys (two devices never write them in the same order) */
const sig = x => x && typeof x === 'object' ? (Array.isArray(x) ? '[' + x.map(sig).join() + ']' : '{' + Object.keys(x).sort().map(k => JSON.stringify(k) + ':' + sig(x[k])).join() + '}') : JSON.stringify(x) ?? 'null';
const stateSig = s => { const c = clone(s); delete c.upd; return sig(c); };
const storeState = () => { pull('state'); LS.set('state', S.state); };
/* the settings have their own date (setAt) : a device that only read a text does not bring its old settings back */
let setSig = sig(S.state.settings);
function saveState() { S.state.upd = later(S.state, S.state); if (sig(S.state.settings) !== setSig) { setSig = sig(S.state.settings); S.state.setAt = later(null, { upd: S.state.setAt }); } storeState(); clearTimeout(stT); stT = setTimeout(pushState, 2000); }
async function pushState() {
  clearTimeout(stT); stT = 0;
  if (!S.db || !S.uid) return;
  if (!heard('state')) { stT = setTimeout(pushState, 2000); return; }
  if (stBusy) { stAgain = true; return; }
  stBusy = true; const ref = S.db.doc('data/users/' + S.uid + '/state');
  try {
    if (FAILED.has('state') || !HEARD.state) { const s = await seenNow(ref); if (s) { mergeState(s); storeState(); } }
    do { stAgain = false; const c = stateSig(S.state); stN = c === stSent && Date.now() - stAt < 60000 ? stN + 1 : 1; stSent = c; stAt = Date.now(); await ref.set(clone(S.state)); } while (stAgain); FAILED.delete('state');
  } catch (e) { putFailed('state', e, 'd’anciens textes.'); }
  finally { stBusy = false; }
}
/* the connection was lost, or never there : first see what the account has now (null : nothing) */
async function seenNow(ref) { const s = await ref.get(); if (s.metadata && s.metadata.fromCache) throw { code: 'unavailable' }; return s.exists ? s.data() : null; }
/* ---- small collections : the sentences to rewrite (errs), the writings, the pasted texts (txt). One document each,
   with the same rules as the words : this device first, then the account ; a deleted one leaves a marker {deleted}.
   upd : when it was changed. base, only on this device : the version that the account has ---- */
const BOX = { errs: 'errors', writings: 'writings', txt: 'texts' };   // name here and on the device → collection in the account
const boxDirty = Object.fromEntries(Object.keys(BOX).map(k => [k, new Set(LS.get('dirty:' + k, []))]));
const boxCol = k => S.db.doc('data/users/' + S.uid + '/carnet').collection(BOX[k]);
const boxWriting = {}, boxTimer = {};
function storeBox(k) { pull(k); const ok = LS.trySet(k, S[k]); LS.set('dirty:' + k, [...boxDirty[k]]); return ok; }
/* a written text can go on in several places : two devices, two tabs, the web app and a backup. vv : for each page of the app that
   wrote in it, the last of its changes that is in there (upd : the last change of all ; by : the page that made it). It tells
   whether a text goes on from another one or both went their own way */
const PAGE = Math.random().toString(36).slice(2, 8), DRAFT = LS.draft = 'draft:' + PAGE;
const vvOf = w => { const v = (w && w.vv) || {}, u = (w && w.upd) || 0; return u > Math.max(0, ...Object.values(v)) ? Object.assign({}, v, { old: u }) : v; };   // (old : written by a version of the app that did not sign)
const knows = (a, b) => { const x = vvOf(a); return !!(a && a.deleted && !a.vv && (a.from || []).includes((b && b.upd) || 0)) || Object.entries(vvOf(b)).every(([p, v]) => (x[p] || 0) >= v); };
const pageOf = w => { const v = vvOf(w); return w.by && v[w.by] === w.upd ? w.by : Object.keys(v).filter(p => v[p] === w.upd).sort()[0] || 'old'; };
const goesOn = (a, b) => (vvOf(a)[pageOf(b)] || 0) >= (vvOf(b)[pageOf(b)] || 0);   // (the text of b is among what a comes from)
const order = (a, b) => (a.upd || 0) - (b.upd || 0) || (pageOf(a) > pageOf(b)) - (pageOf(a) < pageOf(b)) || (a.text === b.text ? 0 : flat(a) > flat(b) ? 1 : -1);
const ahead = (a, b) => knows(a, b) && (!knows(b, a) || order(a, b) > 0);   // a takes the place of b : it knows all of it (both know the same : the latest)
const joined = (a, b) => { const o = Object.assign({}, vvOf(a)); for (const [p, v] of Object.entries(vvOf(b))) o[p] = Math.max(o[p] || 0, v); return o; };
const signed = (vv, upd) => Object.fromEntries(Object.entries(Object.assign({}, vv, { [PAGE]: upd })).sort((a, b) => a[1] - b[1]).slice(-400));   // (one more at each visit that writes in it : 10 KB at most)
const mark = (k, o) => k === 'writings' ? [vvOf(o), o.upd || 0, pageOf(o)] : o.upd || 0, isSent = (k, o) => k === 'writings' ? sig(o.base) === sig(mark(k, o)) : (o.upd || 0) <= (o.base || 0);
/* typing : each letter is kept at once, apart (writing all the texts again at each letter would be slow) ; the rest of the
   memory and the account get the text a few seconds after the last letter, or when the page is left */
function saveDoc(k, o, typing) {
  const l = S[k][o.id], w = k === 'writings', vv = w && joined(l, o), lost = w && l && l !== o && o.vv && !goesOn(o, l);
  o.upd = w ? Math.max(later(o, l), (vv[PAGE] || 0) + 1) : later(o, l); if (l && l !== o && l.base != null) o.base = l.base; if (w) { o.vv = signed(vv, o.upd); o.by = PAGE; }
  S[k][o.id] = o; boxDirty[k].add(o.id); if (lost) keepBoth(l, o);
  clearTimeout(boxTimer[o.id]); boxTimer[o.id] = 0;
  if (typing) for (const id of Object.keys(boxTimer)) if (boxTimer[id] && S[k][id]) sendDoc(k, id);   // (only one text is kept apart)
  if (typing && LS.trySet(DRAFT, { k, o })) { boxTimer[o.id] = setTimeout(() => sendDoc(k, o.id), 4000); return; }
  if (!storeBox(k)) full();
  pushDoc(k, o.id);
}
/* a text of the older versions, changed here and not in the account yet : from now on it is signed as written by this page. If it went
   on somewhere else too, both are kept (without a signature, the later one would look like the continuation of the other) */
const signOld = w => { if (!w || !w.upd || w.vv || Array.isArray(w.base) || w.upd <= (w.base || 0)) return false; w.vv = Object.assign(w.base ? { old: w.base } : {}, { [PAGE]: w.upd }); w.by = PAGE; return true; };
if (Object.values(S.writings).filter(signOld).length) storeBox('writings');
// (the last text typed also stays apart until the next visit : a tab still open with an older version writes the whole list as it knew it)
function sendDoc(k, id) { clearTimeout(boxTimer[id]); boxTimer[id] = 0; if (!storeBox(k)) full(); pushDoc(k, id); }
/* the last letters of a page that was closed at once (each page keeps its own apart) */
function takeDrafts() {
  const keys = []; try { for (let i = 0; i < localStorage.length; i++) { const k = localStorage.key(i).replace(/^carnet:/, ''); if (/^draft/.test(k) && k !== DRAFT) keys.push(k); } } catch { }
  for (const key of keys) {
    const d = LS.get(key, null), o = d && d.o, k = d && d.k, w = k === 'writings', l = o && BOX[k] && S[k][o.id];
    if (o && w && !o.vv) { if (l && (o.upd || 0) <= (l.upd || 0)) { LS.del(key); continue; } signOld(o); }
    if (o && o.id && BOX[k]) { if (l && w && !knows(o, l) && !knows(l, o)) parted(o.id, l, o); else if (!l || (w ? !knows(l, o) : (o.upd || 0) > (l.upd || 0))) { S[k][o.id] = o; boxDirty[k].add(o.id); } else { LS.del(key); continue; } if (!storeBox(k)) continue; shown(k); }
    LS.del(key);
  }
}
async function pushDoc(k, id) {
  if (!S.db || !S.uid || !heard(k)) return;
  const key = k + '/' + id, ref = boxCol(k).doc(id);
  if (boxWriting[key]) { boxWriting[key].again = true; return; }
  boxWriting[key] = { again: false };
  try {
    if (FAILED.has(key) || !HEARD[k]) { const r = await seenNow(ref); if (r && meet(k, id, r, true)) moved(k); }
    do {
      boxWriting[key].again = false; let sent; if (!S[k][id] || isSent(k, S[k][id])) break;
      await put(ref, () => { const c = clone(S[k][id]); sent = mark(k, c); delete c.base; return c; });
      if (S[k][id].base == null || k === 'writings' || sent > S[k][id].base) S[k][id].base = sent;
    } while (boxWriting[key].again);
    FAILED.delete(key); if (!boxTimer[id]) boxDirty[k].delete(id); storeBox(k);
  } catch (e) { putFailed(key, e, 'd’anciens textes.'); }
  finally { delete boxWriting[key]; }
}
const pushBox = (k, all) => { for (const id of [...boxDirty[k]]) if (!boxTimer[id] && !boxWriting[k + '/' + id] && (all || !FAILED.has(k + '/' + id))) pushDoc(k, id); };
/* leaving the page : what was waiting goes now */
function flushNow() { for (const k of Object.keys(BOX)) for (const id of [...boxDirty[k]]) if (boxTimer[id]) sendDoc(k, id); if (stT) pushState(); }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') flushNow(); });
window.addEventListener('pagehide', flushNow);
/* a text that went on in two places, each without the other : l here, r there. One keeps the place : the one that goes on from the
   text of the other ; else a text before an empty or a deleted one, a corrected text before a draft, the latest. What the other one
   says stays as another draft. Every device settles in the same way, and settling is not a change : upd stays that of the text */
const weight = w => w.deleted || !(w.text || '').trim() ? 0 : w.cor ? 2 : 1;
const flat = w => String(w.text || '').normalize('NFC').replace(/[’ʼ]/g, "'").replace(/\s+/g, ' ').trim();
function keepBoth(old, now) {
  if (!weight(old) || flat(now).includes(flat(old))) return false;
  const u = old.upd || 0, page = pageOf(old), id = old.id + 'v' + u.toString(36) + page, t = old.title || kindName(old); if (S.writings[id]) return false;
  const n = Object.assign(clone(old), { id, title: /\(autre version\)$/.test(t) ? t : t + ' (autre version)', vv: { [page]: u }, by: page });
  for (const f of ['base', ...(old.cor ? [] : ['sent', 'asked', 'try', 'log'])]) delete n[f]; if (!old.cor) n.status = 'brouillon';
  S.writings[id] = n; boxDirty.writings.add(id); S.kept = Date.now(); setTimeout(() => pushBox('writings'), 0); return true;
}
/* true : the other text was kept apart. alone : r comes from a backup, whose app will never hear of this one */
function parted(id, l, r, alone) {
  const gl = goesOn(l, r), gr = goesOn(r, l), theirs = gl !== gr ? gr : (weight(r) - weight(l) || order(r, l)) > 0, two = !gl && !gr;
  const win = theirs ? clone(r) : l, lose = theirs ? l : r, base = r.base != null ? r.base : l.base;
  if (two && win.cor && lose.cor && sig(win.cor) === sig(lose.cor)) win.try = Object.assign({}, lose.try, win.try);
  if (!win.cor && lose.asked) win.asked = Object.assign({}, lose.asked, win.asked);   // the answer will be about the sentences that were sent
  if (two && (lose.tt || 0) > (win.tt || 0) && !win.deleted) { win.title = lose.title; win.tt = lose.tt; }   // tt : when the title was changed
  if (!(theirs && alone)) win.vv = joined(l, r); if (base == null) delete win.base; else win.base = base;
  S.writings[id] = win; boxDirty.writings.add(id); return two && keepBoth(lose, win);
}
/* a version of the account (r) meets the one of this device ; true : something changed here. sure : the account really said so.
   wait : the texts that went two ways are settled at the end, when everything else is known */
function meet(k, id, r, sure, wait) {
  const l = S[k][id], u = r.upd || 0, w = k === 'writings', key = k + '/' + id, base = mark(k, r);
  if (!l || (w ? ahead(r, l) : u > (l.upd || 0))) { S[k][id] = Object.assign(clone(r), { base }); boxDirty[k].delete(id); return true; }
  if (w ? knows(l, r) && knows(r, l) && !order(l, r) : u === (l.upd || 0)) { l.base = base; if (!boxTimer[id] && !boxWriting[key]) boxDirty[k].delete(id); return false; }
  if (w && !knows(l, r)) { if (!sure) return false; if (wait) { wait.push([id, r]); return false; } parted(id, l, Object.assign(clone(r), { base })); return true; }
  if (sure) l.base = base; boxDirty[k].add(id); return false;
}
/* what another page of the app on this device saved since this one last looked : before each write, when the browser announces it,
   and when this page comes back to the front */
function pull(k) {
  const x = S.ready ? LS.other(k) : null; if (!x) return null;
  let ch = false; const both = [], w = k === 'writings';
  if (k === 'state') { const was = sig(S.state); mergeState(x); S.state.upd = Math.max(S.state.upd || 0, x.upd || 0); ch = sig(S.state) !== was; }
  else for (const [id, r] of Object.entries(x)) {
    const l = S[k][id]; if (!r) continue; const m = k === 'words' && l && joinWord(l, r); if (m) { S.words[id] = m; dirty.add(id); ch = true; continue; }
    if (!l || (w ? ahead(r, l) : (r.upd || 0) > (l.upd || 0))) { S[k][id] = r; (k === 'words' ? dirty : boxDirty[k]).add(id); ch = true; }
    else if (w && !knows(l, r)) both.push([id, r]); else if (r.base != null && (w ? knows(r, l) : r.base > (l.base || 0))) l.base = r.base;
  }
  for (const [id, r] of both) { parted(id, S[k][id], r); ch = true; }
  if (ch) setTimeout(() => shown(k), 0); return x;
}
function heardTab(k) {
  if (k === 'claudeNews') { if (LS.other(k)) { S.newsImported = loadImported(); mergeNews(); if (S.loaded) softRefresh(); } return; }
  const x = pull(k); if (!x || k === 'state') return;
  // (a tab still open with an older version of the app writes without looking : what it erased is put back)
  if (Object.entries(S[k]).some(([id, l]) => l && !boxTimer[id] && (!x[id] || (k === 'writings' ? !knows(x[id], l) || ahead(l, x[id]) : (l.upd || 0) > (x[id].upd || 0))))) { if (k === 'words') storeWords(); else storeBox(k); }
  if (S.db) setTimeout(() => k === 'words' ? flushDirty() : pushBox(k), 8000);
}
window.addEventListener('storage', e => { const k = String(e.key || '').replace(/^carnet:/, ''); if (S.ready && SHARED.includes(k)) heardTab(k); });
const lookAgain = () => { if (S.ready) { SHARED.forEach(heardTab); takeDrafts(); } };
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') lookAgain(); });
window.addEventListener('pageshow', e => { if (e.persisted) lookAgain(); });
/* something came from elsewhere : the page on screen shows it */
function shown(k) { if (k === 'txt') corpus = null; if (k === 'writings' && S.onSync) S.onSync(); updateBadge(); if (S.loaded) softRefresh(); }
function moved(k) { storeBox(k); shown(k); }
function watchBox(k) {
  boxCol(k).onSnapshot(snap => {
    if (!snap.metadata.fromCache) HEARD[k] = true;
    if (snap.metadata.fromCache && snap.empty) return;
    let changed = false; const seen = new Set(), sure = !!HEARD[k], both = [];
    for (const d of snap.docs) { seen.add(d.id); if (!(d.metadata && d.metadata.hasPendingWrites) && meet(k, d.id, d.data(), sure, both)) changed = true; }
    for (const [id, r] of both) { parted(id, S[k][id], Object.assign(clone(r), { base: mark(k, r) })); changed = true; }
    if (!snap.metadata.fromCache) { for (const id of Object.keys(S[k])) if (!seen.has(id) && !boxWriting[k + '/' + id]) { S[k][id].base = 0; boxDirty[k].add(id); } if (k === 'txt') { S.txtSeen = true; adoptOld(); } }
    if (changed) moved(k); else if (boxDirty[k].size) storeBox(k);
    pushBox(k);
  }, () => { });
}
/* the texts of the older versions (one list) : each one becomes a document, unless it is already there or was deleted */
function adoptTexts(list) {
  let n = 0;
  for (const t of Array.isArray(list) ? list : []) if (t && t.id && t.text && !S.txt[t.id]) { S.txt[t.id] = Object.assign({ upd: t.created || 1 }, clone(t)); boxDirty.txt.add(t.id); n++; }
  return n;
}
/* the list of the account is read only once the account has said which texts were deleted since */
let oldTexts = null;
function adoptOld() { if (!oldTexts || !S.txtSeen || !adoptTexts(oldTexts)) return; storeBox('txt'); pushBox('txt'); corpus = null; if (S.loaded) softRefresh(); }
(() => { const old = LS.get('texts', null); if (!Array.isArray(old)) return; adoptTexts(old); if (storeBox('txt')) try { localStorage.removeItem('carnet:texts'); } catch { } })();
function touch(n = 1) { const d = ymd(); S.state.stats.days[d] = (S.state.stats.days[d] || 0) + n; const keys = Object.keys(S.state.stats.days).sort(); while (keys.length > 120) delete S.state.stats.days[keys.shift()]; saveState(); }
function streak() {
  const days = S.state.stats.days; let n = 0; const d = new Date();
  if (!days[ymd(d)]) d.setDate(d.getDate() - 1);
  while (days[ymd(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function mergeState(r) {
  const L = S.state;
  for (const [k, v] of Object.entries(r.grammar || {})) { const l = L.grammar[k] || {}; const nw = (v.last || 0) > (l.last || 0) ? v : l; L.grammar[k] = { best: Math.max(v.best || 0, l.best || 0), tries: Math.max(v.tries || 0, l.tries || 0), last: Math.max(v.last || 0, l.last || 0) }; if (nw.score != null) L.grammar[k].score = nw.score; }
  Object.assign(L.read, r.read || {});
  for (const [k, v] of Object.entries(r.favs || {})) { const l = L.favs[k]; if (v && typeof v === 'object' && (!l || (v.t || 0) > (l.t || 0))) L.favs[k] = { on: !!v.on, t: v.t || 0 }; }
  for (const [d, n] of Object.entries((r.stats && r.stats.days) || {})) L.stats.days[d] = Math.max(n, L.stats.days[d] || 0);
  // the place in a text, the exercises and the sentences to do again : the latest answer wins ; the words read and written : the larger count
  for (const f of ['pos', 'exos', 'trad']) for (const [k, v] of Object.entries(r[f] || {})) { const l = L[f][k]; if (v && typeof v === 'object' && (!l || (v.t || 0) > (l.t || 0))) L[f][k] = clone(v); }
  if (r.exam && r.exam.id && (!L.exam || (r.exam.t || 0) > (L.exam.t || 0))) L.exam = clone(r.exam);
  for (const [d, v] of Object.entries(r.vol || {})) { const l = L.vol[d] || {}; L.vol[d] = { r: Math.max((v && v.r) || 0, l.r || 0), w: Math.max((v && v.w) || 0, l.w || 0) }; }
  const a = r.setAt || 0, b = L.setAt || 0, first = x => !x || Object.entries(defState().settings).every(([k, v]) => x[k] === undefined || x[k] === v);   // first : never changed
  if (a !== b ? a > b : first(L.settings) || (r.upd || 0) > (L.upd || 0) && !first(r.settings)) { L.settings = Object.assign(L.settings, r.settings || {}); if (a) L.setAt = a; setSig = sig(L.settings); document.documentElement.style.setProperty('--fs', L.settings.fs + 'px'); }
}

/* ================= Cloud (db, user, sample, tts) ================= */
function setSync(k) { S.cloud = k; const el = $('#sync'); if (PWA) { el.hidden = true; return; } el.className = 'sync ' + (k === 'ok' ? 'ok' : k === 'off' ? 'off' : ''); el.title = k === 'ok' ? 'Synchronisé avec ton compte' : k === 'off' ? 'Hors ligne : sauvegarde locale' : 'Sauvegarde locale (non connectée)'; }
async function initCloud() {
  if (PWA) { initLocal(); return; }
  use('sample').then(s => { S.sample = s; if (s) softRefresh(); });
  use('tts').then(t => { S.tts = t; if (t) softRefresh(); });
  const [db, user] = await Promise.all([use('db'), use('user')]);
  if (!db) { setSync('local'); return; }
  S.db = db;
  // shared news written daily by Claude
  try {
    // ~20 articles a weekday : the last 12 days or so (« Lire » shows 10 dates, the copy for the app 7 days)
    db.collection('news').orderBy('date', 'desc').limit(240).onSnapshot(snap => {
      S.newsDb = snap.docs.map(d => d.data()).filter(n => n && n.id && n.title && n.body);
      mergeNews(); if (S.loaded) softRefresh();
    }, () => { });
  } catch { }
  const uid = user ? await user.id().catch(() => null) : null;
  if (!uid) { setSync('local'); return; }
  S.uid = uid;
  const timer = setTimeout(() => setSync('off'), 10000);
  try {
    wordsCol().onSnapshot(snap => {
      if (snap.metadata.fromCache && snap.empty) return;
      if (!snap.metadata.fromCache) { HEARD.words = true; clearTimeout(timer); setSync('ok'); }
      let changed = false; const seen = new Set();
      for (const d of snap.docs) {
        const r = d.data(); seen.add(d.id); const l = S.words[d.id], m = l && joinWord(l, r);
        if (m) { S.words[d.id] = m; dirty.add(d.id); if (writing[d.id]) writing[d.id].again = true; changed = true; }
        else if (!l || (r.upd || 0) > (l.upd || 0)) { S.words[d.id] = clone(r); dirty.delete(d.id); changed = true; }
        else if (!writing[d.id]) { if ((l.upd || 0) > (r.upd || 0)) dirty.add(d.id); else if (!snap.metadata.fromCache) dirty.delete(d.id); }
      }
      if (!snap.metadata.fromCache) for (const id of Object.keys(S.words)) if (!seen.has(id) && !writing[id]) dirty.add(id);
      if (changed) storeWords(); persistDirty(); if (heard('words')) flushDirty();
      if (changed && S.loaded) { updateBadge(); softRefresh(); }
    }, () => { clearTimeout(timer); setSync('off'); });
    S.db.doc('data/users/' + uid + '/state').onSnapshot(snap => {
      if (!snap.metadata.fromCache) HEARD.state = true;
      if (!snap.exists) { if (!snap.metadata.fromCache) pushState(); return; }
      const r = snap.data(), before = sig(S.state);
      mergeState(r); storeState();
      if (sig(S.state) !== before && S.loaded) softRefresh();
      // what this device knows and the account does not (two devices wrote at the same time) ; the same content three times in a
      // minute at most (a page of an older version would answer for ever)
      const mine = stateSig(S.state), again = mine === stSent && Date.now() - stAt < 60000;
      if (!snap.metadata.fromCache && !stT && !stBusy && mine !== stateSig(r) && (!again || stN < 3)) stT = setTimeout(pushState, again ? 3000 + Math.random() * 5000 : 1500);
    }, () => { });
    // the old list of texts, read once more on each start : what is missing here becomes a document
    S.db.doc('data/users/' + uid + '/texts').onSnapshot(snap => {
      if (snap.exists) { oldTexts = snap.data().items; adoptOld(); }
    }, () => { });
    for (const k of Object.keys(BOX)) watchBox(k);
    setTimeout(retry, 31000);
  } catch { setSync('local'); }
}
function softRefresh() {
  const v = $('#view'); const ae = document.activeElement;
  const busy = $$('#view textarea, #view #pTitle').some(e => e.value) || (v.contains(ae) && ae.matches('input,textarea,select') && ae.id !== 'q');
  if ($('#page').hidden && $('#sheet').hidden && !busy) refresh(); else { S.viewStale = true; updateBadge(); }
}

/* ================= Standalone app (PWA): this device's storage and voice; no paid service ================= */
const backupJSON = () => JSON.stringify({ app: 'carnet', v: 2, words: S.words, state: S.state, texts: S.texts, errs: S.errs, writings: S.writings });
/* a backup comes in, with the same rules as between two devices. gone : what was deleted here and is still in the backup ; it is put
   back only if asked (the backup of the Claude version is often imported again) */
function importBackup(d) {
  const r = { words: 0, writings: 0, txt: 0, errs: 0, two: 0, gone: [] }, both = [], list = o => (Array.isArray(o) ? o : Object.values(o || {})).filter(x => x && typeof x === 'object' && typeof x.id === 'string' && x.id);
  for (const k of ['words', ...Object.keys(BOX)]) pull(k);
  for (const [k, o] of [['words', d.words], ['txt', d.texts], ['errs', d.errs], ['writings', d.writings]]) for (const x0 of list(o)) {
    if (k === 'txt' && !x0.text) continue;
    const x = clone(x0), l = S[k][x.id], w = k === 'writings'; delete x.base; if (x.upd == null && k === 'txt') x.upd = x.created || 1;
    const m = k === 'words' && l && joinWord(l, x); if (m) { S.words[x.id] = m; dirty.add(x.id); r.words++; continue; }
    if (l && (w ? knows(l, x) : l.deleted && !x.deleted || (x.upd || 0) <= (l.upd || 0))) { if (l.deleted && !x.deleted) r.gone.push([k, x]); continue; }
    if (l && w && !knows(x, l)) { both.push(x); continue; }
    if (l && l.base != null) x.base = l.base; S[k][x.id] = x; (k === 'words' ? dirty : boxDirty[k]).add(x.id); if (!x.deleted && r[k] != null) r[k]++;
  }
  for (const x of both) { const was = flat(S.writings[x.id]); if (parted(x.id, S.writings[x.id], x, PWA)) { r.two++; r.writings++; } else if (S.writings[x.id].deleted && !x.deleted) r.gone.push(['writings', x]); else if (flat(S.writings[x.id]) !== was) r.writings++; }
  r.kept = storeWords(); persistDirty(); flushDirty(); for (const k of Object.keys(BOX)) { if (!storeBox(k)) r.kept = false; pushBox(k); }
  if (d.state && typeof d.state === 'object') { mergeState(d.state); saveState(); }
  corpus = null; updateBadge(); return r;
}

/* history entries for pages and the lookup sheet, so the phone's back gesture closes them.
   A close followed at once by an open (next story, settings from the sheet) reuses the entry. */
let histLayers = 0, skipPop = 0, pendPop = 0, popT = 0;
function pushLayer() { if (!PWA) return; if (pendPop) { pendPop--; return; } history.pushState({ carnet: 1 }, ''); histLayers++; }
function popLayer() { if (!PWA || histLayers - pendPop <= 0) return; pendPop++; clearTimeout(popT); popT = setTimeout(flushPops, 0); }
function flushPops() { const n = pendPop; pendPop = 0; if (!n) return; histLayers -= n; skipPop++; history.go(-n); }
function resetLayers() { histLayers = 0; pendPop = 0; clearTimeout(popT); }
if (PWA) window.addEventListener('popstate', () => {
  if (skipPop) { skipPop--; return; }
  if (!histLayers) return;
  histLayers--;
  if (!$('#sheet').hidden) closeSheet(true); else if (PAGES.length) closePage(true);
});

function initLocal() {
  setSync('local');
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => { }); } catch { }
  S.tts = webTTS();
  S.sample = null;
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => { });
  window.addEventListener('beforeinstallprompt', e => { e.preventDefault(); S.installEvt = e; });
  window.addEventListener('appinstalled', () => { S.installEvt = null; });
}

/* the phone's own French voice (Web Speech API), same interface as Claude's tts */
function webTTS() {
  const ss = window.speechSynthesis;
  if (!ss || typeof SpeechSynthesisUtterance === 'undefined') return null;
  let voice = null;
  const pick = () => {
    const vs = (ss.getVoices && ss.getVoices()) || [];
    const fr = vs.filter(v => /^fr[-_]FR/i.test(v.lang));
    voice = fr.find(v => /premium|enhanced|natural|neural|google/i.test(v.name)) || fr.find(v => v.localService) || fr[0] || vs.find(v => /^fr/i.test(v.lang)) || null;
  };
  pick(); try { ss.addEventListener('voiceschanged', pick); } catch { }
  const subs = new Set(); let gen = 0;
  // long utterances get cut on some phones: speak sentence by sentence
  const chunks = t => (String(t || '').match(/[^.!?…;]+[.!?…;]*[»”")\s]*/g) || []).reduce((a, x) => { if (a.length && (a[a.length - 1] + x).length < 220) a[a.length - 1] += x; else a.push(x); return a; }, []).map(x => x.trim()).filter(Boolean);
  return {
    speak(text, opts = {}) {
      try { ss.cancel(); } catch { }
      const my = ++gen;
      const lines = (Array.isArray(text) ? text : [text]).map(l => typeof l === 'string' ? { text: l } : (l || {}));
      const q = []; for (const l of lines) chunks(l.text).forEach((c, k) => q.push({ text: c, id: k === 0 ? l.id : null }));
      return new Promise(res => {
        const next = () => {
          if (my !== gen || !q.length) return res();
          const L = q.shift(); const u = new SpeechSynthesisUtterance(L.text);
          u.lang = 'fr-FR'; if (voice) u.voice = voice; u.rate = Math.max(0.5, Math.min(1.5, +opts.rate || 1));
          if (L.id) u.onstart = () => subs.forEach(f => { try { f({ id: L.id }); } catch { } });
          u.onend = next; u.onerror = () => (my === gen ? next() : res());
          ss.speak(u);
        };
        next();
      });
    },
    stop() { gen++; try { ss.cancel(); } catch { } },
    onLine(f) { subs.add(f); return () => subs.delete(f); },
  };
}

/* ---- Wiktionnaire: free lookup when Claude is not set up ---- */
const WK = new Map();
const WK_POS = { nom: 'n.', verbe: 'v.', adjectif: 'adj.', adverbe: 'adv.', 'locution nominale': 'loc. nom.', 'locution verbale': 'loc. v.', 'locution adverbiale': 'loc. adv.', 'locution adjectivale': 'loc. adj.', 'locution prépositive': 'loc. prép.', 'locution conjonctive': 'loc. conj.', 'locution-phrase': 'expr.', 'locution interjective': 'interj.', préposition: 'prép.', conjonction: 'conj.', pronom: 'pron.', interjection: 'interj.', 'nom propre': 'n. pr.', 'adjectif numéral': 'adj.', 'pronom personnel': 'pron.' };
function wkClean(x) {
  let t = String(x || '').replace(/<ref[\s\S]*?(<\/ref>|\/>)/g, '').replace(/<[^>]+>/g, '');
  t = t.replace(/\{\{(?:lien|l|lien-ancre)\|([^|{}]+)[^{}]*\}\}/g, '$1')
    .replace(/\{\{w\|([^|{}]+)(?:\|([^|{}]+))?[^{}]*\}\}/g, (m, a, b) => b || a)
    .replace(/\{\{(?:term|term_lien)\|([^|{}]+)[^{}]*\}\}/g, '($1)')
    .replace(/\{\{([^|{}]+)\|fr\}\}/g, (m, a) => /^(m|f|mf|n|pron|réf|ébauche-déf|e|er|ère|exemple)$/.test(a) ? '' : `(${a})`);
  for (let i = 0; i < 3; i++) t = t.replace(/\{\{[^{}]*\}\}/g, '');
  return t.replace(/\[\[(?:[^\]|]*\|)?([^\]]+)\]\]/g, '$1').replace(/'''?/g, '').replace(/\(\s*\)/g, '').replace(/\s+([,.;:])/g, '$1').replace(/\s+/g, ' ').trim();
}
function wkParse(src, title) {
  const parts = String(src || '').split(/^==\s*\{\{langue\|fr\}\}\s*==\s*$/m); if (parts.length < 2) return null;
  const fr = parts[1].split(/^==\s*\{\{langue\|/m)[0];
  const out = { title, entries: [], es: [], lemmaOf: null, form: '' };
  for (const sec of fr.split(/^(?====[^=])/m)) {
    const h = /^===\s*\{\{S\|([^|}]+)\|fr([^}]*)\}\}/.exec(sec); if (!h) continue;
    const pos = h[1].trim(); if (!(pos in WK_POS) && !/^(locution|nom|verbe|adjectif|adverbe|pronom)/.test(pos)) continue;
    const head = sec.split('\n').find(l => /^'''/.test(l)) || '';
    const g = /\{\{mf\}\}|\{\{mf \?\}\}/.test(head) ? 'mf' : /\{\{m\}\}/.test(head) ? 'm' : /\{\{f\}\}/.test(head) ? 'f' : '';
    const defsRaw = sec.split('\n').filter(l => /^#(?![*:#])/.test(l));
    const defs = defsRaw.map(l => wkClean(l.replace(/^#\s*/, ''))).filter(d => d.length > 1).slice(0, 4);
    if (/flexion/.test(h[2])) {
      if (!out.lemmaOf && defsRaw[0]) { const ls = [...defsRaw[0].matchAll(/\[\[([^\]|#]+)(?:[|#][^\]]*)?\]\]/g)].map(m => m[1]); out.lemmaOf = ls[ls.length - 1] || null; out.form = defs[0] || ''; }
      continue;
    }
    if (!defs.length) continue;
    for (const m of sec.matchAll(/\{\{T\|es\}\}\s*:([^\n]*)/g)) for (const tr of m[1].matchAll(/\{\{trad[^|{}]*\|es\|([^|{}]+)/g)) { const v = tr[1].trim(); if (v && !out.es.includes(v)) out.es.push(v); }
    out.entries.push({ pos, g, defs });
  }
  out.es = out.es.slice(0, 6);
  return out.entries.length || out.lemmaOf ? out : null;
}
async function wkFetch(page, signal) {
  const u = `https://fr.wiktionary.org/w/api.php?action=parse&page=${encodeURIComponent(page)}&prop=wikitext&format=json&formatversion=2&redirects=1&origin=*`;
  const r = await fetch(u, { signal }); if (!r.ok) throw new Error('wiktionnaire ' + r.status);
  const j = await r.json(); if (!j || !j.parse) return null;
  return wkParse(j.parse.wikitext, j.parse.title);
}
async function wiktLookup(text, signal) {
  const k = norm(text); if (WK.has(k)) return WK.get(k);
  const t = String(text).trim().replace(/’/g, "'");
  const el = x => x.replace(/^(l|d|j|m|t|s|n|c|qu|jusqu|lorsqu|puisqu)'/i, '');
  const cands = [...new Set([t, t.toLowerCase(), el(t), el(t.toLowerCase())].flatMap(x => [x, x.replace(/'/g, '’')]))].filter(Boolean);
  let res = null;
  for (const c of cands) { res = await wkFetch(c, signal); if (res) break; }
  if (res && !res.entries.length && res.lemmaOf) {
    const base = await wkFetch(res.lemmaOf, signal);
    res = base ? Object.assign(base, { form: res.form || 'forme ' + deX(res.lemmaOf) }) : null;
  } else if (res && res.entries.length && res.lemmaOf && res.form) res.form = 'Aussi : ' + res.form.charAt(0).toLowerCase() + res.form.slice(1);
  WK.set(k, res);
  return res;
}
const wkPos = e => e.pos === 'nom' && e.g ? (e.g === 'mf' ? 'n.m. et f.' : `n.${e.g}.`) : (WK_POS[e.pos] || e.pos);
function wkLemma(r) { const e = r.entries[0]; return e && e.pos === 'nom' && (e.g === 'm' || e.g === 'f') && !/\s/.test(r.title) ? (e.g === 'm' ? 'un ' : 'une ') + r.title : r.title; }
async function runWikt() {
  const o = LK; if (!o || S.sample) return;
  o.wk = null; const ctl = new AbortController(); o.ctl = ctl; const tm = setTimeout(() => ctl.abort(), 9000);
  try { const res = await wiktLookup(o.text, ctl.signal); if (LK !== o) return; o.wk = { res }; }
  catch { if (LK !== o) return; o.wk = { err: true }; }
  finally { clearTimeout(tm); }
  keepInputs(renderLookup);
}
function wkHtml() {
  const o = LK;
  if (!o.wk) return `<h4>Wiktionnaire</h4><p class="think">Recherche dans le Wiktionnaire…</p>`;
  if (o.wk.err) return `<h4>Wiktionnaire</h4><p class="muted small">Wiktionnaire injoignable (pas de connexion ?). Tes paquets et les dictionnaires ci-dessous restent là.</p>`;
  const r = o.wk.res;
  if (!r) return `<h4>Wiktionnaire</h4><p class="muted small">Pas d’article pour « ${esc(o.text)} ». Essaie la forme de base (infinitif, singulier) ou les dictionnaires ci-dessous.</p>`;
  return `<h4>Wiktionnaire</h4>
    <div><span class="lk-main">${esc(wkLemma(r))}</span> <span class="pos">${esc(wkPos(r.entries[0]))}</span></div>
    ${r.es.length ? `<div class="lk-es" style="margin:2px 0 6px">${esc(r.es.join(' · '))}</div>` : `<div class="tiny muted" style="margin:2px 0 6px">Pas de traduction espagnole sur le Wiktionnaire : regarde WordReference ci-dessous.</div>`}
    ${r.form ? `<div class="tiny muted">${tapHtml(SHEET.R, r.form, { src: 'Wiktionnaire' })}</div>` : ''}
    ${r.entries.slice(0, 2).map((e, i) => `${i ? `<div class="pos" style="margin-top:6px">${esc(wkPos(e))}</div>` : ''}<ol class="wk">${e.defs.slice(0, 3).map(d => `<li>${tapHtml(SHEET.R, d, { src: 'Wiktionnaire' })}</li>`).join('')}</ol>`).join('')}
    <p class="tiny muted" style="margin:6px 0 0">Touche un mot de la définition pour le chercher à son tour.</p>`;
}

/* ---- settings of the standalone app ---- */
async function saveBackupFile() {
  const name = `bonjour-${ymd()}.json`, data = backupJSON();
  try {
    const f = new File([data], name, { type: 'application/json' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { await navigator.share({ files: [f], title: 'Sauvegarde de Bonjour !' }); return; }
  } catch (e) { if (e && e.name === 'AbortError') return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([data], { type: 'application/json' })); a.download = name;
  document.body.appendChild(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
}
function pwaSettingsHtml() {
  const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone === true;
  const ios = /iphone|ipad|ipod/i.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);
  return standalone ? '' : `<h2>Installer l’app</h2>${S.installEvt ? '<p class="muted small">Ajoute Bonjour ! à tes applications : il s’ouvre en plein écran et marche sans connexion.</p><div class="row"><button class="btn primary" id="sInstall">Installer</button></div>' : ios ? '<p class="muted small">Dans Safari, touche le bouton Partager, puis « Sur l’écran d’accueil ». L’app s’ouvrira, en plein écran, et marchera sans connexion.</p>' : '<p class="muted small">Dans Chrome, ouvre le menu ⋮ puis « Installer l’application » ou « Ajouter à l’écran d’accueil ».</p>'}`;
}
function bindPwaSettings(root) {
  const reopen = () => showPage();
  $('#sInstall', root)?.addEventListener('click', async () => { const e = S.installEvt; if (!e) return; e.prompt(); try { await e.userChoice; } catch { } S.installEvt = null; reopen(); });
}

/* sample helpers */
const SAMPLE_ERR = { not_granted: 'Claude n’est pas autorisé sur cette page.', sampling_disabled: 'Claude n’est pas disponible pour ce compte.', rate_limited: 'Trop de demandes : réessaie dans un moment.', session_expired: 'Reconnecte-toi à Claude.', refused: 'Claude a refusé cette demande.', invalid_json: 'Réponse illisible : réessaie.', upstream_error: 'Connexion interrompue : réessaie.' };
const sampleErr = e => SAMPLE_ERR[e && e.code] || 'Claude ne répond pas pour l’instant.';
function hideClaudeIfDenied(e) { if (e && ['not_granted', 'sampling_disabled', 'not_declared', 'capability_disabled', 'capability_removed'].includes(e.code)) S.sample = null; }

/* tts */
let speakingBtn = null;
async function speak(text, btn, opts = {}) {
  if (!S.tts) return;
  if (speakingBtn === btn && btn) { try { S.tts.stop(); } catch { } return; }
  try {
    if (speakingBtn) speakingBtn.classList.remove('on');
    speakingBtn = btn || null; if (btn) btn.classList.add('on');
    await S.tts.speak(Array.isArray(text) ? text : String(text).slice(0, 1900), Object.assign({ language: 'fr-FR', rate: S.state.settings.rate }, opts));
  } catch (e) { if (e && e.code === 'not_granted') { S.tts = null; toast('Lecture audio désactivée.'); } }
  finally { if (btn) btn.classList.remove('on'); if (speakingBtn === btn) speakingBtn = null; }
}
const speakBtn = (attr = '') => S.tts ? `<button class="iconbtn" ${attr} aria-label="Écouter">${ico.speak}</button>` : '';

/* ================= Data loading ================= */
/* meta.cached: the installed app's service worker answered from its saved copy (offline or slow network) */
async function loadJSON(p, meta) { const r = await fetch(p, { cache: 'no-cache' }); if (!r.ok) throw new Error(p + ' ' + r.status); if (meta) meta.cached = r.headers.get('x-carnet-cache') === '1'; return r.json(); }
/* which news the manifest announces: file names, plus a fingerprint per file (today's file grows in the evening) */
const newsList = m => JSON.stringify(((m && m.news) || []).map(f => [f, ((m && m.nv) || {})[f] || '']));
async function loadNews(m) {
  const files = m.news || [], old = S.newsByFile || {}, by = {}, fresh = [];
  await Promise.all(files.map(f => loadJSON(`data/news/${f}`).then(n => { by[f] = n.items || []; fresh.push(f); }, () => { if (old[f]) by[f] = old[f]; })));
  S.newsByFile = by;
  S.newsWant = newsList(m); S.newsGot = newsList({ news: files.filter(f => fresh.includes(f)), nv: m.nv });
  S.newsFiles = files.flatMap(f => by[f] || []);
}
async function loadData() {
  let m; const meta = {};
  try { m = await loadJSON('data/manifest.json', meta); S.newsStale = meta.cached; }
  catch { m = { decks: [], grammar: [], stories: [], news: [] }; S.newsStale = true; }
  const get = (dir, files) => Promise.all((files || []).map(f => loadJSON(`data/${dir}/${f}`).catch(() => null)));
  const [decks, gram, stories, , ecr] = await Promise.all([get('decks', m.decks), get('grammar', m.grammar), get('stories', m.stories), loadNews(m), get('ecrire', m.ecrire || ['sujets.json'])]);
  S.decks = decks.filter(Boolean).filter(d => Array.isArray(d.cards));
  S.deckById = Object.fromEntries(S.decks.map(d => [d.id, d]));
  S.lessons = gram.filter(Boolean).flatMap(g => g.lessons || []).filter(l => l && l.id);
  S.lessonById = Object.fromEntries(S.lessons.map(l => [l.id, l]));
  // the texts of the decks keep their marks {word|card} apart (raw) : everything else reads the plain text
  S.stories = stories.filter(Boolean).flatMap(s => s.stories || []).filter(s => s && s.id && (s.text || Array.isArray(s.parts))).map(s =>
    s.kind === 'paquet' ? Object.assign({}, s, { raw: s.text, text: String(s.text).replace(/\{([^|{}]+)\|[^{}]+\}/g, '$1') }) : s.kind === 'long' ? Object.assign({}, s, { text: s.parts.map(p => p.text).join('\n\n') }) : s);
  S.sujets = ecr.filter(Boolean).flatMap(e => e.sujets || []).filter(x => x && x.id && KIND[x.kind]);
  S.dossiers = ecr.filter(Boolean).flatMap(e => e.dossiers || []).filter(x => x && x.id && Array.isArray(x.docs));
  mergeNews(); buildLexicon();
}
function mergeNews() {
  const by = new Map();
  for (const n of [...(S.newsFiles || []), ...S.newsImported, ...S.newsDb]) if (n && n.id) by.set(n.id, n);
  S.news = [...by.values()].sort((a, b) => (b.date || '').localeCompare(a.date || '') || (a.order || 0) - (b.order || 0));
  corpus = null;
}

/* ---- today's news as soon as it is online, whatever the signal was at launch ----
   Installed app: one cheap request (the manifest; 304 when nothing changed) when the app comes back to the foreground,
   every 5 minutes while it is on screen, when the network returns, and shortly after a load that was served from the
   saved copy. A new day reloads the app (which also brings a new version) unless a page is open: then the news is
   fetched in place and the lists are redrawn when the page closes. */
let shownDay = ymd(), checkedAt = Date.now(), checking = false, retryT = 0;
const needRetry = () => S.newsStale || S.newsGot !== S.newsWant;
function retrySoon(tries) { clearTimeout(retryT); if (tries > 0) retryT = setTimeout(() => freshen(0, tries - 1), tries > 1 ? 20e3 : 60e3); }
async function freshen(minGap, tries = 2) {
  if (!S.loaded || checking) return;
  const newDay = ymd() !== shownDay;
  if (newDay) {
    if (PWA && !PAGES.length && $('#sheet').hidden) { location.reload(); return; }
    shownDay = ymd(); S.newsDatePicked = S.breveDatePicked = false; S.homeStory = {}; showDate();
    if (!PWA) { softRefresh(); return; }
  } else if (!PWA || Date.now() - checkedAt < minGap) return;
  checking = true; checkedAt = Date.now(); let changed = newDay;
  try {
    const meta = {}, m = await loadJSON('data/manifest.json', meta);
    if (newsList(m) !== S.newsWant || S.newsGot !== S.newsWant) { await loadNews(m); mergeNews(); changed = true; }
    S.newsStale = meta.cached;
  } catch { S.newsStale = true; }
  finally { checking = false; }
  if (changed) softRefresh();
  if (needRetry()) retrySoon(tries);
}
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') freshen(2 * 60e3); });
window.addEventListener('online', () => freshen(0));
setInterval(() => { if (document.visibilityState === 'visible') freshen(5 * 60e3); }, 60e3);

/* ---- Claude's articles, carried by copy and paste from the Claude version to the installable app ----
   The Claude version copies {app:'bonjour-actu', items:[…]}; the app checks every field, keeps 21 days on this device. */
const BRIDGE = 'bonjour-actu', BRIDGE_DAYS = 7, KEEP_NEWS_DAYS = 21;
const NEWS_BUDGET = 1500000;   // characters kept on the device for these articles, so the words always have room
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return ymd(d); };
const CTRL = /[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g;
const str = (v, max) => typeof v === 'string' ? v.replace(CTRL, '').slice(0, max) : '';
function cleanArticle(n) {
  if (!n || typeof n !== 'object' || n.kind === 'breve') return null;
  const id = str(n.id, 60), date = str(n.date, 10), title = str(n.title, 300).trim(), body = str(n.body, 15000).trim();
  if (!/^[\w.-]+$/.test(id) || !/^\d{4}-\d{2}-\d{2}$/.test(date) || date > daysAgo(-1) || !title || body.length < 40) return null;
  const pairs = (a, k1, k2, n1, n2, max) => (Array.isArray(a) ? a : [])
    .filter(x => x && typeof x === 'object' && str(x[k1], n1).trim()).slice(0, max)
    .map(x => ({ [k1]: str(x[k1], n1).trim(), [k2]: str(x[k2], n2).trim() }));
  const order = Number(n.order);
  return {
    id, date, order: Number.isFinite(order) ? Math.max(0, Math.min(99, order)) : 50, cat: str(n.cat, 30).trim() || 'Actu',
    title, chapo: str(n.chapo, 800).trim(), body, vocab: pairs(n.vocab, 'fr', 'es', 120, 300, 20), sources: pairs(n.sources, 'name', 'url', 100, 600, 10),
    ...(Array.isArray(n.questions) && n.questions.length ? { questions: pairs(n.questions, 'q', 'a', 400, 900, 5) } : {}),
    // one of the two opposed texts of the week : the file it belongs to, its side, what to do with them
    ...(/^[\w.-]{1,60}$/.test(str(n.dossier, 60)) ? { dossier: str(n.dossier, 60), role: str(n.role, 20).trim(), consigne: str(n.consigne, 900).trim() } : {}),
  };
}
const bridgeItems = () => { const from = daysAgo(BRIDGE_DAYS); return S.news.filter(n => (n.date || '') >= from).map(cleanArticle).filter(Boolean); };
const bridgeJSON = items => JSON.stringify({ app: BRIDGE, v: 1, items });
function loadImported() { const from = daysAgo(KEEP_NEWS_DAYS); const l = LS.get('claudeNews', []); return (Array.isArray(l) ? l : []).map(cleanArticle).filter(n => n && n.date >= from); }
/* keeps the newest articles within NEWS_BUDGET; returns false if the device refused to store them */
function saveImported(list) {
  const from = daysAgo(KEEP_NEWS_DAYS), kept = [];
  let size = 2;
  for (const n of list.filter(n => n.date >= from).sort((a, b) => b.date.localeCompare(a.date) || a.order - b.order).slice(0, 450)) {
    size += JSON.stringify(n).length + 1; if (size > NEWS_BUDGET) break; kept.push(n);
  }
  S.newsImported = kept;
  return LS.trySet('claudeNews', kept);
}
/* returns {kept, added, updated, newest, full} or null if the text is not a copy from the Claude version */
function importArticles(text) {
  let d; try { d = JSON.parse(String(text || '').trim()); } catch { return null; }
  if (!d || d.app !== BRIDGE || !Array.isArray(d.items)) return null;
  S.newsImported = loadImported();   // (with what another tab pasted)
  const by = new Map(S.newsImported.map(n => [n.id, n])), known = new Set(S.news.map(n => n.id)), from = daysAgo(KEEP_NEWS_DAYS);
  const changed = new Map();   // id → 'added' | 'updated'
  let kept = 0;
  for (const raw of d.items.slice(0, 300)) {
    const n = cleanArticle(raw); if (!n || n.date < from) continue;
    kept++;
    const old = by.get(n.id);
    if (!old && !known.has(n.id)) changed.set(n.id, 'added');
    else if (old && JSON.stringify(old) !== JSON.stringify(n) && changed.get(n.id) !== 'added') changed.set(n.id, 'updated');
    by.set(n.id, n);
  }
  const r = { kept, added: 0, updated: 0, newest: '', full: false };
  if (!changed.size) return r;
  r.full = !saveImported([...by.values()]); mergeNews();
  for (const n of S.newsImported) {
    const c = changed.get(n.id); if (!c) continue;
    r[c]++; if (n.date > r.newest) r.newest = n.date;
  }
  return r;
}
async function copyBridge(box) {
  const items = bridgeItems(); if (!items.length) { toast('Aucun article de Claude ces 7 derniers jours.'); return; }
  const data = bridgeJSON(items);
  try { await navigator.clipboard.writeText(data); toast(`${items.length} articles copiés : colle-les dans l’app Bonjour !`); box.hidden = true; }
  catch { const t = $('textarea', box); box.hidden = false; t.value = data; t.focus(); t.select(); toast('Copie le texte sélectionné (Tout sélectionner → Copier)'); }
}
function pasteResult(r) {
  if (!r) { toast('Ce n’est pas une copie des articles de Claude.'); return false; }
  const pl = (k, w) => `${k} article${k > 1 ? 's' : ''} ${w}${k > 1 && w === 'ajouté' ? 's' : ''}`;
  toast(!r.kept ? 'Aucun article récent dans cette copie.'
    : r.full ? 'La mémoire du téléphone est pleine : ces articles ne resteront pas après la fermeture de l’app.'
    : [r.added && pl(r.added, 'ajouté'), r.updated && pl(r.updated, 'mis à jour')].filter(Boolean).join(', ') || 'Ces articles étaient déjà là.');
  if (r.newest) { S.newsDate = r.newest; S.newsDatePicked = true; }
  return true;
}

/* ---- lexicon from thematic decks (offline lookup) ---- */
let LEX = new Map();
function lexKeys(fr) {
  const k = new Set(); const base = norm(fr); k.add(base);
  const a = norm(stripArt(fr)); k.add(a); k.add(norm(stripSe(a))); k.add(norm(stripPart(a)));
  return [...k].filter(Boolean);
}
function buildLexicon() {
  LEX = new Map();
  const add = (key, entry) => { if (!key) return; if (!LEX.has(key)) LEX.set(key, []); const arr = LEX.get(key); if (!arr.some(e => e.fr === entry.fr)) arr.push(entry); };
  for (const d of S.decks) for (const c of d.cards) {
    const e = { fr: c.fr, es: c.es, pos: c.pos, note: c.note, deck: d.id, deckTitle: d.title, card: c };
    for (const k of lexKeys(c.fr)) add(k, e);
    const m = /\[([^\]]+)\]/.exec(c.ex_fr || ''); if (m) add(norm(m[1]), e);
  }
}
function lexFind(text) {
  const n = norm(text).replace(/^(l|d|j|m|n|s|t|c|qu|jusqu|lorsqu|puisqu)'/, '');
  const a = norm(stripArt(text));
  const tries = [...new Set([norm(text), n, n.replace(/s$/, ''), n.replace(/x$/, ''), n.replace(/e?s$/, ''), a, a.replace(/s$/, ''), a.replace(/x$/, ''), a.replace(/e?s$/, '')])];
  const out = []; const seen = new Set();
  for (const t of tries) for (const e of (LEX.get(t) || [])) if (!seen.has(e.fr)) { seen.add(e.fr); out.push(e); }
  for (const w of liveWords()) for (const k of lexKeys(w.fr)) if (tries.includes(k) && !seen.has(w.fr)) { seen.add(w.fr); out.unshift({ id: w.id, fr: w.fr, es: w.es, pos: w.pos, note: w.note, mine: true }); }
  return out.slice(0, 4);
}

/* ---- corpus of sentences (other contexts) ---- */
let corpus = null;
function splitSentences(t) { return String(t || '').replace(/\s+/g, ' ').match(/[^.!?…]+(?:[.!?…]+[»”")]*|$)/g)?.map(s => s.trim()).filter(s => s.length > 12) || []; }
function buildCorpus() {
  corpus = [];
  for (const n of S.news) for (const s of splitSentences(n.body)) corpus.push({ s, src: n.title, kind: 'Actu' });
  for (const st of S.stories) for (const s of splitSentences(st.text)) corpus.push({ s, src: st.title, kind: 'Récit' });
  for (const t of S.texts) for (const s of splitSentences(t.text)) corpus.push({ s, src: t.title, kind: t.kind === 'story' ? 'Mon récit' : 'Mon texte' });
  for (const d of S.decks) for (const c of d.cards) if (c.ex_fr) corpus.push({ s: c.ex_fr.replace(/[\[\]]/g, ''), src: d.title, kind: 'Paquet' });
  for (const l of S.lessons) for (const b of (l.blocks || [])) if (b.ex) for (const e of b.ex) corpus.push({ s: String(e.fr || '').replace(/\*/g, ''), src: l.title, kind: 'Grammaire' });
  for (const c of corpus) { c.n = norm(c.s); c.k = c.n.replace(/[^a-z0-9']+/g, ' ').trim(); }
}
/* hide (a sheet opened from a sentence with a blank, SHEET.hide) : texts whose sentences must not show up (the quiz
   sentence, whole, with its blank and with the answer back : an entry of the corpus may hold it, or be a piece of it,
   when the sentences are cut differently), and src, a grammar lesson whose examples would give the answer */
function concordance(forms, exclude, hide) {
  if (!corpus) buildCorpus();
  const pats = [...new Set(forms.filter(f => f && f.length >= 2))].map(f => {
    const e = f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    return new RegExp(`(^|[^a-z0-9])${e}(?=$|[^a-z0-9])`);
  });
  if (!pats.length) return [];
  // exclude : the sentence looked up (or several forms of it : with its blank, and with the answer back in it)
  const ex = new Set([].concat(exclude || []).map(norm)); const out = []; const seen = new Set();
  const hk = hide ? (hide.texts || []).map(t => norm(t).replace(/[^a-z0-9']+/g, ' ').trim()).filter(k => k.length >= 12) : [];
  const hidden = c => (hide && hide.src && c.kind === 'Grammaire' && c.src === hide.src) || hk.some(h => c.k.includes(h) || (c.k.length >= 12 && h.includes(c.k)));
  for (const c of corpus) {
    if (out.length >= 6) break;
    if (ex.has(c.n) || seen.has(c.n)) continue;
    if (pats.some(p => p.test(c.n)) && !hidden(c)) { out.push(c); seen.add(c.n); }
  }
  return out;
}
function formsFor(text, lemma, pos) {
  const f = [norm(text)];
  if (lemma) {
    const l = norm(stripSe(stripArt(lemma))); f.push(l);
    if (/^n\./.test(pos || '') || /adj/.test(pos || '')) f.push(l + 's', l + 'x', l + 'e', l + 'es');
    if (/^v|verb/.test(pos || '') && /(er|ir|re)$/.test(l) && l.length > 4) {
      const st = l.slice(0, -2);
      ['e', 'es', 'ent', 'ons', 'ez', 'é', 'ée', 'és', 'ées', 'ait', 'aient', 'ais', 'era', 'erait', 'ant', 'i', 'it', 'is', 'u', 'ue', 'us', 'ra', 'rait', 'issent', 'issait'].forEach(x => f.push(norm(st + x)));
    }
  }
  return f;
}

/* ================= Tokenizer for tappable texts ================= */
const TOKEN_RE = /aujourd['’]hui|quelqu['’]une?s?|presqu['’]îles?|(?:jusqu|lorsqu|puisqu|quoiqu|qu|[ldjmnstc])['’](?=[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ])|[A-Za-zÀ-ÖØ-öø-ÿŒœÆæ0-9]+(?:[-‐][A-Za-zÀ-ÖØ-öø-ÿŒœÆæ0-9]+)*/gi;
function knownForms() {
  const set = new Set();
  for (const w of liveWords()) { const b = stripPart(stripSe(stripArt(w.fr))); if (/\s/.test(b)) continue; set.add(norm(b)); for (const e of (w.ex || [])) { const m = /\[([^\]]+)\]/.exec(e.fr || ''); if (m && !/\s/.test(m[1])) set.add(norm(m[1])); } }
  return set;
}
/* light markup → plain text + one style flag per character (1 bold, 2 italic, 4 highlighted): **gras**, *italique*, [mot] */
function marked(s, o = {}) {
  let ch = Array.from(typo(s).split(''), c => ({ c, f: 0 }));
  const pass = (re, flag, l) => {
    const t = ch.map(x => x.c).join(''), out = []; let last = 0, m; re.lastIndex = 0;
    while ((m = re.exec(t))) { out.push(...ch.slice(last, m.index)); for (const x of ch.slice(m.index + l, m.index + m[0].length - l)) out.push({ c: x.c, f: x.f | flag }); last = m.index + m[0].length; }
    out.push(...ch.slice(last)); ch = out;
  };
  if (o.rich) { pass(/\*\*(.+?)\*\*/g, 1, 2); pass(/\*(.+?)\*/g, 2, 1); }
  if (o.br) pass(/\[([^\]]+)\]/g, 4, 1);
  return { text: ch.map(x => x.c).join(''), f: ch.map(x => x.f) };
}
/** Build tappable HTML for paragraphs; registers tokens into reader context R.
 *  flags (from marked()): styles kept around the words; hl: normalized words to highlight. */
function tokenize(R, text, pIdx, known, flags, hl) {
  if (!flags) text = typo(text);
  const seg = (a, b) => {
    if (!flags) return esc(text.slice(a, b));
    let h = '';
    for (let i = a; i < b;) { const f = flags[i]; let j = i + 1; while (j < b && flags[j] === f) j++; let x = esc(text.slice(i, j)); if (f & 4) x = `<mark class="m">${x}</mark>`; if (f & 2) x = `<i>${x}</i>`; if (f & 1) x = `<b>${x}</b>`; h += x; i = j; }
    return h;
  };
  const sents = []; const sre = /[^.!?…]+(?:[.!?…]+[»”")  ]*|$)/g; let sm;
  while ((sm = sre.exec(text)) && sm[0]) { sents.push([sm.index, sm.index + sm[0].length]); if (sm.index + sm[0].length >= text.length) break; }
  const sentOf = off => { for (let i = 0; i < sents.length; i++) if (off < sents[i][1]) return i; return sents.length - 1; };
  let html = '', last = 0, m; TOKEN_RE.lastIndex = 0;
  while ((m = TOKEN_RE.exec(text))) {
    html += seg(last, m.index);
    const i = R.tokens.length; const s = sentOf(m.index);
    R.tokens.push({ w: m[0], p: pIdx, a: m.index, b: m.index + m[0].length, s, sa: sents[s] ? sents[s][0] : 0, sb: sents[s] ? sents[s][1] : text.length });
    const k = known.has(norm(m[0])) ? ' known' : '';
    const inner = seg(m.index, m.index + m[0].length);
    html += `<span class="w${k}" data-i="${i}">${hl && hl.has(norm(m[0])) ? `<mark>${inner}</mark>` : inner}</span>`;
    last = m.index + m[0].length;
  }
  html += seg(last, text.length);
  R.paras[pIdx] = text;
  return html;
}
/* tappable text outside the reader (grammar, decks, headlines, word sheet): one context per screen */
function tapCtx(src) { return { tokens: [], paras: [], doc: { src }, sel: null, known: knownForms() }; }
function tapHtml(R, s, o = {}) {
  const m = marked(s, o), p = R.paras.length, h = tokenize(R, m.text, p, R.known, m.f, o.hl);
  if (o.src) (R.psrc || (R.psrc = {}))[p] = o.src;
  return h;
}
/* a sentence with a blank (___) : its words can be tapped, the blank stays on one line with what is glued to it (l’___,) */
const tapBlank = (R, s, o) => tapHtml(R, s, o).replace(/((?:<[^>]*>|[^\s<])*)___((?:<[^>]*>|[^\s<])*)/, '<span class="nw">$1<span class="blank">___</span>$2</span>');
/* a tapped word opens the lookup sheet; « + mot » grows the selection inside the same text */
function bindTap(root, getR) {
  root.addEventListener('click', e => {
    const w = e.target.closest('.w'); const R = getR(); if (!w || !R || !root.contains(w)) return;
    e.preventDefault(); e.stopPropagation(); selectTok(R, +w.dataset.i, +w.dataset.i, root);
  });
}

/* ================= Router & tabs ================= */
const TABS = ['aujourdhui', 'lire', 'ecrire', 'mots', 'grammaire'];
function route() {
  const h = location.hash.replace('#', '');
  S.tab = TABS.includes(h) ? h : 'aujourdhui';
  for (const a of $$('.tabs a')) a.setAttribute('aria-current', a.dataset.tab === S.tab ? 'page' : 'false');
  closePages(); closeSheet(true); refresh(); window.scrollTo(0, 0);
}
function refresh() {
  if (!S.loaded) return;
  S.viewStale = false;
  const v = $('#view');
  if (S.tab === 'aujourdhui') renderToday(v);
  else if (S.tab === 'lire') renderLire(v);
  else if (S.tab === 'ecrire') renderEcrire(v);
  else if (S.tab === 'mots') renderMots(v);
  else renderGram(v);
  // the chosen chip stays in sight in the rows that scroll
  for (const c of $$('.chips:not(.wrapc) > [aria-pressed="true"]', v)) { const p = c.parentElement, x = c.getBoundingClientRect().left - p.getBoundingClientRect().left + p.scrollLeft; if (x + c.offsetWidth > p.scrollLeft + p.clientWidth || x < p.scrollLeft) p.scrollLeft = Math.max(0, x - 48); }
  updateBadge();
}
function updateBadge() { const set = (id, n) => { const b = $(id); if (!b) return; b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }; set('#badge', dueCount().total); set('#badgeE', sentenceDue().length); }

/* ---- full-screen pages (stack) ---- */
const PAGES = [];
function openPage(title, render) { PAGES.push({ title, render }); pushLayer(); showPage(); }
function showPage() {
  const top = PAGES[PAGES.length - 1]; const pg = $('#page');
  if (!top) { pg.hidden = true; document.body.style.overflow = ''; refresh(); return; }
  pg.hidden = false; document.body.style.overflow = 'hidden';
  $('#ptitle').textContent = top.title; $('#ptools').innerHTML = '';
  const body = $('#pbody'); body.innerHTML = '<div class="wrap"></div>'; body.scrollTop = 0;
  top.render(body.firstChild, $('#ptools'));
}
function closePage(fromPop) { if (fromPop !== true && PAGES.length) popLayer(); const p = PAGES.pop(); if (p && p.cleanup) p.cleanup(); if (S.tts) try { S.tts.stop(); } catch { } showPage(); }
function closePages() { resetLayers(); while (PAGES.length) { const p = PAGES.pop(); if (p.cleanup) p.cleanup(); } $('#page').hidden = true; document.body.style.overflow = ''; }
$('#back').addEventListener('click', closePage);
document.addEventListener('keydown', e => {
  if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (PAGES.length) closePage(); }
});

/* ================= SRS (SM-2, the way Anki schedules and orders cards) =================
   A card is new (never answered), learning (answered, not graduated yet : reps 0) or a review card (reps ≥ 1).
   - One learning step (Anki with a single 10 min step) : « Bien » on a new or forgotten card sends it to tomorrow,
     « Facile » further ; only « À revoir » and « Difficile » bring it back in the session, a few cards later.
   - One direction of a word a day (Anki's burying of siblings) : once a direction is answered, the other one waits for
     tomorrow ; when both are due, the more overdue one comes (the shorter interval when they are even).
   - Review intervals get Anki's fuzz, so the words added on the same day do not keep coming back together.
   - Order : reviews by relative overdueness (the cards most likely forgotten first), at random among equals ;
     new cards in the order chosen in the settings (by default the words added today or yesterday, then at random,
     the same draw all day long), spread evenly among the reviews ; learning cards due today first ; the two directions
     of a word kept apart.
   - The two directions kept even : each new card goes to the direction with less to do today (the reverse card of a
     word already started when ES → FR is behind, a new word when FR → ES is), new words keeping one new card in three. */
const DIRS = () => S.state.settings.dir === 'both' ? ['f', 'r'] : [S.state.settings.dir];
function cardState(w, d) { return (w.srs && w.srs[d]) || null; }
function isNew(w, d) { const c = cardState(w, d); return !c || !c.reps && !c.last; }
const isLearning = c => !!c && !c.reps && !!c.last;
// a number in [0, 1) that only depends on the text : the same draw for the same card, day or answer
const hash01 = s => { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
// Anki's fuzz (rslib scheduler/states/fuzz.rs) : none under 2.5 days, then ±(1 day + 15 % of days 2.5–7 + 10 % of 7–20 + 5 % beyond)
const FUZZ = [[2.5, 7, 0.15], [7, 20, 0.1], [20, Infinity, 0.05]];
function fuzzIvl(ivl, min, f) {
  min = Math.max(1, min || 1); ivl = Math.max(min, ivl);
  if (f == null || ivl < 2.5) return Math.round(ivl);
  const delta = FUZZ.reduce((d, [a, b, k]) => d + k * Math.max(0, Math.min(ivl, b) - a), 1);
  const lo = Math.max(min, Math.round(ivl - delta)); let hi = Math.max(lo, Math.round(ivl + delta));
  if (hi === lo && hi > 2) hi = lo + 1;
  return Math.floor(lo + f * (1 + hi - lo));
}
/* g : 0 À revoir, 1 Difficile, 2 Bien, 3 Facile. seed (the card) : with it the interval is fuzzed, always the same way
   for the same card and answer, so what the buttons show is what is saved */
function srsNext(c, g, seed) {
  const t = TODAY(); const n = Object.assign({ ivl: 0, ease: 2.5, reps: 0, lapses: 0 }, c || {});
  const f = seed == null ? null : hash01(`${seed}|${n.reps}|${n.lapses}|${n.ivl}`);
  if (!n.reps) {
    // new or learning, two steps for a new word : « Bien » on the first one brings it back once more at the end of the
    // session (step 1, 10 min at least), « Bien » on that one → 1 day. A forgotten word has only the second step.
    // Facile → 4 days (2 after a forgetting) at once ; Difficile : the same step a few cards later ; À revoir : the first
    // step again. The ease and the forgotten count do not move (Anki)
    const relearn = !!n.last && n.lapses > 0, last = relearn || n.step === 1;
    if (g === 3 || (g === 2 && last)) { n.ivl = g === 2 ? 1 : relearn ? 2 : fuzzIvl(4, 1, f); n.reps = 1; n.due = t + n.ivl; delete n.step; }
    else { n.step = relearn || g === 2 || (g === 1 && n.step === 1) ? 1 : 0; n.ivl = 0; n.due = t; }
  } else if (g === 0) { n.lapses++; n.reps = 0; n.ivl = 0; n.step = 1; n.ease = Math.max(1.3, n.ease - 0.2); n.due = t; }
  else {
    // Anki's SM-2 : days late count (half for Bien, all for Facile) ; Difficile > previous, Bien > Difficile, Facile > Bien
    const late = Math.max(0, t - (n.due == null ? t : n.due)), cur = Math.max(1, n.ivl);
    const hard = fuzzIvl(cur * 1.2, cur + 1, f);
    if (g === 1) { n.ivl = hard; n.ease = Math.max(1.3, n.ease - 0.15); }
    else {
      const good = fuzzIvl((cur + late / 2) * n.ease, hard + 1, f);
      if (g === 2) n.ivl = good;
      else { n.ivl = fuzzIvl((cur + late) * n.ease * 1.3, good + 1, f); n.ease += 0.15; }
    }
    n.reps++; n.due = t + n.ivl; delete n.step;
  }
  delete n.pull; n.last = t; if (!n.first) n.first = t; return n;
}
// what an answer brings back in the session : how many cards later a learning card comes back (À revoir 1 min, Difficile 10 min ;
// « Bien » on a new word : at the end of the session, and not before LATER_MIN minutes)
// a word missed in « Pratiquer » or « Tout revoir » comes back today ; a review card not due yet keeps as interval only the days
// really elapsed, so that « Bien » does not multiply an interval the word did not hold
function pullToday(c) {
  const t = TODAY(), n = Object.assign({}, c, { due: t });
  if (c && c.reps && c.due > t) n.ivl = Math.max(1, Math.min(c.ivl || 1, t - (c.last == null ? t : c.last)));
  return n;
}
const LATER_MIN = 10;
const learnGap = g => g === 0 ? 3 : g === 1 ? 10 : Infinity;
const learnWait = g => g === 0 ? 1 : g === 1 ? 6 : LATER_MIN;
const gradeLabel = (st, g, seed) => { const n = srsNext(st, g, seed); return n.reps ? ivlLabel(n.ivl) : g === 0 ? '< 1 min' : g === 1 ? '< 10 min' : 'plus tard'; };
const dec1 = x => String(Math.round(x * 10) / 10).replace('.', ',');
const ivlLabel = d => d <= 0 ? '< 1 j' : d < 30 ? d + ' j' : d < 365 ? dec1(d / 30) + ' mois' : dec1(d / 365) + (Math.round(d / 36.5) >= 20 ? ' ans' : ' an');
function introducedToday() { const t = TODAY(); let n = 0; for (const w of liveWords()) for (const d of ['f', 'r']) { const c = cardState(w, d); if (c && c.first === t) n++; } return n; }
// a learning card answered in a session : when it may come back (its step, 1 / 6 / 10 min, as in Anki). Older states : at once.
// held : a new word passed once (« Bien »), not shown again before its minutes are over, even at the end of the session
const learnReady = c => !c.at || Date.now() - c.at >= (c.wait || 0) * 60000;
const passedOnce = c => !!c && isLearning(c) && c.step === 1 && !c.lapses && (c.wait || 0) >= LATER_MIN;
const isHeld = c => passedOnce(c) && !learnReady(c);
const waitGap = c => (c.wait || 0) <= 1 ? 3 : passedOnce(c) ? Infinity : 10;
// the cards that can be studied today : learning cards due today (ready ones first, the others a few cards later), reviews
// most at risk first, and new ones in their order. count : only how many (the badge, the home page) — no sorting
function gatherCards(onlyIds, count) {
  const t = TODAY(), dirs = DIRS(), both = dirs.length === 2, learn = [], wait = [], due = [], fresh = [], sib = [], load = { f: 0, r: 0 }, met = { f: 0, r: 0 };
  for (const w of liveWords()) {
    if (onlyIds && !onlyIds.has(w.id)) continue;
    // today's load of each direction : the cards answered today (a card met for the first time today counts twice : it is
    // seen twice), and below the reviews waiting ; met : the cards met for the first time today
    for (const d of dirs) { const c = cardState(w, d); if (c && c.last === t) load[d] += c.first === t ? 2 : 1; if (c && c.first === t) met[d]++; }
    // one direction of a word a day (Anki : bury siblings) : a direction answered today (or missed in « Tout revoir » today,
    // pull) keeps only those cards ; otherwise the most urgent one : a due card before a new one, the more overdue of two
    const today = c => !!c && (c.last === t || c.pull === t), done = dirs.some(d => today(cardState(w, d)));
    let best = null;
    for (const d of dirs) {
      if (isNew(w, d)) {
        if (done || best) continue;
        // the reverse card waits for the day after the first one (Anki : bury new siblings) ; then it has its own share
        if (d === 'r' && both) { const cf = cardState(w, 'f'); if (isNew(w, 'f') || (cf && cf.first >= t)) continue; best = { list: sib, x: { id: w.id, d, k: cf.first || 0 }, k: -1 }; }
        else best = { list: fresh, x: { id: w.id, d }, k: -1 };
      } else {
        const c = cardState(w, d); if (c.due > t || (done && !today(c))) continue;
        // learning cards answered today come back in their session ; older ones are due like the others
        if (isLearning(c) && c.last === t) { (learnReady(c) ? learn : wait).push({ id: w.id, d, g: waitGap(c), at: c.at || 0 }); continue; }
        // even : the shorter interval (one day late costs it more ; usually ES → FR, started later), then a draw of the day
        const k = (t - c.due) / Math.max(1, c.ivl || 0), x = { id: w.id, d, k, l: isLearning(c) }, iv = c.ivl || 0;
        if (done) { due.push(x); load[d]++; }
        else if (!best || best.k < k || (best.k === k && best.list === due && (iv < best.iv || (iv === best.iv && hash01(`${w.id}|${t}`) < 0.5)))) best = { list: due, x, k, iv };
      }
    }
    if (best) { best.list.push(best.x); if (best.list === due) load[best.x.d]++; }
  }
  if (count) { const l = due.filter(x => x.l).length; return { learn: learn.length + wait.length + l, due: due.length - l, fresh: fresh.length + sib.length }; }
  for (const c of due) c.r = Math.random();
  due.sort((a, b) => b.k - a.k || a.r - b.r);
  const ord = S.state.settings.newOrder || 'mix', add = c => S.words[c.id].added || 0;
  if (ord === 'old') fresh.sort((a, b) => add(a) - add(b));
  else if (ord === 'recent') fresh.sort((a, b) => add(b) - add(a));
  else {
    // at random, the same draw all day ; 'mix' : the words added today or yesterday before the others
    const recent = c => ord === 'mix' && dayIdx(new Date(add(c))) >= t - 1 ? 0 : 1;
    const keyed = fresh.map(c => [recent(c) + hash01(`${c.id}|${t}`), c]).sort((a, b) => a[0] - b[0]);
    fresh.length = 0; for (const [, c] of keyed) fresh.push(c);
  }
  // the two directions kept even : one by one, each new card goes to the direction with less to do today (reviews waiting,
  // cards already answered today, so that stopping and coming back does not tilt it ; a new card counts twice) : the
  // reverse card of a word already started (the oldest first) when ES → FR is behind, a new word when FR → ES is behind
  // or even ; but new words keep one new card in three over the day (at most two reverse cards for one new word, so that
  // many words started in FR → ES only do not stop the new ones for days) ; what one list cannot give comes from the other.
  // Any number of them taken from the start stays even.
  sib.sort((a, b) => a.k - b.k);
  const nw = [];
  for (let i = 0, j = 0; i < fresh.length || j < sib.length;) {
    if (j < sib.length && (i >= fresh.length || (load.r < load.f && met.r < 2 * met.f + 2))) { nw.push(sib[j++]); load.r += 2; met.r++; }
    else { nw.push(fresh[i++]); load.f += 2; met.f++; }
  }
  const ids = x => ({ id: x.id, d: x.d });
  return { learn: learn.map(ids), wait: wait.map(x => ({ id: x.id, d: x.d, g: x.g, at: x.at })), due: due.map(ids), fresh: nw.map(ids) };
}
const newLeftFor = onlyIds => onlyIds ? S.state.settings.newPerDay : Math.max(0, S.state.settings.newPerDay - introducedToday());
function dueCount() {
  const g = gatherCards(null, true), fresh = Math.min(g.fresh, newLeftFor());
  return { due: g.due, learn: g.learn, fresh, total: g.due + g.learn + fresh };
}
// « 3 à revoir · 1 en cours · 5 nouvelles » (only what there is ; « rien à réviser » when nothing)
const countsLine = (rev, learn, fresh) => [rev && `${rev} à revoir`, learn && `${learn} en cours`, fresh && `${fresh} nouvelle${fresh > 1 ? 's' : ''}`].filter(Boolean).join(' · ') || 'rien à réviser';
/* the two directions of a word in a queue : at least 4 other cards between them when the queue allows it. The second one
   moves 5 places after the first ; if the queue is too short for that, it goes last and the first 5 places before */
function keepApart(out) {
  const pos = new Map();
  for (let i = 0, guard = 0; i < out.length; i++) {
    const id = out[i].id, a = pos.get(id);
    if (a == null || i - a >= 5 || guard > 4 * out.length) { if (a == null) pos.set(id, i); continue; }
    const [c] = out.splice(i, 1);
    if (a + 5 <= out.length) out.splice(a + 5, 0, c);
    else { const [f] = out.splice(a, 1); out.splice(Math.max(0, out.length - 4), 0, f); out.push(c); }
    pos.clear(); i = -1; guard++;
  }
  return out;
}
function buildQueue(onlyIds) {
  const g = gatherCards(onlyIds), rev = g.due, nw = g.fresh.slice(0, newLeftFor(onlyIds));
  // Anki's intersperser : the new cards evenly among the reviews
  const out = [], ratio = (rev.length + 1) / (nw.length + 1); let i = 0, j = 0;
  while (i < rev.length || j < nw.length) out.push(j < nw.length && (i >= rev.length || (j + 1) * ratio < i + 1) ? nw[j++] : rev[i++]);
  out.unshift(...g.learn);
  // the cards still waiting for their step a few cards later ; a new word passed once (held) after all the others
  for (const c of g.wait.sort((a, b) => a.g - b.g || a.at - b.at)) out.splice(Math.min(out.length, c.g), 0, { id: c.id, d: c.d });
  return keepApart(out);
}

/* ================= Words ================= */
function wordId(fr) { return 'w_' + slug(stripArt(fr) || fr); }
/* new contexts into a word's list (6 at most) : the ones where the word is marked first, unmarked ones last ;
   the new ones are kept, the oldest unmarked (else the oldest) context makes room. added : how many were new */
function mergeEx(old, add) {
  old = old || []; const key = e => norm(e.fr);
  const fresh = (add || []).filter((e, i, a) => e && e.fr && !old.some(x => key(x) === key(e)) && a.findIndex(x => x && x.fr && key(x) === key(e)) === i).slice(0, 6);
  const keep = old.slice();
  while (keep.length && keep.length + fresh.length > 6) { let k = keep.length - 1; for (let j = keep.length - 1; j >= 0; j--) if (!isMarked(keep[j])) { k = j; break; } keep.splice(k, 1); }
  return { ex: [...fresh.filter(isMarked), ...keep, ...fresh.filter(e => !isMarked(e))], added: fresh.length };
}
function addWord(o, quiet) {
  const id = o.id || wordId(o.fr);
  const ex = (o.ex || []).filter(e => e && e.fr);
  const ex0 = S.words[id];
  if (ex0 && !ex0.deleted) {
    const w = clone(ex0); let ch = false;
    const mx = mergeEx(w.ex, ex); if (mx.added) { w.ex = mx.ex; ch = true; }
    if (!w.es && o.es) { w.es = o.es; ch = true; }
    if (ch) saveWord(w);
    if (!quiet) toast(ch ? 'Déjà dans tes mots : contexte ajouté' : 'Déjà dans tes mots');
    return w;
  }
  const w = { id, fr: o.fr.trim(), es: (o.es || '').trim(), pos: o.pos || '', note: o.note || '', ex: ex.slice(0, 6), deck: o.deck || null, added: Date.now(), srs: {} };
  saveWord(w); touch();
  if (!quiet) toast('Ajouté à « Mes mots »');
  return w;
}
const cardEx = (c, deckId) => c.ex_fr ? Object.assign({ fr: c.ex_fr, es: c.ex_es || '', src: S.deckById[deckId]?.title || '' }, Array.isArray(c.wrong) && c.wrong.length >= 3 ? { wrong: c.wrong.slice(0, 3).map(String) } : {}) : null;
function cardToWord(c, deckId) { const e = cardEx(c, deckId); return { fr: c.fr, es: c.es, pos: c.pos, note: c.note, ex: e ? [e] : [], deck: deckId }; }
const isMarked = e => /\[[^\]]+\]/.test((e && e.fr) || '');
const hasWord = fr => { const w = S.words[wordId(fr)]; return !!(w && !w.deleted); };
const markBr = s => esc(typo(s)).replace(/\[([^\]]+)\]/g, '<mark>$1</mark>');

/* ================= TODAY ================= */
function renderToday(v) {
  const dc = dueCount(); const words = liveWords(); const st = streak();
  // « À la une » : the articles (Claude's review) ; the brèves when there is no article, or when they are newer than the
  // articles (installed app, before the articles of the day are pasted) : the news of the day is never missing here
  const arts = S.news.filter(n => n.kind !== 'breve'), brv = S.news.filter(n => n.kind === 'breve' && n.cat !== 'Agenda' && n.cat !== 'Idées'), newer = PWA && arts.length && brv.length && arts[0].date < ymd() && brv[0].date > arts[0].date, src = arts.length && !newer ? arts : brv;
  const lastDate = src[0]?.date; const top = newer ? topBreves(brv) : src.filter(n => n.date === lastDate).slice(0, 3);
  const weekend = [0, 6].includes(new Date().getDay());
  const late = !newer && (!lastDate || lastDate >= ymd()) ? '' : !PWA ? (weekend ? 'Pas de revue de presse le week-end. Les brèves du jour sont dans l’app installée.' : 'La revue de presse du jour arrive dans la matinée.')
    : arts.length ? (newer ? 'Titres de la presse. ' : '') + (weekend ? 'Pas de revue de presse de Claude le week-end.' : 'Les articles de Claude d’aujourd’hui ne sont pas encore collés ici (Lire → Actu → «&nbsp;Coller les articles de Claude&nbsp;»).')
    : `Les brèves d’aujourd’hui ne sont pas encore là (elles arrivent tôt le matin ; l’app les cherche dès que tu as du réseau). Voici celles du ${esc(frDate(lastDate, { weekday: 'long', day: 'numeric', month: 'long' }))}.`;
  const stories = ['claude', 'auteur'].map(storyCard).join('');
  const gDone = Object.keys(S.state.grammar).length;
  v.innerHTML = `
  <div class="hero">
    <div class="kicker">${esc(frDate(ymd()))}</div>
    ${words.length ? `<div class="big">${dc.total}<small>${dc.total === 1 ? 'carte à réviser' : 'cartes à réviser'}</small></div>
    <p class="lead">${countsLine(dc.due, dc.learn, dc.fresh)} · ${words.length} mots dans ton carnet${st ? ` · série de ${st} jour${st > 1 ? 's' : ''}` : ''}</p>
    <div class="row" style="margin-top:14px"><button class="btn primary" id="goRev" ${dc.total ? '' : 'disabled'}>Réviser</button><button class="btn" id="goQuiz" ${words.length >= 4 ? '' : 'disabled'}>Mettre en pratique</button></div>`
    : `<h1 style="font-size:26px">Ton carnet est vide pour l’instant</h1><p class="lead">Lis un article ou un récit et touche un mot pour le chercher et l’ajouter, ou pioche dans un paquet thématique (escalade, maths, politique…).</p><div class="row" style="margin-top:14px"><button class="btn primary" id="goDecks">Voir les paquets</button></div>`}
  </div>
  <h2>À la une${lastDate ? ` <span class="muted small" style="font-weight:500">· ${esc(frDate(lastDate, { day: 'numeric', month: 'long' }))}</span>` : ''}</h2>
  ${late ? `<p class="hint" style="margin:-2px 0 10px">${late}</p>` : ''}
  <div class="card" style="padding:4px 16px">${top.length ? top.map(n => newsItem(n)).join('') : '<p class="muted">Pas encore d’articles.</p>'}</div>
  ${newer ? `<div class="card" style="padding:4px 16px;margin-top:12px"><div class="tiny muted" style="font-weight:700;padding-top:12px">Les derniers articles de Claude · ${esc(frDate(arts[0].date, { day: 'numeric', month: 'long' }))}</div>${arts.filter(n => n.date === arts[0].date).slice(0, 2).map(newsItem).join('')}</div>` : ''}
  ${arts.length && brv.length ? `<div class="row" style="margin-top:10px"><button class="btn small ghost" id="goBreves">Toutes les brèves de la presse →</button></div>` : ''}
  ${writeCard()}
  ${stories ? `<h2>Les récits du jour</h2>${stories}` : ''}
  <h2>Grammaire express</h2>
  <div class="card"><p style="margin:0 0 12px">10 questions tirées des leçons B2–C2${exosDue().length ? `, dont ${Math.min(6, exosDue().length)} à refaire${exosDue().length > 6 ? ` (sur ${exosDue().length})` : ''}` : ', en priorité celles que tu maîtrises le moins'}.</p>
    <div class="row"><button class="btn primary small" id="goDrill" ${S.lessons.length ? '' : 'disabled'}>Commencer</button><span class="muted small">${gDone} leçon${gDone > 1 ? 's' : ''} travaillée${gDone > 1 ? 's' : ''} sur ${S.lessons.length}</span></div></div>`;
  bindCommon(v); bindWriteCard(v);
  $('#goRev', v)?.addEventListener('click', () => startReview());
  $('#goQuiz', v)?.addEventListener('click', () => startQuiz());
  $('#goDecks', v)?.addEventListener('click', () => { S.mots = 'paquets'; location.hash = '#mots'; });
  $('#goDrill', v)?.addEventListener('click', () => startDrill());
  $('#goBreves', v)?.addEventListener('click', () => { S.lire = 'breves'; location.hash = '#lire'; });
  for (const c of $$('[data-scard]', v)) bindStoryCard(c);
}
/* three brèves for the front page : the subject most newspapers write about first (the same words in the titles of different
   sources), then the next ones ; without this, a paper with many short items would fill it */
function topBreves(brv) {
  const day = brv[0].date, l = brv.filter(n => n.date === day && ['Monde', 'France'].includes(n.rub || n.cat)), pool = l.length ? l : brv.filter(n => n.date === day);
  const STOP = new Set('avec dans pour plus sans sous apres avant contre entre depuis selon cette leurs etre fait faire deux trois quatre comme mais tout tous toute toutes quand comment pourquoi encore face elle elles leur sont ete ans jours france francais francaise monde paris premier premiere nouveau nouvelle video direct mort morts'.split(' '));
  const keys = n => new Set(norm(n.title).split(/[^a-z0-9]+/).filter(x => x.length > 3 && !STOP.has(x)));
  const all = pool.map(n => ({ n, k: keys(n) })), near = (a, b) => { let c = 0; for (const x of a.k) if (b.k.has(x)) c++; return c; };
  for (const x of all) x.w = new Set(all.filter(y => y !== x && y.n.source !== x.n.source && near(x, y) >= 2).map(y => y.n.source)).size;
  const out = []; for (const x of [...all].sort((a, b) => b.w - a.w)) { if (out.length >= 3) break; if (!out.some(y => near(x, y) >= 2)) out.push(x); }
  return out.map(x => x.n);
}
/* the two stories of the day on the home page : one written by Claude, one by an author (unread ones first, one a day).
   « Un autre au hasard » only changes the card, so that the reader can choose before opening it */
const isShort = s => s.kind !== 'long' && s.kind !== 'paquet'; // the short stories : Claude's and the classics
function storyOfDay(kind) {
  const all = S.stories.filter(s => isShort(s) && (kind === 'auteur' ? !!s.author : !s.author));
  const unread = all.filter(s => !S.state.read['story:' + s.id]), pool = unread.length ? unread : all;
  const chosen = S.homeStory[kind] && all.find(s => s.id === S.homeStory[kind]);
  return { s: chosen || (pool.length ? pool[TODAY() % pool.length] : null), pool, all };
}
function storyCard(kind) {
  const { s, all } = storyOfDay(kind); if (!s) return '';
  const read = S.state.read['story:' + s.id];
  return `<div class="card" data-scard="${kind}"${kind === 'auteur' ? ' style="margin-top:12px"' : ''}><div class="row"><span class="tag${kind === 'auteur' ? ' red' : ''}">${kind === 'auteur' ? 'Texte d’auteur' : 'Écrit par Claude'}</span>${s.theme !== 'classique' ? `<span class="tag">${esc(themeLabel(s.theme))}</span>` : ''}<span class="tag ${s.level === 'C1' ? 'red' : 'green'}">${esc(s.level || 'B2')}</span>${read ? '<span class="muted small">lu</span>' : ''}</div>
    <h3 style="font:600 22px/1.2 var(--read);margin:10px 0 2px">${esc(s.title)}</h3><p class="tiny muted" style="margin:0 0 8px">${esc((kind === 'auteur' ? [s.author, s.work, s.year].filter(Boolean).join(', ') : 'Micro-fiction') + ' · ' + wc(s.text) + ' mots')}</p>
    <p class="muted" style="margin:0 0 12px;font-family:var(--read)">${esc(typo(String(s.text).slice(0, 160)))}…</p>
    <div class="row"><button class="btn primary small" data-story="${esc(s.id)}">Lire</button>${all.length > 1 ? `<button class="btn small ghost" data-rnd="${kind}">Un autre au hasard</button>` : ''}</div></div>`;
}
function bindStoryCard(card) {
  bindCommon(card);
  $('[data-rnd]', card)?.addEventListener('click', () => {
    const kind = card.dataset.scard, { s, pool, all } = storyOfDay(kind);
    const others = (pool.length > 1 ? pool : all).filter(x => x.id !== s.id); if (!others.length) return;
    S.homeStory[kind] = pick(others).id;
    const tmp = document.createElement('div'); tmp.innerHTML = storyCard(kind);
    const nc = tmp.firstElementChild; card.replaceWith(nc); bindStoryCard(nc);
  });
}
function bindCommon(root) {
  for (const b of $$('[data-news]', root)) b.addEventListener('click', () => { const n = S.news.find(x => x.id === b.dataset.news); if (n) openNews(n); });
  for (const b of $$('[data-story]', root)) b.addEventListener('click', () => { const s = S.stories.find(x => x.id === b.dataset.story); if (s) openStory(s); });
  for (const b of $$('[data-text]', root)) b.addEventListener('click', () => { const t = S.texts.find(x => x.id === b.dataset.text); if (t) openText(t); });
}
function newsItem(n) {
  const read = S.state.read['news:' + n.id];
  return `<button class="item${read ? ' read' : ''}" data-news="${esc(n.id)}"><div class="m" style="margin:0 0 4px"><span class="tag${n.cat === 'France' ? ' red' : n.cat === 'Paris' || n.cat === 'Agenda' ? ' green' : ''}">${esc(n.cat || 'Actu')}</span>${n.kind === 'breve' && n.source ? `<span>${esc(n.source)}</span>` : ''}${read ? '<span>lu</span>' : ''}</div><div class="t">${esc(typo(n.title))}</div><div class="s">${esc(typo(n.chapo || (n.kind === 'breve' ? n.body : '') || ''))}</div></button>`;
}
const THEMES = { tous: 'Tous', classique: 'Classiques', escalade: 'Escalade', labo: 'Labo', train: 'Train', paris: 'Paris', voyage: 'Voyage', societe: 'Société', absurde: 'Absurde', quotidien: 'Quotidien', paquet: 'Textes des paquets' };
const themeLabel = t => THEMES[t] || (t ? t[0].toUpperCase() + t.slice(1) : 'Récit');
const byline = s => s.author ? `${s.author}${s.year ? ', ' + s.year : ''}` : 'Écrit par Claude';
const deX = x => (/^[aeiouyàâäéèêëîïôöùûüœæ]/i.test(x) ? 'd’' : 'de ') + x; // « d’Émile Zola », « de Voltaire »
function storyCredit(s) {
  if (s.kind === 'paquet') return '<p class="hint">Texte écrit par Claude pour cette app avec le vocabulaire du paquet.</p>';
  if (!s.author) return '<p class="hint">Micro-fiction écrite par Claude pour cette app. Le glossaire aussi.</p>';
  const src = s.source && safeUrl(s.source.url) ? ` Source : <a href="${esc(safeUrl(s.source.url))}" target="_blank" rel="noopener">${esc(s.source.name || 'Wikisource')} ↗</a>` : '';
  return `<p class="hint">Texte ${esc(deX(s.author))}${s.work ? `, <i>${esc(s.work)}</i>` : ''}${s.year ? ` (${esc(String(s.year))})` : ''}, dans le domaine public.${s.translator ? ` Traduction ${esc(deX(s.translator))}.` : ''}${src} Glossaire${(s.questions || []).length ? ', questions et réponses préparés' : ' préparé'} par Claude.</p>`;
}

/* ================= LIRE ================= */
function renderLire(v) {
  // the brèves (press headlines, installed app) have their own tab, apart from the articles of Claude's review
  const hasBreves = PWA || S.news.some(n => n.kind === 'breve');
  if (S.lire === 'breves' && !hasBreves) S.lire = 'actu';
  const seg = `<div class="seg tight" role="group" aria-label="Type de lecture">${[['actu', 'Actu'], ...(hasBreves ? [['breves', 'Brèves']] : []), ['recits', 'Récits'], ['longs', 'Longs'], ['coller', 'Mes textes']].map(([k, l]) => `<button data-seg="${k}" aria-pressed="${S.lire === k}">${l}</button>`).join('')}</div>`;
  // the days of a list (10 at most) and the one shown : the newest until the reader picks one (articles can arrive later)
  const days = (items, dk, pk) => {
    const dates = [...new Set(items.map(n => n.date))].slice(0, 10);
    if (!S[dk] || !dates.includes(S[dk]) || !S[pk]) S[dk] = dates[0];
    return { list: items.filter(n => n.date === S[dk]), chips: dates.length ? `<div class="chips" style="margin-top:14px">${dates.map(d => `<button class="chip" data-date="${esc(d)}" aria-pressed="${d === S[dk]}">${esc(frDate(d, { weekday: 'short', day: 'numeric', month: 'short' }))}</button>`).join('')}</div>` : '' };
  };
  let body = '';
  if (S.lire === 'breves') {
    const { list, chips } = days(S.news.filter(n => n.kind === 'breve'), 'breveDate', 'breveDatePicked');
    const newest = S.news.find(n => n.kind === 'breve')?.date;
    body = `<h1>Brèves</h1><p class="lead">Les titres du jour de la presse (Le Monde, France 24, franceinfo, Le Figaro ; pour Paris actu.fr, France 3, 20 Minutes et Le Parisien ; pour les idées The Conversation) et l’agenda de la Ville (« Que faire à Paris ? » : jazz, marchés, sport…), mis à jour plusieurs fois par jour. Chaque brève a le lien vers l’article complet. Touche n’importe quel mot pendant ta lecture.</p>
      ${newest && newest < ymd() ? `<p class="hint">Les brèves d’aujourd’hui ne sont pas encore là (elles arrivent tôt le matin ; l’app les cherche dès que tu as du réseau).</p>` : ''}
      ${chips}<div class="card" style="padding:4px 16px${chips ? '' : ';margin-top:14px'}">${list.length ? list.map(newsItem).join('') : '<p class="muted">Pas encore de brèves.</p>'}</div>`;
  } else if (S.lire === 'actu') {
    const { list, chips } = days(S.news.filter(n => n.kind !== 'breve'), 'newsDate', 'newsDatePicked');
    body = `<h1>Actualité</h1><p class="lead">${PWA ? 'La revue de presse que Claude écrit pour toi du lundi au vendredi : copie-la depuis la version Claude et colle-la ici. Les titres de la presse, mis à jour plusieurs fois par jour, sont dans « Brèves ».' : 'Une revue de presse écrite pour toi du lundi au vendredi, à partir des médias français et internationaux.'} Touche n’importe quel mot pendant ta lecture.</p>
      ${PWA ? `<div class="row" style="margin-top:12px"><button class="btn small" id="bridgePaste">Coller les articles de Claude</button></div>
      <div class="card" id="pasteBox" hidden style="margin-top:10px"><p class="small" style="margin:0 0 8px">Dans l’app Claude, ouvre la version Claude de Bonjour&nbsp;! → Actu → «&nbsp;Copier pour Bonjour&nbsp;!&nbsp;». Puis colle ici (appui long → Coller).</p><textarea placeholder="Colle ici les articles copiés"></textarea><div class="row end" style="margin-top:8px"><button class="btn primary small" id="pasteGo">Importer</button></div></div>`
      : bridgeItems().length ? `<div class="card" style="margin-top:12px"><div class="row" style="justify-content:space-between;align-items:center;gap:10px"><span class="small">Pour lire ces articles dans l’app installée, copie-les puis colle-les là-bas (Actu → «&nbsp;Coller les articles de Claude&nbsp;»).</span><button class="btn small" id="bridgeCopy">Copier pour Bonjour&nbsp;!</button></div>
      <div id="bridgeBox" hidden><textarea readonly style="margin-top:10px;height:96px"></textarea><p class="hint">Si la copie automatique ne marche pas&nbsp;: touche le texte, «&nbsp;Tout sélectionner&nbsp;», puis «&nbsp;Copier&nbsp;».</p></div></div>` : ''}
      ${chips}<div class="card" style="padding:4px 16px${chips ? '' : ';margin-top:14px'}">${list.length ? list.map(newsItem).join('') : `<p class="muted">${PWA ? 'Pas encore d’article de Claude : dans la version Claude, Actu → «&nbsp;Copier pour Bonjour&nbsp;!&nbsp;», puis «&nbsp;Coller les articles de Claude&nbsp;» ici.' : 'Aucun article.'}</p>`}</div>`;
  } else if (S.lire === 'recits') {
    // the long classics have their own tab ; the texts of the decks, their own theme
    const all = S.stories.filter(s => s.kind !== 'long');
    const favs = S.stories.filter(s => isFav(s.id)).sort((a, b) => S.state.favs['story:' + b.id].t - S.state.favs['story:' + a.id].t);
    const themes = ['tous', 'favoris', ...new Set(all.map(s => s.theme))];
    const mine = S.texts.filter(t => t.kind === 'story');
    const list = S.storyTheme === 'favoris' ? favs : all.filter(s => S.storyTheme === 'tous' ? isShort(s) : s.theme === S.storyTheme);
    body = `<h1>Récits courts</h1><p class="lead">À lire entre deux stations : des textes d’auteurs français (classiques du domaine public) et des micro-fictions écrites par Claude.</p>
      <div class="chips" style="margin-top:14px">${themes.map(t => `<button class="chip" data-theme="${esc(t)}" aria-pressed="${t === S.storyTheme}">${t === 'favoris' ? `★ Favoris${favs.length ? ` (${favs.length})` : ''}` : esc(themeLabel(t))}</button>`).join('')}</div>
      ${S.sample ? `<div class="card" style="margin-bottom:12px"><h3>Inventer une histoire</h3><p class="muted small" style="margin:4px 0 10px">Claude écrit un récit inédit sur le thème choisi${liveWords().length >= 3 ? ', avec quelques mots de ton carnet' : ''}.</p>
        <div class="row"><select id="genTheme" style="width:auto;flex:1">${Object.entries(THEMES).filter(([k]) => !['tous', 'classique', 'paquet'].includes(k)).map(([k, l]) => `<option value="${k}"${k === (THEMES[S.storyTheme] && !['tous', 'classique', 'paquet'].includes(S.storyTheme) ? S.storyTheme : 'escalade') ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn primary" id="genStory">Écrire</button></div><p id="genMsg" class="hint" hidden></p></div>` : ''}
      ${mine.length ? `<div class="card" style="padding:4px 16px;margin-bottom:12px">${mine.slice(0, 8).map(t => `<button class="item" data-text="${esc(t.id)}"><div class="m" style="margin:0 0 4px"><span class="tag green">Inventé pour toi</span><span>${esc(themeLabel(t.theme))}</span></div><div class="t">${esc(t.title)}</div></button>`).join('')}</div>` : ''}
      <div class="card" style="padding:4px 16px">${list.map(s => { const read = S.state.read['story:' + s.id]; return `<button class="item${read ? ' read' : ''}" data-story="${esc(s.id)}"><div class="m" style="margin:0 0 4px"><span class="tag">${esc(s.kind === 'paquet' && S.deckById[s.deck] ? S.deckById[s.deck].title : themeLabel(s.theme))}</span><span class="tag ${s.level === 'C1' ? 'red' : 'green'}">${esc(s.level || 'B2')}</span><span>${esc(s.kind === 'paquet' ? wc(s.text) + ' mots' : byline(s))}</span>${read ? '<span>lu</span>' : ''}${isFav(s.id) ? '<span class="fav" aria-label="favori">★</span>' : ''}</div><div class="t">${esc(typo(s.title))}</div><div class="s">${esc(typo(String(s.text).slice(0, 140)))}</div></button>`; }).join('') || `<p class="muted">${S.storyTheme === 'favoris' ? 'Pas encore de favori. En lisant un récit, touche ☆ pour le garder ici.' : 'Aucun récit.'}</p>`}</div>`;
  } else if (S.lire === 'longs') body = longsView();
  else {
    const pasted = S.texts.filter(t => t.kind !== 'story');
    body = `<h1>Mes textes</h1><p class="lead">Colle un article, un mail du labo, un chapitre… et lis-le avec les mêmes outils. Un texte long est coupé en parties, et l’app retient où tu en es.</p>
      <div class="card" style="margin-top:14px"><div class="field"><label for="pTitle">Titre</label><input type="text" id="pTitle" placeholder="Ex. : Article sur la réforme"></div>
      <div class="field"><label for="pText">Texte en français</label><textarea id="pText" placeholder="Colle ton texte ici"></textarea></div>
      <div class="row end"><button class="btn primary" id="pGo">Lire ce texte</button></div></div>
      ${pasted.length ? `<h2>Déjà collés</h2><div class="card" style="padding:4px 16px">${pasted.map(t => `<button class="item" data-text="${esc(t.id)}"><div class="t">${esc(t.title)}</div><div class="s">${esc(String(t.text).slice(0, 120))}</div><div class="m"><span>${wc(t.text).toLocaleString('fr-FR')} mots</span></div></button>`).join('')}</div>` : ''}`;
  }
  v.innerHTML = seg + body;
  for (const b of $$('[data-seg]', v)) b.addEventListener('click', () => { S.lire = b.dataset.seg; refresh(); });
  for (const b of $$('[data-date]', v)) b.addEventListener('click', () => { const [dk, pk] = S.lire === 'breves' ? ['breveDate', 'breveDatePicked'] : ['newsDate', 'newsDatePicked']; S[dk] = b.dataset.date; S[pk] = b !== $('[data-date]', v); refresh(); });
  $('#bridgeCopy', v)?.addEventListener('click', () => copyBridge($('#bridgeBox', v)));
  $('#bridgePaste', v)?.addEventListener('click', async () => {
    let text = '';
    try { text = navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : ''; } catch { }
    if (text && pasteResult(importArticles(text))) { refresh(); return; }
    const box = $('#pasteBox');   // looked up after the wait: the page may have been redrawn meanwhile
    if (!box) return;
    box.hidden = false; $('textarea', box).focus();
    if (text) toast('Le presse-papiers ne contient pas les articles : colle-les ici.');
  });
  $('#pasteGo', v)?.addEventListener('click', () => { if (pasteResult(importArticles($('#pasteBox textarea', v).value))) refresh(); });
  for (const b of $$('[data-theme]', v)) b.addEventListener('click', () => { S.storyTheme = b.dataset.theme; refresh(); });
  bindCommon(v);
  $('#pGo', v)?.addEventListener('click', () => {
    const text = $('#pText').value.trim(); if (text.length < 3) { toast('Colle d’abord un texte.'); return; }
    if (text.length > PASTE_MAX) { toast(`Ce texte est trop long (${Math.round(text.length / 1000)} 000 caractères) : colle-le en morceaux de ${PASTE_MAX / 1000} 000 au plus.`); return; }
    const t = { id: 't' + Date.now().toString(36), kind: 'paste', title: $('#pTitle').value.trim() || text.slice(0, 40) + '…', text, created: Date.now() };
    saveDoc('txt', t); corpus = null; openText(t);
  });
  for (const b of $$('[data-long]', v)) b.addEventListener('click', () => { const s = S.stories.find(x => x.id === b.dataset.long); if (s) openLong(s); });
  $('#toPaste', v)?.addEventListener('click', () => { S.lire = 'coller'; refresh(); $('#pText')?.focus(); });
  $('#genStory', v)?.addEventListener('click', () => genStory($('#genTheme').value));
}
async function genStory(theme) {
  const btn = $('#genStory'), msg = $('#genMsg'); if (!S.sample) return;
  btn.disabled = true; msg.hidden = false; msg.textContent = 'Claude écrit ton histoire…';
  const mine = shuffle(liveWords()).slice(0, 5).map(w => w.fr);
  const prompt = `Écris une micro-fiction ORIGINALE en français de France (100 à 140 mots) dans l'esprit du concours chilien « Santiago en 100 palabras » : une scène du quotidien, des détails concrets, une chute finale surprenante et drôle ou touchante.
Lecteur : un doctorant en mathématiques hispanophone (niveau B2–C1) qui vit en Île-de-France, grimpe et prend le RER.
Thème : ${THEMES[theme] || theme}.
Le texte doit être riche en noms concrets et en verbes précis du quotidien.${mine.length >= 3 ? ` Utilise naturellement au moins trois de ces mots qu'il apprend : ${mine.join(', ')}.` : ''}
Réponds UNIQUEMENT avec un objet JSON : {"title": "titre court", "text": "le texte (paragraphes séparés par \\n\\n)", "glossary": [{"fr": "nom avec un/une ou verbe à l'infinitif", "es": "traducción al español"}]} — 6 à 8 entrées de glossaire, toutes présentes dans le texte.`;
  try {
    const r = await S.sample.json(prompt, { cache: false });
    if (!r || !r.text) throw { code: 'invalid_json' };
    const t = { id: 's' + Date.now().toString(36), kind: 'story', theme, title: String(r.title || 'Sans titre'), text: String(r.text), glossary: Array.isArray(r.glossary) ? r.glossary.filter(g => g && g.fr).map(g => ({ fr: String(g.fr), es: String(g.es || '') })) : [], created: Date.now() };
    saveDoc('txt', t); corpus = null; msg.hidden = true; openText(t);
  } catch (e) { hideClaudeIfDenied(e); msg.textContent = sampleErr(e); }
  finally { btn.disabled = false; }
}

/* ---- reader ---- */
/* favourite récits: {on, t} per story, so that adding and removing both sync by time */
const isFav = id => !!(S.state.favs['story:' + id] || {}).on;
function toggleFav(id) { const on = !isFav(id); S.state.favs['story:' + id] = { on, t: Date.now() }; saveState(); return on; }
function markRead(k) { const r = S.state.read; r[k] = Date.now(); const ks = Object.keys(r); if (ks.length > 900) ks.sort((a, b) => r[a] - r[b]).slice(0, ks.length - 800).forEach(x => delete r[x]); saveState(); }
function openNews(n) {
  markRead('news:' + n.id); touch();
  openReader({
    // the sources with a link are shown as links just below (« Lire sur … ↗ »)
    title: n.title, kicker: n.cat, meta: [frDate(n.date, { weekday: 'long', day: 'numeric', month: 'long' }), [...new Set((n.sources || []).filter(s => !safeUrl(s.url)).map(s => s.name).filter(Boolean))].slice(0, 3).join(', ')].filter(Boolean),
    chapo: n.chapo, paras: String(n.body || '').split(/\n\s*\n/), vocab: n.vocab, sources: n.sources, src: n.title, breve: n.kind === 'breve',
    questions: n.questions, task: n.kind === 'breve' ? null : { sid: n.id, title: n.title, level: 'C1' }, week: n.dossier ? weekFiles().find(f => f.id === n.dossier) || null : null, side: n.dossier ? n : null,
  });
}
function openStory(s) {
  if (s.kind === 'long') { openLong(s); return; }
  if (s.kind === 'paquet') { openDeckText(s); return; }
  markRead('story:' + s.id); touch();
  openReader({ title: s.title, kicker: s.author || themeLabel(s.theme), meta: [s.author ? [s.work, s.year].filter(Boolean).join(', ') : 'Écrit par Claude', s.level || 'B2', wc(s.text) + ' mots'], paras: String(s.text).split(/\n\s*\n/), vocab: s.glossary, vocabTitle: 'Glossaire', src: s.title, credit: storyCredit(s), favId: s.id, posKey: 'story:' + s.id, questions: s.questions, task: { sid: s.id, title: s.title, level: s.level || 'B2' }, next: () => { const pool = S.stories.filter(x => !x.kind && !S.state.read['story:' + x.id] && x.id !== s.id); return pool.length ? pick(pool) : null; } });
}
function openText(t, k) {
  touch(); const parts = partsOf(t), pos = posOf(t), i = Math.max(0, Math.min(parts.length - 1, k == null ? (pos ? pos.p || 0 : 0) : k)), p = parts[i] || { paras: [] }, many = parts.length > 1;
  openReader({
    title: t.title, sub: p.title, kicker: t.kind === 'story' ? 'Inventé pour toi' : 'Mon texte', meta: [many ? `partie ${i + 1} sur ${parts.length}` : '', wc(p.paras.join(' ')) + ' mots'].filter(Boolean), paras: p.paras, vocab: t.glossary, vocabTitle: 'Glossaire', src: t.title, textId: t.id,
    posKey: 'text:' + t.id, part: i, parts: parts.map(x => x.title), goPart: j => { closePage(); openText(t, j); }, task: { sid: t.id + (many ? ':' + (i + 1) : ''), title: t.title + (many ? ` (${p.title})` : ''), level: 'C1' },
  });
}
const wc = s => (String(s).match(/[A-Za-zÀ-ÿœŒ]+/g) || []).length;
function openReader(doc) {
  const R = { tokens: [], paras: [], doc, sel: null };
  openPage(doc.kicker || 'Lecture', (root, tools) => {
    const known = knownForms(); let pi = 0;
    const paras = doc.paras.filter(p => p.trim());
    // the words of a deck marked in its text (doc.marks : places in each paragraph)
    const flagsOf = (p, l) => { if (!l || !l.length) return null; const f = new Array(p.length).fill(0); for (const g of l) f.fill(4, g.a, g.b); return f; };
    const bodyHtml = paras.map((p, i) => `<p data-p="${pi}">${doc.marks ? tokenize(R, p, pi++, known, flagsOf(p, doc.marks[i]) || new Array(p.length).fill(0)) : tokenize(R, p.trim(), pi++, known)}</p>`).join('');
    // the headline and the chapo are tappable too (numbered after the body, so reading aloud keeps its paragraphs)
    const titleHtml = tokenize(R, doc.title, pi++, known), chapoHtml = doc.chapo ? tokenize(R, doc.chapo, pi++, known) : '';
    // one link per source name, three at most (the full list stays at the end of the article)
    const srcs = (doc.sources || []).filter((x, i, a) => x && safeUrl(x.url) && a.findIndex(y => y && (y.name || y.url) === (x.name || x.url)) === i).slice(0, 3);
    const host = u => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return ''; } };
    const srcTop = !srcs.length ? '' : doc.breve
      ? `<a class="btn small srclink" href="${esc(safeUrl(srcs[0].url))}" target="_blank" rel="noopener">Lire sur ${esc(srcs[0].name || host(srcs[0].url) || 'le site')} ↗</a>`
      : `<span class="small">${srcs.length > 1 ? 'Sources' : 'Source'} :</span> ${srcs.map(x => `<a class="srclink" href="${esc(safeUrl(x.url))}" target="_blank" rel="noopener">${esc(x.name || host(x.url))} ↗</a>`).join(' ')}`;
    const vocab = (doc.vocab || []).filter(x => x && x.fr);
    root.innerHTML = `<article class="reader">
      ${doc.kicker ? `<div class="kicker">${esc(doc.kicker)}</div>` : ''}<h1>${titleHtml}</h1>${doc.sub ? `<div class="sub">${esc(typo(doc.sub))}</div>` : ''}
      ${doc.chapo ? `<p class="chapo${(doc.parts || []).length ? ' intro' : ''}">${chapoHtml}</p>` : ''}
      <div class="meta">${(doc.meta || []).map(m => `<span>${esc(m)}</span>`).join('<span>·</span>')}</div>
      ${srcTop ? `<div class="srctop">${srcTop}</div>` : ''}
      ${doc.week ? `<div class="box"><h3>${doc.side.role === 'pour' ? 'Pour' : doc.side.role === 'contre' ? 'Contre' : 'Le débat de la semaine'}</h3><p>Deux textes défendent des positions opposées. Lis les deux, puis écris une synthèse de 220 à 240 mots.</p><div class="row">${doc.week.ns.filter(x => x.id !== doc.side.id).map(x => `<button class="btn small" data-other="${esc(x.id)}">Lire l’autre texte</button>`).join('')}<button class="btn small" id="weekGo">Écrire la synthèse</button></div></div>` : ''}
      <div class="body" id="rbody">${bodyHtml}</div>
      ${(doc.parts || []).length > 1 ? `<div class="row partnav">${doc.part ? '<button class="btn" id="pPrev">← Précédente</button>' : ''}${doc.part < doc.parts.length - 1 ? `<button class="btn primary" id="pNext">Suivante →</button>` : '<span class="muted small">Fin du texte.</span>'}</div>` : ''}
      ${doc.practice ? `<div class="card" style="margin-top:18px"><h3>À toi</h3><p class="muted small" style="margin:4px 0 12px">Les mots surlignés viennent du paquet. Retrouve-les de mémoire, puis écris ton propre texte avec eux.</p><div class="row"><button class="btn primary small" id="prGaps">Compléter le texte</button>${doc.practice.sujet ? '<button class="btn small" id="prWrite">Écrire avec ces mots</button>' : ''}</div></div>` : ''}
      ${questionsHtml(doc)}
      ${vocab.length ? `<h2>${esc(doc.vocabTitle || 'Vocabulaire')}</h2><div class="vocab card" style="padding:4px 14px">${vocab.map((x, i) => `<div class="v"><div><b>${esc(x.fr)}</b><div class="muted small">${esc(x.es || '')}</div></div><button class="iconbtn${hasWord(x.fr) ? ' on' : ''}" data-v="${i}" aria-label="Ajouter ${esc(x.fr)}">${hasWord(x.fr) ? ico.check : ico.plus}</button></div>`).join('')}</div>` : ''}
      ${doc.breve && safeUrl(doc.sources?.[0]?.url) ? `<div class="row" style="margin-top:18px"><a class="btn" href="${esc(safeUrl(doc.sources[0].url))}" target="_blank" rel="noopener">Lire l’article complet ↗</a></div><p class="hint">Titre et résumé publiés par ${esc(doc.sources[0].name || 'le journal')} dans son flux d’actualités. L’article complet est sur son site, ${/the conversation/i.test(doc.sources[0].name || '') ? 'en accès libre' : 'parfois réservé aux abonnés'}.</p>` : ''}
      ${!doc.breve && (doc.sources || []).length ? `<h2>Sources</h2><div class="sources">${doc.sources.map(s => safeUrl(s.url) ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.name || s.url)} ↗</a>` : '').join('')}</div><p class="hint">Articles rédigés par Claude à partir de ces sources ; lis l’original pour aller plus loin.</p>` : ''}
      <p class="hint">Astuce : touche un mot pour le chercher, puis élargis la sélection avec « + » pour une expression. Les mots soulignés en pointillés sont déjà dans ton carnet.</p>
      ${doc.credit || ''}
      ${doc.next || doc.favId ? `<div class="row" style="margin-top:18px">${doc.favId ? `<button class="btn" id="favBtn" aria-pressed="false"></button>` : ''}${doc.next ? `<button class="btn" id="nextStory">Récit suivant</button>` : ''}</div>` : ''}
      ${(doc.parts || []).length > 1 ? `<h2>Les parties</h2><div class="card" style="padding:4px 16px">${doc.parts.map((t, i) => { const done = ((S.state.pos[doc.posKey] || {}).done || []).includes(i); return `<button class="item${done ? ' read' : ''}" data-part="${i}"${i === doc.part ? ' aria-current="true"' : ''}><div class="t">${i + 1}. ${esc(typo(t || 'Partie ' + (i + 1)))}</div>${i === doc.part || done ? `<div class="m">${i === doc.part ? '<span>ici</span>' : ''}${done ? '<span>lue</span>' : ''}</div>` : ''}</button>`; }).join('')}</div>` : ''}
      ${doc.textId ? `<div class="row" style="margin-top:18px"><button class="btn ghost small" id="delText" style="color:var(--red)">Supprimer ce texte</button></div>` : ''}
    </article>`;
    // tools: font size + listen
    tools.innerHTML = `<button class="iconbtn" id="fsDown" aria-label="Texte plus petit" style="font-weight:700">A−</button><button class="iconbtn" id="fsUp" aria-label="Texte plus grand" style="font-weight:700;font-size:19px">A+</button>${S.tts ? `<button class="iconbtn" id="listen" aria-label="Écouter le texte">${ico.speak}</button>` : ''}${doc.favId ? '<button class="iconbtn fav" id="fav"></button>' : ''}`;
    $('#fsDown', tools).onclick = () => setFs(-1); $('#fsUp', tools).onclick = () => setFs(1);
    if (doc.favId) {
      const showFav = () => {
        const on = isFav(doc.favId), top = $('#fav', tools), bottom = $('#favBtn', root);
        top.classList.toggle('on', on); top.innerHTML = on ? ico.starOn : ico.star; top.setAttribute('aria-pressed', on);
        top.setAttribute('aria-label', on ? 'Retirer des favoris' : 'Ajouter aux favoris');
        bottom.setAttribute('aria-pressed', on); bottom.textContent = on ? '★ Dans tes favoris' : '☆ Ajouter aux favoris';
      };
      const flip = () => { const on = toggleFav(doc.favId); showFav(); toast(on ? 'Ajouté à tes favoris : Lire → Récits → ★ Favoris' : 'Retiré de tes favoris'); };
      $('#fav', tools).onclick = flip; $('#favBtn', root).onclick = flip; showFav();
    }
    $('#listen', tools)?.addEventListener('click', e => listenAll(R, paras, e.currentTarget, root));
    root.addEventListener('click', e => {
      const w = e.target.closest('.w'); if (w) { selectTok(R, +w.dataset.i, +w.dataset.i, root); return; }
      const v = e.target.closest('[data-v]'); if (v) { const x = vocab[+v.dataset.v]; const sentence = findSentence(R, x.fr); addWord({ fr: x.fr, es: x.es, ex: sentence ? [{ fr: sentence, src: doc.src }] : [] }); v.classList.add('on'); v.innerHTML = ico.check; }
    });
    root.addEventListener('mouseup', () => { const s = String(window.getSelection() || '').trim(); if (s && s.length > 1 && s.length < 80 && /\s/.test(s)) { const node = window.getSelection().anchorNode?.parentElement?.closest('.w'); openLookup({ text: s, sentence: node ? sentenceOf(R, +node.dataset.i) : '', src: doc.src, R: null }); } });
    $('#pPrev', root)?.addEventListener('click', () => doc.goPart(doc.part - 1)); $('#pNext', root)?.addEventListener('click', () => doc.goPart(doc.part + 1));
    for (const b of $$('[data-part]', root)) b.addEventListener('click', () => doc.goPart(+b.dataset.part));
    $('#prGaps', root)?.addEventListener('click', () => { closePage(); openGaps(doc.practice); }); $('#prWrite', root)?.addEventListener('click', () => { closePage(); startWriting(deckTask(doc.practice)); });
    $('#weekGo', root)?.addEventListener('click', () => { closePage(); startWriting(weekTask(doc.week)); });
    for (const b of $$('[data-other]', root)) b.addEventListener('click', () => { const n = S.news.find(x => x.id === b.dataset.other); if (n) { closePage(); openNews(n); } });
    bindQuestions(root, doc);
    trackReading(root, doc);
    $('#nextStory', root)?.addEventListener('click', () => { const n = doc.next(); if (n) { closePage(); openStory(n); } else toast('Tu as tout lu !'); });
    $('#delText', root)?.addEventListener('click', () => { saveDoc('txt', { id: doc.textId, deleted: true }); delete S.state.pos['text:' + doc.textId]; saveState(); corpus = null; closePage(); });
  });
}
function setFs(d) { const s = S.state.settings; s.fs = Math.max(15, Math.min(26, s.fs + d)); const pb = $('#pbody'), w = $$('#rbody .w').find(x => x.getBoundingClientRect().top > pb.getBoundingClientRect().top), y = w && w.getBoundingClientRect().top; document.documentElement.style.setProperty('--fs', s.fs + 'px'); if (w) pb.scrollTop += w.getBoundingClientRect().top - y; saveState(); }
function listenAll(R, paras, btn, root) {
  if (!S.tts) return;
  if (btn.classList.contains('on')) { try { S.tts.stop(); } catch { } btn.classList.remove('on'); return; }
  btn.classList.add('on');
  const lines = paras.flatMap((p, i) => (p.match(/[\s\S]{1,1900}(?=\s|$)/g) || [p]).map(t => ({ text: t, id: 'p' + i, language: 'fr-FR' })));
  let off = null; try { off = S.tts.onLine(({ id }) => { $$('#rbody p', root).forEach(p => p.classList.toggle('speaking', 'p' + p.dataset.p === id)); }); } catch { }
  S.tts.speak(lines, { rate: S.state.settings.rate }).catch(() => { }).finally(() => { btn.classList.remove('on'); $$('#rbody p.speaking', root).forEach(p => p.classList.remove('speaking')); if (typeof off === 'function') off(); });
}
function sentenceOf(R, i) { const t = R.tokens[i]; if (!t) return ''; return R.paras[t.p].slice(t.sa, t.sb).trim(); }
function bracketed(R, a, b) {
  const ta = R.tokens[a], tb = R.tokens[b]; const p = R.paras[ta.p];
  const s0 = ta.sa, s1 = Math.max(ta.sb, tb.sb);
  return (p.slice(s0, ta.a) + '[' + p.slice(ta.a, tb.b) + ']' + p.slice(tb.b, s1)).trim();
}
function findSentence(R, fr) {
  const target = stripSe(stripArt(fr)).toLowerCase().replace(/[’']/g, "'");
  if (target.length > 2) for (let p = 0; p < R.paras.length; p++) {
    const txt = R.paras[p], low = txt.toLowerCase().replace(/[’']/g, "'"); let i = low.indexOf(target);
    // (a whole word, or its plural or feminine : not « croc » in « accroché »)
    while (i >= 0 && (/\p{L}/u.test(low[i - 1] || '') || !/^(e?s|e|x)?(?!\p{L})/u.test(low.slice(i + target.length)))) i = low.indexOf(target, i + 1);
    if (i < 0) continue;
    const tok = R.tokens.find(t => t.p === p && t.sa <= i && i < t.sb);
    const sa = tok ? tok.sa : 0, sb = tok ? tok.sb : txt.length;
    return (txt.slice(sa, i) + '[' + txt.slice(i, i + target.length) + ']' + txt.slice(i + target.length, sb)).trim();
  }
  const isVerb = /^(se |s['’])/i.test(fr) || /(er|ir|re)$/i.test(target);
  const forms = formsFor(fr, fr, isVerb ? 'v.' : 'n.');
  for (let i = 0; i < R.tokens.length; i++) if (forms.includes(norm(R.tokens[i].w))) return bracketed(R, i, i);
  return '';
}
function selectTok(R, a, b, root) {
  const ta = R.tokens[a], tb = R.tokens[b]; if (!ta || !tb || ta.p !== tb.p) return;
  R.sel = { a, b };
  $$('.w.sel', root).forEach(e => e.classList.remove('sel'));
  for (let i = a; i <= b; i++) root.querySelector(`.w[data-i="${i}"]`)?.classList.add('sel');
  const text = R.paras[ta.p].slice(ta.a, tb.b);
  // a sentence with a blank (« Pratiquer », grammar exercises, hint of a card) : R.fill puts the answer back, in the
  // context saved with a word and, once the answer is on screen (R.reveal), in the sheet too
  const show = s => R.fill && R.reveal ? R.fill(s) : s;
  // « Ailleurs dans tes lectures » leaves out the source of the sentence (it holds the answer), also in the words looked up
  // from the sheet ; before the answer, the examples of the grammar lesson too (R.hideSrc)
  const hide = R.fill ? { texts: R.paras.filter(p => p.includes('___')).flatMap(p => [p, R.fill(p)]), src: R.reveal ? null : R.hideSrc || null } : null;
  openLookup({ text: show(text), sentence: show(sentenceOf(R, a)), ctx: show(bracketed(R, a, b)), src: R.doc.src, R, root, fill: R.fill || null, hide });
}
/* the answers put back in the blanks (___) of a sentence, or of a piece of it, in order */
const blankFill = answers => s => { let k = 0; return String(s).replace(/___/g, m => k < answers.length ? String(answers[k++]).replace(/[[\]]/g, '') : m); };

/* ================= Long texts, questions, texts of the decks ================= */
/* a text cut in parts of 1 200 to 1 500 words, at the paragraphs ; a paragraph without end (pasted without line breaks)
   is cut at its sentences first */
const cutPara = p => {
    if (countWords(p) <= 420) return [p];
    const out = []; let cur = ''; for (const x of phrasesOf(p)) { cur += (cur ? ' ' : '') + x.s; if (countWords(cur) >= 140) { out.push(cur); cur = ''; } } if (cur) out.push(cur); return out;
  };
function splitParts(text) {
  const paras = String(text || '').split(/\n\s*\n|\n/).map(p => p.trim()).filter(Boolean).flatMap(cutPara);
  const n = paras.map(countWords), total = n.reduce((a, b) => a + b, 0); if (total <= 1800) return [paras];
  const goal = total / Math.max(2, Math.round(total / 1350)), parts = [[]]; let c = 0;
  paras.forEach((p, i) => { if (c + n[i] / 2 > goal && parts[parts.length - 1].length) { parts.push([]); c = 0; } parts[parts.length - 1].push(p); c += n[i]; });
  return parts;
}
/* where the reading stopped (long texts only : key → {p part, q paragraph}), and the words read, for « Progrès » :
   the paragraphs that went by, at 350 words a minute at most */
const READ = new Map();
function trackReading(root, doc) {
  const pb = $('#pbody'), ps = $$('#rbody p', root); if (!ps.length) return;
  const cum = []; ps.reduce((a, p, i) => cum[i] = a + countWords(p.textContent), 0);
  const total = cum[cum.length - 1], key = doc.posKey, id = (key || doc.title) + '|' + (doc.part || 0), long = key && (total > 400 || (doc.parts || []).length > 1);
  const pos = long && S.state.pos[key], q0 = pos && (pos.p || 0) === (doc.part || 0) && pos.q > 0 && pos.q < ps.length ? pos.q : 0;
  let far = -1, T = 0, t0 = Date.now(); const from = q0 ? cum[q0 - 1] : 0;
  if (q0) {
    ps[q0].insertAdjacentHTML('beforebegin', '<div class="here"><span>Tu en étais là</span><button class="btn small ghost" id="toTop">Revenir au début</button></div>');
    const h = $('.here', root); pb.scrollTop += h.getBoundingClientRect().top - pb.getBoundingClientRect().top - 12;
    $('#toTop', root).onclick = () => { h.remove(); pb.scrollTop = 0; };
  }
  const credit = () => { const n = Math.min(far >= 0 ? cum[far] : 0, from + (Date.now() - t0) / 60000 * 350), had = Math.max(READ.get(id) || 0, from); if (n > had + 5) { addVol('r', n - had); READ.set(id, n); } };
  const look = () => {
    if (!root.isConnected) return; const box = pb.getBoundingClientRect(); let q = 0;
    ps.forEach((p, i) => { const b = p.getBoundingClientRect().bottom; if (b < box.top + 48) q = i + 1; if (b <= box.bottom + 6) far = Math.max(far, i); });
    if (!long) return;
    const last = (doc.part || 0) >= (doc.parts || [0]).length - 1, old = S.state.pos[key] || {}, done = new Set(old.done || []);
    const end = ps[ps.length - 1].getBoundingClientRect().bottom <= box.bottom + 6; if (end) { done.add(doc.part || 0); q = 0; }
    // the end of a part : the next one is where to go on ; the end of the text : nothing left to go back to
    const n = end ? (last ? { p: 0, q: 0 } : { p: (doc.part || 0) + 1, q: 0 }) : { p: doc.part || 0, q: Math.min(q, ps.length - 1) };
    if (old.p !== n.p || old.q !== n.q || done.size !== (old.done || []).length) { S.state.pos[key] = Object.assign(n, { done: [...done], t: Date.now() }); trimPos(); saveState(); }
  };
  const on = () => { if (!root.isConnected) { off(); return; } clearTimeout(T); T = setTimeout(look, 300); };
  const vis = () => { if (document.visibilityState === 'hidden') { look(); credit(); } };
  const off = () => { clearTimeout(T); pb.removeEventListener('scroll', on); document.removeEventListener('visibilitychange', vis); look(); credit(); };
  pb.addEventListener('scroll', on, { passive: true }); document.addEventListener('visibilitychange', vis);
  setTimeout(() => { if (root.isConnected) look(); }, 400);
  const top = PAGES[PAGES.length - 1]; if (top) { if (top.cleanup) top.cleanup(); top.cleanup = off; }
}
function trimPos() { const p = S.state.pos, ks = Object.keys(p); if (ks.length > 200) ks.sort((a, b) => (p[a].t || 0) - (p[b].t || 0)).slice(0, ks.length - 180).forEach(k => delete p[k]); }
/* a long text in parts : a classic, or a pasted text */
function partsOf(x) { return x.kind === 'long' ? x.parts.map(p => ({ title: p.title, paras: String(p.text).split(/\n\s*\n/).flatMap(cutPara) })) : splitParts(x.text).map((paras, i, a) => ({ title: a.length > 1 ? `Partie ${i + 1}` : '', paras })); }
const posOf = x => S.state.pos[(x.kind === 'long' ? 'story:' : 'text:') + x.id];
function openLong(s, k) {
  const parts = partsOf(s), pos = posOf(s), i = Math.max(0, Math.min(parts.length - 1, k == null ? (pos ? pos.p || 0 : 0) : k)), p = parts[i], mine = x => !x.part || x.part === i + 1;
  markRead('story:' + s.id); touch();
  openReader({
    title: s.title, sub: p.title, kicker: s.author, meta: [[s.work, s.year].filter(Boolean).join(', '), s.level || 'C1', parts.length > 1 ? `partie ${i + 1} sur ${parts.length}` : '', wc(p.paras.join(' ')) + ' mots'].filter(Boolean),
    chapo: i ? '' : s.chapo, paras: p.paras, vocab: (s.glossary || []).filter(mine), vocabTitle: 'Glossaire', src: s.title, credit: storyCredit(s), favId: s.id,
    posKey: 'story:' + s.id, part: i, parts: parts.map(x => x.title), goPart: j => { closePage(); openLong(s, j); },
    questions: (s.questions || []).filter(q => q.part ? q.part === i + 1 : i === parts.length - 1), task: { sid: `${s.id}:${i + 1}`, title: `${s.title}${parts.length > 1 ? ` (${p.title})` : ''}`, level: s.level || 'C1' },
  });
}

/* ---- after a text : questions of the C1 kind, a written answer, a summary ---- */
const ASK = ['Quelle est l’idée principale du texte ? Formule-la en une phrase, avec tes propres mots.', 'Quel est le ton de l’auteur ou de l’autrice : neutre, ironique, inquiet, admiratif… ? Appuie-toi sur deux indices du texte.', 'Qu’est-ce que le texte laisse entendre sans le dire directement ?', 'Quelle objection pourrait-on faire, et comment y répondre ?'];
const askable = doc => !!doc.task && (doc.questions || []).length > 0 || (!!doc.task && wc((doc.paras || []).join(' ')) >= 180);
function questionsHtml(doc) {
  if (!askable(doc)) return ''; const qs = doc.questions && doc.questions.length ? doc.questions : ASK.map(q => ({ q }));
  return `<h2>Pour aller plus loin</h2><div class="card"><ol class="ask">${qs.map(x => `<li>${esc(typo(x.q))}${x.a ? `<details><summary>Une réponse possible</summary><p>${esc(typo(x.a))}</p></details>` : ''}</li>`).join('')}</ol>
    <div class="row" style="margin-top:12px"><button class="btn small" id="askWrite">Répondre par écrit</button><button class="btn small" id="askSum">Résumer en 80 à 100 mots</button></div></div>`;
}
function bindQuestions(root, doc) {
  const docs = () => [{ title: doc.title + (doc.sub ? ' · ' + doc.sub : ''), text: (doc.paras || []).join('\n\n').slice(0, 14000) }], t = doc.task;
  const qs = doc.questions && doc.questions.length ? doc.questions.map(x => x.q) : ASK;
  $('#askWrite', root)?.addEventListener('click', () => startWriting({ kind: 'questions', sid: 'q:' + t.sid, title: t.title, level: t.level || 'C1', consigne: 'Réponds à ces questions par écrit, en phrases complètes et avec tes propres mots.\n' + qs.map((q, i) => `${i + 1}. ${q}`).join('\n'), docs: docs() }));
  $('#askSum', root)?.addEventListener('click', () => startWriting({ kind: 'resume', sid: 's:' + t.sid, title: t.title, level: t.level || 'C1', consigne: 'Résume ce texte en 80 à 100 mots : l’essentiel seulement, dans l’ordre des idées, avec tes propres mots et sans donner ton avis.', docs: docs() }));
}

/* ---- the texts of the decks : {form in the text|card} ; read with the words marked, completed from memory, then a text to write ---- */
const GAP_RE = /\{([^|{}]+)\|([^{}]+)\}/g;
/* the paragraphs without the marks, and the place of each word : [{text, gaps: [{a, b, id}]}] */
function gapParas(s) {
  return typo(s.raw || s.text).split(/\n\s*\n/).map(p => p.trim()).filter(Boolean).map(p => {
    let text = '', last = 0, m; const gaps = []; GAP_RE.lastIndex = 0;
    while ((m = GAP_RE.exec(p))) { text += p.slice(last, m.index); gaps.push({ a: text.length, b: text.length + m[1].length, id: m[2] }); text += m[1]; last = m.index + m[0].length; }
    return { text: text + p.slice(last), gaps };
  });
}
const cardOf = (deck, id) => { const d = S.deckById[deck]; return d && d.cards.find(c => c.id === id) || null; };
const deckTexts = d => S.stories.filter(s => s.kind === 'paquet' && s.deck === d.id);
function deckTask(s) { const x = s.sujet; return x && { kind: 'paquet', sid: s.id, level: s.level || 'B2', title: x.title, consigne: x.consigne, mots: (x.cartes || []).map(id => cardOf(s.deck, id)).filter(Boolean).map(c => ({ id: wordId(c.fr), fr: c.fr, es: c.es, pos: c.pos })) }; }
function openDeckText(s) {
  markRead('story:' + s.id); touch(); const ps = gapParas(s), d = S.deckById[s.deck];
  openReader({
    title: s.title, kicker: d ? d.title : 'Paquet', meta: ['Écrit par Claude', s.level || 'B2', wc(s.text) + ' mots'], paras: ps.map(p => p.text), marks: ps.map(p => p.gaps), deck: s.deck, vocab: s.glossary, vocabTitle: 'Glossaire', src: s.title, credit: storyCredit(s), favId: s.id,
    posKey: 'story:' + s.id, questions: s.questions, task: { sid: s.id, title: s.title, level: s.level || 'B2' }, practice: s,
  });
}
function openGaps(s) {
  const ps = gapParas(s), total = ps.reduce((a, p) => a + p.gaps.length, 0), d = S.deckById[s.deck];
  openPage('Compléter', root => {
    let score = 0, seen = 0; const missed = [], ans = {};
    const R = tapCtx(s.title);
    const field = (p, g, k) => { const w = p.text.slice(g.a, g.b); return `<input type="text" class="gap" data-g="${k}" lang="fr" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" aria-label="mot ${k + 1}" style="width:${Math.max(4, Math.min(24, w.length + 2))}ch">`; };
    // « l’ » before a gap and the full stop after it stay on its line
    const paraHtml2 = p => {
      let h = '', at = 0;
      p.gaps.forEach((g, k) => {
        const pre = (/(?:^|[\s(«])(?:\p{L}{1,3}['’]|[(«][\s\u00a0\u202f]?)$/u.exec(p.text.slice(at, g.a)) || [''])[0].trimStart(), post = (/^(?:[\u00a0\u202f ]?[.,;:!?)»…]+)/.exec(p.text.slice(g.b, p.gaps[k + 1] ? p.gaps[k + 1].a : undefined)) || [''])[0];
        h += esc(p.text.slice(at, g.a - pre.length)) + (pre || post ? `<span class="nw">${esc(pre)}${field(p, g, k)}${esc(post)}</span>` : field(p, g, k)); at = g.b + post.length;
      });
      return h + esc(p.text.slice(at));
    };
    const bank = p => shuffle(p.gaps).map(g => cardOf(s.deck, g.id)).filter(Boolean).map(c => `<span class="bk"><b>${esc(c.fr)}</b> <span class="muted">${esc(c.es)}</span></span>`).join('');
    root.innerHTML = `<h1 style="font-size:26px">${esc(typo(s.title))}</h1><p class="lead">Écris chaque mot à la forme qui convient : temps, genre, nombre. L’espagnol et la forme de base t’aident ; les accents comptent.</p>
      <div class="gaps">${ps.map((p, i) => `<section data-p="${i}"><p class="gp">${paraHtml2(p)}</p>${p.gaps.length ? `<div class="bank">${bank(p)}</div><div class="row"><button class="btn small primary" data-chk="${i}">Vérifier</button></div>` : ''}</section>`).join('')}</div><div id="gEnd"></div>`;
    const check = i => {
      const sec = root.querySelector(`section[data-p="${i}"]`), p = ps[i]; if (!sec || ans[i]) return;
      const ins = $$('.gap', sec); if (ins.every(x => !x.value.trim()) && !sec.dataset.nul) { sec.dataset.nul = 1; ins[0].focus(); toast('Rien d’écrit : touche encore « Vérifier » pour voir les réponses'); return; }
      ans[i] = 1; let h = '', at = 0;
      p.gaps.forEach((g, k) => {
        const good = p.text.slice(g.a, g.b), v = ins[k].value.trim(), r = compareTo(v || '—', [good, ...((s.alt || {})[g.id] || [])]), ok = r === 'same' || r === 'virgule', c = cardOf(s.deck, g.id); seen++;
        h += esc(p.text.slice(at, g.a)) + (ok ? `<span class="gok">${esc(good)}</span>` : `<span class="gko">${v ? `<del>${esc(v)}</del> ` : ''}<ins>${esc(good)}</ins></span>`); at = g.b;
        if (ok) score++; else if (c) {
          missed.push(c); const w = S.words[wordId(c.fr)];
          if (w && !w.deleted) { const n = clone(w); n.srs = n.srs || {}; for (const x of DIRS()) if (!isNew(n, x)) n.srs[x] = pullToday(n.srs[x]); saveWord(n); }
        }
      });
      $('.gp', sec).innerHTML = h + esc(p.text.slice(at)); $('.bank', sec)?.remove(); $('.row', sec)?.remove(); touch();
      if (seen >= total) finish(); else { const nx = $$('.gap', root)[0]; if (nx) nx.focus({ preventScroll: true }); }
    };
    const finish = () => {
      const key = 'trous:' + s.id, old = S.state.pos[key] || {}; S.state.pos[key] = { s: score, n: total, best: Math.max(old.best || 0, score), t: Date.now() }; trimPos(); saveState();
      const toAdd = [...new Set(missed)].filter(c => !hasWord(c.fr));
      $('#gEnd', root).innerHTML = `<div class="hero" style="margin-top:22px"><div class="kicker">Résultat</div><div class="big">${score}<small>/ ${total}</small></div><p class="lead">${missed.length ? 'Les mots ratés qui sont dans ton carnet reviennent dans tes révisions d’aujourd’hui.' : 'Sans faute !'}</p><div class="row" style="margin-top:14px">${toAdd.length ? `<button class="btn primary" id="gAdd">Ajouter ${toAdd.length > 1 ? `les ${toAdd.length} mots ratés` : 'le mot raté'}</button>` : ''}${s.sujet ? `<button class="btn${toAdd.length ? '' : ' primary'}" id="gWrite">Écrire avec ces mots</button>` : ''}<button class="btn" id="fin">Fermer</button></div></div>
        ${missed.length ? `<h2>À retravailler</h2><div class="card" style="padding:4px 16px">${[...new Set(missed)].map(c => `<div class="wordrow" style="cursor:default"><div class="fr">${tapHtml(R, c.fr)}</div><div class="es">${esc(c.es)}</div></div>`).join('')}</div>` : ''}`;
      bindTap($('#gEnd', root), () => R);
      $('#gAdd', root)?.addEventListener('click', e => { for (const c of toAdd) addWord(cardToWord(c, s.deck), true); e.currentTarget.disabled = true; toast(plural(toAdd.length, 'mot') + ' dans ton carnet'); });
      $('#gWrite', root)?.addEventListener('click', () => { closePage(); startWriting(deckTask(s)); }); $('#fin', root).onclick = closePage;
      $('#gEnd', root).scrollIntoView({ block: 'nearest' });
    };
    for (const b of $$('[data-chk]', root)) b.addEventListener('click', () => check(+b.dataset.chk));
    root.addEventListener('keydown', e => { const g = e.target.closest && e.target.closest('.gap'); if (!g || e.key !== 'Enter') return; e.preventDefault(); const sec = g.closest('section'), all = $$('.gap', sec), nx = all[all.indexOf(g) + 1]; if (nx) nx.focus(); else check(+sec.dataset.p); });
  });
}
/* the block « Avec ces mots » of a deck page, and the end of its texts */
function practiceHtml(d) {
  const l = deckTexts(d); if (!l.length) return '';
  return `<div class="card" style="margin:14px 0"><h3>Mettre ces mots en pratique</h3><p class="muted small" style="margin:4px 0 4px">Des textes écrits avec le vocabulaire du paquet : lis, complète de mémoire, puis écris à ton tour.</p>
    ${l.map(s => { const g = S.state.pos['trous:' + s.id], read = S.state.read['story:' + s.id]; return `<div class="ptxt"><div class="t">${esc(typo(s.title))}</div><div class="m"><span class="tag ${s.level === 'C1' ? 'red' : 'green'}">${esc(s.level || 'B2')}</span><span>${wc(s.text)} mots</span>${read ? '<span>lu</span>' : ''}${g ? `<span>${g.best}/${g.n} complétés</span>` : ''}</div><div class="row"><button class="btn small${read ? '' : ' primary'}" data-pr="${esc(s.id)}">Lire</button><button class="btn small" data-pg="${esc(s.id)}">Compléter</button>${s.sujet ? `<button class="btn small" data-pw="${esc(s.id)}">Écrire</button>` : ''}</div></div>`; }).join('')}</div>`;
}
function bindPractice(root) {
  const by = id => S.stories.find(s => s.id === id);
  for (const b of $$('[data-pr]', root)) b.addEventListener('click', () => openDeckText(by(b.dataset.pr)));
  for (const b of $$('[data-pg]', root)) b.addEventListener('click', () => openGaps(by(b.dataset.pg)));
  for (const b of $$('[data-pw]', root)) b.addEventListener('click', () => startWriting(deckTask(by(b.dataset.pw))));
}

/* ---- « Longs » : what is being read, the classics in parts, the articles of The Conversation (title and link) ---- */
const PASTE_MAX = 120000;
function longsView() {
  const longs = S.stories.filter(s => s.kind === 'long'), going = [...longs, ...S.texts.filter(t => t.kind !== 'story')].map(x => [x, posOf(x)]).filter(([, p]) => p && (p.p || p.q)).sort((a, b) => b[1].t - a[1].t).slice(0, 3);
  const since = daysAgo(14), conv = S.news.filter(n => n.kind === 'breve' && /the conversation/i.test(n.source || '') && n.date >= since).slice(0, 12);
  const line = s => { const p = posOf(s), n = s.parts.length, k = p ? (p.done || []).length : 0; return `<button class="item" data-long="${esc(s.id)}"><div class="m" style="margin:0 0 4px"><span class="tag red">${esc(s.level || 'C1')}</span><span>${esc(byline(s))}</span><span>${wc(s.text).toLocaleString('fr-FR')} mots${n > 1 ? ` en ${n} parties` : ''}</span>${isFav(s.id) ? '<span class="fav" aria-label="favori">★</span>' : ''}</div><div class="t">${esc(typo(s.title))}</div><div class="s">${esc(typo(s.chapo || ''))}</div>${k ? `<div class="bar" style="width:100%;margin-top:8px"><i style="width:${Math.round(100 * k / n)}%"></i></div>` : ''}</button>`; };
  return `<h1>Lectures longues</h1><p class="lead">Pour tenir la distance : des textes d’auteurs en plusieurs parties, avec un glossaire et des questions. L’app retient où tu en es.</p>
    ${going.length ? `<h2>Reprendre</h2><div class="card" style="padding:4px 16px">${going.map(([x, p]) => { const n = partsOf(x).length; return `<button class="item" data-${x.kind === 'long' ? 'long' : 'text'}="${esc(x.id)}"><div class="t">${esc(typo(x.title))}</div><div class="s">${n > 1 ? `Partie ${(p.p || 0) + 1} sur ${n}` : 'Là où tu as laissé le texte'}</div></button>`; }).join('')}</div>` : ''}
    <h2>Textes d’auteurs</h2><div class="card" style="padding:4px 16px">${longs.map(line).join('') || '<p class="muted">Textes en cours de chargement.</p>'}</div>
    <h2>Articles de fond</h2>${conv.length ? `<div class="card" style="padding:4px 16px">${conv.map(newsItem).join('')}</div>` : ''}
    <div class="card" style="margin-top:12px"><p style="margin:0 0 10px">${conv.length ? 'Ces articles sont écrits par des universitaires pour The Conversation. ' : 'The Conversation publie des articles écrits par des universitaires, bien construits et faciles à trouver. '}Pour en lire un ici avec tes outils, ouvre-le, copie le texte et colle-le dans « Mes textes ».</p><div class="row"><a class="btn small" href="https://theconversation.com/fr" target="_blank" rel="noopener">The Conversation ↗</a><button class="btn small" id="toPaste">Coller un texte</button></div></div>`;
}

/* ================= Lookup sheet ================= */
let LK = null;
let ADD = null; // the « Nouveau mot » sheet (openAddWord) : search in progress (ctl) and its result (res)
/* R: the tappable texts now in the sheet; word: id of the word shown by openWord; back: what the sheet showed before
   a word was tapped inside it (definitions, notes, examples), for « ‹ Retour » */
const SHEET = { R: null, word: null, back: [], hide: null };
let ROW = null; // the word of the row opened last : the list drawn again after its sheet gives it the focus back
function closeSheet(fromPop) {
  const was = !$('#sheet').hidden;
  if (fromPop !== true && was) popLayer(); if (LK && LK.ctl) LK.ctl.abort(); LK = null; if (ADD && ADD.ctl) ADD.ctl.abort(); ADD = null; SHEET.back = []; SHEET.hide = null; $('#sheet').hidden = true; $$('.w.sel').forEach(e => e.classList.remove('sel'));
  if (S.viewStale && $('#page').hidden) softRefresh();
  if (was && $('#page').hidden) refocusRow($('#view'));
  // the page under the sheet may show what changed (a deck redraws its counts)
  const top = PAGES[PAGES.length - 1]; if (was && top && top.onSheetClose && !$('#page').hidden) top.onSheetClose();
  ROW = null;
}
$('#sheet').addEventListener('click', e => { if (e.target.id === 'sheet') closeSheet(); });
$('#sheetBody').addEventListener('click', e => {
  const el = e.target.closest('.w'), R = SHEET.R; if (!el || !R) return;
  const i = +el.dataset.i, t = R.tokens[i]; if (!t) return;
  e.preventDefault();
  SHEET.back.push(LK ? { lk: LK } : { word: SHEET.word });
  if (SHEET.back.length > 12) SHEET.back.shift();
  openLookup({ text: t.w, sentence: sentenceOf(R, i), ctx: bracketed(R, i, i), src: (R.psrc && R.psrc[t.p]) || R.doc.src, R: null, nested: true });
});
function sheetBack() {
  const prev = SHEET.back.pop(); if (!prev) return;
  if (LK && LK.ctl) LK.ctl.abort();
  if (prev.add) { openAddWord(true); return; }
  if (prev.word) { const w = S.words[liveId(prev.word)]; if (w && !w.deleted) { openWord(w, true); return; } closeSheet(); return; }
  LK = prev.lk; SHEET.word = null; renderLookup();
  // its answer may have been cut short when the other word was opened
  if (S.sample) { if (!LK.ai && !LK.err) runAI(); } else if (PWA && !LK.wk) runWikt();
}
const backBtn = () => { const p = SHEET.back[SHEET.back.length - 1]; if (!p) return ''; const lbl = p.add ? 'Nouveau mot' : p.lk ? p.lk.text : (S.words[p.word] || {}).fr || ''; return `<button class="btn small ghost" id="shBack" style="margin:0 0 6px -8px">‹ ${esc(lbl.length > 30 ? lbl.slice(0, 28) + '…' : lbl)}</button>`; };
const DICTS = [
  ['WordReference', w => `https://www.wordreference.com/fres/${encodeURIComponent(w)}`],
  ['Reverso Context', w => `https://context.reverso.net/traduccion/frances-espanol/${encodeURIComponent(w)}`],
  ['Linguee', w => `https://www.linguee.es/espanol-frances/search?query=${encodeURIComponent(w)}`],
  ['Larousse', w => `https://www.larousse.fr/dictionnaires/francais/${encodeURIComponent(w)}`],
  ['CNRTL', w => `https://www.cnrtl.fr/definition/${encodeURIComponent(w)}`],
  ['Wiktionnaire', w => `https://fr.wiktionary.org/wiki/${encodeURIComponent(w)}`],
];
const deeplUrl = s => `https://www.deepl.com/translator#fr/es/${encodeURIComponent(s.replace(/\//g, '\\/'))}`;
const stopAdd = label => { if (ADD && ADD.ctl) ADD.ctl.abort(); ADD = null; $('#sheet .sheet-card').setAttribute('aria-label', label); };
function openLookup(o) {
  if (LK && LK.ctl) LK.ctl.abort(); stopAdd('Recherche');
  if (!o.nested) { SHEET.back = []; SHEET.hide = o.hide || null; }
  LK = Object.assign({ ai: null, ctl: null }, o); SHEET.word = null;
  const sh = $('#sheet'); if (sh.hidden) pushLayer(); sh.hidden = false;
  renderLookup();
  if (S.sample) runAI(); else if (PWA) runWikt();
}
function renderLookup() {
  const o = LK; const body = $('#sheetBody');
  const lex = lexFind(o.text);
  const ai = o.ai;
  const wk = o.wk && o.wk.res;
  const lemma = ai && ai.lemma ? String(ai.lemma) : (lex[0] ? lex[0].fr : wk ? wkLemma(wk) : o.text);
  const dictWord = stripArt(lemma) || o.text;
  // (a quiz sentence : not its source either, which would give the answer away)
  const conc = concordance(formsFor(o.text, ai?.lemma || lex[0]?.fr, ai?.pos || lex[0]?.pos), o.fill ? [o.sentence, o.fill(o.sentence)] : o.sentence, SHEET.hide);
  const es0 = (ai && ai.es) || (lex[0] && lex[0].es) || (wk && wk.es[0]) || '';
  const R = SHEET.R = tapCtx(o.src || '');
  const cForms = new Set(formsFor(o.text, ai?.lemma || lex[0]?.fr, ai?.pos || lex[0]?.pos));
  body.innerHTML = `${backBtn()}
    <div class="lk-head"><input type="text" id="lkText" value="${esc(o.text)}" aria-label="Mot ou expression" autocomplete="off" autocapitalize="off" spellcheck="false">${speakBtn('id="lkSpeak"')}<button class="iconbtn" id="lkClose" aria-label="Fermer">${ico.close}</button></div>
    ${o.R ? `<div class="row" style="margin:8px 0 2px"><button class="btn small" id="lkL" aria-label="Ajouter le mot précédent">‹ + mot</button><button class="btn small" id="lkR" aria-label="Ajouter le mot suivant">mot + ›</button>${o.R.sel && o.R.sel.b > o.R.sel.a ? `<button class="btn small ghost" id="lkReset">Un seul mot</button>` : ''}</div>` : ''}
    ${o.sentence ? `<div class="ex muted" style="margin:10px 0 2px">${o.ctx ? markBr(o.ctx) : esc(typo(o.sentence))}</div>` : ''}
    <div class="lk-sec" id="lkAI">${aiHtml()}</div>
    ${lex.length ? `<div class="lk-sec"><h4>Dans tes paquets</h4>${lex.map(e => `<div style="margin:4px 0"><span class="lk-main">${esc(e.fr)}</span> <span class="pos">${esc(e.pos || '')}</span> — <span class="lk-es">${esc(e.es || '')}</span>${e.note ? `<div class="muted small">${tapHtml(R, e.note, { src: e.deckTitle || 'Note' })}</div>` : ''}${e.deckTitle ? `<div class="tiny muted">${esc(e.deckTitle)}</div>` : e.mine ? '<div class="tiny muted">Dans ton carnet</div>' : ''}</div>`).join('')}</div>` : ''}
    <div class="lk-sec"><h4>Ajouter à mes mots</h4>
      <div class="row"><input type="text" id="lkFr" value="${esc(lemma)}" aria-label="Forme à apprendre" style="flex:1 1 150px"><input type="text" id="lkEs" value="${esc(es0)}" placeholder="traducción" aria-label="Traduction" style="flex:1 1 150px"></div>
      <div class="row" style="margin-top:10px"><button class="btn primary" id="lkAdd">${hasWord(lemma) ? 'Déjà dans le carnet · ajouter ce contexte' : 'Ajouter à mes mots'}</button><button class="btn ghost" id="lkDel" style="color:var(--red)"${hasWord(lemma) ? '' : ' hidden'}>Retirer de mes mots</button></div></div>
    ${conc.length ? `<div class="lk-sec"><h4>Ailleurs dans tes lectures</h4>${conc.map(c => `<div class="ex">${tapHtml(R, c.s, { hl: cForms, src: c.src })}<span class="es">${esc(c.kind)} · ${esc(c.src)}</span></div>`).join('')}</div>` : ''}
    <div class="lk-sec"><h4>Dictionnaires et contextes</h4><div class="dicts">${DICTS.map(([n, f]) => `<a href="${esc(f(dictWord))}" target="_blank" rel="noopener">${n}</a>`).join('')}${o.sentence ? `<a href="${esc(deeplUrl(o.sentence))}" target="_blank" rel="noopener">Phrase sur DeepL</a>` : ''}</div></div>`;
  const tx = $('#lkText');
  tx.addEventListener('change', () => { const v = tx.value.trim(); if (v && v !== LK.text) { LK.text = v; LK.ai = null; LK.ctx = LK.sentence && LK.sentence.toLowerCase().includes(v.toLowerCase()) ? LK.sentence.replace(new RegExp(v.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'), 'i'), m => '[' + m + ']') : null; renderLookup(); if (S.sample) runAI(); else if (PWA) runWikt(); } });
  $('#lkClose').onclick = closeSheet;
  $('#shBack')?.addEventListener('click', sheetBack);
  $('#lkSpeak')?.addEventListener('click', e => speak(LK.text, e.currentTarget));
  if (o.R) {
    const R = o.R, sel = R.sel;
    $('#lkL').onclick = () => { if (sel.a > 0 && R.tokens[sel.a - 1].p === R.tokens[sel.a].p) selectTok(R, sel.a - 1, sel.b, o.root); };
    $('#lkR').onclick = () => { if (sel.b < R.tokens.length - 1 && R.tokens[sel.b + 1].p === R.tokens[sel.b].p) selectTok(R, sel.a, sel.b + 1, o.root); };
    $('#lkReset')?.addEventListener('click', () => selectTok(R, sel.a, sel.a, o.root));
  }
  $('#lkAdd').onclick = () => {
    const fr = $('#lkFr').value.trim(); const es = $('#lkEs').value.trim(); if (!fr) return;
    const ctx0 = LK.ctx || (LK.sentence ? LK.sentence : ''), ctx = LK.fill ? LK.fill(ctx0) : ctx0;
    const exs = ctx ? [{ fr: ctx, src: LK.src || '' }] : [];
    const card = lex.find(e => e.card && norm(stripArt(e.fr)) === norm(stripArt(fr)));
    if (card) { const ce = cardEx(card.card, card.deck); if (ce) exs.push(ce); }
    addWord({ fr, es, pos: (ai && ai.pos) || (card && card.pos) || (lex[0] && lex[0].pos) || (wk && wk.entries[0] ? wkPos(wk.entries[0]) : ''), note: ai && ai.sense ? String(ai.sense) : (card?.note || lex[0]?.note || ''), ex: exs, deck: card ? card.deck : null });
    if (o.root) for (const t of o.root.querySelectorAll('.w.sel')) t.classList.add('known');
    closeSheet();
  };
  // a word saved by mistake can be taken out right here (two taps, like in « Mes mots »)
  const savedFr = () => { const v = $('#lkFr').value.trim(); return hasWord(v) ? v : hasWord(lemma) ? lemma : ''; };
  const syncBtns = () => { const f = savedFr(), d = $('#lkDel'); $('#lkAdd').textContent = hasWord($('#lkFr').value.trim()) ? 'Déjà dans le carnet · ajouter ce contexte' : 'Ajouter à mes mots'; d.hidden = !f; delete d.dataset.sure; d.textContent = f && norm(f) !== norm($('#lkFr').value.trim()) ? `Retirer « ${f} »` : 'Retirer de mes mots'; };
  $('#lkFr').addEventListener('input', syncBtns);
  $('#lkDel').onclick = () => {
    const b = $('#lkDel'), f = savedFr(); if (!f) return;
    if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer : retirer'; return; }
    saveWord({ id: wordId(f), deleted: true });
    if (o.root) for (const t of o.root.querySelectorAll('.w.sel')) t.classList.remove('known');
    closeSheet(); softRefresh(); toast(`« ${f} » retiré de tes mots`);
  };
  for (const id of ['#lkFr', '#lkEs']) $(id)?.addEventListener('input', e => { e.target.dataset.touched = 1; });
  $('#lkRetry')?.addEventListener('click', runAI);
}
function aiHtml() {
  const o = LK;
  if (!S.sample && PWA) return wkHtml();
  if (!S.sample) return `<h4>Traduction</h4><p class="muted small">La traduction en contexte par Claude n’est pas disponible ici : utilise les paquets et les dictionnaires ci-dessous.</p>`;
  if (o.err) return `<h4>Claude</h4><p class="muted small">${esc(o.err)}</p><button class="btn small" id="lkRetry">Réessayer</button>`;
  if (!o.ai) return `<h4>En contexte</h4><p class="think">Claude cherche le sens dans cette phrase…</p>`;
  const a = o.ai;
  return `<h4>En contexte</h4>
    <div><span class="lk-main">${esc(a.lemma || o.text)}</span> <span class="pos">${esc(a.pos || '')}${a.register && a.register !== 'courant' ? ' · ' + esc(a.register) : ''}</span></div>
    <div class="lk-es" style="margin:2px 0 6px">${esc(a.es || '')}</div>
    ${a.sense ? `<div class="small">${esc(a.sense)}</div>` : ''}
    ${a.form ? `<div class="tiny muted" style="margin-top:4px">${tapHtml(SHEET.R, a.form, { src: 'Claude' })}</div>` : ''}
    ${(a.alt || []).length ? `<div class="small muted" style="margin-top:6px">Autres sens : ${esc(a.alt.join(' · '))}</div>` : ''}
    ${(a.examples || []).length ? `<div style="margin-top:8px">${a.examples.map(e => `<div class="ex">${tapHtml(SHEET.R, e.fr || '', { hl: new Set(formsFor(o.text, a.lemma, a.pos)), src: 'Claude' })}<span class="es">${esc(e.es || '')}</span></div>`).join('')}</div>` : ''}
    ${(a.expr || []).length ? `<div style="margin-top:8px"><div class="tiny muted" style="font-weight:700">Expressions</div>${a.expr.map(e => `<div class="small" style="margin:3px 0"><b style="font-family:var(--read)">${tapHtml(SHEET.R, e.fr || '', { src: 'Claude' })}</b> — ${esc(e.es || '')}</div>`).join('')}</div>` : ''}`;
}
/* the bilingual dictionary asked to Claude : prompt and normalized answer (lookup sheet and « Nouveau mot ») */
function aiPrompt(text, sentence0) {
  const sentence = String(sentence0 || '').slice(0, 600);
  return `Tu es un dictionnaire bilingue français→espagnol (espagnol latino-américain, compréhensible au Chili) pour un apprenant hispanophone de niveau B2 qui vit en France (doctorant en mathématiques, grimpeur).
Expression sélectionnée : «${String(text).slice(0, 160)}»
${sentence ? `Phrase où elle apparaît : «${sentence}»` : 'Pas de contexte.'}
Donne le sens DANS CETTE PHRASE. Réponds UNIQUEMENT par un objet JSON :
{"lemma": "forme de dictionnaire (nom AVEC un/une ; verbe à l'infinitif, avec se si pronominal ; adjectif au masculin singulier ; expression sous sa forme canonique)",
 "pos": "n.m.|n.f.|n.m.pl.|n.f.pl.|v.|v. pron.|adj.|adv.|loc.|expr.|prép.|conj.",
 "es": "traduction principale dans ce contexte",
 "alt": ["0 à 3 autres sens fréquents (en espagnol)"],
 "sense": "en espagnol, 1 phrase : ce que veut dire le mot ici, nuance ou registre",
 "form": "si la forme est fléchie : analyse courte en français (ex. « participe passé de se rendre compte »), sinon chaîne vide",
 "register": "courant|familier|soutenu|technique",
 "examples": [{"fr": "exemple court et naturel", "es": "traducción"}],
 "expr": [{"fr": "expression courante avec ce mot", "es": "traducción"}]}
Trois exemples variés (vie quotidienne, labo/études, sport ou actualité) ; 0 à 3 expressions.`;
}
const aiParse = r => ({ lemma: String(r.lemma || ''), pos: String(r.pos || ''), es: String(r.es || ''), alt: (Array.isArray(r.alt) ? r.alt : []).map(String).slice(0, 3), sense: String(r.sense || ''), form: String(r.form || ''), register: String(r.register || ''), examples: (Array.isArray(r.examples) ? r.examples : []).filter(e => e && e.fr).slice(0, 3).map(e => ({ fr: String(e.fr), es: String(e.es || '') })), expr: (Array.isArray(r.expr) ? r.expr : []).filter(e => e && e.fr).slice(0, 3).map(e => ({ fr: String(e.fr), es: String(e.es || '') })) });
async function runAI() {
  const o = LK; if (!o || !S.sample) return;
  o.err = null; o.ai = null; const ctl = new AbortController(); o.ctl = ctl;
  const prompt = aiPrompt(o.text, o.sentence);
  try {
    const r = await S.sample.json(prompt, { modelTier: 'quick', signal: ctl.signal, cache: { gcTime: 864e5 } });
    if (LK !== o) return;
    if (!r || typeof r !== 'object') throw { code: 'invalid_json' };
    o.ai = aiParse(r);
    keepInputs(renderLookup);
  } catch (e) {
    if (LK !== o || (e && e.code === 'cancelled')) return;
    hideClaudeIfDenied(e); o.err = sampleErr(e); keepInputs(renderLookup);
  }
}
function keepInputs(fn) {
  const fr = $('#lkFr'), es = $('#lkEs'); const fv = fr && fr.dataset.touched ? fr.value : null, ev = es && es.dataset.touched ? es.value : null;
  const sc = $('#sheet .sheet-card').scrollTop; fn();
  if (fv != null) { $('#lkFr').value = fv; $('#lkFr').dataset.touched = 1; } if (ev != null) { $('#lkEs').value = ev; $('#lkEs').dataset.touched = 1; }
  $('#sheet .sheet-card').scrollTop = sc;
}

/* ================= MOTS ================= */
function renderMots(v) {
  const words = liveWords(); const dc = dueCount();
  const seg = `<div class="seg" role="group" aria-label="Vue">${[['mes', 'Mes mots'], ['paquets', 'Paquets thématiques']].map(([k, l]) => `<button data-seg="${k}" aria-pressed="${S.mots === k}">${l}</button>`).join('')}</div>`;
  let body = '';
  if (S.mots === 'mes') {
    const q = norm(S.q); const t = TODAY();
    // which words : all of them, the ones outside the decks (« hors paquets »), or the ones of a deck
    const wd = wordDecks(), byDeck = {}; let free = 0;
    const decksOf = w => { const a = [...(wd.get(w.id) || [])]; for (const id of Object.keys(w.inDecks || {})) if (S.deckById[id] && !a.includes(id)) a.push(id); return a; };
    for (const w of words) { const ds = decksOf(w); if (ds.length) for (const id of ds) byDeck[id] = (byDeck[id] || 0) + 1; else free++; }
    if (S.from !== 'all' && S.from !== 'free' && !byDeck[S.from]) S.from = 'all';
    const inFrom = w => S.from === 'all' || (S.from === 'free' ? !decksOf(w).length : decksOf(w).includes(S.from));
    let list = words.filter(w => inFrom(w) && (!q || norm(w.fr).includes(q) || norm(w.es).includes(q)));
    if (S.sort === 'recent') list.sort((a, b) => (b.added || 0) - (a.added || 0));
    else if (S.sort === 'due') list.sort((a, b) => nextDue(a) - nextDue(b));
    else if (S.sort === 'hard') list.sort((a, b) => lapses(b) - lapses(a));
    else list.sort((a, b) => stripArt(a.fr).localeCompare(stripArt(b.fr), 'fr'));
    body = `<div class="row mots-head" style="justify-content:space-between;flex-wrap:nowrap"><h1>Mes mots</h1><div class="row" style="gap:4px;flex-wrap:nowrap"><button class="btn small" id="addW" aria-label="Ajouter un mot à la main" title="Ajouter un mot lu ou entendu ailleurs"><span class="bi" aria-hidden="true">${ico.plus}</span><span class="lbl">Ajouter</span></button><button class="iconbtn" id="settings" aria-label="Réglages">${ico.gear}</button></div></div>
      <p class="lead">${words.length} mot${words.length > 1 ? 's' : ''} · ${countsLine(dc.due, dc.learn, dc.fresh)}</p>
      <div class="row" style="margin:14px 0 6px"><button class="btn primary" id="rev" ${dc.total ? '' : 'disabled'}>Réviser${dc.total ? ' (' + dc.total + ')' : ''}</button><button class="btn" id="quiz" ${words.length >= 4 ? '' : 'disabled'}>Pratiquer</button><button class="btn" id="write" ${words.length >= 3 ? '' : 'disabled'}>Écrire</button></div>
      ${words.length ? `<div class="row" style="margin:14px 0 4px"><input type="search" id="q" placeholder="Chercher (français ou espagnol)" value="${esc(S.q)}" style="flex:1 1 180px"></div>
      <div class="row" style="margin:8px 0 4px;flex-wrap:nowrap"><select id="from" aria-label="Quels mots" style="flex:1 1 auto;min-width:0">${[['all', 'Tous mes mots'], ['free', `Hors paquets (${free})`], ...S.decks.filter(d => byDeck[d.id]).map(d => [d.id, `${d.title} (${byDeck[d.id]})`])].map(([k, l]) => `<option value="${esc(k)}"${S.from === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><select id="sort" aria-label="Ordre" style="width:auto;flex:none">${[['recent', 'Récents'], ['due', 'À revoir'], ['hard', 'Difficiles'], ['az', 'A → Z']].map(([k, l]) => `<option value="${k}"${S.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      ${S.from !== 'all' || q ? `<p class="tiny muted" id="wcount" style="margin:8px 2px 0">${list.length ? `${list.length} mot${list.length > 1 ? 's' : ''}${S.from === 'free' ? ' hors paquets : lus, entendus ou ajoutés à la main' : S.from !== 'all' ? ' de « ' + esc(S.deckById[S.from]?.title || '') + ' »' : ''}` : 'Aucun mot ne correspond.'}</p>` : ''}
      <div id="wlist">${list.slice(0, S.wall ? Infinity : 400).map(w => wordRowHtml(w, t)).join('')}</div>
      ${!S.wall && list.length > 400 ? `<button class="btn" id="wall" style="width:100%;margin-top:12px">Afficher les ${list.length - 400} autres</button>` : ''}`
      : `<div class="empty" style="margin-top:16px">Aucun mot encore. Touche des mots dans tes lectures, ajoute ceux que tu as vus ailleurs, ou prends-en dans un paquet thématique.<div class="row" style="margin-top:12px;justify-content:center"><button class="btn primary small" id="addW2">Ajouter un mot</button><button class="btn small" id="toDecks">Voir les paquets</button></div></div>`}`;
  } else {
    body = `<h1>Paquets thématiques</h1><p class="lead">Vocabulaire préparé pour ta vie en France : ajoute ce que tu ne connais pas encore à ton carnet, puis étudie les mots d’un paquet à part si tu veux.</p>
      <div class="stack" style="margin-top:16px">${S.decks.map(d => { const n = d.cards.filter(c => hasWord(c.fr)).length; const pct = Math.round(100 * n / Math.max(1, d.cards.length)); const due = n ? buildQueue(deckIds(d)).length : 0; return `<button class="card item" data-deck="${esc(d.id)}" style="border:1px solid var(--line)"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="t" style="font-family:var(--ui);font-weight:700">${esc(d.title)}</div><span class="tiny muted" style="white-space:nowrap;flex:none">${due ? `<span class="tag red">${due} à réviser</span> ` : ''}${n}/${d.cards.length}</span></div><div class="s">${esc(d.subtitle || '')}</div>${deckTexts(d).length ? `<div class="m"><span>${plural(deckTexts(d).length, 'texte')} pour pratiquer</span></div>` : ''}<div class="bar" style="width:100%;margin-top:10px"><i style="width:${pct}%"></i></div></button>`; }).join('') || '<p class="muted">Paquets en cours de chargement.</p>'}</div>`;
  }
  v.innerHTML = seg + body;
  for (const b of $$('[data-seg]', v)) b.addEventListener('click', () => { S.mots = b.dataset.seg; refresh(); });
  $('#rev', v)?.addEventListener('click', () => startReview());
  $('#quiz', v)?.addEventListener('click', () => startQuiz());
  $('#write', v)?.addEventListener('click', () => { const t = myWordsTask(); if (t) startWriting(t); });
  $('#toDecks', v)?.addEventListener('click', () => { S.mots = 'paquets'; refresh(); });
  $('#settings', v)?.addEventListener('click', openSettings);
  for (const id of ['#addW', '#addW2']) $(id, v)?.addEventListener('click', () => openAddWord());
  const qi = $('#q', v); if (qi) { qi.addEventListener('input', () => { S.q = qi.value; const pos = qi.selectionStart; refresh(); const n = $('#q'); n.focus(); try { n.setSelectionRange(pos, pos); } catch { } }); }
  // (the view is drawn again : the focus goes back to the select, or to the first word shown by « Afficher »)
  $('#sort', v)?.addEventListener('change', e => { S.sort = e.target.value; refresh(); $('#sort')?.focus(); });
  $('#from', v)?.addEventListener('change', e => { S.from = e.target.value; refresh(); $('#from')?.focus(); });
  $('#wall', v)?.addEventListener('click', () => { S.wall = true; refresh(); $$('#wlist .wordrow')[400]?.focus(); });
  bindRows(v);
  for (const b of $$('[data-deck]', v)) b.addEventListener('click', () => openDeck(S.deckById[b.dataset.deck]));
}
const lapses = w => Object.values(w.srs || {}).reduce((s, c) => s + (c.lapses || 0), 0);
const nextDue = w => Math.min(...DIRS().map(d => isNew(w, d) ? -1 : cardState(w, d).due));
/* a saved word in a list (« Mes mots », the list of a deck) : touch it to open its sheet */
const wordRowHtml = (w, t = TODAY()) => { const nd = nextDue(w); return `<div class="wordrow" data-w="${esc(w.id)}" tabindex="0" role="button"><div class="fr">${esc(w.fr)} <span class="pos">${esc(w.pos || '')}</span></div><div class="es">${esc(w.es || '—')}</div><div class="due">${nd < 0 ? '<span class="tag green">nouveau</span>' : nd <= t ? '<span class="tag red">à revoir</span>' : 'dans ' + ivlLabel(nd - t)}</div></div>`; };
function bindRows(el) { for (const r of $$('[data-w]', el)) { const open = () => { const w = S.words[liveId(r.dataset.w)]; if (w && !w.deleted) { ROW = w.id; openWord(w); } }; r.addEventListener('click', open); r.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } }); } }
const refocusRow = el => { const id = ROW && liveId(ROW); ROW = null; if (id) el.querySelector(`[data-w="${CSS.escape(id)}"]`)?.focus({ preventScroll: true }); };
/* the decks of each word that is a card of a deck (same id as the card : that is how a deck knows its words) */
let WD = null;
function wordDecks() {
  const key = S.decks.map(d => d.id + ':' + d.cards.length).join();
  if (WD && WD.key === key) return WD.map;
  const map = new Map();
  for (const d of S.decks) for (const c of d.cards) { const id = wordId(c.fr), a = map.get(id) || []; if (!a.includes(d.id)) a.push(d.id); map.set(id, a); }
  WD = { key, map }; return map;
}
function openWord(w, keepBack) {
  if (!w) return;
  const sh = $('#sheet'); if (sh.hidden) pushLayer(); sh.hidden = false;
  if (LK && LK.ctl) LK.ctl.abort(); LK = null; stopAdd('Fiche du mot');
  if (!keepBack) { SHEET.back = []; SHEET.hide = null; }
  SHEET.word = w.id; const R = SHEET.R = tapCtx(w.fr);
  const t = TODAY();
  const st = DIRS().map(d => { const c = cardState(w, d); return `${d === 'f' ? 'FR → ES' : 'ES → FR'} : ${!c || isNew(w, d) ? 'nouveau' : c.due <= t ? 'à revoir' : 'dans ' + ivlLabel(c.due - t)}${c && c.lapses ? ` · ${c.lapses} oubli${c.lapses > 1 ? 's' : ''}` : ''}`; }).join('<br>');
  $('#sheetBody').innerHTML = `${backBtn()}
    <div class="lk-head"><div class="lk-main grow" style="font-size:22px">${esc(w.fr)} <span class="pos">${esc(w.pos || '')}</span></div>${speakBtn('id="wSpeak"')}<button class="iconbtn" id="wClose" aria-label="Fermer">${ico.close}</button></div>
    <div class="field"><label for="wFr">Français</label><input type="text" id="wFr" value="${esc(w.fr)}"><p class="tiny muted" style="margin:4px 0 0">Forme de base : l’infinitif d’un verbe (se lever), le masculin singulier d’un adjectif, un nom avec son article (un / une).</p></div>
    <div class="field"><label for="wPos">Nature et genre</label>${posField('wPos', w.pos)}</div>
    <div class="field"><label for="wEs">Espagnol</label><input type="text" id="wEs" value="${esc(w.es || '')}"></div>
    ${w.note ? `<div class="field"><label for="wNote">Note</label><div class="small" id="wNoteTxt" style="font-family:var(--read);font-size:15px;line-height:1.5">${tapHtml(R, w.note, { src: 'Note' })} <button class="btn small ghost" id="wNoteEdit" style="padding:2px 8px;min-height:0">Modifier</button></div><input type="text" id="wNote" value="${esc(w.note)}" hidden></div>`
      : `<div class="field"><label for="wNote">Note</label><input type="text" id="wNote" value=""></div>`}
    ${Object.keys(w.inDecks || {}).filter(id => S.deckById[id]).map(id => `<div class="small muted" style="margin:10px 0 0">Ajouté au paquet « ${esc(S.deckById[id].title)} »${w.inDecks[id] ? ' · ' + esc(w.inDecks[id]) : ''} <button class="btn small ghost" data-undeck="${esc(id)}" style="padding:2px 8px;min-height:0">Retirer du paquet</button></div>`).join('')}
    ${(w.ex || []).length ? `<div class="lk-sec"><h4>Contextes</h4>${w.ex.map(e => `<div class="ex">${tapHtml(R, e.fr, { br: true, src: e.src || w.fr })}${e.es ? `<span class="es">${esc(e.es)}</span>` : ''}${e.src ? `<span class="es tiny">${esc(e.src)}</span>` : ''}</div>`).join('')}<p class="tiny muted" style="margin:6px 0 0">Touche un mot d’un contexte ou de la note pour le chercher.</p></div>` : ''}
    <div class="lk-sec"><h4>Révision</h4><div class="small muted">${st}</div></div>
    <div class="lk-sec"><h4>Dictionnaires</h4><div class="dicts">${DICTS.map(([n, f]) => `<a href="${esc(f(stripArt(w.fr)))}" target="_blank" rel="noopener">${n}</a>`).join('')}</div></div>
    <div class="row" style="margin-top:8px;justify-content:space-between"><button class="btn ghost" id="wDel" style="color:var(--red)">Supprimer</button><button class="btn primary" id="wSave">Enregistrer</button></div>`;
  $('#wClose').onclick = closeSheet;
  $('#shBack')?.addEventListener('click', sheetBack);
  $('#wNoteEdit')?.addEventListener('click', () => { $('#wNoteTxt').hidden = true; const n = $('#wNote'); n.hidden = false; n.focus(); });
  $('#wSpeak')?.addEventListener('click', e => speak(w.fr, e.currentTarget));
  bindPos('wPos');
  // a word added to a deck by hand can leave it (it stays in « Mes mots »)
  for (const b of $$('[data-undeck]', $('#sheetBody'))) b.addEventListener('click', () => { const id = b.dataset.undeck, n = clone(S.words[w.id] || w); n.inDecks = Object.fromEntries(Object.entries(n.inDecks || {}).filter(([k]) => k !== id)); saveWord(n); refresh(); toast(`Retiré du paquet « ${S.deckById[id]?.title || ''} »`); openWord(n, true); });
  $('#wSave').onclick = () => { const n = clone(w); n.fr = $('#wFr').value.trim() || w.fr; n.es = $('#wEs').value.trim(); n.note = $('#wNote').value.trim(); n.pos = $('#wPos').value.trim(); const msg = storeEdited(w, n); closeSheet(); refresh(); toast(msg); };
  $('#wDel').onclick = () => { const b = $('#wDel'); if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer la suppression'; return; } saveWord({ id: w.id, deleted: true }); closeSheet(); refresh(); toast('Mot supprimé'); };
}
/* ---- a word typed by hand : read or heard somewhere else (a book, a poster, a conversation) ---- */
// the sentence with the word in [brackets] (for the exercises) ; '' when it is not found in it ; brackets typed by hand are kept
function markIn(sentence, fr, pos) {
  const s = String(sentence || '').replace(/\s+/g, ' ').trim(); if (!s) return '';
  if (/\[[^\]]+\]/.test(s)) return s;
  const ap = x => x.replace(/[’ʼ]/g, "'"), letter = c => !!c && /[\p{L}\p{N}\-‐]/u.test(c);
  const target = ap(stripSe(stripArt(fr)).toLowerCase()), low = ap(s.toLowerCase());
  if (target.length >= 2 && low.length === s.length) for (let i = low.indexOf(target); i >= 0; i = low.indexOf(target, i + 1))
    if (!letter(low[i - 1]) && !letter(low[i + target.length])) return s.slice(0, i) + '[' + s.slice(i, i + target.length) + ']' + s.slice(i + target.length);
  const art = /^(un|une|le|la|les|des)\s|^l['’]/i.test(String(fr || '').trim());
  const verb = /^(se |s['’])/i.test(fr) || /^v|verb/.test(pos || '') || (!pos && !art && /(er|ir|re)$/i.test(target) && !/\s/.test(target));
  const forms = new Set(formsFor(fr, fr, pos || (verb ? 'v.' : 'n.')));
  const re = new RegExp(TOKEN_RE.source, 'gi'); let m;
  while ((m = re.exec(s))) if (forms.has(norm(m[0]))) return s.slice(0, m.index) + '[' + m[0] + ']' + s.slice(m.index + m[0].length);
  return '';
}
/* the id of a word drops accents and articles : « un marché » and « une marche » would share one. The word of the carnet
   that IS the one typed has the same letters and accents, and no contradicting gender (le / la mémoire) ; a different word
   that happens to share the id is saved next to it, under the id followed by -2, -3… */
const accKey = s => stripArt(String(s || '')).toLowerCase().replace(/[’ʼ]/g, "'").replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
const noDia = s => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
const sameWord = (w, fr, pos) => {
  if (!w) return false; const a = accKey(w.fr), b = accKey(fr);
  if (a !== b && !(b === noDia(b) && noDia(a) === b)) return false;
  const g1 = genOf(fr, pos), g2 = genOf(w.fr, w.pos); return !(g1 && g2 && g1 !== g2);
};
// a deck noun typed in the plural with its article (des poireaux) : the card's base form is used.
// Only with « des » / « les » : « fils » (son) is not the plural of « fil » (thread)
const pluralOf = (e, fr) => {
  if (!/^(des|les)\s/i.test(String(fr || '').trim()) || !/^n/.test(e.pos || '')) return false;
  const a = noDia(accKey(e.fr)), b = noDia(accKey(fr)); return b === a + 's' || b === a + 'x';
};
const idsFor = fr => { const b = wordId(fr); return [b, ...[2, 3, 4, 5, 6, 7, 8, 9].map(k => `${b}-${k}`)]; };
const savedAs = (fr, pos) => idsFor(fr).map(id => S.words[id]).find(w => w && !w.deleted && sameWord(w, fr, pos)) || null;
const freeId = fr => idsFor(fr).find(id => !S.words[id] || S.words[id].deleted) || wordId(fr) + '-' + Date.now().toString(36);
let ADD_DRAFT = null; // what was typed in « Nouveau mot » : kept when the sheet closes before « Ajouter »
let ADD_DECK = null; // « + Ajouter un mot » of a deck : the word goes to that deck too, in a category
function openAddWord(fromBack, opts) {
  if (!fromBack) ADD_DECK = opts && opts.deck ? opts.deck.id : null;
  const dk = ADD_DECK && S.deckById[ADD_DECK], AD = dk ? { id: dk.id, title: dk.title, tags: deckTags(dk) } : null;
  const sh = $('#sheet'); if (sh.hidden) pushLayer(); sh.hidden = false;
  if (LK && LK.ctl) LK.ctl.abort(); LK = null; stopAdd('Nouveau mot');
  if (!fromBack) { SHEET.back = []; SHEET.hide = null; } SHEET.word = null; SHEET.R = tapCtx('');
  const A = ADD = { ctl: null, res: null, searched: (ADD_DRAFT && ADD_DRAFT.searched) || '', auto: Object.assign({}, ADD_DRAFT && ADD_DRAFT.auto), mine: null, lex: [] };
  const canLook = !!S.sample || PWA, D = ADD_DRAFT;
  $('#sheetBody').innerHTML = `<div id="nForm">${backBtn()}
    <div class="lk-head"><div class="lk-main grow" style="font-size:22px">${AD ? 'Ajouter au paquet' : 'Nouveau mot'}</div><button class="iconbtn" id="nClose" aria-label="Fermer">${ico.close}</button></div>
    <p class="small muted" id="nIntro" style="margin:4px 0 0">${AD ? `Un mot qui n’est pas dans « ${esc(AD.title)} » : il va dans tes mots et dans ce paquet, dans la catégorie choisie. Seul le français est obligatoire.` : 'Un mot lu ou entendu ailleurs : un livre, une affiche, une conversation… Seul le français est obligatoire.'}</p>
    <div class="row small" id="nDraft" style="margin-top:6px;gap:6px"${D ? '' : ' hidden'}><span class="muted">Ton brouillon est resté là.</span><button class="btn small ghost" id="nClear">Tout effacer</button></div>
    <div class="field"><label for="nFr">Français</label><div class="row" style="flex-wrap:nowrap;gap:8px"><input type="text" id="nFr" placeholder="se lever, une falaise, avoir du mal à…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="${canLook ? 'search' : 'next'}">${canLook ? `<button class="btn" id="nLook">Chercher</button>` : ''}</div>
      <p class="tiny muted" style="margin:0">Forme de base : l’infinitif d’un verbe (se lever), le masculin singulier d’un adjectif, un nom avec son article (un / une).</p></div>
    <div class="field"><label for="nSent">Phrase où tu l’as trouvé</label><textarea id="nSent" rows="2" style="min-height:72px" placeholder="Copie la phrase : elle sert de contexte et d’exercice." aria-describedby="nPrev"></textarea><div id="nPrev"></div></div>
    <div id="nKnown"></div><div id="nRes" aria-live="polite"></div>
    <div class="field"><label for="nEs">Espagnol</label><input type="text" id="nEs" autocomplete="off" enterkeyhint="next"></div>
    <div class="field"><label for="nPos">Nature et genre</label>${posField('nPos', '', ' enterkeyhint="next"')}</div>
    ${AD ? `<div class="field"><label for="nCat">Catégorie dans « ${esc(AD.title)} »</label><select id="nCat">${AD.tags.length ? '' : '<option value="">Sans catégorie</option>'}${AD.tags.map(t => `<option value="${esc(t)}"${t === AD.tag ? ' selected' : ''}>${esc(t)}</option>`).join('')}<option value="__new">+ Nouvelle catégorie…</option></select><input type="text" id="nCatNew" placeholder="Nom de la nouvelle catégorie" autocomplete="off" style="margin-top:8px" hidden></div>` : ''}
    <div class="field"><label for="nNote">Note</label><input type="text" id="nNote" autocomplete="off" enterkeyhint="done"></div>
    <div class="lk-sec" id="nDictSec" hidden><h4>Dictionnaires</h4><div class="dicts" id="nDicts"></div></div>
    <div class="row add-foot"><button class="btn" id="nMore">Ajouter et continuer</button><button class="btn primary" id="nAdd">Ajouter</button></div></div>`;
  const F = id => $('#' + id), val = id => F(id).value.trim();
  const same = (a, b) => !!a && !!b && norm(stripArt(a)) === norm(stripArt(b));
  const FIELDS = [['fr', 'nFr'], ['sent', 'nSent'], ['es', 'nEs'], ['pos', 'nPos'], ['note', 'nNote']];
  // the word of the carnet it is (also through the deck card : « des poireaux » → « un poireau »), else the deck card it is
  const resolve = (fr, pos, lex) => {
    let mine = fr ? savedAs(fr, pos) : null;
    const L = !mine && fr ? lex || lexFind(fr) : [];
    const card = L.find(e => e.card && sameWord(e, fr, pos)) || L.find(e => e.card && pluralOf(e, fr)) || null;
    if (!mine && card) mine = savedAs(card.fr, card.pos);
    return { mine, card: mine ? null : card };
  };
  // what the carnet and the decks already know about the word typed
  const known = () => {
    const fr = val('nFr'), pos = val('nPos'), box = F('nKnown');
    A.lex = fr ? lexFind(fr) : []; const mine = A.mine = resolve(fr, pos, A.lex).mine;
    if (mine) { for (const [k, id] of [['es', 'nEs'], ['pos', 'nPos']]) if (A.auto[k] && val(id) === A.auto[k]) F(id).value = ''; A.auto = {}; }
    const base = fr && !mine ? S.words[wordId(fr)] : null, other = base && !base.deleted ? base : null;
    const rows = A.lex.map((e, i) => ({ e, i })).filter(({ e }) => !(mine && e.mine && e.id === mine.id));
    box.innerHTML = (mine ? `<div class="lk-sec"><h4>Déjà dans ton carnet</h4><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><div><span class="lk-main">${esc(mine.fr)}</span> <span class="pos">${esc(mine.pos || '')}</span> — <span class="lk-es">${esc(mine.es || '')}</span></div><button class="btn small ghost" id="nOpen">Ouvrir</button></div><p class="tiny muted" style="margin:4px 0 0">Ce que tu écris ici complète sa fiche : la phrase rejoint ses contextes ; l’espagnol, la nature et la note remplacent les siens.</p></div>` : '')
      + (other ? `<p class="tiny muted" style="margin:10px 0 0">« ${esc(other.fr)} »${other.es ? ` (${esc(other.es)})` : ''} est un autre mot de ton carnet : celui-ci sera ajouté à part.</p>` : '')
      + (rows.length ? `<div class="lk-sec"><h4>Dans tes mots et tes paquets</h4>${rows.map(({ e, i }) => `<div class="row" style="flex-wrap:nowrap;justify-content:space-between;margin:4px 0"><div><span class="lk-main" style="font-size:17px">${esc(e.fr)}</span> <span class="pos">${esc(e.pos || '')}</span> — <span class="lk-es">${esc(e.es || '')}</span><div class="tiny muted">${esc(e.deckTitle || (e.mine ? 'Dans ton carnet' : ''))}</div></div>${e.mine ? `<button class="btn small ghost" data-open="${esc(e.id || '')}">Ouvrir</button>` : `<button class="btn small" data-use="${i}">Utiliser</button>`}</div>`).join('')}</div>` : '');
    const openFiche = id => { const w = S.words[id]; if (!w || w.deleted) return; SHEET.back.push({ add: true }); openWord(w, true); };
    F('nOpen')?.addEventListener('click', () => openFiche(mine.id));
    for (const b of $$('[data-open]', box)) b.addEventListener('click', () => openFiche(b.dataset.open));
    for (const b of $$('[data-use]', box)) b.addEventListener('click', () => { const e = A.lex[+b.dataset.use]; if (e) fill({ fr: e.fr, es: e.es, pos: e.pos, note: e.note }); });
  };
  const fill = o => {
    if (o.fr) F('nFr').value = o.fr;
    if (!resolve(val('nFr'), o.pos || val('nPos')).mine) { for (const [k, id] of [['es', 'nEs'], ['pos', 'nPos'], ['note', 'nNote']]) if (o[k]) F(id).value = o[k]; A.auto = {}; }
    known(); sync();
  };
  // buttons, sentence preview, dictionary links, draft
  const sync = () => {
    const fr = val('nFr'), sent = val('nSent'), mine = A.mine;
    const changes = !!mine && [['es', 'nEs'], ['pos', 'nPos'], ['note', 'nNote']].some(([k, id]) => val(id) && val(id) !== (mine[k] || ''));
    const ok = !!fr && (!mine || !!sent || changes);
    F('nAdd').disabled = F('nMore').disabled = !ok;
    F('nAdd').textContent = !mine ? 'Ajouter' : sent && changes ? 'Ajouter et mettre à jour' : sent ? 'Ajouter ce contexte' : changes ? 'Mettre à jour' : 'Déjà dans ton carnet';
    const m = sent && fr ? markIn(sent, fr, val('nPos')) : '';
    F('nPrev').innerHTML = !sent || !fr ? '' : m ? `<div class="ex" style="margin:2px 0 0">${markBr(m)}</div><p class="tiny muted" style="margin:4px 0 0">Le mot surligné sera caché dans les exercices.</p>`
      : `<p class="tiny muted" style="margin:4px 0 0">« ${esc(stripArt(fr))} » n’apparaît pas tel quel dans la phrase. Mets entre crochets la forme qui y figure, par exemple : Elle s’est [levée] tôt. Sinon, la phrase restera un simple contexte.</p>`;
    F('nDictSec').hidden = !fr;
    F('nDicts').innerHTML = fr ? DICTS.map(([n, f]) => `<a href="${esc(f(stripArt(fr) || fr))}" target="_blank" rel="noopener">${n}</a>`).join('') : '';
    if (F('nExNote')) F('nExNote').hidden = !!sent;
    if (F('nRe')) F('nRe').hidden = !(sent && A.res && A.res.kind === 'ai' && sent !== A.res.sent);
    const d = Object.fromEntries(FIELDS.map(([k, id]) => [k, F(id).value]));
    ADD_DRAFT = FIELDS.some(([k]) => d[k].trim()) ? Object.assign(d, { auto: A.auto, searched: A.searched }) : null;
  };
  // the meaning : Claude (artifact), the Wiktionnaire (installed app)
  const show = () => {
    const r = A.res, box = F('nRes'); if (!r) { box.innerHTML = ''; sync(); return; }
    const head = (lemma, pos) => `<div class="row" style="flex-wrap:nowrap;justify-content:space-between;align-items:flex-start"><div><span class="lk-main">${esc(lemma)}</span> <span class="pos">${esc(pos)}</span></div><button class="btn small" id="nUse" title="Remplir les champs avec cette forme et ce sens">Utiliser</button></div>`;
    if (r.kind === 'ai') box.innerHTML = `<div class="lk-sec"><h4>Claude</h4>${head(r.lemma || r.text, (r.pos || '') + (r.register && r.register !== 'courant' ? ' · ' + r.register : ''))}<div class="lk-es" style="margin:2px 0 6px">${esc(r.es || '')}</div>${r.sense ? `<div class="small">${esc(r.sense)}</div>` : ''}${r.form ? `<div class="tiny muted" style="margin-top:4px">${esc(r.form)}</div>` : ''}${r.alt.length ? `<div class="small muted" style="margin-top:6px">Autres sens : ${esc(r.alt.join(' · '))}</div>` : ''}${r.examples.length ? `<div style="margin-top:8px">${r.examples.map(e => `<div class="ex">${esc(typo(e.fr))}<span class="es">${esc(e.es || '')}</span></div>`).join('')}</div><p class="tiny muted" id="nExNote" style="margin:4px 0 0">Sans phrase à toi, jusqu’à deux de ces exemples serviront de contextes.</p>` : ''}<button class="btn small ghost" id="nRe" style="margin-top:8px" hidden>Chercher à nouveau avec ta phrase</button></div>`;
    else if (r.kind === 'wk') box.innerHTML = `<div class="lk-sec"><h4>Wiktionnaire</h4>${head(r.lemma, r.pos || '')}${r.es ? `<div class="lk-es" style="margin:2px 0 6px">${esc(r.esAll)}</div>` : `<div class="tiny muted" style="margin:2px 0 6px">Pas de traduction espagnole sur le Wiktionnaire : regarde WordReference ci-dessous.</div>`}${r.form ? `<div class="tiny muted">${esc(r.form)}</div>` : ''}${r.defs.length ? `<ol class="wk">${r.defs.map(d => `<li>${esc(d)}</li>`).join('')}</ol>` : ''}</div>`;
    else box.innerHTML = `<div class="lk-sec"><h4>${esc(r.title)}</h4><p class="muted small">${esc(r.msg)}</p></div>`;
    F('nUse')?.addEventListener('click', () => fill({ fr: r.lemma, es: r.es, pos: r.pos, note: r.kind === 'ai' ? r.sense : '' }));
    F('nRe')?.addEventListener('click', look);
    sync();
  };
  const look = async () => {
    const fr = val('nFr'); if (!fr) { F('nFr').focus(); return; }
    if (!S.sample && !PWA) { F('nLook')?.remove(); F('nFr').setAttribute('enterkeyhint', 'next'); A.res = { kind: 'msg', text: fr, title: 'Sens', msg: 'La recherche du sens n’est pas disponible ici : regarde tes mots, tes paquets et les dictionnaires.' }; show(); return; }
    if (A.ctl) A.ctl.abort(); const ctl = A.ctl = new AbortController(), box = F('nRes'), sent = val('nSent');
    A.searched = fr;
    const live = () => ADD === A && A.ctl === ctl && box.isConnected;
    const auto = r => { A.ctl = null; A.auto = {}; if (!A.mine) { if (r.es && !val('nEs')) F('nEs').value = A.auto.es = r.es; if (r.pos && !val('nPos')) F('nPos').value = A.auto.pos = r.pos; } known(); sync(); };
    if (S.sample) {
      box.innerHTML = `<div class="lk-sec"><h4>Claude</h4><p class="think">Claude cherche le sens…</p></div>`;
      try {
        const r = await S.sample.json(aiPrompt(fr, sent), { modelTier: 'quick', signal: ctl.signal, cache: { gcTime: 864e5 } });
        if (!live()) return; if (!r || typeof r !== 'object') throw { code: 'invalid_json' };
        A.res = Object.assign({ kind: 'ai', text: fr, sent }, aiParse(r)); show(); auto(A.res);
      } catch (e) {
        if (!live() || (e && e.code === 'cancelled')) return;
        hideClaudeIfDenied(e); A.ctl = null; A.res = { kind: 'msg', text: fr, title: 'Claude', msg: sampleErr(e) }; show();
        if (!S.sample) { F('nLook')?.remove(); F('nFr').setAttribute('enterkeyhint', 'next'); }
      }
    } else if (PWA) {
      box.innerHTML = `<div class="lk-sec"><h4>Wiktionnaire</h4><p class="think">Recherche dans le Wiktionnaire…</p></div>`;
      const tm = setTimeout(() => ctl.abort(), 9000);
      try {
        const w = await wiktLookup(fr, ctl.signal); if (!live()) return;
        A.res = !w ? { kind: 'msg', text: fr, title: 'Wiktionnaire', msg: `Pas d’article pour « ${fr} ». Essaie la forme de base (infinitif, singulier) ou les dictionnaires ci-dessous.` }
          : { kind: 'wk', text: fr, lemma: wkLemma(w), pos: w.entries[0] ? wkPos(w.entries[0]) : '', es: w.es[0] || '', esAll: w.es.join(' · '), form: w.form || '', defs: (w.entries[0] || { defs: [] }).defs.slice(0, 3) };
        show(); if (A.res.kind === 'wk') auto(A.res); else A.ctl = null;
      } catch { if (!live()) return; A.ctl = null; A.res = { kind: 'msg', text: fr, title: 'Wiktionnaire', msg: 'Le Wiktionnaire ne répond pas (connexion lente ou absente ?). Remplis l’espagnol toi-même, ou touche « Chercher » pour réessayer.' }; show(); }
      finally { clearTimeout(tm); }
    }
  };
  const clearForm = () => { if (A.ctl) A.ctl.abort(); A.ctl = null; A.res = null; A.auto = {}; A.searched = ''; for (const [, id] of FIELDS) F(id).value = ''; ADD_DRAFT = null; F('nDraft').hidden = true; show(); known(); sync(); };
  const doAdd = cont => {
    const fr = val('nFr'); if (!fr) { F('nFr').focus(); return; }
    if (F('nAdd').disabled) return;
    const cat = AD ? (F('nCat').value === '__new' ? val('nCatNew') : F('nCat').value) : null;
    if (AD && F('nCat').value === '__new' && !cat) { F('nCatNew').focus(); toast('Écris le nom de la nouvelle catégorie'); return; }
    const es = val('nEs'), pos = val('nPos'), note = val('nNote'), sent = val('nSent');
    const { mine, card } = resolve(fr, pos), ctx = [];
    if (sent) ctx.push({ fr: markIn(sent, fr, pos) || sent.replace(/\s+/g, ' '), src: 'Ajouté à la main' });
    else if (!mine && A.res && A.res.kind === 'ai' && (same(A.res.text, fr) || same(A.res.lemma, fr)))
      for (const e of A.res.examples) { const m = markIn(e.fr, fr, pos || A.res.pos); if (m) ctx.push({ fr: m, es: e.es, src: 'Exemple de Claude' }); if (ctx.length >= 2) break; }
    let w, msg, line;
    if (mine) {
      w = clone(mine); const mx = mergeEx(w.ex, ctx); let upd = false;
      for (const [k, v] of [['es', es], ['pos', pos], ['note', note]]) if (v && v !== (w[k] || '')) { w[k] = v; upd = true; }
      if (mx.added) w.ex = mx.ex;
      if (mx.added || upd) saveWord(w);
      line = msg = mx.added && upd ? `Contexte ajouté et « ${w.fr} » mis à jour` : mx.added ? `Contexte ajouté à « ${w.fr} »` : upd ? `« ${w.fr} » mis à jour` : `Cette phrase était déjà dans les contextes de « ${w.fr} »`;
    } else {
      if (card) { const ce = cardEx(card.card, card.deck); if (ce) ctx.push(ce); }
      w = addWord({ id: freeId(card ? card.fr : fr), fr: card ? card.fr : fr, es: es || (card && card.es) || '', pos: pos || (card && card.pos) || '', note: note || (card && card.note) || '', ex: ctx, deck: card ? card.deck : null }, true);
      msg = 'Ajouté à « Mes mots »'; line = `« ${w.fr} » ajouté`;
    }
    // into the deck, in its category (a card of the deck is already in it)
    if (AD && w && !deckCardIds(dk).has(w.id)) {
      const x = clone(S.words[w.id] || w); x.inDecks = Object.assign({}, x.inDecks, { [AD.id]: cat || '' }); saveWord(x);
      msg = `Ajouté au paquet « ${AD.title} »${cat ? ' · ' + cat : ''}`; line = `« ${x.fr} » ajouté à ${cat ? '« ' + cat + ' »' : 'ce paquet'}`;
      if (cat && !AD.tags.includes(cat)) { AD.tags.push(cat); const o = document.createElement('option'); o.value = o.textContent = cat; F('nCat').insertBefore(o, F('nCat').lastElementChild); F('nCat').value = cat; F('nCatNew').hidden = true; F('nCatNew').value = ''; }
    } else if (AD && w) { const c = dk.cards.find(c => wordId(c.fr) === w.id); msg += ` · c’est déjà une carte du paquet${c && c.tag ? ' (' + c.tag + ')' : ''}`; line += ` (déjà une carte du paquet${c && c.tag ? ', « ' + c.tag + ' »' : ''})`; }
    ADD_DRAFT = null; refresh();
    if (!cont) { closeSheet(); toast(msg); return; }
    clearForm(); F('nIntro').textContent = `✓ ${line}. Mot suivant :`; F('nFr').focus();
  };
  F('nClose').onclick = closeSheet;
  F('shBack')?.addEventListener('click', sheetBack);
  F('nLook')?.addEventListener('click', look);
  F('nClear').onclick = () => { clearForm(); F('nFr').focus(); };
  F('nAdd').onclick = () => doAdd(false); F('nMore').onclick = () => doAdd(true);
  // a new word typed after a search : its answer (and what it filled in) no longer applies
  F('nFr').addEventListener('input', () => {
    const fr = val('nFr');
    if ((A.ctl || A.res || A.auto.es || A.auto.pos) && !same(fr, A.searched) && !(A.res && same(fr, A.res.lemma))) {
      if (A.ctl) A.ctl.abort(); A.ctl = null;
      for (const [k, id] of [['es', 'nEs'], ['pos', 'nPos']]) if (A.auto[k] && val(id) === A.auto[k]) F(id).value = '';
      A.res = null; A.auto = {}; show();
    }
    known(); sync();
  });
  F('nPos').addEventListener('input', () => { known(); sync(); });
  bindPos('nPos');
  F('nCat')?.addEventListener('change', () => { const n = F('nCatNew'); n.hidden = F('nCat').value !== '__new'; if (!n.hidden) n.focus(); });
  for (const id of ['nSent', 'nEs', 'nNote']) F(id).addEventListener('input', sync);
  // Enter : search from Français, next field elsewhere ; the buttons add (Ctrl/⌘ + Enter too)
  const NEXT = { nFr: 'nSent', nEs: 'nPos', nPos: 'nNote' };
  F('nForm').addEventListener('keydown', e => {
    if (ADD !== A || e.key !== 'Enter' || e.isComposing) return;
    if (e.ctrlKey || e.metaKey) { e.preventDefault(); doAdd(false); return; }
    const id = e.target.id; if (id === 'nSent') return;
    if (id === 'nFr') { e.preventDefault(); if (F('nLook')) look(); else F('nSent').focus(); }
    else if (NEXT[id]) { e.preventDefault(); F(NEXT[id]).focus(); }
    else if (id === 'nNote') { e.preventDefault(); e.target.blur(); }
  });
  if (D) for (const [k, id] of FIELDS) F(id).value = D[k] || '';
  known(); sync();
  setTimeout(() => { if (ADD === A) F('nFr').focus(); }, 60);
}
const POS_NAMES = { 'n.m.': 'nom masculin', 'n.f.': 'nom féminin', 'n.m.pl.': 'nom masculin pluriel', 'n.f.pl.': 'nom féminin pluriel', 'n.m. et f.': 'nom masculin et féminin', 'v.': 'verbe', 'v. pron.': 'verbe pronominal', 'adj.': 'adjectif', 'adv.': 'adverbe', 'loc. verb.': 'locution verbale', 'loc. nom.': 'locution nominale', 'loc. adj.': 'locution adjectivale', 'loc. adv.': 'locution adverbiale', 'expr.': 'expression', 'prép.': 'préposition', 'conj.': 'conjonction', 'interj.': 'interjection' };
/* « Nature et genre » : the text field (any value, as the searches fill it) and a menu « Liste » that writes in it */
const posField = (id, v, attrs = '') => `<div class="row" style="flex-wrap:nowrap;gap:8px"><input type="text" id="${id}" value="${esc(v || '')}" placeholder="n.m., n.f., v., adj…" autocomplete="off" style="flex:1;min-width:0"${attrs}><select id="${id}Sel" aria-label="Choisir la nature dans la liste" style="flex:0 0 auto;width:112px"><option value="">Liste ▾</option>${POS_LIST.map(x => `<option value="${esc(x)}">${esc(x)} — ${esc(POS_NAMES[x] || '')}</option>`).join('')}</select></div>`;
function bindPos(id) { const i = $('#' + id), m = $('#' + id + 'Sel'); if (!i || !m) return; m.addEventListener('change', () => { if (!m.value) return; i.value = m.value; m.value = ''; i.dataset.touched = 1; i.dispatchEvent(new Event('input', { bubbles: true })); }); }
const POS_LIST = ['n.m.', 'n.f.', 'n.m.pl.', 'n.f.pl.', 'n.m. et f.', 'v.', 'v. pron.', 'adj.', 'adv.', 'loc. verb.', 'loc. nom.', 'loc. adj.', 'loc. adv.', 'expr.', 'prép.', 'conj.', 'interj.'];
/* the words of a deck that are in « Mes mots » (same rule as the n/total count of the deck list) */
/* a deck's words : its cards saved in the carnet, and the words added to it by the user (w.inDecks[deck] = category) */
const deckCardIds = d => new Set(d.cards.map(c => wordId(c.fr)));
const deckOwn = d => { const ids = deckCardIds(d); return liveWords().filter(w => w.inDecks && Object.prototype.hasOwnProperty.call(w.inDecks, d.id) && !ids.has(w.id)); };
const deckIds = d => new Set([...d.cards.filter(c => hasWord(c.fr)).map(c => wordId(c.fr)), ...deckOwn(d).map(w => w.id)]);
// its categories : the tags of its cards, then the new ones the user made
const deckTags = d => [...new Set([...d.cards.map(c => c.tag), ...deckOwn(d).map(w => w.inDecks[d.id])].filter(Boolean))];
function openDeck(d) {
  if (!d) return;
  openPage(d.title, (root) => {
    let R = null;
    // « Mes mots » : the saved words of the deck, in the order of the deck (by theme), to read them again ; stays open
    // (S.deckList) when the page is drawn again
    const listHtml = ids => {
      const t = TODAY(), seen = new Set(), groups = new Map();
      for (const c of d.cards) {
        const id = wordId(c.fr), w = S.words[id]; if (!ids.has(id) || !w || w.deleted || seen.has(id)) continue; seen.add(id);
        const k = c.tag || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(w);
      }
      for (const w of deckOwn(d)) { if (!ids.has(w.id)) continue; const k = w.inDecks[d.id] || ''; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(w); }
      return [...groups].map(([tg, ws], k) => (groups.size > 1 && tg ? `<div class="tiny muted" style="font-weight:700;margin:${k ? 16 : 0}px 2px 0">${esc(tg)}</div>` : '') + ws.map(w => wordRowHtml(w, t)).join('')).join('');
    };
    const studyHtml = () => {
      const ids = deckIds(d), dueN = buildQueue(ids).length, open = S.deckList.has(d.id);
      return ids.size ? `<div class="card" style="margin:14px 0"><h3>Étudier mes mots de ce paquet</h3><p class="muted small" style="margin:4px 0 12px">${ids.size} mot${ids.size > 1 ? 's' : ''} de « ${esc(d.title)} » dans ton carnet${dueN ? ` · ${dueN} carte${dueN > 1 ? 's' : ''} à réviser` : ' · rien à réviser aujourd’hui'}. Seulement ces mots, sans les autres.</p>
          <div class="row">${dueN ? `<button class="btn primary" id="dRev">Réviser (${dueN})</button>` : ''}<button class="btn${dueN ? '' : ' primary'}" id="dFree">Tout revoir (${ids.size})</button><button class="btn" id="dQuiz">Pratiquer</button><button class="btn" id="dList" aria-expanded="${open}" aria-controls="dWords">${open ? 'Masquer la liste' : `Mes mots (${ids.size})`}</button></div>
          ${open ? `<div id="dWords" style="margin-top:12px">${listHtml(ids)}</div>` : ''}
          <p class="hint" style="margin-bottom:0">« Réviser » suit tes intervalles de répétition ; « Tout revoir » passe tous ces mots, à n’importe quel moment, sans changer tes intervalles ; « Pratiquer » : choisir le bon mot dans une phrase ; « Mes mots » : la liste de tes mots de ce paquet, pour la relire (touche un mot pour voir sa fiche).</p></div>`
        : `<p class="hint" style="margin:14px 0 4px">Ajoute les mots que tu ne connais pas (touche « + ») : tu pourras ensuite les étudier ici, seuls, sans les autres mots de ton carnet.</p>`;
    };
    const addAllHtml = () => { const n = d.cards.filter(c => !hasWord(c.fr)).length; return `<button class="btn" id="addAll" ${n ? '' : 'disabled'}>Tout ajouter (${n})</button><button class="btn" id="addOwn"><span class="bi" aria-hidden="true">${ico.plus}</span>Ajouter un mot</button>`; };
    const bindStudy = () => {
      $('#dRev', root)?.addEventListener('click', () => startReview(deckIds(d), { title: d.title, onQuiz: () => startDeckQuiz(d) }));
      $('#dFree', root)?.addEventListener('click', () => startReview(deckIds(d), { free: true, title: d.title, onQuiz: () => startDeckQuiz(d) }));
      $('#dQuiz', root)?.addEventListener('click', () => startDeckQuiz(d));
      // (the list opens below the button : nothing above it moves)
      $('#dList', root)?.addEventListener('click', () => { if (S.deckList.has(d.id)) S.deckList.delete(d.id); else S.deckList.add(d.id); updStudy(); $('#dList', root)?.focus(); });
      if ($('#dWords', root)) bindRows($('#dWords', root));
      $('#addOwn', root).onclick = () => openAddWord(false, { deck: d });
      $('#addAll', root).onclick = () => { const notIn = d.cards.filter(c => !hasWord(c.fr)); for (const c of notIn) addWord(cardToWord(c, d.id), true); toast(notIn.length + ' mots ajoutés'); draw(); };
    };
    // after a change above it, keep the tapped element where it was on the screen
    const keepPos = (el, fn) => { const pb = $('#pbody'), t0 = el.getBoundingClientRect().top; fn(); pb.scrollTop += el.getBoundingClientRect().top - t0; };
    const updStudy = () => { $('#dStudy', root).innerHTML = studyHtml(); $('#dAdd', root).innerHTML = addAllHtml(); bindStudy(); };
    const draw = () => {
      R = tapCtx(d.title);
      const tags = deckTags(d), own = deckOwn(d);
      root.innerHTML = `<h1 style="font-size:26px">${esc(d.title)}</h1><p class="lead">${esc(d.subtitle || '')}</p>
        <div id="dStudy">${studyHtml()}</div>
        ${practiceHtml(d)}
        <div class="row" id="dAdd" style="margin:14px 0">${addAllHtml()}</div>
        <p class="hint" style="margin-bottom:8px">Conseil : n’ajoute que les mots que tu ne connais pas — touche « + » sur chaque carte. Touche un mot d’un exemple pour le chercher.</p>
        ${tags.length > 1 ? tags.map(tg => `<h2>${esc(tg)}</h2>${cardsHtml(d.cards.filter(c => c.tag === tg))}${ownHtml(own.filter(w => w.inDecks[d.id] === tg))}`).join('') + cardsHtml(d.cards.filter(c => !c.tag)) + ownHtml(own.filter(w => !w.inDecks[d.id]))
          : cardsHtml(d.cards) + ownHtml(own)}`;
      bindStudy(); bindPractice(root);
      for (const b of $$('[data-c]', root)) b.addEventListener('click', () => { const c = d.cards.find(x => x.id === b.dataset.c); if (!c) return; if (hasWord(c.fr)) { openWord(S.words[wordId(c.fr)]); return; } addWord(cardToWord(c, d.id)); b.classList.add('on'); b.innerHTML = ico.check; keepPos(b, updStudy); });
      for (const b of $$('[data-sp]', root)) b.addEventListener('click', e => { const c = d.cards.find(x => x.id === b.dataset.sp); if (c) speak(c.fr, e.currentTarget); });
      for (const b of $$('[data-own]', root)) b.addEventListener('click', () => { const w = S.words[b.dataset.own]; if (w && !w.deleted) openWord(w); });
    };
    // a word added to the deck by the user : like a card, marked « ajouté par toi » ; ✓ opens its sheet
    const ownHtml = ws => ws.length ? `<div class="card" style="padding:2px 14px;margin-top:8px">${ws.map(w => { const e = (w.ex || []).find(isMarked) || (w.ex || [])[0]; return `<div class="v" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;padding:12px 0;border-bottom:1px solid var(--line)"><div><div><b style="font:600 17px var(--read)">${tapHtml(R, w.fr)}</b> <span class="pos">${esc(w.pos || '')}</span> <span class="tag green">ajouté par toi</span></div><div class="lk-es" style="font-size:15px">${esc(w.es || '—')}</div>${e ? `<div class="ex" style="font-size:14px">${tapHtml(R, e.fr, { br: true, src: e.src || d.title })}</div>` : ''}${w.note ? `<div class="tiny muted">${tapHtml(R, w.note)}</div>` : ''}</div><div><button class="iconbtn on" data-own="${esc(w.id)}" aria-label="Fiche de ${esc(w.fr)}">${ico.check}</button></div></div>`; }).join('')}</div>` : '';
    const cardsHtml = cs => cs.length ? `<div class="card" style="padding:2px 14px">${cs.map(c => `<div class="v" style="display:grid;grid-template-columns:minmax(0,1fr) auto;gap:6px;padding:12px 0;border-bottom:1px solid var(--line)"><div><div><b style="font:600 17px var(--read)">${tapHtml(R, c.fr)}</b> <span class="pos">${esc(c.pos || '')}</span></div><div class="lk-es" style="font-size:15px">${esc(c.es)}</div>${c.ex_fr ? `<div class="ex" style="font-size:14px">${tapHtml(R, c.ex_fr, { br: true })}</div>` : ''}${c.note ? `<div class="tiny muted">${tapHtml(R, c.note)}</div>` : ''}</div><div style="display:flex;flex-direction:column;gap:2px">${S.tts ? `<button class="iconbtn" data-sp="${esc(c.id)}" aria-label="Écouter">${ico.speak}</button>` : ''}<button class="iconbtn${hasWord(c.fr) ? ' on' : ''}" data-c="${esc(c.id)}" aria-label="Ajouter ${esc(c.fr)}">${hasWord(c.fr) ? ico.check : ico.plus}</button></div></div>`).join('')}</div>` : '';
    bindTap(root, () => R);
    // a word added or removed from the lookup sheet changes the cards and the counts: redraw, same scroll position
    PAGES[PAGES.length - 1].onSheetClose = () => { if (!root.isConnected) return; const pb = $('#pbody'), y = pb.scrollTop; draw(); pb.scrollTop = y; refocusRow(root); };
    draw();
  });
}
function startDeckQuiz(d) {
  const pool = [...deckIds(d)].map(id => S.words[id]).filter(w => w && !w.deleted);
  const qs = localQuiz(10, pool);
  if (qs.length < 3) { toast(pool.length < 3 ? 'Ajoute au moins 3 mots de ce paquet pour pratiquer' : 'Pas assez de phrases pour ces mots'); return; }
  openPage('Pratiquer · ' + d.title, root => runQuiz(root, qs, () => startDeckQuiz(d)));
}
function openSettings() {
  openPage('Réglages', root => {
    const s = S.state.settings;
    root.innerHTML = `<h1 style="font-size:26px">Réglages</h1>
      <div class="field"><label for="sDir">Sens des cartes</label><select id="sDir"><option value="both"${s.dir === 'both' ? ' selected' : ''}>Les deux (FR → ES puis ES → FR)</option><option value="f"${s.dir === 'f' ? ' selected' : ''}>Français → espagnol</option><option value="r"${s.dir === 'r' ? ' selected' : ''}>Espagnol → français</option></select></div>
      <div class="field"><label for="sNew">Nouvelles cartes par jour</label><select id="sNew">${[...new Set([10, 20, 30, 50, 80, 100, 120, 150, 180, 200, s.newPerDay])].sort((a, b) => a - b).map(n => `<option${n === s.newPerDay ? ' selected' : ''}>${n}</option>`).join('')}</select></div>
      <div class="field"><label for="sOrd">Ordre des nouvelles cartes</label><select id="sOrd">${[['mix', 'Récentes, puis au hasard'], ['random', 'Au hasard'], ['recent', 'Les plus récentes d’abord'], ['old', 'Les plus anciennes d’abord']].map(([v, l]) => `<option value="${v}"${v === (s.newOrder || 'mix') ? ' selected' : ''}>${l}</option>`).join('')}</select><p class="hint" style="margin:6px 0 0">Comme dans Anki, les nouvelles cartes sont réparties entre les révisions, qui commencent par les cartes que tu risques le plus d’oublier. « Récentes, puis au hasard » : les mots ajoutés hier et aujourd’hui passent en premier, puis les autres au hasard. « Au hasard » : chaque jour, un nouveau tirage parmi les cartes jamais vues.</p></div>
      <div class="field"><label for="sRate">Vitesse de lecture audio</label><select id="sRate">${[[0.75, 'Lente'], [0.9, 'Posée'], [1, 'Normale'], [1.15, 'Rapide']].map(([n, l]) => `<option value="${n}"${n === s.rate ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      <h2>Sauvegarde</h2>
      <p class="muted small">${PWA ? 'Ton carnet est enregistré sur cet appareil, sans synchronisation. Garde une sauvegarde de temps en temps ; elle sert aussi à passer tes mots de la version Claude à cette app (Réglages → Copier la sauvegarde, là-bas, puis Importer ici).' : S.cloud === 'ok' ? 'Ton carnet est synchronisé avec ton compte Claude : il te suit sur le téléphone et l’ordinateur.' : 'Ton carnet est enregistré dans ce navigateur. Connecte-toi à Claude pour le synchroniser entre appareils.'}${PWA ? '' : ' Tu peux aussi copier une sauvegarde.'}</p>
      <div class="row"><button class="btn" id="exp">Copier la sauvegarde</button>${PWA ? '<button class="btn" id="dl">Enregistrer un fichier</button>' : ''}<button class="btn" id="imp">Importer…</button></div>
      <div id="impBox" hidden style="margin-top:12px"><textarea id="impText" placeholder="Colle ici une sauvegarde (JSON)"></textarea><div class="row end" style="margin-top:8px">${PWA ? '<label class="btn ghost" style="cursor:pointer">Choisir un fichier<input type="file" id="impFile" accept="application/json,.json" hidden></label>' : ''}<button class="btn primary" id="impGo">Importer</button></div><div id="impBack"></div></div>
      <textarea id="expText" hidden readonly style="margin-top:12px"></textarea>
      ${PWA ? pwaSettingsHtml() : ''}
      <h2>Statistiques</h2><div class="stat"><div><b>${liveWords().length}</b>mot${liveWords().length > 1 ? 's' : ''}</div><div><b>${streak()}</b>jour${streak() > 1 ? 's' : ''} de série</div><div><b>${Object.values(S.state.stats.days).reduce((a, b) => a + b, 0)}</b>activités (120 j)</div></div>`;
    $('#sDir', root).onchange = e => { s.dir = e.target.value; saveState(); };
    $('#sNew', root).onchange = e => { s.newPerDay = +e.target.value; saveState(); };
    $('#sOrd', root).onchange = e => { s.newOrder = e.target.value; saveState(); };
    $('#sRate', root).onchange = e => { s.rate = +e.target.value; saveState(); };
    if (PWA) bindPwaSettings(root);
    $('#dl', root)?.addEventListener('click', () => saveBackupFile());
    $('#impFile', root)?.addEventListener('change', async e => { const f = e.target.files && e.target.files[0]; if (f) { $('#impText', root).value = await f.text(); toast('Fichier chargé : touche Importer'); } });
    $('#exp', root).onclick = async () => { const data = backupJSON(); try { await navigator.clipboard.writeText(data); toast('Sauvegarde copiée'); } catch { const t = $('#expText', root); t.hidden = false; t.value = data; t.select(); toast('Copie le texte ci-dessous'); } };
    $('#imp', root).onclick = () => { $('#impBox', root).hidden = false; };
    $('#impGo', root).onclick = () => {
      try {
        const d = JSON.parse($('#impText', root).value); if (!d || d.app !== 'carnet') throw 0;
        const r = importBackup(d), of = k => r.gone.filter(x => x[0] === k).length, what = [[of('words'), 'mot'], [of('txt') + of('writings'), 'texte'], [of('errs'), 'phrase']].filter(x => x[0]).map(x => plural(...x)).join(', '), box = $('#impBack', root);
        if (!r.kept && PWA) toast('La mémoire de cet appareil est pleine : tout n’a pas pu être gardé. Supprime d’anciens textes, puis importe de nouveau.');
        else toast(`${[[r.words, 'mot'], [r.writings, 'texte écrit', 'textes écrits'], [r.txt, 'texte collé', 'textes collés'], [r.errs, 'phrase']].filter(x => x[0]).map(([n, a, b]) => b && n > 1 ? n + ' ' + b : b ? n + ' ' + a : plural(n, a)).join(', ').replace(/^(?=.)/, 'Importé : ') || 'Aucun mot ni texte nouveau dans cette sauvegarde'}${r.two ? `. ${r.two > 1 ? r.two + ' textes avaient' : 'Un texte avait'} changé des deux côtés : les deux versions sont gardées` : ''}`);
        box.innerHTML = what ? `<p class="small" style="margin:12px 0 8px">Cette sauvegarde contient aussi ce que tu as supprimé ici : ${what}.</p><button class="btn small">Remettre aussi</button>` : '';
        $('button', box)?.addEventListener('click', () => { for (const [k, x] of r.gone) if (k === 'words') saveWord(x); else saveDoc(k, x); corpus = null; box.innerHTML = ''; toast('Remis : ' + what); });
      }
      catch { toast('Sauvegarde illisible'); }
    };
  });
}

/* ---- Review session (flashcards) ---- */
/* opts.free: every word of onlyIds once, whatever its schedule; only « À revoir » touches the intervals (due today, like a quiz error).
   opts.title: page title (a deck); opts.onQuiz: what « Mettre en pratique » opens at the end. */
function startReview(onlyIds, opts = {}) {
  const free = !!opts.free;
  const q = free ? shuffle([...(onlyIds || [])].map(id => S.words[id]).filter(w => w && !w.deleted)).map(w => ({ id: w.id, d: pick(DIRS()) })) : buildQueue(onlyIds);
  if (!q.length) { toast('Rien à réviser pour l’instant'); return; }
  let done = 0, answered = 0, shown = false;
  const title = opts.title || 'Révision';
  // what is left (progress bar) : how many new / learning / review cards, as in Anki
  const left = () => {
    const n = { steps: 0, new: 0, learn: 0, rev: 0 };
    for (const x of q) {
      const ww = S.words[liveId(x.id)]; if (!ww || ww.deleted) continue; const st = cardState(ww, x.d);
      // steps : a new word is seen twice (« Bien », then « Bien » at the end), once more when it is on its first step
      if (isNew(ww, x.d)) { n.new++; n.steps += 2; } else if (isLearning(st)) { n.learn++; n.steps += !st.step && !st.lapses ? 2 : 1; } else { n.rev++; n.steps++; }
    }
    return n;
  };
  openPage(title, (root, tools) => {
    // the context sentences and the note can be tapped (lookup sheet), as everywhere else ; ctxFor : the card whose
    // context was asked for (kept when the sheet closes and the card is drawn again)
    let R = null, ctxFor = null, ahead = false, timer = 0, paused = false, waiting = false;
    bindTap(root, () => R);
    // a new word passed once comes back after the others and not before its minutes ; when only such cards are left, a
    // pause : wait (the page goes on by itself), come back later, or « revoir maintenant » (ahead, for this session)
    const held = x => { const ww = S.words[liveId(x.id)]; return !ahead && !!ww && !ww.deleted && isHeld(cardState(ww, x.d)); };
    // one pause only : it lasts until all the held cards are ready, then they all come (ahead) ; waiting for the first one
    // only would bring a pause back before almost every card, the second looks going faster than the first ones
    const pause = () => {
      const ms = Math.max(...q.filter(held).map(x => { const st = cardState(S.words[liveId(x.id)], x.d); return st.at + st.wait * 60000 - Date.now(); }));
      const n = q.filter(x => { const ww = S.words[liveId(x.id)]; return !!ww && !ww.deleted; }).length, m = Math.max(1, Math.ceil(ms / 60000));
      root.innerHTML = `<div class="hero"><div class="kicker">Presque fini</div><div class="big">${done || n}<small>${done ? (done > 1 ? 'cartes révisées' : 'carte révisée') : n > 1 ? 'cartes en attente' : 'carte en attente'}</small></div><p class="lead">${n > 1 ? `Les ${n} nouvelles cartes reviennent` : 'Une nouvelle carte revient'} une dernière fois avant demain, dans ${m > 1 ? m + '\u00a0min' : 'une minute'}. Tu peux attendre ici, revenir plus tard dans la journée ou ${n > 1 ? 'les' : 'la'} revoir maintenant.</p><div class="row" style="margin-top:14px"><button class="btn primary" id="ahead">${n > 1 ? 'Les revoir maintenant' : 'La revoir maintenant'}</button><button class="btn" id="fin">Fermer</button></div></div>`;
      tools.innerHTML = ''; paused = true; waiting = true;
      $('#ahead', root).onclick = () => { ahead = true; draw(); };
      $('#fin', root).onclick = closePage;
      timer = setTimeout(() => { if (root.isConnected) draw(); }, Math.min(Math.max(1000, ms + 500), 60000));
    };
    const draw = () => {
      clearTimeout(timer); paused = false;
      if (!free && q.length && (waiting || held(q[0]))) {
        // (after the word sheet, the card on screen may have become a held one : the next card, its answer hidden)
        shown = false; ctxFor = null;
        const k = waiting ? -1 : q.findIndex(x => !held(x));
        if (k >= 0) q.unshift(q.splice(k, 1)[0]);
        else if (q.some(held)) { pause(); return; }
        else { waiting = false; ahead = true; }
      }
      if (!q.length) {
        root.innerHTML = `<div class="hero"><div class="kicker">Terminé</div><div class="big">${done}<small>${free ? (done === 1 ? 'mot revu' : 'mots revus') : done === 1 ? 'carte révisée' : 'cartes révisées'}</small></div><p class="lead">${free ? 'Les mots marqués « À revoir » reviennent dans tes révisions d’aujourd’hui.' : 'Bravo. Reviens demain : les cartes reviendront juste avant que tu les oublies.'}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="toQuiz">Mettre en pratique</button><button class="btn" id="fin">Fermer</button></div></div>`;
        tools.innerHTML = '';
        $('#fin', root).onclick = closePage; $('#toQuiz', root).onclick = () => { closePage(); (opts.onQuiz || startQuiz)(); }; return;
      }
      const c = q[0]; c.id = liveId(c.id); const w = S.words[c.id]; if (!w || w.deleted) { q.shift(); shown = false; draw(); return; }
      const ex = (w.ex || []).find(isMarked) || (w.ex || [])[0]; const st = cardState(w, c.d);
      const prev = [0, 1, 2, 3].map(g => gradeLabel(st, g, c.id + '|' + c.d));
      R = tapCtx(w.fr); const src = (ex && ex.src) || w.fr, ctxOpen = ctxFor === c && !shown;
      // (a word saved from the hint gets this sentence with the hidden word back in it)
      if (ex && c.d === 'r') R.fill = blankFill([...ex.fr.matchAll(/\[([^\]]+)\]/g)].map(m => m[1]));
      // the hint of an ES → FR card keeps the word hidden : the other words of the sentence can be tapped
      const ctxHtml = () => `<div class="ex" style="margin-top:14px;text-align:left">${c.d === 'f' ? tapHtml(R, ex.fr, { br: true, src }) : tapHtml(R, ex.fr.replace(/\[[^\]]+\]/g, '___'), { src }).replace(/___/g, '<span class="blank">___</span>')}</div>`;
      const front = c.d === 'f'
        ? `<div class="dirl">Français → espagnol</div><div class="q">${esc(w.fr)}</div><div class="pos" style="margin-top:6px">${esc(w.pos || '')}</div>${ex && !shown && !ctxOpen ? `<div style="margin-top:12px"><button class="btn small ghost" id="ctx">Voir le contexte</button></div>` : ''}`
        : `<div class="dirl">Espagnol → français</div><div class="q" style="font-family:var(--ui)">${esc(w.es || '—')}</div><div class="pos" style="margin-top:6px">${esc(w.pos || '')}</div>${ex && !shown && !ctxOpen && isMarked(ex) ? `<div style="margin-top:12px"><button class="btn small ghost" id="ctx">Indice</button></div>` : ''}`;
      const back = shown ? (c.d === 'f'
        ? `<div class="a">${esc(w.es || '—')}</div>`
        : `<div class="a" style="font-family:var(--read)">${esc(w.fr)}</div>`) +
        (ex ? `<div class="ex" style="margin-top:14px;text-align:left">${tapHtml(R, ex.fr, { br: true, src })}${ex.es ? `<span class="es">${esc(ex.es)}</span>` : ''}</div>` : '') +
        (w.note ? `<div class="tiny muted" style="margin-top:8px;text-align:left">${tapHtml(R, w.note, { src })}</div>` : '') : '';
      const L = free ? null : left(), pct = free ? done / (done + q.length || 1) : answered / (answered + L.steps || 1);
      const tag = isNew(w, c.d) ? 'nouvelle carte' : isLearning(st) ? (st.lapses ? 'à réapprendre' : 'en apprentissage') : '';
      const counts = free ? '' : countsLine(L.rev, L.learn, L.new);
      root.innerHTML = `<div class="progress"><i style="width:${Math.round(100 * pct)}%"></i></div>
        <div class="card flash" id="fc">${front}<div id="ctxBox">${ctxOpen && ex ? ctxHtml() : ''}</div>${back}</div>
        ${shown ? (free ? `<div class="grades free"><button class="g0" data-g="0">À revoir<small>aujourd’hui</small></button><button class="g2" data-g="2">Je savais<small>sans changer</small></button></div>`
          : `<div class="grades">${['À revoir', 'Difficile', 'Bien', 'Facile'].map((l, g) => `<button class="g${g}" data-g="${g}">${l}<small>${prev[g]}</small></button>`).join('')}</div>`)
          : `<button class="btn primary" id="show" style="width:100%;margin-top:14px;min-height:56px">Voir la réponse</button>`}
        <p class="hint" style="text-align:center">${free ? `${q.length} restant${q.length > 1 ? 's' : ''} · tout revoir : tes intervalles ne changent pas` : counts + (tag ? ' — ' + tag : '')}</p>`;
      tools.innerHTML = `<button class="iconbtn" id="rEdit" aria-label="Modifier la carte" title="Modifier la carte (E)">${ico.edit}</button>` + speakBtn('id="rSpeak"');
      $('#rEdit', tools).addEventListener('click', () => { const v = S.words[liveId(c.id)]; if (v && !v.deleted) openWord(v); });
      $('#rSpeak', tools)?.addEventListener('click', e => speak(shown || c.d === 'f' ? w.fr : '', e.currentTarget));
      $('#ctx', root)?.addEventListener('click', () => { ctxFor = c; draw(); });
      // no sound unless the speaker is tapped (the user's choice)
      $('#show', root)?.addEventListener('click', () => { shown = true; draw(); });
      for (const b of $$('[data-g]', root)) b.addEventListener('click', () => grade(+b.dataset.g));
    };
    const grade = g => {
      ctxFor = null;
      if (free) {
        const c = q.shift(); c.id = liveId(c.id); const w = S.words[c.id];
        // the direction missed comes back today, marked so that the other direction answered today does not hide it
        // (pull) ; if it is still new, the directions already studied come back instead
        if (g === 0) {
          if (w && !w.deleted) {
            const n = clone(w); n.srs = n.srs || {}; const ds = !isNew(n, c.d) ? [c.d] : DIRS().filter(d => !isNew(n, d));
            if (ds.length) { for (const d of ds) n.srs[d] = Object.assign(pullToday(n.srs[d]), { pull: TODAY() }); saveWord(n); }
          }
          q.splice(Math.min(4, q.length), 0, c);
        }
        else done++;
        touch(); shown = false; draw(); return;
      }
      const c = q.shift(); c.id = liveId(c.id); const w0 = S.words[c.id]; if (!w0 || w0.deleted) { shown = false; draw(); return; } const w = clone(w0); w.srs = w.srs || {};
      const before = cardState(w, c.d), n = w.srs[c.d] = srsNext(before, g, c.id + '|' + c.d);
      if (!n.reps) { n.at = Date.now(); n.wait = learnWait(g); } else { delete n.at; delete n.wait; }
      saveWord(w); touch();
      // the other direction of the word waits for tomorrow, unless it was answered today too (Anki : bury siblings)
      for (let k = q.length - 1; k >= 0; k--) { const o = cardState(w, q[k].d) || {}; if (liveId(q[k].id) === c.id && q[k].d !== c.d && o.last !== TODAY() && o.pull !== TODAY()) q.splice(k, 1); }
      // still learning : back a few cards later (right away when the queue is short) ; « Bien » on a new word : last
      if (!n.reps) {
        const p = Math.min(learnGap(g), q.length); q.splice(p, 0, c);
        const s = q.findIndex((x, k) => k !== p && x.id === c.id && x.d !== c.d);
        if (s >= 0 && Math.abs(s - p) < 5) { const [sb] = q.splice(s, 1); const at = q.indexOf(c); q.splice(Math.min(q.length, at + 5), 0, sb); }
      } else done++;
      answered++;
      shown = false; draw();
    };
    const key = e => { if (paused || !$('#sheet').hidden || PAGES[PAGES.length - 1]?.title !== title || !root.isConnected) return; if (e.target.matches('input,textarea,select')) return; if ((e.key === 'e' || e.key === 'E') && q.length && !e.ctrlKey && !e.metaKey && !e.altKey) { $('#rEdit')?.click(); return; } if (!shown && (e.key === ' ' || e.key === 'Enter')) { e.preventDefault(); shown = true; draw(); } else if (shown && (free ? /^[12]$/ : /^[1-4]$/).test(e.key)) grade(free ? (e.key === '1' ? 0 : 2) : +e.key - 1); };
    document.addEventListener('keydown', key); PAGES[PAGES.length - 1].cleanup = () => { document.removeEventListener('keydown', key); clearTimeout(timer); };
    // after the word sheet (edit, delete), the same card again, with what changed
    PAGES[PAGES.length - 1].onSheetClose = () => {
      if (!root.isConnected) return;
      const seen = new Set();
      for (let k = 0; k < q.length; k++) { q[k].id = liveId(q[k].id); const id = free ? q[k].id : q[k].id + q[k].d; if (seen.has(id)) q.splice(k--, 1); else seen.add(id); }
      draw();
    };
    draw();
  });
}

/* ---- Practice quiz: choose the right word in context ---- */
function surfaceOf(w) {
  const exs = (w.ex || []).filter(e => /\[[^\]]+\]/.test(e.fr || '')); if (!exs.length) return null;
  const withW = exs.filter(e => Array.isArray(e.wrong) && e.wrong.length >= 3);
  const e = withW.length && Math.random() < 0.6 ? pick(withW) : pick(exs);
  return { e, s: /\[([^\]]+)\]/.exec(e.fr)[1] };
}
function localQuiz(n = 10, pool) {
  const all = liveWords(), words = pool || all; const withCtx = words.filter(w => surfaceOf(w));
  const weight = w => 1 + lapses(w) * 2 + (DIRS().some(d => isNew(w, d)) ? 1 : 0) + (DIRS().some(d => { const c = cardState(w, d); return c && c.due <= TODAY(); }) ? 2 : 0);
  const chosen = shuffle(withCtx).sort((a, b) => weight(b) - weight(a)).slice(0, n * 2);
  const qs = [];
  for (const w of shuffle(chosen)) {
    if (qs.length >= n) break;
    const sf = surfaceOf(w); let opts = (sf.e.wrong || []).slice(0, 3);
    if (opts.length < 3) {
      const same = all.filter(o => o.id !== w.id && (o.pos || '') === (w.pos || '')).map(o => surfaceOf(o)?.s || stripArt(o.fr));
      const any = all.filter(o => o.id !== w.id).map(o => surfaceOf(o)?.s || stripArt(o.fr));
      opts = [...new Set([...shuffle(same), ...shuffle(any)])].filter(x => norm(x) !== norm(sf.s)).slice(0, 3);
    }
    if (opts.length < 3) continue;
    qs.push({ id: w.id, q: sf.e.fr.replace(/\[[^\]]+\]/, '___').replace(/\[([^\]]+)\]/g, '$1'), answer: sf.s, options: shuffle([sf.s, ...opts]), es: sf.e.es || '', why: `${w.fr} — ${w.es}`, own: true, src: sf.e.src || w.fr });
  }
  return qs;
}
function startQuiz() {
  const words = liveWords(); if (words.length < 4) { toast('Ajoute au moins 4 mots'); return; }
  openPage('Mettre en pratique', (root) => {
    root.innerHTML = `<h1 style="font-size:26px">Mettre en pratique</h1><p class="lead">Choisis le mot qui complète la phrase. Les erreurs renvoient le mot en révision.</p>
      <div class="stack" style="margin-top:16px">
        <button class="card item" id="qLocal" style="border:1px solid var(--line)"><div class="t" style="font-family:var(--ui);font-weight:700">Avec mes contextes</div><div class="s">Les phrases où tu as trouvé tes mots. Immédiat, fonctionne hors connexion.</div></button>
        ${S.sample ? `<button class="card item" id="qAI" style="border:1px solid var(--line)"><div class="t" style="font-family:var(--ui);font-weight:700">Nouvelles phrases avec Claude</div><div class="s">Claude écrit des phrases inédites autour de tes mots à revoir, avec des pièges bien choisis.</div></button>` : ''}
      </div><p id="qMsg" class="hint" hidden></p>`;
    $('#qLocal', root).onclick = () => { const qs = localQuiz(10); if (qs.length < 3) { const m = $('#qMsg', root); m.hidden = false; m.textContent = 'Pas assez de mots avec contexte : ajoute des mots depuis tes lectures ou les paquets.'; return; } runQuiz(root, qs); };
    $('#qAI', root)?.addEventListener('click', () => aiQuiz(root));
  });
}
async function aiQuiz(root) {
  const m = $('#qMsg', root); m.hidden = false; m.textContent = 'Claude prépare 10 phrases… (quelques secondes)';
  $$('.card.item', root).forEach(b => b.disabled = true);
  const words = liveWords();
  const weight = w => lapses(w) * 2 + (DIRS().some(d => { const c = cardState(w, d); return c && c.due <= TODAY() + 1; }) ? 3 : 0) + Math.random() * 2;
  const target = [...words].sort((a, b) => weight(b) - weight(a)).slice(0, 10);
  const others = shuffle(words.filter(w => !target.includes(w))).slice(0, 20).map(w => w.fr);
  const prompt = `Tu crées un exercice de vocabulaire (choix multiple) pour un hispanophone de niveau B2 qui vit en France : doctorant en mathématiques, grimpeur, qui parle de politique et de voyages au labo.
Mots à pratiquer (JSON) : ${JSON.stringify(target.map(w => ({ id: w.id, fr: w.fr, es: w.es, pos: w.pos })))}
Autres mots qu'il apprend (pour les distracteurs) : ${JSON.stringify(others)}
Pour CHAQUE mot à pratiquer, écris UNE phrase nouvelle, naturelle et vivante (labo, escalade, train, actualité, vie quotidienne), où le mot apparaît une seule fois sous la forme fléchie qui convient, remplacée par ___ .
Donne 4 options : la bonne forme + 3 distracteurs de MÊME forme grammaticale (genre, nombre, temps, accord) pour que la grammaire ne trahisse pas la réponse ; plausibles mais clairement faux dans la phrase ; pris de préférence parmi les mots de la liste. Une seule réponse correcte.
Réponds UNIQUEMENT avec un tableau JSON : [{"id": "id du mot", "q": "phrase avec ___", "answer": "forme correcte", "options": ["a", "b", "c", "d"], "es": "traducción de la frase completa", "why": "en español, 1 frase: por qué es esta palabra"}]`;
  try {
    const r = await S.sample.json(prompt, { cache: false });
    const qs = (Array.isArray(r) ? r : []).filter(x => x && typeof x.q === 'string' && x.q.split('___').length === 2 && Array.isArray(x.options) && x.options.length === 4 && x.options.map(String).includes(String(x.answer)))
      .map(x => ({ id: String(x.id || ''), q: String(x.q).replace(/\[([^\]]+)\]/g, '$1'), answer: String(x.answer), options: shuffle(x.options.map(String)), es: String(x.es || ''), why: String(x.why || ''), src: 'Claude' }));
    if (qs.length < 3) throw { code: 'invalid_json' };
    runQuiz(root, qs);
  } catch (e) { hideClaudeIfDenied(e); m.textContent = sampleErr(e); $$('.card.item', root).forEach(b => b.disabled = false); }
}
function runQuiz(root, qs, again) {
  if (!root.isConnected) return; // Claude answered after the page was left
  // the French words on screen can be tapped (lookup sheet), as in the reader : the sentence before and after the answer,
  // the word of the question, the words to work on ; R : the tappable texts of the screen
  let i = 0, score = 0, R = null; const missed = [];
  bindTap(root, () => R);
  // « mot — traduction » (own sentences) : the word as it is now (it may have been edited), the French part tappable
  const whyHtml = x => { const v = x.own && S.words[liveId(x.id)]; return v && !v.deleted ? `${tapHtml(R, v.fr, { src: x.src })} — ${esc(v.es || '')}` : esc(x.why); };
  const draw = () => {
    if (i >= qs.length) {
      const ms = []; for (const m of missed) { const v = S.words[liveId(m.id)] || m; if (!v.deleted && !ms.some(x => x.id === v.id)) ms.push(v); }
      R = tapCtx('');
      root.innerHTML = `<div class="hero"><div class="kicker">Résultat</div><div class="big">${score}<small>/ ${qs.length}</small></div><p class="lead">${missed.length ? 'Les mots ratés reviennent dans tes révisions d’aujourd’hui.' : 'Sans faute !'}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="again">Encore</button><button class="btn" id="fin">Fermer</button></div></div>
        ${ms.length ? `<h2>À retravailler</h2><div class="card" style="padding:4px 16px">${ms.map(w => `<div class="wordrow" style="cursor:default"><div class="fr">${tapHtml(R, w.fr)}</div><div class="es">${esc(w.es)}</div></div>`).join('')}</div>` : ''}`;
      $('#fin', root).onclick = closePage; $('#again', root).onclick = () => { closePage(); (again || startQuiz)(); };
      return;
    }
    const x = qs[i];
    // the blank stays hidden in the sheet until the answer is given (R.reveal) ; a context saved from it gets the answer
    R = tapCtx(x.src || ''); R.fill = blankFill([x.answer]);
    root.innerHTML = `<div class="progress"><i style="width:${Math.round(100 * i / qs.length)}%"></i></div>
      <div class="kicker">Question ${i + 1} / ${qs.length}</div>
      <p class="qtext">${tapBlank(R, x.q, { src: x.src })}</p>
      <div class="opts">${x.options.map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div><div id="fb"></div>`;
    for (const b of $$('.opt', root)) b.addEventListener('click', () => {
      if (root.dataset.answered === String(i)) return; root.dataset.answered = String(i);
      const chosen = x.options[+b.dataset.k]; const ok = norm(chosen) === norm(x.answer);
      for (const o of $$('.opt', root)) { o.disabled = true; if (norm(x.options[+o.dataset.k]) === norm(x.answer)) o.classList.add('right'); }
      if (!ok) b.classList.add('wrong');
      if (ok) score++;
      x.id = liveId(x.id); const w = S.words[x.id];
      if (w && !w.deleted) { if (!ok) { const n = clone(w); n.srs = n.srs || {}; for (const d of DIRS()) if (!isNew(n, d)) n.srs[d] = pullToday(n.srs[d]); saveWord(n); missed.push(n); } }
      touch();
      R.reveal = true;
      const full = tapHtml(R, x.q.replace('___', () => '[' + x.answer.replace(/[[\]]/g, '') + ']'), { br: true, src: x.src });
      $('#fb', root).innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><div class="full">${full}</div>${x.es ? `<div class="muted small">${esc(x.es)}</div>` : ''}${x.why ? `<div class="small" id="qWhy" style="margin-top:6px">${whyHtml(x)}</div>` : ''}</div>
        <div class="row" style="margin-top:12px">${speakBtn('id="qSpeak"')}${w && !w.deleted ? `<button class="btn" id="qEdit" aria-label="Modifier le mot"><span class="bi" aria-hidden="true">${ico.edit}</span>Modifier</button>` : ''}<button class="btn primary grow" id="next">${i + 1 < qs.length ? 'Suivante' : 'Voir le résultat'}</button></div>`;
      $('#qSpeak', root)?.addEventListener('click', e => speak(x.q.replace('___', x.answer), e.currentTarget));
      $('#qEdit', root)?.addEventListener('click', () => { const v = S.words[liveId(x.id)]; if (v && !v.deleted) openWord(v); });
      $('#next', root).onclick = () => { i++; draw(); }; $('#next', root).focus();
    });
  };
  // after the word sheet : the line « mot — traduction » of this question shows the corrected word
  const top = PAGES[PAGES.length - 1];
  if (top) top.onSheetClose = () => {
    const x = qs[i]; if (!x || !root.isConnected) return; x.id = liveId(x.id); const v = S.words[x.id];
    if (x.own && v && !v.deleted) { x.why = `${v.fr} — ${v.es}`; const el = $('#qWhy', root); if (el) el.innerHTML = whyHtml(x); }
    if ((!v || v.deleted) && $('#qEdit', root)) $('#qEdit', root).remove();
  };
  draw();
}

/* ================= ÉCRIRE =================
   Long texts, corrected in two steps : first where the mistake is and its kind, the learner repairs the sentence, then
   the corrected version. Every repaired sentence goes to « Mes erreurs » and comes back like a card. The correction comes
   from Claude : directly in the Claude version, by copy and paste in the installed app. */

/* ---- comparing what was typed with a model ---- */
const plain = s => String(s ?? '').replace(/[’ʼ`´]/g, "'").replace(/[“”„«»]/g, '"').replace(/\.{3}/g, '…').replace(/(^|\s)[-–—](?=\s|$)/g, '$1—').replace(/\s+/g, ' ').trim();
// spaces, the kind of apostrophe or quotes and the final point do not count ; accents do. strict : capitals count too
// (except the first letter), for the learner's own sentences, where « france » is one of the mistakes to repair
const sentKey = (s, strict) => { const t = plain(s).replace(/œ/g, 'oe').replace(/Œ/g, 'Oe').replace(/"\s*([^"]*?)\s*"/g, '"$1"').replace(/\s*([,;:.!?…])\s*/g, '$1 ').replace(strict ? /[\s.…]+$/ : /[\s.!?…]+$/, '').trim(); return strict ? t.charAt(0).toLowerCase() + t.slice(1) : t.toLowerCase(); };
const noComma = s => s.replace(/,/g, ' ').replace(/\s+/g, ' ').trim();
/* 'same' ; 'virgule' : only commas differ ; 'accents' : only accents (or capitals) differ ; '' : something else */
function compareTo(given, models, strict) {
  const g = sentKey(given, strict), ms = models.flatMap(m => [m, String(m).replace(/\p{Lu}/gu, c => noDia(c))]).map(m => sentKey(m, strict));
  if (ms.includes(g)) return 'same';
  if (ms.some(m => noComma(m) === noComma(g))) return 'virgule';
  return ms.some(m => norm(noComma(m)) === norm(noComma(g))) ? 'accents' : '';
}
function diffToks(s) {
  const out = [], re = /[\p{L}\p{N}]+(?:[-‐][\p{L}\p{N}]+)*['’]?|[^\s\p{L}\p{N}]/gu; let m, last = 0; s = String(s ?? '');
  while ((m = re.exec(s))) { out.push({ t: m[0], a: m.index, sp: m.index > last, k: m[0].replace(/[’ʼ]/g, "'").replace(/[«»“”]/g, '"') }); last = m.index + m[0].length; }
  if (out[0]) { out[0].sp = false; out[0].k = out[0].k.toLowerCase(); }
  return out;
}
/* word by word : [['=' | '-' | '+', token], …], from a (what was written) to b (the model) */
function diffOps(a, b) {
  const A = diffToks(a), B = diffToks(b); let k = 0, i1 = A.length, j1 = B.length;
  while (k < i1 && k < j1 && A[k].k === B[k].k) k++;
  while (i1 > k && j1 > k && A[i1 - 1].k === B[j1 - 1].k) { i1--; j1--; }
  const ops = B.slice(0, k).map(x => ['=', x]), n = i1 - k, m = j1 - k;
  if (n * m > 4e6) ops.push(...A.slice(k, i1).map(x => ['-', x]), ...B.slice(k, j1).map(x => ['+', x]));
  else {
    const L = Array.from({ length: n + 1 }, () => new Uint16Array(m + 1));
    for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[k + i].k === B[k + j].k ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
    let i = 0, j = 0;
    while (i < n || j < m) {
      if (i < n && j < m && A[k + i].k === B[k + j].k) { ops.push(['=', B[k + j]]); i++; j++; }
      else if (j >= m || (i < n && L[i + 1][j] >= L[i][j + 1])) ops.push(['-', A[k + i++]]);
      else ops.push(['+', B[k + j++]]);
    }
  }
  return ops.concat(B.slice(j1).map(x => ['=', x]));
}
const joinToks = l => l.map((x, i) => (i && x.sp ? ' ' : '') + esc(x.t)).join('');
function diffHtml(a, b) {
  let out = '', del = [], ins = [];
  const flush = () => {
    if (del.length) out += (del[0].sp ? ' ' : '') + `<del>${joinToks(del)}</del>`;
    if (ins.length) out += (del.length || ins[0].sp ? ' ' : '') + `<ins>${joinToks(ins)}</ins>`;
    del = []; ins = [];
  };
  for (const [o, x] of diffOps(a, b)) { if (o === '-') del.push(x); else if (o === '+') ins.push(x); else { flush(); out += (x.sp ? ' ' : '') + esc(x.t); } }
  flush(); return out.trim();
}

/* ---- things to do again (own sentences, sentences to translate, grammar exercises) ----
   the day after a miss, then after 3, 8, 20 and 50 days ; five times right in a row : known */
const REDO = [1, 3, 8, 20, 50];
function redo(c, ok) {
  const n = Object.assign({ k: 0, m: 0 }, c); if (ok) n.k++; else { n.k = 0; n.m++; }
  n.due = n.k < REDO.length ? TODAY() + REDO[n.k] : 999999; n.t = Date.now(); return n;
}
const isDue = c => !!c && c.due <= TODAY();
/* a map of the state never grows without end : the ones known for long go first */
function trimMap(o, max) { const ks = Object.keys(o); if (ks.length > max) ks.sort((a, b) => (o[b].due || 0) - (o[a].due || 0)).slice(0, ks.length - max).forEach(k => delete o[k]); }
/* words read (r) and written (w) each day */
function addVol(f, n) {
  if (!(n > 0)) return; const d = ymd(), v = S.state.vol[d] || (S.state.vol[d] = { r: 0, w: 0 }); v[f] = (v[f] || 0) + Math.round(n);
  const ks = Object.keys(S.state.vol).sort(); while (ks.length > 400) delete S.state.vol[ks.shift()];
  saveState();
}

/* ---- kinds of mistakes ---- */
const ERR = {
  genre: 'Genre', accord: 'Accord', conjugaison: 'Conjugaison', mode: 'Temps et mode', preposition: 'Préposition', article: 'Article', pronom: 'Pronom', accent: 'Accents',
  orthographe: 'Orthographe', ponctuation: 'Ponctuation', syntaxe: 'Construction', lexique: 'Choix du mot', calque: 'Calque de l’espagnol', registre: 'Registre', coherence: 'Lien entre les idées',
};
const ERR_LESSON = { genre: 'genre-noms', accord: 'accord-pp', mode: 'subj-vs-ind', preposition: 'prep-verbes', article: 'articles', pronom: 'doubles-pronoms', orthographe: 'homophones', ponctuation: 'ponctuation', registre: 'registre-ecrit', coherence: 'enchainer' };
const ERR_ALIAS = { accents: 'accent', accentuation: 'accent', faux: 'calque', temps: 'mode', subjonctif: 'mode', vocabulaire: 'lexique', mot: 'lexique', cohesion: 'coherence', connecteur: 'coherence', style: 'registre', majuscule: 'orthographe', grammaire: 'syntaxe', ordre: 'syntaxe', construction: 'syntaxe', negation: 'syntaxe', determinant: 'article', prepositions: 'preposition', accords: 'accord' };
const errType = t => { const k = norm(t).replace(/[^a-z]+/g, ' ').trim().split(' ')[0]; return ERR[k] ? k : ERR_ALIAS[k] || 'syntaxe'; };

/* ---- the texts of the workshop ---- */
// name, fewest and most words asked for (the DALF : synthesis 220–240, essay from 250 ; C2 from 700)
const KIND = {
  essai: ['Essai argumenté', 250, 0], lettre: ['Lettre argumentée', 250, 0], synthese: ['Synthèse de documents', 220, 240], c2: ['Texte long, niveau C2', 700, 0],
  resume: ['Résumé', 80, 100], paquet: ['Avec les mots d’un paquet', 150, 200], mots: ['Avec mes mots', 60, 120], questions: ['Questions sur un texte', 0, 0], libre: ['Texte libre', 0, 0],
};
const kindName = w => (KIND[w.kind] || KIND.libre)[0];
// a word is what stands between two spaces, as at the DALF (« j’ai » : one word) ; a « ? » or « : » alone is not one
const countWords = s => String(s || '').split(/\s+/).filter(x => /[\p{L}\p{N}]/u.test(x)).length;
const goalText = w => w.min && w.max ? `${w.min} à ${w.max} mots` : w.min ? `${w.min} mots au moins` : '';
const inGoal = (w, n) => n >= (w.min || 1) && (!w.max || n <= w.max * 1.1);
const drafts = () => alive('writings').filter(w => w.status === 'brouillon').sort((a, b) => (b.upd || 0) - (a.upd || 0));
const corrected = () => Object.values(S.writings).filter(w => w && w.log).sort((a, b) => a.log.at - b.log.at);
const sentenceDue = () => alive('errs').filter(e => isDue(e.srs)).sort((a, b) => a.srs.due - b.srs.due);
/* the most frequent kinds of mistakes in the last texts : [[type, how many], …] */
function errorCounts(last) {
  const n = {}, ws = corrected(); for (const w of last ? ws.slice(-last) : ws) for (const [k, v] of Object.entries(w.log.types || {})) if (ERR[k]) n[k] = (n[k] || 0) + v;
  return Object.entries(n).sort((a, b) => b[1] - a[1]);
}
/* the documents of a text : the ones of a file (by its id) or the ones kept with it (an article, a story) */
const docsOf = w => (w.dossier && S.dossiers.find(d => d.id === w.dossier)?.docs) || w.docs || [];
const pointsOf = w => { const d = w.dossier && S.dossiers.find(x => x.id === w.dossier); return d ? (w.kind === 'c2' ? d.texte && d.texte.points : w.kind === 'synthese' ? d.synthese && d.synthese.points : null) || [] : w.points || []; };
function startWriting(o) {
  // the same task, started and not finished : its draft
  const old = o.sid && drafts().find(w => w.sid === o.sid && w.kind === o.kind && !w.exam);
  if (old) { openWriting(old); return; }
  const k = KIND[o.kind] || KIND.libre;
  openWriting(Object.assign({ id: 'r' + Date.now().toString(36), status: 'brouillon', level: 'C1', min: k[1], max: k[2], text: '', words: 0, secs: 0, created: Date.now() }, o));
}
/* the text cut into sentences, each with its paragraph : what Claude corrects, sentence by sentence */
function phrasesOf(text) {
  const out = []; let p = 0;
  for (const raw of String(text || '').split(/\n+/)) {
    const par = raw.replace(/\s+/g, ' ').trim(); if (!par) continue;
    let from = 0, m; const re = /[.!?…]+(?:\s?[»”")])*\s+/g;
    while ((m = re.exec(par))) {
      const end = m.index + m[0].length, piece = par.slice(from, end).trim();
      // « M. Dupont », « p. 12 », an initial : not the end of a sentence ; nor a point before a small letter, unless the piece is long
      if (/(^|\s)(\p{Lu}|MM|Mme|Mlle|Dr|Pr|St|Ste|cf|p|art|vol|n°)\.$/u.test(piece) || (!/^[«“"(—–-]?\s*[\p{Lu}\d]/u.test(par.slice(end)) && countWords(piece) < 25)) continue;
      out.push({ p, s: piece }); from = end;
    }
    if (from < par.length) out.push({ p, s: par.slice(from) });
    p++;
  }
  return out;
}

/* ---- « Vérifier sans IA » : a dictionary of French forms (data/lexique.json : gender, number, person, tense ; made by
   outils/lexique.py, loaded the first time it is needed) and rules for the usual slips of a Spanish speaker. Everything runs
   on the device. A rule is « sure » only when a correct sentence cannot look like that : measured with outils/mesurer.js ---- */
const V_INF = /(?:er|[iï]r|oir|[dflcrnv]ire|faire|(?:en|on|er|or|an|ain|ein|oin|ou)dre|[aî]tre|ettre|attre|ivre|oire|uire|ompre|aincre|clure)$/;
const V_NOTINF = new Set('métier quartier premier dernier papier cahier chantier palier clavier courrier dossier loyer danger policier sentier rocher déjeuner dîner calendrier particulier cancer hiver fer boulanger étranger soir loisir plaisir désir souvenir couloir miroir trottoir tiroir noir livre maître rire sourire empire navire territoire laboratoire'.split(' '));
const vInf = w => !V_NOTINF.has(w) && (VLEX.by ? lex(w).some(a => a.c === 'V' && a.t.includes('in')) : V_INF.test(w));
// h that lets the elision happen (l’homme) ; every other h is left alone (le haut, la honte)
const V_H = 'h(?:abi|acienda|agio|aleine|allucin|alog|alt[eè]r|ame[çc]|armon|éb[eér]|ebdo|écatom|ect|égém|éli|émi|émo|épat|erb|érédit|éréti|érit|erm[éièe]|éroï|ésit|étéro|eure|exa|iber|ier|ilar|indou|ipp|irond|ispan|isto|iver|olo|omé|omin|omm|omo|onn[eê]|onor|ôpit|opit|orair|orizon|orlog|ormon|orosc|orreur|orrib|orticul|osp|osti|ôt[eé]|otel|uil|uiss|uît|uma|umb|ume|umi|umo|umu|yacin|yb|yd|yg|ym|yp|ys)\\p{L}*';
const V_VOW = `(?:(?!onz|oui\\b|ouist|énième)[aàâeéèêëiîïoôuùûœæ]\\p{L}*|y(?!\\p{L})|(?!hum(?:er?|es|ent|ée?s?|ait|aient|ant)(?!\\p{L}))${V_H})`;
const VLEX = { by: null, fam: null, wait: null, memo: new Map() };
/* a : the content of lexique.json ; « w » : the stems in alphabetical order, each with the number of its family of endings */
function readLex(d) {
  VLEX.fam = d.p.map(p => [p[0], new Map(p.slice(1).split(',').map(x => { const [s, t] = x.split(':'); return [s, t.match(/../g)]; }))]);
  const by = new Map(); let st = '';
  for (const m of d.w.matchAll(/([0-9A-Z])([^0-9A-Z]*)([0-9A-Z]{2})/g)) { st = st.slice(0, parseInt(m[1], 36)) + m[2]; const l = by.get(st), k = parseInt(m[3], 36); if (l) l.push(k); else by.set(st, [k]); }
  VLEX.by = by; VLEX.memo.clear();
}
function loadLex() {
  if (VLEX.by) return Promise.resolve(true);
  return VLEX.wait || (VLEX.wait = loadJSON('data/lexique.json').then(d => { readLex(d); return true; }).catch(() => { VLEX.wait = null; return false; }));
}
/* every way to read a form : [{c: N noun, J adjective, V verb, O other ; t: tags ; st: stem ; k: family}] */
function lexRaw(w) {
  const r = []; if (!VLEX.by) return r;
  for (let i = w.length; i >= 0; i--) for (const k of VLEX.by.get(w.slice(0, i)) || []) { const t = VLEX.fam[k][1].get(w.slice(i)); if (t) r.push({ c: VLEX.fam[k][0], t, st: w.slice(0, i), k }); }
  return r;
}
function lex(w) { let r = VLEX.memo.get(w); if (!r) { r = lexRaw(w); if (VLEX.memo.size < 30000) VLEX.memo.set(w, r); } return r; }
const V_MORE = new Set("tandis er ère ème ier ière cf etc parce afin lors quelqu aujourd hui prud entr c'est-à-dire est-à-dire là-bas euh ok".split(' '));
/* the words of the app itself (news, stories, decks, lessons) are known too : technical terms, names of things, recent words */
let VDATA = null;
function checkData() {
  const key = [S.stories.length, S.news.length, S.decks.length, S.lessons.length, S.dossiers.length].join();
  if (VDATA && VDATA.key === key) return VDATA;
  const forms = new Map(), feed = t => { for (const m of String(t || '').matchAll(/\p{L}+/gu)) { const w = m[0].toLowerCase(); forms.set(w, (forms.get(w) || 0) + 1); } };
  for (const n of S.news) if (n.kind !== 'breve') { feed(n.title); feed(n.chapo); feed(n.body); }
  for (const s of S.stories) feed(s.text);
  for (const d of S.dossiers) for (const x of d.docs || []) feed(x.text);
  for (const l of S.lessons) for (const b of l.blocks || []) for (const e of b.ex || []) feed(String(e.fr || '').replace(/\*/g, ''));
  for (const d of S.decks) for (const c of d.cards) { feed(String(c.ex_fr || '').replace(/[[\]]/g, '')); feed(c.fr); }
  return VDATA = { key, forms };
}
const vKnown = w => V_MORE.has(w) || lexRaw(w).length > 0 || checkData().forms.has(w);
const V_PRE = /^(?:.+o|anti|non|ex|sous|sur|co|post|pré|multi|inter|intra|extra|ultra|super|mi|semi|demi|vice|mini|maxi|e|trans|péri|para|bi|tri|uni|infra|quasi|contre|entre|avant|après|arrière)$/;
const V_ACC = { e: 'éèêë', a: 'àâ', i: 'îï', o: 'ô', u: 'ùûü', c: 'ç', é: 'eèê', è: 'eéê', ê: 'eéè', ë: 'eéè', à: 'aâ', â: 'aà', î: 'iï', ï: 'iî', ô: 'o', ù: 'uû', û: 'uù', ü: 'uû', ç: 'c', á: 'aàâ', í: 'iîï', ó: 'oô', ú: 'uùû', ñ: 'n', ã: 'a' };
// what Spanish writes otherwise : [pattern, French]
const V_ESFR = [[/ci[oó]n(es)?$/, 'tion$1'], [/ci[oó]n(es)?$/, 'cion$1'], [/dad(es)?$/, 'té'], [/mente$/, 'ment'], [/^es(?=[pct])/, 's'], [/^es(?=[pct])/, 'é'], [/f/, 'ph'], [/t/, 'th'], [/^cu/, 'qu'], [/cu(?=[aeéio])/, 'qu'], [/i/, 'y'], [/y/, 'i'], [/z/, 's'], [/z/, 'c'], [/s/, 'c'], [/ss/, 'c'], [/s/, 'ç'], [/c/, 'ss'], [/b/, 'v'], [/v/, 'b'], [/c/, 'qu'], [/c/, 'ch'], [/g/, 'gu'], [/gu/, 'g'], [/g/, 'j'], [/j/, 'g'], [/oe/, 'œ'], [/eu/, 'œu'], [/o/, 'ou'], [/u/, 'ou'], [/ou/, 'u'], [/an/, 'en'], [/en/, 'an'], [/am/, 'em'], [/em/, 'am'], [/e$/, ''], [/$/, 'e'], [/a$/, 'e'], [/o$/, ''], [/o$/, 'e'], [/ico$/, 'ique'], [/ica$/, 'ique'], [/oso$/, 'eux'], [/ivo$/, 'if'], [/x/, 'ct'], [/amment$/, 'ement'], [/ant$/, 'ent'], [/ent$/, 'ant'], [/er$/, 'eur'], [/il/, 'ill'], [/ill/, 'il'], [/ell/, 'el'], [/n(?=[bpm])/, 'm']];
const vAcc1 = w => [...w].flatMap((c, i) => [...(V_ACC[c] || '')].map(x => w.slice(0, i) + x + w.slice(i + 1)));
/* the likeliest word for a form that does not exist : accents first, then double letters and Spanish habits, then one letter */
// frequent slips that the search below would not guess (_ : a space)
const V_KNOWN = Object.fromEntries("notres:nos votres:vos leures:leurs gentiles:gentilles gentile:gentille animals:animaux journals:journaux travails:travaux oeils:yeux faisez:faites disez:dites prendent:prennent sontes:sont vouler:vouloir pouver:pouvoir travaile:travaille dabord:d'abord dailleurs:d'ailleurs daccord:d'accord aujourdhui:aujourd'hui parceque:parce_que quelquun:quelqu'un quelquechose:quelque_chose cest:c'est jai:j'ai quil:qu'il quils:qu'ils quon:qu'on lorsquil:lorsqu'il puisquil:puisqu'il biensur:bien_sûr biensûr:bien_sûr peutetre:peut-être peutêtre:peut-être chaqun:chacun chaqune:chacune evidement:évidemment evidament:évidemment puisqe:puisque neamoins:néanmoins mieu:mieux premièrment:premièrement deuxièment:deuxièmement parmis:parmi alor:alors ansi:ainsi donque:donc otre:autre bele:belle recentement:récemment aparement:apparemment frequament:fréquemment connection:connexion enviroment:environnement development:développement oportunitée:opportunité comprension:compréhension consecuence:conséquence introducir:introduire tema:thème filosofie:philosophie psicologie:psychologie frecuent:fréquent inmediat:immédiat inmediatement:immédiatement especial:spécial especialement:spécialement espacial:spatial estudier:étudier escuela:école estrategie:stratégie estres:stress surment:sûrement alcol:alcool apoyer:appuyer comprende:comprendre conection:connexion crisis:crise dinero:argent discution:discussion discutions:discussions dolor:douleur emploié:employé favorit:favori idea:idée ideas:idées idioma:langue joven:jeune jovens:jeunes jugar:jouer maquine:machine menos:moins poblation:population presidant:président psychologic:psychologique visitor:visiteur arquitecte:architecte arquitecture:architecture caractéristic:caractéristique ciudad:ville consecuance:conséquence desafortunément:malheureusement deseo:désir efecto:effet embaracer:embarrasser enfrenter:affronter ensenier:enseigner eror:erreur especialiste:spécialiste estranger:étranger estudiant:étudiant filosofe:philosophe futbol:football incluir:inclure libertad:liberté nesecaire:nécessaire oficina:bureau peligro:danger pobreté:pauvreté profesionel:professionnel quizas:peut-être reducir:réduire reflection:réflexion restorant:restaurant suficient:suffisant tradicionel:traditionnel vocabulary:vocabulaire diferance:différence desperé:désespéré".split(' ').map(x => x.replace(/_/g, ' ').split(':')));
function vSuggest(w) {
  if (V_KNOWN[w]) return V_KNOWN[w];
  const f = checkData().forms, known = u => u !== w && u.length > 1 && (lexRaw(u).length > 0 || f.has(u)), best = l => [...new Set(l)].filter(known).sort((a, b) => (f.get(b) || 0) - (f.get(a) || 0))[0];
  for (const [re, to] of [[/iv$/, 'if'], [/ic$/, 'ique'], [/eus$/, 'eux'], [/ist$/, 'iste']]) if (re.test(w)) { const u = w.replace(re, to), z = known(u) ? u : best(vAcc1(u)); if (z) return z; }   // what Spanish or English cuts
  const a1 = vAcc1(w); let r = best(a1); if (r) return r;
  if (w.length < 16) { r = best(a1.flatMap(vAcc1)); if (r) return r; }
  const near = [];
  for (let i = 0; i < w.length; i++) { if (/[bcdfglmnprst]/.test(w[i])) { if (w[i] === w[i + 1]) near.push(w.slice(0, i) + w.slice(i + 1)); else if (w[i] !== w[i - 1]) near.push(w.slice(0, i) + w[i] + w.slice(i)); } }
  for (const [re, to] of V_ESFR) { const g = new RegExp(re.source, 'g'); for (const m of w.matchAll(g)) near.push(w.slice(0, m.index) + m[0].replace(re, to) + w.slice(m.index + m[0].length)); }
  r = best(near); if (r) return r;
  r = best(near.flatMap(vAcc1)); if (r) return r;
  if (w.length < 5) return '';
  const one = []; for (let i = 0; i <= w.length; i++) { if (i < w.length) one.push(w.slice(0, i) + w.slice(i + 1)); if (i < w.length - 1) one.push(w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2)); for (const c of 'abcdefghijlmnopqrstuvxyzéèêàâîôûç') { one.push(w.slice(0, i) + c + w.slice(i)); if (i < w.length) one.push(w.slice(0, i) + c + w.slice(i + 1)); } }
  return best(one) || '';
}
/* ---- the words of a text, with every reading ---- */
const V_TOK = /aujourd'hui|quelqu'une?s?|presqu'îles?|prud'hom\p{L}+|entr'\p{L}+|(?:jusqu|lorsqu|puisqu|quoiqu|qu|[cdjlmnst])'(?=[\p{L}\s«])|\p{L}+(?:-(?:[ldjt]')?\p{L}+)*|\d+(?:[.,]\d+)*|\n|[^\s\p{L}\d]/giu;
const V_INV = /^(.+?)(?:-t)?-(je|tu|il|elle|on|nous|vous|ils|elles|ce|moi|toi|lui|leur|le|la|les|y|en|là|ci|même|mêmes)$/;
const V_NIL = { w: '', s: '', p: true, n: [], j: [], v: [], o: '', l: [], fin: new Set() };
function vTokens(t) {
  return [...t.matchAll(V_TOK)].map(m => {
    const s = m[0], w = s.toLowerCase(), k = { w, s, a: m.index, b: m.index + s.length, up: /^\p{Lu}/u.test(s), p: !/[\p{L}\d]/u.test(s), num: /^\d/.test(s), n: [], j: [], v: [], o: '' };
    const inv = !k.p && w.includes('-') && !lex(w).length ? V_INV.exec(w) : null; k.inv = inv ? inv[2] : ''; k.base = inv ? inv[1] : w;
    k.l = k.p || k.num ? [] : lex(k.base);
    for (const x of k.l) if (x.c === 'N') k.n.push(...x.t); else if (x.c === 'J') k.j.push(...x.t); else if (x.c === 'V') k.v.push(...x.t); else k.o += x.t[0][0];
    k.fin = new Set(k.v.filter(y => /^[PIFSCJK]\d$/.test(y)).map(y => +y[1]));
    return k;
  });
}
const V_PPA = { qa: 'ms', qb: 'mp', qc: 'fs', qd: 'fp', qe: 'e*' };
const adjOf = x => [...x.j, ...x.v.filter(t => t[0] === 'q').map(t => V_PPA[t])];
const okG = (a, b) => a === b || a === 'e' || b === 'e', okN = (a, b) => a === b || a === '*' || b === '*';
const fits = (ts, g, n) => ts.some(t => okG(t[0], g) && okN(t[1], n));
/* the same word with another gender and number */
function vForm(x, cls, g, n) {
  for (const a of x.l) if (cls.includes(a.c)) for (const [s, ts] of VLEX.fam[a.k][1]) for (const t of ts) { const u = a.c === 'V' ? V_PPA[t] : t; if (u && okG(u[0], g) && okN(u[1], n) && !/^(?:œils|ciels|aïeuls|fols|mols)$/.test(a.st + s)) return a.st + s; }
  return '';
}
// (connaît, paraît : the usual spelling before the one of 1990)
const vOf = (a, tag) => { let f = null; for (const [s, ts] of VLEX.fam[a.k][1]) if (ts.includes(tag)) { if (/î/.test(s)) return a.st + s; if (f == null) f = a.st + s; } return f || ''; };
/* the same verb for another person, in the same tense ; mood J : in the subjunctive */
function vConj(x, who, mood) {
  let best = ['', 999]; const seen = checkData().forms;
  for (const a of x.l) if (a.c === 'V') {
    const far = seen.get(vOf(a, 'in')) ? 0 : 100;   // « étaient » is être, not étayer ; « allions » is aller, not allier
    for (const t of a.t) { const k = 'PIFCSJK'.indexOf(t[0]); if (k < 0 || !/\d/.test(t[1])) continue; const f = vOf(a, (mood || t[0]) + who), n = far + k * 10 + Math.min(9, a.st.length); if (f && n < best[1]) best = [f, n]; }
  }
  return best[0];
}
/* bel, nouvel, vieil before a vowel ; beau, nouveau, vieux elsewhere */
const V_BEL = { beau: 'bel', nouveau: 'nouvel', vieux: 'vieil', fou: 'fol', mou: 'mol' }, V_BEAU = Object.fromEntries(Object.entries(V_BEL).map(([a, b]) => [b, a]));
const vBel = (f, next) => V_VOWEL.test(next) ? V_BEL[f] || f : V_BEAU[f] || f;
const vInfOf = x => { for (const a of x.l) if (a.c === 'V') { const f = vOf(a, 'in'); if (f) return f; } return ''; };
const vPpaOf = x => { for (const a of x.l) if (a.c === 'V') { const f = vOf(a, 'qa') || vOf(a, 'qe'); if (f) return f; } return ''; };
const W = s => new Set(s.split(' '));
const V_SUJ = { je: 1, "j'": 1, tu: 2, il: 3, elle: 3, on: 3, nous: 4, vous: 5, ils: 6, elles: 6 };
const V_DEM = { celui: 'ms', celle: 'fs', ceux: 'mp', celles: 'fp' };
const V_WHO = ['', 'je', 'tu', 'il, elle', 'nous', 'vous', 'ils, elles'];
const V_CLI = W("ne n' me m' te t' se s' le la les l' lui leur y en nous vous");
const V_CJ = W("et mais car donc or si s' que qu' lorsque lorsqu' quand puisque puisqu' comme où alors puis ensuite"), V_CJ2 = W("mais car donc si s' lorsque lorsqu' quand puisque puisqu'");
const V_ADV = W('pas plus jamais très trop assez si aussi bien tellement vraiment toujours déjà encore souvent peu plutôt presque également enfin donc tout moins');
const isAdv = x => V_ADV.has(x.w) || /ment$/.test(x.w) && !!x.o && !x.v.length && !x.n.length && !x.j.length;
const V_BE = W('suis es est sommes êtes sont étais était étions étiez étaient serai seras sera serons serez seront serais serait serions seriez seraient fus fut furent sois soit soyons soyez soient');
const V_HAVE = W('ai as a avons avez ont avais avait avions aviez avaient aurai auras aura aurons aurez auront aurais aurait aurions auriez auraient eut eurent aie aies ait ayons ayez aient');
const V_MODAL = /^(?:peu[tx]|peuvent|pou(?:v|rr)\p{L}+|puiss\p{L}+|doi[ts]|doivent|dev(?:ons|ez|r?ai[ts]|r?aient|ra|rez|rons|ront|rions|riez)|veu[tx]|veulent|voul(?:ons|ez|ais|ait|aient)|voud\p{L}+|faut|fallait|faud\p{L}+|vais|vas|va|allons|allez|vont|allais|allait|allaient|ose|osent|sait|savent)$/u;
const V_DET = Object.fromEntries('un:ms une:fs le:ms la:fs ce:ms cet:ms cette:fs mon:xs ton:xs son:xs ma:fs ta:fs sa:fs du:ms au:ms notre:es votre:es leur:es chaque:es quel:ms quelle:fs aucun:ms aucune:fs les:ep des:ep aux:ep ces:ep mes:ep tes:ep ses:ep nos:ep vos:ep leurs:ep quelques:ep plusieurs:ep deux:ep trois:ep quatre:ep cinq:ep six:ep sept:ep huit:ep neuf:ep dix:ep vingt:ep trente:ep cent:ep certains:mp certaines:fp quels:mp quelles:fp différents:mp différentes:fp divers:mp diverses:fp nombreux:mp nombreuses:fp'.split(' ').map(x => x.split(':')));
V_DET["l'"] = 'es';
const V_QTY = W('beaucoup peu trop tant plein énormément combien davantage plus moins assez');
// reflexive verbs whose participle stays as it is : what is done « to oneself »
const V_SELF = /^(?:parlé|plu|succédé|rendu|demandé|dit|téléphoné|souri|nui|ressemblé|suffi|permis|promis|imaginé|écrit|donné|fait|laissé|acheté|cassé|lavé|posé|offert|créé|raconté|menti|vu|entendu|senti|répété)$/;
const V_PREP = W("à de d' dans sur sous avec sans pour par en entre vers chez contre depuis pendant durant avant après selon malgré comme que qu' lorsque quand voici voilà");
// adjectives that come before the noun
const V_FRONT = W('grand petit bon mauvais nouveau beau vieux gros premier dernier second prochain long haut ancien vrai faux seul meilleur moindre court joli jeune même autre énorme simple véritable fameux double');
const V_VOWEL = new RegExp(`^${V_VOW}$`, 'iu');
const V_JOB = W('auteur écrivain professeur prof médecin ingénieur chef maire ministre député juge docteur témoin peintre procureur sénateur préfet leader successeur commissaire');   // une professeur, une auteur
const V_TODET = { f: { différents: 'différentes', divers: 'diverses', nombreux: 'nombreuses', le: 'la', un: 'une', ce: 'cette', cet: 'cette', du: 'de la', au: 'à la', mon: 'ma', ton: 'ta', son: 'sa', quel: 'quelle', aucun: 'aucune', certains: 'certaines', quels: 'quelles' }, m: { différentes: 'différents', diverses: 'divers', nombreuses: 'nombreux', la: 'le', une: 'un', cette: 'ce', ma: 'mon', ta: 'ton', sa: 'son', quelle: 'quel', aucune: 'aucun', certaines: 'certains', quelles: 'quels' } };
/* the determiner that suits a noun : « la problème » → le, « de la problème » → du, « le école » → l’ */
function vDet(det, g, w, before) {
  const v = V_VOWEL.test(w), pre = /^(?:à|de)$/.test(before) && det === 'la' && g === 'm';
  if (v && /^(?:le|la)$/.test(det)) return { a: pre ? 1 : 0, s: (pre ? before + ' ' : '') + 'l’' };
  if (v && /^(?:du|au)$/.test(det)) return { a: 0, s: det === 'du' ? 'de l’' : 'à l’' };
  if (v && /^(?:mon|ton|son|ma|ta|sa)$/.test(det)) return { a: 0, s: det.slice(0, 1) + 'on ' };
  if (v && det === 'cette' && g === 'm') return { a: 0, s: 'cet ' };
  return pre ? { a: 1, s: before === 'de' ? 'du ' : 'au ' } : { a: 0, s: (V_TODET[g][det] || det) + ' ' };
}
/* le, la, les, l’, leur : an article here, or the pronoun of a verb (« il la porte ») ? */
function isArticle(T, i) {
  const d = T[i].w, x = T[i + 1] || V_NIL, p = T[i - 1] || V_NIL;
  if (!/^(?:le|la|les|l'|leur)$/.test(d) || !x.v.length) return !(d === 'leur' && !p.p && (V_SUJ[p.w] || V_CLI.has(p.w) || p.fin.size));
  if (p.p) return p.w !== ',';
  if (p.w === 'comme' && d === 'le' && x.fin.has(3)) return false;   // comme le montre cette étude
  if (V_PREP.has(p.w)) return !x.v.includes('in') && !(p.w === 'en' && x.v.includes('gr'));
  // « payer la compte », « ils ont vendu leur livres » : after the infinitive or the participle there is no pronoun left to place
  if ((p.v.includes('in') && !p.n.length || p.v.some(t => t[0] === 'q') && V_HAVE.has((T[i - 2] || V_NIL).w)) && !x.v.includes('in') && !x.v.includes('gr') && x.n.length) return true;
  return p.fin.size > 0 && !p.n.length && !V_SUJ[p.w] && !/^(?:cela|ça|ceci|qui)$/.test(p.w) && !x.v.includes('in') && !x.v.includes('gr');
}
/* flag(from, to, type, what to say, correction, sure) */
function vGrammar(T, flag) {
  const at = i => T[i] || V_NIL, stop = x => x.p && !/^[«»"“”]$/.test(x.w);
  const open = i => { const p = at(i - 1); return i === 0 || stop(p) && p.w !== ',' && p.w !== '-'; };   // the first word of a sentence
  // the adjective does not go with the subject : « elle est bon public, premier violon, bleu ciel » ; « il est différentes façons de… »
  const fixed = (y, z, ts) => V_SAME.has(y.w) || y.w === 'parlant' || y.w === 'sûr' && at(T.indexOf(y) - 1).w === 'bien' || V_COLOR.has(y.w) && V_SHADE.has(z.w) || z.n.length > 0 && !z.o && !z.p && !V_PREP.has(z.w) && z.n.some(t => fits(ts, t[0], t[1]));
  const inRel = i => { for (let k = i - 1; k >= 0 && !(T[k].p && T[k].w !== ','); k--) if (/^(?:qui|que|qu'|dont|où|lequel|laquelle|lesquels|lesquelles)$/.test(T[k].w)) return true; return false; };
  for (let i = 0; i < T.length; i++) {
    const x = T[i], p = at(i - 1), q = at(i + 1); let r = at(i + 2); if (x.p || x.num) continue;
    /* subject pronoun + verb */
    const who = V_SUJ[x.w];
    let subj = !!who;
    if (/^elles?$/.test(x.w)) subj = p.p || V_CJ.has(p.w) && !/^(?:et|comme|que|qu')$/.test(p.w) || /^(?:que|qu')$/.test(p.w) && !/^(?:plus|moins|aussi|autant|même|autre|ne|n')$/.test(at(i - 3).w);
    if (x.w === 'tu') subj = !(V_BE.has(p.w) || V_HAVE.has(p.w));
    if (x.w === 'nous' || x.w === 'vous') subj = open(i) || V_CJ2.has(p.w);
    if (/^[-–—]$/.test(p.w) && (x.w === 'nous' || x.w === 'vous' || p.w === '-')) subj = false;
    if (subj && !p.p && p.fin.size && !p.n.length && !p.o) subj = false;   // « faut il regarder »
    if (x.w === 'on' && /^elles?$|^ils$/.test(p.w)) subj = false;   // « ils on mangé » has its own rule
    if (subj && !x.inv) {
      let j = i + 1, refl = false; while (V_CLI.has(at(j).w) && j < i + 5) { if (/^(?:se|s'|me|m'|te|t'|nous|vous)$/.test(T[j].w)) refl = true; j++; }
      const v = at(j), neg = j > i + 1 && /^n[e']$/.test(at(i + 1).w);
      if (!v.p && !v.inv && v.v.length && !(v.o && !/^(?:entre|a|es|est|ai|as|soit|dit|fait|va|contre|montre)$/.test(v.w))) {
        if (v.fin.size && !v.fin.has(who) && !(v.w === 'est' && at(j + 2).w === 'autre')) v.v.some(t => t[0] === 'q') ? flag(v.a, v.b, 'conjugaison', `La forma no corresponde a « ${V_WHO[who]} », o falta el auxiliar (« avoir » o « être »).`, vConj(v, who)) : flag(v.a, v.b, 'conjugaison', `La forma no corresponde a « ${V_WHO[who]} ».`, vConj(v, who), true);
        else if (!v.fin.size && !v.n.length && !v.j.length && who !== 4 && who !== 5) {
          if (v.v.includes('in')) flag(v.a, v.b, 'conjugaison', 'Falta conjugar el verbo.', (a => a ? vOf(a, 'P' + who) : '')(v.l.find(a => a.c === 'V')), true);
          else if (v.v.some(t => t[0] === 'q') && !/^(?:la|les|l'|ma|ta|mon|ton)$/.test(at(j - 1).w)) flag(v.a, v.b, 'conjugaison', 'Falta el auxiliar (« avoir » o « être »).', '');
        }
      }
      /* être + adjective or participle : it agrees with the subject */
      let k = j, be = V_BE.has(v.w); if (V_HAVE.has(v.w)) { let m = j + 1; while (isAdv(at(m))) m++; if (at(m).w === 'été') { be = true; k = m; } }
      if (be && !refl && who !== 5 && x.w !== 'on') {
        k++; while (isAdv(at(k)) || neg && /^(?:pas|plus|jamais)$/.test(at(k).w)) k++;
        const y = at(k), z = at(k + 1), ts = adjOf(y), g = /^elle/.test(x.w) ? 'f' : /^ils?$/.test(x.w) ? 'm' : 'e', n = who > 3 ? 'p' : 's';
        if (ts.length && !y.p && !y.o && !y.up && !y.inv && !fits(ts, g, n) && z.w !== 'marché' && !(y.w === 'bel' && z.w === 'et') && !(adjOf(z).length && fits(adjOf(z), g, n) && !z.o) && !fixed(y, z, ts)) {
          const f = vForm(y, 'JV', g === 'e' ? 'm' : g, n); if (f) flag(y.a, y.b, 'accord', `Concuerda con « ${x.s} ».`, f, true);
        }
      }
      /* nous nous sommes levés : it agrees too, unless the thing is done to oneself */
      if (be && refl && who !== 5 && x.w !== 'on') {
        let m = k + 1; while (isAdv(at(m)) || neg && /^(?:pas|plus|jamais)$/.test(at(m).w)) m++; const y = at(m), z = at(m + 1), g = /^elle/.test(x.w) ? 'f' : /^ils?$/.test(x.w) ? 'm' : 'e', n = who > 3 ? 'p' : 's', ts = adjOf(y).filter(t => t);
        if (y.v.some(t => t[0] === 'q') && !fits(ts, g, n) && !V_SELF.test(vPpaOf(y)) && (stop(z) || isAdv(z) || V_PREP.has(z.w) || z.w === 'et') && !V_DET[z.w]) { const f = vForm(y, 'JV', g === 'e' ? 'm' : g, n); if (f) flag(y.a, y.b, 'accord', `Con « être », el participio suele concordar con « ${x.s} ».`, f); }
      }
      /* avoir + participle : no agreement with the subject */
      if (V_HAVE.has(v.w) && j <= i + 1 + (neg ? 1 : 0) && (open(i) || p.w === ',' && !inRel(i) || V_CJ2.has(p.w) || p.w === 'et')) {
        let m = j + 1; while (isAdv(at(m))) m++; const y = at(m);
        if (y.v.length && y.v.every(t => /^q[bcd]$/.test(t)) && !y.n.length) flag(y.a, y.b, 'accord', 'Con « avoir », el participio no concuerda con el sujeto.', vPpaOf(y), true);
      }
      /* il la mangé, il ma dit : l’a, m’a */
      const h = at(i + 1), y = at(i + 2);
      if (y.v.some(t => t[0] === 'q') && !y.fin.size && !y.n.length && !y.j.length && !V_CLI.has(y.w)) {
        if (h.w === 'la' && who === 3) flag(h.a, h.b, 'orthographe', 'Aquí hay dos palabras: « l’ » + « a » (verbo avoir).', 'l’a', true);
        if (/^[mt]a$/.test(h.w) && who === 3) flag(h.a, h.b, 'orthographe', 'Aquí hay dos palabras: « m’ » o « t’ » + « a ».', h.w[0] + '’a', true);
        if (/^[mt]on$/.test(h.w) && who === 6) flag(h.a, h.b, 'orthographe', 'Aquí hay dos palabras: « m’ » o « t’ » + « ont ».', h.w[0] + '’ont', true);
      }
      if (h.w === 'peu' && who === 3 && y.v.includes('in')) flag(h.a, h.b, 'orthographe', 'El verbo « pouvoir »: « peut ».', 'peut', true);
      if (h.w === 'ni' && y.fin.size) flag(h.a, h.b, 'orthographe', '« n’ » + « y ».', 'n’y', true);
      if (h.w === 'ce' && y.v.length && !y.n.length) flag(h.a, h.b, 'orthographe', 'El pronombre del verbo es « se ».', 'se', true);
      if (h.w === 'leurs' && y.v.length && !y.n.length) flag(h.a, h.b, 'orthographe', 'Delante de un verbo, « leur » no lleva s.', 'leur', true);
    }
    if (/^[mt]a$/.test(x.w) && (q.v.length && q.v.every(y => /^q[abcde]$/.test(y)) && !q.n.length && !q.j.length || q.v.some(y => /^q[ae]$/.test(y)) && !fits(q.n, 'f', 's') && !fits(q.j, 'f', 's'))) flag(x.a, x.b, 'orthographe', 'Aquí hay dos palabras: « m’ » o « t’ » + « a » (avoir).', x.w[0] + (p.w === 'tu' ? '’as' : '’a'), true);
    if (x.w === 'mes' && /^(?:je|j'|tu|il|elle|on|nous|vous|ils|elles|ce|c'|cela|ça)$/.test(q.w)) flag(x.a, x.b, 'orthographe', 'Aquí es « mais » (pero).', 'mais', true);
    if (x.w === 'sa' && q.fin.size && !q.n.length && !q.j.length && !q.o) flag(x.a, x.b, 'orthographe', 'Aquí es « ça » o « cela ».', 'ça', true);
    if (x.w === 'ça' && !/^(?:que|qu'|comme|pour)$/.test(p.w) && q.n.length && !q.v.length && !q.j.length && !q.o && !q.up && fits(q.n, 'f', 's')) flag(x.a, x.b, 'orthographe', 'El posesivo es « sa ».', 'sa');
    if (x.w === 'se' && x.s !== 'SE' && !/^n[e']$/.test(p.w) && !V_SUJ[p.w] && q.n.length && !q.v.length && !q.o && !q.up && !q.p) flag(x.a, x.b, 'orthographe', 'El demostrativo es « ce ».', 'ce', p.p || V_PREP.has(p.w) || p.fin.size > 0);
    /* a / à */
    if (x.w === 'a' && !q.p && !p.p && !/^(?:cappella|capella|minima|maxima|priori|posteriori|contrario|fortiori|giorno|et|ou)$/.test(q.w)) {
      const infQ = q.v.includes('in') && (!q.n.length || /^(?:dire|manger|boire|rire|vivre|faire)$/.test(q.w) && /^(?:facile|difficile|prête?s?|agréable|bonne?s?|impossible|simple|long|longue|dure?s?|possible)$/.test(p.w)), pv = p.fin.size && !p.n.length && !p.j.length && !p.o && !V_SUJ[p.w], aux = p.v.some(t => t[0] === 'q') && (V_BE.has(at(i - 2).w) || V_HAVE.has(at(i - 2).w) || isAdv(at(i - 2)) && (V_BE.has(at(i - 3).w) || V_HAVE.has(at(i - 3).w)));
      const inf = p.v.includes('in') && !p.n.length && !open(i - 1);
      const clit = V_CLI.has(q.w) && !/^(?:en|y)$/.test(q.w) && (r.v.includes('in') && !r.n.length), nouny = /^(?:la|l'|les|mon|ma|mes|son|sa|ses|cette|ce|une|un)$/.test(q.w);
      // « l’art de convaincre a ses règles », « quiconque ment a tort », « pourquoi il est parti a toujours été un mystère » : a is the verb
      let s0 = i; while (s0 > 0 && !(at(s0 - 1).p && at(s0 - 1).w !== ',')) s0--; const head = T.slice(s0, i), told = /^(?:quiconque|pourquoi|comment|combien|celui|celle|ce|qui)$/.test((head[0] || V_NIL).w);
      const main = told || inf && /^d[e']$/.test(at(i - 2).w) && at(i - 3).n.length > 0 && !head.slice(0, -3).some(y => y.fin.size && !y.n.length && !y.j.length && !y.o) || aux && (q.w === 'été' || isAdv(q) && r.v.some(t => t[0] === 'q'));
      if (main && !infQ && !clit) { /* nothing to say */ }
      else if (V_MODAL.test(p.w) && (infQ || clit)) flag(p.a, x.b, 'calque', 'Entre este verbo y el infinitivo no va nada.', p.s, true);
      else if (clit) flag(x.a, x.b, 'orthographe', 'La preposición « à » lleva acento.', 'à', true);
      else if ((pv || aux || inf && (infQ || nouny)) && !p.up && !inRel(i) && !V_HAVE.has(p.w)) flag(x.a, x.b, 'orthographe', 'La preposición « à » lleva acento.', 'à', !inf || infQ);
      else if (infQ && (p.j.length && !p.n.length)) flag(x.a, x.b, 'orthographe', 'La preposición « à » lleva acento.', 'à', true);
    }
    if (x.w === 'à' && /é$/.test(q.w) && q.v.includes('qa') && !q.n.length && !q.j.length && !q.o) flag(x.a, x.b, 'orthographe', '« a » (verbo avoir) va sin acento.', 'a', true);
    /* determiner + noun */
    const d = V_DET[x.w];
    const no = V_ADVN.has(q.w) || /^(?:la|les?)$/.test(q.w) || V_BE.has(q.w) || V_HAVE.has(q.w) || q.w === 'neuf' || r.w === "'" || x.w === 'neuf' && p.n.length > 0 || /^(?:mon|ton|son)$/.test(x.w) && V_DET[p.w] || x.w === 'cent' && p.w === 'pour' || /^(?:une?|l')$/.test(x.w) && /^(?:dont|chacune?|l'|et)$/.test(p.w) || d && d[1] === 'p' && p.num || V_DET[p.w] && /^(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|vingt|trente|cent)$/.test(x.w) && q.j.length > 0;
    const gap = x.w === "l'" ? '' : ' ';
    if (d && !no && !q.p && !q.up && isArticle(T, i) && !(/^(?:diff|div|nomb)/.test(x.w) && (p.n.length || p.fin.size && V_BE.has(p.w) || q.j.length))) {
      const own = /^(?:mon|ton|son)$/.test(x.w), g = own ? (V_VOWEL.test(q.w) ? 'e' : 'm') : d[0], n = d[1];
      const front = q.l.some(a => a.c === 'J' && V_FRONT.has(vOf(a, 'ms') || vOf(a, 'es') || vOf(a, 'm*'))), pair = front && r.n.length && !r.up && !r.p && !r.inv && !r.o && (!r.j.length || /^(?:ami|voisin)e?s?$/.test(r.w)) && !V_BE.has(r.w) && !V_HAVE.has(r.w) && !((r.fin.has(3) || r.fin.has(6)) && !fits(adjOf(q), [...new Set(r.n.map(t => t[0]))].join('').slice(0, 1), r.n[0][1]) && d && fits(adjOf(q), d[0] === 'x' ? 'e' : d[0], d[1]));
      const N = q.n, nums = new Set(N.map(t => t[1])), gens = new Set(N.map(t => t[0]));
      if (N.length && !q.inv && !pair) {
        const wrongN = !fits(N, 'e', n) && !fits(adjOf(q), 'e', n), wrongG = !wrongN && g !== 'e' && !fits(N, g, n) && !fits(adjOf(q), g, n) && gens.size === 1 && !gens.has('e');
        if (wrongN && !q.o) {
          const f = vForm(q, 'N', gens.has('m') ? 'm' : gens.has('f') ? 'f' : 'e', n) || vForm(q, 'N', 'e', n), pl = n === 'p', many = { au: 'aux', du: 'des' }[x.w];
          if (pl) flag(x.a, q.b, 'accord', 'Falta la marca de plural.', f ? x.s + gap + f : '');
          else if (/^(?:le|la)$/.test(x.w) && r.fin.has(6) && !r.fin.has(3) && !r.n.length) flag(x.a, x.b, 'accord', 'El nombre y el verbo están en plural: « les ».', 'les', true);
          else if (x.w === 'au' || many && !f) flag(x.a, q.b, 'accord', '« à + les » es « aux »; « de + les », « des ».', many + ' ' + q.s);
          else if (f) flag(x.a, q.b, 'accord', x.w === 'leur' ? 'Varias cosas: « leurs ».' : 'Determinante en singular, nombre en plural.', x.w === 'leur' ? 'leurs ' + q.s : x.s + gap + f);
          else flag(x.a, q.b, 'accord', `« ${q.s} » se usa en plural.`, '');
        } else if (wrongG && !q.o && q.j.length && r.n.length && !r.up && !V_DET[r.w] && fits(r.n, g, n) && vForm(q, 'J', g, n)) { flag(q.a, q.b, 'accord', `Concuerda con « ${r.s} ».`, vBel(vForm(q, 'J', g, n), r.w)); continue; }   // une vrai porte
        else if (wrongG && !q.o && !(g === 'f' && V_JOB.has(q.w)) && q.w.length > 1 && !/^(?:mi|pseudo|majeur|mineur|bémol|dièse)$/.test(q.w)) {
          const to = vDet(x.w, [...gens][0], q.w, p.w);
          flag(to.a ? p.a : x.a, q.b, 'genre', `« ${q.w} » es ${gens.has('f') ? 'femenino' : 'masculino'}.`, to.s + q.s);
        }
      }
      /* determiner + adjective + noun ; noun + adjective */
      const J = adjOf(q);
      if (pair && !(q.w === 'même' && /^(?:de|à|quand)$/.test(p.w))) {
        const G = new Set(r.n.map(t => t[0])), one = G.size === 1 && !G.has('e') ? [...G][0] : 'e';
        if (!fits(r.n, 'e', n)) { const f = vForm(r, 'N', G.has('m') ? 'm' : [...G][0], n) || vForm(r, 'N', 'e', n); if (f && !r.v.length) flag(r.a, r.b, 'accord', n === 'p' ? 'Falta la marca de plural.' : 'Determinante en singular, nombre en plural.', f); }
        else if (!fits(J, one, n) && (g === 'e' || one === 'e' || g === one || own)) flag(q.a, q.b, 'accord', `Concuerda con « ${r.s} ».`, vBel(vForm(q, 'J', one, n), r.w));
        else if (g !== 'e' && one !== 'e' && g !== one && !(own && V_VOWEL.test(q.w))) { const to = vDet(x.w, one, q.w, p.w); flag(to.a ? p.a : x.a, r.b, 'genre', `« ${r.w} » es ${one === 'f' ? 'femenino' : 'masculino'}.`, `${to.s}${vBel(vForm(q, 'J', one, n), r.w) || q.s} ${r.s}`); }
      } else if (N.length && !(front && r.n.length) && fits(N, 'e', n) && !(/^(?:de|d'|du|des)$/.test(p.w)) && !(/^(?:du|des|aux|au)$/.test(x.w) && !p.p && (p.n.length || p.j.length) && !(p.v.some(t => t[0] === 'q') && V_HAVE.has(at(i - 2).w)))) {
        const G = new Set(N.filter(t => okN(t[1], n)).map(t => t[0])), one = G.size === 1 && !G.has('e') ? [...G][0] : 'e'; let K = adjOf(r);
        if (/^(?:très|plus|moins|assez|trop|si|extrêmement|particulièrement|vraiment|totalement|complètement)$/.test(r.w) && !V_PREP.has(p.w)) { r = at(i + 3); K = adjOf(r); }
        const verbR = (r.fin.has(3) || r.fin.has(6)) && r.w !== 'content' && !((V_PREP.has(p.w) || p.fin.size) && stop(at(T.indexOf(r) + 1)) && !fits(K, 'e', n));
        const ri = T.indexOf(r), after = at(ri + 1), mate = /^(?:et|ou|ni|,)$/.test(p.w) && K.some(t => okN(t[1], 'p') && !(t[0] === 'f' && !gens.has('f') && !gens.has('e'))), lead = front || /^propres?$/.test(q.w), back = r.v.some(t => t[0] === 'q') && V_PREP.has(p.w) && T.slice(Math.max(0, i - 9), i - 1).some((y, h, l) => y.n.length && y.n.some(t => fits(K, t[0], t[1])) && !l.slice(h).some(u => u.p || u.fin.size && !u.n.length));
        const apart = lead && q.j.length > 0 && r.n.length > 0 && fits(r.n, g, n)   // sa propre entreprise
          || lead && adjOf(r).length && after.n.length > 0 && q.j.length > 0 && after.n.some(t => fits(K, t[0], t[1]))   // leurs propres petites voitures
          || mate   // la paix et la sécurité internationales
          || back   // un discours sur l’art prononcé hier
          || r.v.includes('gr') && !stop(after) && after.w !== 'et'   // des travaux touchant aussi…
          || n === 'p' && !fits(K, 'e', 'p') && /^(?:et|ou|,)$/.test(after.w) && adjOf(at(ri + 2)).length > 0 && !fits(adjOf(at(ri + 2)), 'e', 'p')   // les clergés italien et français
          || V_MANY.has(q.w) || isWhen(q) || g === 'f' && V_JOB.has(q.w);
        if (!apart && r.j.length && !r.o && !r.up && !verbR && !(p.w === 'à' && r.v.some(t => t[0] === 'q')) && !r.v.includes('in') && !(r.v.includes('gr') && (V_DET[at(i + 3).w] || V_PREP.has(at(i + 3).w))) && !fits(K, one, n) && !isTime(q.w) && !V_COLOR.has(r.w) && !/^(?:maximum|minimum|possible|compris|exprès)$/.test(r.w) && !(r.w === 'cher' && r !== at(i + 2)) && !(q.w === 'air' && x.w === "l'")) flag(r.a, r.b, 'accord', `Concuerda con « ${q.s} ».`, vForm(r, 'JV', one === 'e' ? 'm' : one, n));
      }
      /* « ma mère et mon père travaille » */
      if (open(i) && n === 's' && !/^(?:chaque|aucune?|quel)/.test(x.w) && q.n.length && fits(q.n, 'e', 's') && !isWhen(q) && r.w === 'et') {
        const e = V_DET[at(i + 3).w], s = at(i + 4); let m = i + 5; while (V_CLI.has(at(m).w)) m++; const v = at(m);
        if (e && e[1] === 's' && at(i + 3).w !== 'chaque' && s.n.length && !isWhen(s) && v.fin.has(3) && !v.fin.has(6) && (!v.n.length && !v.j.length && !v.o || v.w === 'est') && !v.inv && !v.up) flag(v.a, v.b, 'accord', 'Son dos sujetos: el verbo va en plural.', vConj(v, 6), true);
      }
      /* « la vie et belle » */
      if (open(i) && q.n.length && fits(q.n, 'e', n) && r.w === 'et' && n === 's') { let h = i + 3; while (isAdv(at(h))) h++; const y = at(h); if (y.j.length && (!y.n.length || /^(?:belle|beau|bonne|dure?|courte?|longue|long|triste|grande?|petite?|simple)$/.test(y.w)) && !y.o && !y.fin.size && fits(y.j, 'e', 's') && stop(at(h + 1)) && at(h + 1).w !== ',') flag(r.a, r.b, 'orthographe', '¿El verbo ser? Entonces es « est ».', 'est'); }
      /* the first words of a sentence : noun + verb */
      if ((open(i) || V_CJ2.has(p.w) || /^(?:que|qu')$/.test(p.w) && !/^(?:plus|moins|autant|aussi|ne|n')$/.test(at(i - 2).w)) && !/^(?:quel|du|au|aux)/.test(x.w)) {
        let k = i + 1; if (front && r.n.length) k++;
        const s = at(k); let m = k + 1; const z = at(m); if (z.j.length && !z.o && !z.up && !z.inv && at(m + 1).fin.size && fits(z.j, 'e', n) && !(z.fin.has(n === 'p' ? 6 : 3) && !z.n.length)) m++; while (/^(?:aussi|également|parfois|souvent|toujours|jamais|encore|déjà|non|plus)$/.test(at(m).w)) m++; while (/^(?:ne|n'|se|s'|le|la|les|l'|lui|leur|y|en|me|m'|te|t')$/.test(at(m).w)) m++;
        if (at(m).w === "d'" && at(m + 1).w === "aujourd'hui") m += 2;   // les jeunes d’aujourd’hui
        const v = at(m);
        const odd = n === 'p' && v.n.length > 0 && !v.j.length && v.fin.has(3) && !v.fin.has(6) && !v.o && !V_PREP.has(v.w) && v.n.every(t => t[1] === 's') && (V_DET[at(m + 1).w] || at(m + 1).w === "l'") && !V_PREP.has(p.w);   // les médias influence notre opinion
        if (s.n.length && fits(s.n, 'e', n) && v.fin.size && (!v.n.length && !v.j.length && !v.o || v.w === 'est' || v.w === 'croit' || odd) && !v.inv && !v.up) {
          if (n === 'p' && !v.fin.has(6) && v.fin.has(3) && !isWhen(s) && !(x.w === 'des' && V_FROM.test(v.w) && /^(?:une?|l[ea]|l'|cet?|cette|son|sa|quelque)$/.test(at(m + 1).w))) flag(v.a, v.b, 'accord', `El sujeto está en plural: « ${x.s} ${at(i + 1).s}${k > i + 1 ? ' ' + s.s : ''} ».`, vConj(v, 6), true);
          /* noun + être + adjective : « la maison est grand » */
          const G = new Set(s.n.filter(t => okN(t[1], n)).map(t => t[0])), one = G.size === 1 && !G.has('e') ? [...G][0] : '';
          if (V_BE.has(v.w) && one && !(/^s[e']$/.test(at(m - 1).w)) && !V_MANY.has(s.w) && !isWhen(s) && v.fin.has(n === 'p' ? 6 : 3)) {
            let h = m + 1; while (isAdv(at(h)) || /^(?:pas|plus|jamais)$/.test(at(h).w)) h++; const y = at(h), z = at(h + 1), ts = adjOf(y);
            if (ts.length && !y.p && !y.o && !y.up && !y.inv && !fits(ts, one, n) && z.w !== 'marché' && !(adjOf(z).length && !z.o) && !fixed(y, z, ts)) { const f = vForm(y, 'JV', one, n); if (f) flag(y.a, y.b, 'accord', `Concuerda con « ${s.s} ».`, f, true); }
          }
          if (n === 's' && !v.fin.has(3) && v.fin.has(6) && !V_MANY.has(s.w) && s.w !== 'gens' && !(isWhen(s) && (x.w === 'chaque' || s.w !== 'fin' && (open(i) || /^(?:,|et|toute?|puis|où|dont)$/.test(p.w)))) && !(/^(?:que|qu')$/.test(p.w) && (/^(?:ainsi|bien|même)$/.test(at(i - 2).w) || T.slice(Math.max(0, i - 7), i - 1).some(y => /^(?:autant|tant|aussi|plus|moins|ne|n')$/.test(y.w))))) flag(v.a, v.b, 'accord', `El sujeto está en singular: « ${x.s} ${at(i + 1).s}${k > i + 1 ? ' ' + s.s : ''} ».`, vConj(v, 3), true);
        }
      }
    }
    /* -er, -é : they sound the same */
    let k = i + 1; while (isAdv(at(k)) && at(k).w !== 'tout') k++;
    const y = at(k), ppaE = /ée?s?$/.test(y.w) && y.v.some(t => t[0] === 'q') && !y.fin.size && !y.v.includes('in');
    if (V_MODAL.test(x.w) && ppaE && !y.n.length && !(x.n.length && V_DET[p.w]) && !(x.w === 'peut' && /^(?:plus|mieux)$/.test(q.w) && at(i - 2).w === 'on') && !/^(?:courbé|voûté|vêtu|masqué|botté|coiffé|armé)e?s?$/.test(y.w)) flag(y.a, y.b, 'conjugaison', 'Después de este verbo va el infinitivo.', vInfOf(y), true);
    if (/^(?:pour|sans)$/.test(x.w) && k === i + 1 && ppaE && !y.n.length && (!y.j.length || V_DET[at(k + 1).w])) flag(y.a, y.b, 'conjugaison', 'Después de una preposición va el infinitivo.', vInfOf(y), true);
    if (/^(?:de|d'|à)$/.test(x.w) && k === i + 1 && ppaE && (!y.n.length || /^(?:essa[iy]|commenc|continu|réussi|cherch|refus|accept|permet|oubli|décid|arrêt)/.test(p.w)) && !(p.w === 'lieu' && at(i - 2).w !== 'au') && /^(?:train|afin|avant|lieu|force|but|objectif|intention|idée|obligé\p{L}*|envie|besoin|peur|temps|façon|possibilité|moyen|capables?|droit|chance|décid\p{L}+|essa[iy]\p{L}+|commenc\p{L}+|continu\p{L}+|arriv\p{L}+|réussi\p{L}*|cherch\p{L}+|permet\p{L}*|oubli\p{L}+|refus\p{L}+|accept\p{L}+)$/u.test(p.w)) flag(y.a, y.b, 'conjugaison', 'Después de una preposición va el infinitivo.', vInfOf(y), true);
    if (x.s === 'A' && open(i) && q.v.includes('in') && !q.n.length) flag(x.a, x.b, 'orthographe', 'La preposición « à » lleva acento, también en mayúscula.', 'À');
    else if (V_HAVE.has(x.w) && /er$/.test(y.w) && vInf(y.w) && (V_SUJ[p.w] || !y.n.length || /^(?:ont|avons|avez|ai|avaient)$/.test(x.w)) && !y.j.length && k <= i + 2 && !(x.w === 'a' && (p.v.length && !p.n.length || p.j.length))) {
      if (V_SUJ[p.w] || p.w === 'qui' || V_CLI.has(p.w) || /^(?:ont|avons|avez|ai|avaient)$/.test(x.w)) flag(y.a, y.b, 'conjugaison', 'Después de « avoir » va el participio.', vPpaOf(y), true); else flag(x.a, y.b, 'orthographe', `O falta el acento (« à ${y.w} »), o va el participio (« ${x.w} ${vPpaOf(y)} »).`, '');
    }
    if (V_BE.has(x.w) && y.v.includes('in') && /er$/.test(y.w) && !y.n.length && !y.j.length && (V_SUJ[p.w] || /^(?:se|s'|me|m'|te|t')$/.test(p.w))) flag(y.a, y.b, 'conjugaison', 'Después de « être » va el participio.', vPpaOf(y), true);
    if (x.w === 'quelque' && q.n.length && fits(q.n, 'e', 'p') && !fits(q.n, 'e', 's') && !q.up) flag(x.a, x.b, 'accord', 'En plural: « quelques ».', 'quelques', true);
    /* j’ai mit, il a prit : a form of the past instead of the participle */
    if (V_HAVE.has(x.w) && (V_SUJ[p.w] || !/^(?:as|avions|a)$/.test(x.w) || x.w === 'a' && (p.n.length || p.w === 'qui')) && y.v.some(t => /^S[13]$/.test(t)) && !y.v.some(t => t[0] === 'q') && !y.n.length && !y.j.length && !y.o && !y.up && !y.inv && !inRel(i - 1)) flag(y.a, y.b, 'conjugaison', 'Después de « avoir » va el participio.', vPpaOf(y), true);
    /* s’est important : c’est */
    if (x.w === "s'" && open(i) && V_BE.has(q.w)) { let h = i + 2; while (isAdv(at(h))) h++; const y = at(h); if (y.j.length && !y.v.some(t => t[0] === 'q') && !y.o || V_DET[y.w] || y.w === "l'") flag(x.a, x.b, 'orthographe', 'Aquí es « c’est » (« esto es »).', 'c’', true); }
    /* de l’aidé, pour les aidé */
    if (/^(?:de|d'|à|pour|sans)$/.test(x.w) && V_CLI.has(q.w) && !/^(?:ne|n')$/.test(q.w)) { let h = i + 2; while (V_CLI.has(at(h).w)) h++; const y = at(h); if (/ée?s?$/.test(y.w) && y.v.some(t => t[0] === 'q') && !y.fin.size && !y.n.length && (!y.j.length || !/^(?:une?|très|plus|moins)$/.test(at(i - 1).w) && (h > i + 2 || /^(?:demand|essay|essai|accept|refus|propos|promi|promet|permet|permi|décid|oubli|envie|besoin|possib|difficile|facile|import|moyen|afin|avant|temps|peur|droit|chance)/.test(p.w) || /^(?:pour|sans)$/.test(x.w)))) flag(y.a, y.b, 'conjugaison', 'Después de una preposición va el infinitivo.', vInfOf(y)); }
    /* la personne que m’a aidé, ce que me plaît : « qui » when no subject follows the verb */
    if (x.w === 'que' && !p.p && (V_DEM[p.w] || p.w === 'ce' || p.n.length > 0 && !p.fin.size && !V_FACT.has(p.w) && V_DET[at(i - 2).w]) && !(p.w === 'ce' && /^(?:à|de|parce|jusqu'à)$/.test(at(i - 2).w))) {
      let h = i + 1; while (V_CLI.has(at(h).w)) h++; const y = at(h), aux = V_HAVE.has(y.w) || V_BE.has(y.w), pl = y.fin.has(6), sg = y.fin.has(3);
      if ((pl || sg) && !y.inv && !y.up && (aux || !y.n.length && !y.j.length && !y.o)) {
        let e = h + 1; while (isAdv(at(e)) || aux && at(e).v.some(t => t[0] === 'q') && !at(e).n.length || at(e).w === 'le' && /^(?:plus|moins|mieux)$/.test(at(e + 1).w)) e += at(e).w === 'le' ? 2 : 1;
        const z = at(e), u = at(e + 1), det = V_DET[z.w] || z.w === "l'", far = det && u.n.length > 0 && !u.up && (pl && !sg ? !fits(u.n, 'e', 'p') : sg && !pl ? !fits(u.n, 'e', 's') && !V_MANY.has(u.w) : false);
        if (far || z.p && !/^[«"“(,]$/.test(z.w) || z.p && !z.w || V_PREP.has(z.w) && (!/^(?:de|d')$/.test(z.w) || /^(?:parl|trait|discut|dépend|vien|sort|chang|manqu|souffr|profit|raffol|rêv)/.test(y.w) && !u.j.length && (!V_CLI.has(u.w) || V_DET[u.w] && at(e + 2).n.length > 0) && !/^(?:moi|toi|eux|elles?)$/.test(u.w)) || /^(?:du|des)$/.test(z.w) && /^(?:parl|trait|discut|dépend|souffr|profit|raffol|rêv)/.test(y.w) || z.fin.size > 0 && (V_BE.has(z.w) || V_HAVE.has(z.w) || !z.n.length && !z.j.length && !z.o) && !z.up) flag(x.a, x.b, 'grammaire', 'Es el sujeto del verbo: « qui ».', 'qui');
      }
    }
    /* la lettre que j’ai écrit : the participle agrees with what comes before */
    if (/^qu[e']$/.test(x.w) && !p.p) {
      const a = p.n.length && !(p.j.length && at(i - 2).n.length) ? i - 1 : p.j.length && at(i - 2).n.length ? i - 2 : -1, s = at(a), G = new Set(s.n.map(t => t[0])), N = new Set(s.n.map(t => t[1])), g = G.size === 1 ? [...G][0] : '', n = N.size === 1 ? [...N][0] : '', dt = at(a - 1), w0 = T.slice(Math.max(0, a - 6), a - 1);
      let h = i + 1; if (V_SUJ[at(h).w] && !at(h).p) h++; else if (V_DET[at(h).w] && at(h + 1).n.length) h += 2; else h = 0;
      const aux = at(h); let e = h + 1; while (isAdv(at(e))) e++; const y = at(e), z = at(e + 1);
      if (a >= 0 && h && !s.up && !s.fin.size && /^[mf]$/.test(g) && /^[sp]$/.test(n) && (g === 'f' || n === 'p') && (V_DET[dt.w] || dt.w === 'de') && V_HAVE.has(aux.w) && y.v.includes('qa') && !fits(adjOf(y), g, n) && !V_FACT.has(s.base) && !isTime(s.w) && !V_STILL.test(y.w) && !(y.w === 'fait' && at(h - 1).w === 'il' && /^(?:chaleur|température|fraîcheur|canicule|tempête|froid|froids|chaleurs)/.test(s.w))
        && !z.v.includes('in') && !((V_DET[z.w] || z.w === "l'") && !isWhen(at(e + 2))) && !/^(?:que|qu'|si|comme|combien)$/.test(z.w) && !(/^(?:de|d'|à)$/.test(z.w) && (at(e + 2).v.includes('in') || V_CLI.has(at(e + 2).w))) && !w0.some(t => /^(?:à|aux?|plus|moins|aussi|autant|même|autre|tel|telle|tant|si|tellement)$/.test(t.w) || /^(?:di[st]|dire|inform|prévien|préven|averti|convain|persuad|assur|annonc|expliqu|montr|répond|racont|rappel)/.test(t.w)))
        flag(y.a, y.b, 'accord', `Con « avoir », el participio concuerda con el complemento que va delante: « ${s.s} ».`, vForm(y, 'V', g, n));
    }
    /* tous les, toutes les : the gender of the noun */
    if (V_TOUS[x.w] && !V_SUJ[p.w] && /^(?:le|la|les|l'|ces|mes|tes|ses|nos|vos|leurs)$/.test(q.w) && r.n.length && !r.up && !r.o && !(r.v.length && !r.v.every(y => y[0] === 'q')) && (V_DET[q.w] || q.w === "l'")) {
      const G = new Set(r.n.map(y => y[0])), one = r.w === 'gens' ? 'm' : G.size === 1 && !G.has('e') ? [...G][0] : '', n = q.w === 'les' || /s$/.test(q.w) ? 'p' : 's', want = Object.keys(V_TOUS).find(y => V_TOUS[y] === one + n);
      if (want && want !== x.w && fits(r.n, one, n) && (V_TOUS[x.w][1] === n || x.w === 'tout' || open(i))) flag(x.a, r.b, 'accord', `« ${r.w} » es ${one === 'f' ? 'femenino' : 'masculino'}${n === 'p' ? ' plural' : ''}.`, `${want} ${q.s}${q.w === "l'" ? '' : ' '}${r.s}`);
    }
    /* celui-ci est…, celle-là est… : the adjective agrees */
    const dem = x.inv && /^(?:ci|là)$/.test(x.inv) && V_DEM[x.base];
    if (dem && (V_BE.has(q.w) || V_CLI.has(q.w) && V_BE.has(r.w))) { let h = V_BE.has(q.w) ? i + 2 : i + 3; while (isAdv(at(h))) h++; const y = at(h), ts = adjOf(y); if (ts.length && !y.o && !fits(ts, dem[0], dem[1])) { const f = vForm(y, 'JV', dem[0], dem[1]); if (f) flag(y.a, y.b, 'accord', `Concuerda con « ${x.s} ».`, f, true); } }
    /* quand + subjunctive : Spanish « cuando sea » */
    if (/^(?:quand|lorsque|lorsqu'|dès)$/.test(x.w)) { let h = i + 1; if (x.w === 'dès') { if (!/^qu[e']$/.test(q.w)) h = 1e9; else h++; } const s = V_SUJ[at(h).w]; if (s) { h++; while (V_CLI.has(at(h).w)) h++; const v = at(h); if (v.fin.size && !v.v.some(y => /^[PIFSC]\d/.test(y)) && !v.n.length && !v.j.length) flag(v.a, v.b, 'mode', 'Después de « quand » no va el subjuntivo: futuro (« quand je serai… ») o presente.', vConj(v, s, 'F'), true); } }
    /* c’est moi qui a : the verb agrees with moi, toi, nous, vous */
    const pq = x.w === 'qui' && { moi: 1, toi: 2, nous: 4, vous: 5 }[p.w];
    if (pq && V_BE.has(at(i - 2).w)) { let h = i + 1; while (V_CLI.has(at(h).w)) h++; const v = at(h); if (v.fin.size && !v.fin.has(pq) && (!v.n.length || V_HAVE.has(v.w) || V_BE.has(v.w))) flag(v.a, v.b, 'conjugaison', `Con « ${p.w} qui », el verbo va como con « ${V_WHO[pq]} ».`, vConj(v, pq), true); }
    /* les gens qui habitent ; beaucoup de gens pensent */
    if (x.w === 'qui' && p.n.length && fits(p.n, 'e', 'p') && !fits(p.n, 'e', 's') && /p$/.test(V_DET[at(i - 2).w] || '') && !at(i - 3).n.length && !at(i - 3).j.length && !/^(?:de|d'|des)$/.test(at(i - 3).w)) {
      let h = i + 1; while (V_CLI.has(at(h).w)) h++; const v = at(h); if (v.fin.has(3) && !v.fin.has(6) && !v.n.length && !v.j.length && !v.o) flag(v.a, v.b, 'accord', `« qui » se refiere a « ${p.s} »: verbo en plural.`, vConj(v, 6));
    }
    if (V_QTY.has(x.w) && /^d[e']$/.test(q.w) && r.n.length && fits(r.n, 'e', 'p') && !fits(r.n, 'e', 's') && (open(i) || V_CJ2.has(p.w) || /^(?:que|qu')$/.test(p.w))) {
      let h = i + 3; while (V_CLI.has(at(h).w)) h++; const v = at(h); if (v.fin.has(3) && !v.fin.has(6) && !v.n.length && !v.j.length && !v.o && !(x.w === 'combien' && (v.inv || at(h + 1).up || V_DET[at(h + 1).w] && !isWhen(at(h + 2)))) && !(/^(?:plus|moins|trop|peu|assez|autant)$/.test(x.w) && /^(?:signifi|impliqu|veut|voul|voudr|est$|serait|était|sera$|équiva|entraî|suppos|représent|constitu|permet|suffi|vau)/.test(v.w))) flag(v.a, v.b, 'accord', `Sujeto en plural: « ${x.s} ${q.s}${q.w === 'de' ? ' ' : ''}${r.s} ».`, vConj(v, 6), true);
    }
    /* the same word twice */
    if (q.w === x.w && !x.num && !/^(?:nous|vous|très|faire|bla|non|oui|leu|ha|ah|oh|hé|si|bon|tout|là|en|mieux)$/.test(x.w) && x.up === q.up && !x.up && p.w !== "l'" && !(x.fin.size && /^(?:en|y|l'|le|la|les|qui)$/.test(p.w) && inRel(i)) && !(x.w === 'de' && r.up)) flag(x.a, q.b, 'orthographe', 'Palabra repetida.', x.s, true);
  }
}
// « J’ai passé la journée assis » : after these nouns the adjective can go with the subject
const V_TIME = W('jour jours matin matins soir soirs journée soirée nuit matinée semaine année vie fois heure heures vacances temps moment minute minutes fin saison siècle ans mois euros kilomètres mètres kilos pour-cent');
const isTime = w => V_TIME.has(w) || V_TIME.has(w.replace(/s$/, ''));
const V_ADVN = W('plus moins fort mieux tout toute tous toutes même bien mal peu si très trop pas');   // after a determiner, never the noun
const V_TOUS = { tous: 'mp', toutes: 'fp', tout: 'ms', toute: 'fs' };
// « l’idée que, la première fois que » : there « que » only joins ; participles that stay as they are after « que »
const V_FACT = W('idée impression sensation sentiment certitude conviction peur crainte preuve nouvelle conclusion condition évidence hypothèse possibilité chance honte joie sorte force mesure croyance vérité conscience supposition opinion fois façon manière moment jour instant temps fait point espoir signe avis risque période époque signification raison différence probabilité promesse rumeur garantie règle doute besoin faute mesures assurance');
const V_STILL = /^(?:fallu|pu|dû|voulu|cru|su|pensé|dit|coûté|valu|pesé|duré|vécu|laissé|souhaité|espéré|imaginé|estimé|jugé|prévu|mis|été|eu)$/;
const V_COLOR = W('vert bleu gris noir blanc brun blond châtain violet');
// a time first, then the verb and its subject : « chaque matin passent des cyclistes » ; from a place : « des montagnes descendait un vent froid »
const V_WHEN = W('été hiver printemps automne lundi mardi mercredi jeudi vendredi samedi dimanche lendemain surlendemain veille avant-veille instant époque janvier février mars avril mai juin juillet août septembre octobre novembre décembre aube aurore midi minuit');
const isWhen = x => x.w !== 'vie' && isTime(x.base || x.w) || V_WHEN.has(x.base || x.w) || V_WHEN.has(x.w);
const V_FROM = /^(?:mont|descend|échapp|éman|sort|surgi|vien|ven|proven|provien|émerg|jailli|tomb|élev|dégag|coul|pend|pleu|arriv|part|naî|naqui|suinte|filtr)/;
// « bleu ciel, vert foncé » : both words stay as they are ; adjectives with one form only
const V_SHADE = W('ciel foncé clair marine pâle vif nuit roi pétrole turquoise olive pomme bouteille émeraude anthracite perle souris acier sombre cerise canard cendré doré pastel fluo électrique azur lavande vert bleu gris'), V_SAME = W('chic marron orange kaki snob cool bio standard pop rock sexy zen fan précurseur vainqueur successeur défenseur possesseur prédécesseur témoin super extra sympa');
const V_MANY = W('plupart partie majorité moitié minorité foule dizaine douzaine vingtaine trentaine cinquantaine centaine multitude infinité nombre peu tas million milliard millier quantité série ensemble groupe quart tiers reste poignée quinzaine couple');
/* ---- calques, contractions, homophones : [kind, pattern, what to say, correction, test, sure]. The first group of the
   pattern is the extract ; none of them needs the dictionary ---- */
const V_ETRE = { ai: 'suis', as: 'es', a: 'est', avons: 'sommes', avez: 'êtes', ont: 'sont', avais: 'étais', avait: 'était', avions: 'étions', aviez: 'étiez', avaient: 'étaient', aurai: 'serai', aura: 'sera', auront: 'seront', aurais: 'serais', aurait: 'serait', auraient: 'seraient', avoir: 'être' };
const V_AVOIRS = { 'je suis': 'j’ai', 'tu es': 'tu as', 'il est': 'il a', 'elle est': 'elle a', 'on est': 'on a', 'nous sommes': 'nous avons', 'vous êtes': 'vous avez', 'ils sont': 'ils ont', 'elles sont': 'elles ont', "j'étais": 'j’avais', 'tu étais': 'tu avais', 'il était': 'il avait', 'elle était': 'elle avait' };
const V_PERS = '(?:père|mère|frères?|sœurs?|amie?s?|parents|enfants?|collègues?|famille|voisine?s?|fils|filles?|professeure?s?|gens|personnes?|copains?|copines?|chefs?|cousine?s?)';
const V_LINK = "(?:avec|pour|par|sur|sans|chez|contre|entre|vers|comme|selon|devant|derrière|sauf|d'|d'entre)"; // before a stressed pronoun
const V_PAYS = /^(?:Europe|Amérique|Afrique|Asie|Océanie|Espagne|Allemagne|Angleterre|Italie|Autriche|Irlande|Argentine|Algérie|Égypte|Inde|Australie|Écosse|Ukraine|Arabie|Iran|Irak|Équateur|Uruguay|Islande|Alsace|Auvergne|Aquitaine|État|Église|Union|Université|École)s?$/;
const V_ON = /^ (?:(?:une?|l[ea]s?|l'|cet?|cette|ces|son|sa|mon|ma|leurs?|des) ?(?:autre |même |petite? |grande? |vieux |vieille |seul )?(?:ton|quais?|routes?|rues?|plage|pont|bateau|balcon|parking|toit|parvis|marché|pelouse|canapé|lit|chaise|trajet|retour|coup|fond|champ|lieux?|pas de|bord|perron|terrain|chantier|site|blog|mur|page|ordinateur|téléphone)|(?:les |des |ses )?réseaux|internet|skype|zoom|whatsapp|place|scène|(?:l[ae]s?|une?|son|mon|ce|cette) (?:terrasse|palier|plateaux?|scène|place|banc|trottoir|chemin|seuil|forum|chaîne|radio))(?!\p{L})/iu;   // (the place or the tone, not the subject)
const vb = (src, flags) => new RegExp(`(^|[^\\p{L}\\p{N}-])(${src})(?![\\p{L}\\p{N}])`, flags || 'giu');
const va = src => new RegExp(`(^|[^\\p{L}\\p{N}-])(${src})`, 'giu');   // the pattern stops before a word
// « le livre que est sur la table » : after a noun or « ce », the subject of the verb is « qui »
const vQui = (m, t) => /^que$/i.test(m[3]) && VLEX.by && /[\p{L}»] $/u.test(t.slice(0, m.at)) && !/(?:^|[^\p{L}])(?:plus|moins|ainsi|autant|alors|tandis|pendant|dès|bien|afin|pour|fois|condition|sûre?s?|clair|vrai|dire|dit|dis|crois|pense|sais|faut) $/iu.test(t.slice(0, m.at)) && (/^(?:est|a|ont|était|étaient|avait|avaient|aura|auront|aurait|auraient)$/i.test(m[4]) || (l => !l.some(a => a.c === 'O' || a.t.includes('in')) && l.some(a => a.c === 'V' && a.t.some(y => /^[PIFSC][36]$/.test(y))))(lex(m[4].toLowerCase())));
const V_RULES = (() => {
  const R = [], r = (type, src, msg, fix, test, sure) => R.push({ type, re: src instanceof RegExp ? src : vb(src), msg, fix, test, sure });
  const low = s => String(s || '').toLowerCase(), pre = (m, t) => t.slice(0, m.at), post = (m, t) => t.slice(m.end);
  // the participle after its subject : « elle est venue, ils sont restés »
  const agree = (w, b) => { const q = /(?:^|[^\p{L}])(elles?|ils|nous) (?:n[e']\s?)?$/iu.exec(b), s = q && low(q[1]); return s ? w.replace(/e?s?$/, '') + (/^elle/.test(s) ? 'e' : '') + (s === 'elle' ? '' : 's') : w; };
  // contractions and elisions
  r('article', vb('([àÀ]|[dD]e) (les?) (\\p{L}+)', 'gu'), 'La preposición y el artículo se contraen.', m => ({ à: { le: 'au', les: 'aux' }, de: { le: 'du', les: 'des' } })[low(m[3])][m[4]] + ' ' + m[5], m => !(m[4] === 'le' && V_VOWEL.test(m[5])) && !vInf(low(m[5])) && !/^(lui|leur|y|en|mieux|plus|bien|tout|toute?s|tous|moins)$/i.test(m[5]), true);
  r('orthographe', 'si (ils?)', '« si » pierde la i delante de « il » e « ils ».', m => 's’' + low(m[3]), null, true);
  r('orthographe', `(je|me|te|se|le|la|de|ne|que|jusque|lorsque|puisque|quoique) (${V_VOW})`, (m, t) => vQui(m, t) ? 'Si es el sujeto del verbo, « qui »; si no, « qu’ ».' : 'Delante de vocal o de h muda se pone apóstrofo.', (m, t) => vQui(m, t) ? 'qui ' + m[4] : m[3].slice(0, -1) + '’' + m[4], (m, t) => !(m[3].length > 1 && m[3] === m[3].toUpperCase()) && !/^[IVXLC]+(?:e|er|ème)?$/.test(m[4]) && !(/^(?:Je|Me|Te|Se|Le|La)$/.test(m[3]) && !/(?:^|[.;:!?…\n«"(–—-]\s*)$/.test(pre(m, t))) && !(/^de une?$/i.test(m[2]) && /^ (?:à|mètre|litre|kilo|euro)/.test(post(m, t))) && !(/^je est$/i.test(m[2]) && /^ un autre/.test(post(m, t))) && !(/^je$/i.test(m[3]) && /(?:dois|puis|suis|ai|peux|vais|sais|fais) $/i.test(pre(m, t))) && !(/^[aei]$/i.test(m[4]) && /^ et \p{L}(?!\p{L})/u.test(post(m, t))) && !/^l[ea] on$/i.test(m[2]) && !(/^(?:lorsque|puisque|quoique)$/i.test(m[3]) && !/^(?:ils?|elles?|on|une?|en|ainsi)$/i.test(m[4])) && !(/^l[ea]$/i.test(m[3]) && /^(un|une|uns|unes|où|ou)$/i.test(m[4])) && !(/^(la|de|le)$/i.test(m[3]) && /^(a|e|i|o|u|et|est|à|ici|en|y)$/i.test(m[4])) && !(/^(l[ea]|de|que|ne)$/i.test(m[3]) && /^\p{Lu}/u.test(m[4]) && !(VLEX.by && lexRaw(low(m[4])).length) && !V_PAYS.test(m[4])), true);
  r('orthographe', 'la (?:où (?:le|la|les)|(?:où|ou) (?:je|tu|il|elle|on|nous|vous|ils|elles))', 'El lugar es « là », con acento: « là où ».', m => m[2].replace(/^la (?:où|ou)/i, 'là où'), null, true);
  r('orthographe', "ce (est|était|étaient)", 'Delante de vocal: « c’ ».', m => 'c’' + m[3], m => !/^CE/.test(m[2]), true);
  r('article', `(ce) (${V_VOW})`, 'Delante de un masculino que empieza por vocal: « cet ».', m => (VLEX.by && lex(low(m[4])).filter(a => a.c === 'N').flatMap(a => a.t).every((y, _, l) => l.length && y[0] === 'f') && lex(low(m[4])).some(a => a.c === 'N') ? 'cette ' : 'cet ') + m[4], m => !/^(à|en|est|et|ou|où|étai(t|ent)|eût|aurait|a|avait|y|au|aux)$/i.test(m[4]) && !(VLEX.by && !lex(low(m[4])).some(a => a.c === 'N' || a.c === 'J')));
  r('article', `(ma|ta|sa) (${V_VOW})`, 'Delante de vocal se usa « mon, ton, son », también en femenino.', m => ({ ma: 'mon', ta: 'ton', sa: 'son' })[low(m[3])] + ' ' + m[4], m => !/^(à|et|ou|est|a|en|au|où|aux|on|un|une)$/i.test(m[4]) && !(VLEX.by && (!lex(low(m[4])).some(a => a.c === 'N' || a.c === 'J') || !/^sa$/i.test(m[3]) && lex(low(m[4])).some(a => a.c === 'V' && a.t.some(y => /^q[ae]$/.test(y))))), true);
  r('accord', `(beau|nouveau|vieux) (${V_VOW})`, 'Delante de un masculino que empieza por vocal: « bel, nouvel, vieil ».', m => ({ beau: 'bel', nouveau: 'nouvel', vieux: 'vieil' })[low(m[3])] + ' ' + m[4], (m, t) => /(?:^|[^\p{L}])(?:un|le|ce|cet|mon|ton|son|notre|votre|leur) $/iu.test(pre(m, t)) && !/^(à|et|ou|est|a|en|au|où|avec|aussi|après|avant|entre|il|elle|on|un|une|avait|était|aura|aux|ils|elles)$/i.test(m[4]) && !(VLEX.by && !lex(low(m[4])).some(a => a.c === 'N' || a.c === 'J')));
  // auxiliaries
  r('conjugaison', "(?:j')?(ai|as|a|avons|avez|ont|avais|avait|avions|avaient|aurai|aura|auront|aurais|aurait|auraient|avoir)((?: (?:déjà|jamais|toujours|pas|bien|aussi|encore|souvent|enfin))?) (allée?s?|venue?s?|arrivée?s?|partis?|restée?s?|devenue?s?|revenue?s?|née?s?|tombée?s?|repartie?s?|intervenue?s?|parvenue?s?|décédée?s?)", 'Este verbo se conjuga con « être »; el participio concuerda con el sujeto.', (m, t) => `${/^j'/i.test(m[2]) ? 'je ' : ''}${V_ETRE[low(m[3])]}${m[4]} ${agree(m[5], pre(m, t))}`, (m, t) => !/^ (?:pris|liée?s?)(?!\p{L})/u.test(post(m, t)), true);
  r('conjugaison', "(m'ai|s'a|s'ont|s'avait|s'avaient|s'aurait)", 'Los verbos pronominales se conjugan con « être ».', m => ({ "m'ai": 'me suis', "s'a": 's’est', "s'ont": 'se sont', "s'avait": 's’était', "s'avaient": 's’étaient', "s'aurait": 'se serait' })[low(m[3])], null, true);
  r('conjugaison', '(?:je )?(suis|sommes|êtes) (marché|couru|voyagé|dormi|nagé)e?s?', 'Este verbo se conjuga con « avoir ».', m => (/^je /i.test(m[2]) ? 'j’' : '') + ({ suis: 'ai', sommes: 'avons', êtes: 'avez' })[low(m[3])] + ' ' + m[4], null, true);
  r('conjugaison', '(?:je me|tu te|(?:il|elle|on|ils|elles) se|nous nous|vous vous) (ai|as|a|avons|avez|ont|avais|avait|avions|aviez|avaient)', 'Los verbos pronominales se conjugan con « être ».', m => m[2].replace(/ \p{L}+$/u, y => ' ' + ({ aviez: 'étiez' }[low(y.trim())] || V_ETRE[low(y.trim())])).replace(/ se (?=[eé])/, ' s’'), null, true);
  r('conjugaison', '(?:il|elle|(?:grand-|beau-|belle-)?(?:père|mère|frère|sœur|fils|fille)|oncle|tante|mari|femme|amie?|voisine?|chien|chat|roi|président|homme|enfant) (a|avait) morte?', '« Morir » se conjuga con « être »: « il est mort ».', m => m[2].replace(/ a (?=mort)/i, ' est ').replace(/ avait (?=mort)/i, ' était ').replace(/^((?:elle|(?:grand-|belle-)?(?:mère|sœur|fille)|tante|femme|amie|voisine) \S+ mort)$/i, '$1e'), null, true);
  r('orthographe', "(?:il|ils|on) (c'est|c'était|c'étaient|ce sont|ce son)", 'El pronombre del verbo es « se »: « il s’est ».', m => m[2].replace(/ c/i, ' s').replace(/ son$/i, ' sont'), null, true);
  r('orthographe', "elles? (c'est|c'était|ce sont|ce son) \\p{L}+", 'El pronombre del verbo es « se »: « elle s’est ».', m => m[2].replace(/ c/i, ' s').replace(/ son /i, ' sont '), (m, t) => VLEX.by && lex(low(m[2].split(' ').pop())).some(a => a.c === 'V' && a.t.some(y => y[0] === 'q')) && !new RegExp(`(?:^|[^\\p{L}])${V_LINK} ?$`, 'iu').test(pre(m, t)));
  // calques of Spanish and prepositions
  r('preposition', 'd[ée]pend(?:re|s|ent|ait|aient|ra|rait|u|ant)? (en|sur)', '« dépendre » se construye con « de ».', m => m[2].replace(/(en|sur)$/i, 'de'), (m, t) => !/^ (?:partie|grande|bonne|fait|général|réalité|effet|dernière|premier|ce|somme)/i.test(post(m, t)));
  r('preposition', "pens(?:er|e|es|ons|ez|ent|ais|ait|aient|é)(?: (?:souvent|toujours|beaucoup|encore|parfois|aussi|surtout|trop))? (?:en|sur) (mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|leurs?|moi|toi|lui|elle|eux|les?|la|un|une|cette|ces?)", '« Pensar en » es « penser à ».', m => m[2].replace(/ (en|sur) /i, ' à ').replace(/ à le$/i, ' au').replace(/ à les$/i, ' aux'), (m, t) => !/^ (?:moment|temps|cas|sens|domaine|lieu|jour|matin|soir)/i.test(post(m, t)));
  r('preposition', 'rêv(?:er|e|es|ons|ez|ent|ais|ait|é|aient) avec', '« Soñar con » es « rêver de ».', m => m[2].replace(/avec$/i, 'de'));
  r('preposition', 'intéress(?:ée?s?|er|e|es|ent|ait) (en|dans|pour)', '« s’intéresser à » o « être intéressé par ».', (m, t) => m[2].replace(/(?:en|dans|pour)$/i, /(?:^|[^\p{L}])(?:[mts]'|nous |vous )$/iu.test(pre(m, t)) ? 'à' : 'par'), (m, t) => !/(?:^|[^\p{L}])(?!je|tu)\p{L}+ (?:m'|t'|l'|nous |vous |les )$/iu.test(pre(m, t)));
  r('preposition', 'insist(?:er|e|es|ons|ez|ent|ait|aient|é) (en|dans)', '« Insistir en » es « insister sur » (una cosa) o « insister pour » + infinitivo.', null, (m, t) => !/^ (?:\p{L}+ant(?!\p{L})|vain|[^.;:!?]{0,50} (?:sur|pour) )/u.test(post(m, t)));
  r('preposition', 'particip(?:er|e|es|ons|ez|ent|ais|ait|aient|é|era) (en|dans)', '« participer » se construye con « à ».', m => m[2].replace(/(en|dans)$/i, 'à'), (m, t) => /^ (?:l[ae]s?|une?|des|ce|cette|ces|[mts](?:on|a|es)) /i.test(post(m, t)));
  r('preposition', 'parl(?:er|e|es|ons|ez|ent|ais|ait|aient|é|erai|era) sur', '« Hablar de/sobre » es « parler de ».', m => m[2].replace(/sur$/i, 'de'), (m, t) => !V_ON.test(post(m, t)));
  r('preposition', 'discut(?:er|e|es|ons|ez|ent|ais|ait|aient|é) sur', 'Mejor « discuter de ».', m => m[2].replace(/sur$/i, 'de'), (m, t) => !V_ON.test(post(m, t)));
  r('preposition', `(connaî?\\p{L}*|rencontr\\p{L}*|voir|vois|voit|vu|écout\\p{L}*|attend\\p{L}*|cherch\\p{L}*|invit\\p{L}*|regard\\p{L}*|aid(?:er|e|es|é|ons|ez|ent|ait|ais)|remerci\\p{L}*)(?: (?:pas|bien|déjà|aussi|souvent|jamais|plus|encore))? à (mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?|un|une|des|les?|la|cette|ce)(?: (?:ancien(?:ne)?s?|vieil|vieille|vieux|petite?s?|grande?s?|meilleure?s?|autres?|nouve(?:l|au|lle)s?|jeunes?))? ${V_PERS}`, 'La « a » de persona no existe en francés: estos verbos van sin preposición.', m => m[2].replace(/ à /i, ' '), (m, t) => !/(?:l'|d'|une |cette |les |des |son |leur |aucune |s'|m'|t'|nous |vous )$/i.test(pre(m, t)));
  r('preposition', `ressembl(?:er|e|es|ons|ez|ent|ais|ait|aient|é|era)(?: (?:beaucoup|un peu|tellement|vraiment|assez|plutôt))? (mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?|une?|cette|ces?|les?|la|des)`, '« ressembler » se construye con « à »: « il ressemble à son père ».', m => m[2].replace(/ (\p{L}+)$/u, (_, d) => ({ le: ' au', les: ' aux' })[low(d)] || ' à ' + d), (m, t) => !/(?:^|[^\p{L}])(?:[smtl]'|se |me |te |nous |vous |lui |leur |y )$/iu.test(pre(m, t)) && !/(?:à (?:quoi|qui)|auquel|à laquelle|auxquel\p{L}+)(?: \p{L}+){0,3} $/iu.test(pre(m, t)) && !/^ (?:plupart|plus|moins)/i.test(post(m, t)));
  r('preposition', `téléphon(?:er|e|es|ons|ez|ent|ais|ait|aient|é|erai|era) (mon|ma|mes|ton|ta|tes|son|sa|ses|notre|nos|votre|vos|leurs?) ${V_PERS}`, '« téléphoner » se construye con « à ».', m => m[2].replace(/^(\p{L}+) /u, '$1 à '), null, true);
  r('preposition', "assist(?:er|e|es|ons|ez|ent|ais|ait|aient|é|erai|era) (?:une?|la|le|les|l'|au?|des|mon|ma|mes|son|sa|ses|cette|ce) ?(?:concert|cours|réunion|conférence|spectacle|match|cérémonie|débat|séance|messe|mariage|fête|représentation|classe|projection|exposition)s?", '« Asistir a » es « assister à ».', m => m[2].replace(/^(\p{L}+) (?:a )?(\p{L}+'?)/iu, (_, w, d) => w + ({ le: ' au', les: ' aux', a: ' à' }[low(d)] || ' à ' + d)), null, true);
  r('preposition', '(contente?s?|satisfaite?s?|fi[eè]re?s?|amoureu(?:x|ses?)) avec', 'Este adjetivo va con « de »: « content de ».', m => m[3] + ' de', (m, t) => !(/^(?:content|amour)/i.test(m[2]) && (/^ (?:toi|moi|lui|elle|nous|vous|eux)(?!\p{L})/iu.test(post(m, t)) || !/(?:suis|es|est|sommes|êtes|sont|étai\p{L}+|étions|sera|seront|être|tomb\p{L}+|très|si|trop|pas|assez|plutôt) $/iu.test(pre(m, t)))));
  r('preposition', "jou(?:er|e|es|ons|ez|ent|ais|ait|aient|é|erai|era) (l[ae]|l'|au|à la|à l') ?(piano|guitare|violon|flûte|trompette|batterie|saxophone|harpe|violoncelle|accordéon|clarinette|contrebasse)", 'Con un instrumento: « jouer du piano, de la guitare ».', m => m[2].replace(/ (?:l[ae]|l'|au|à la|à l') ?(\p{L}+)$/iu, (_, w) => (/^accord/i.test(w) ? ' de l’' : /^(?:guitare|flûte|trompette|batterie|harpe|clarinette|contrebasse)$/i.test(w) ? ' de la ' : ' du ') + w), null, true);
  r('preposition', "jou(?:er|e|es|ons|ez|ent|ais|ait|aient|é|erai|era) (les?|du|des) (foot|football|tennis|basket|rugby|volley|golf|ping-pong|handball|cartes|échecs|dés)", 'Con un deporte o un juego: « jouer au tennis, aux échecs ».', m => m[2].replace(/ (?:le|du) (\p{L}[\p{L}-]+)$/iu, ' au $1').replace(/ (?:les|des) (\p{L}+)$/iu, ' aux $1'), null, true);
  r('preposition', va("((?:ai|as|a|avons|avez|ont|avais|avait|avaient|aurait|aurais|avoir|eu|ayant) (?:très |si |tellement |trop |toujours |un peu )?peur) (à la |à l'|aux? |à (?:mon|ma|mes|son|sa|ses|cette|ces|des|une?) )"), '« Tener miedo a » es « avoir peur de ».', m => m[3] + ' ' + ({ 'à la ': 'de la ', "à l'": 'de l’', 'au ': 'du ', 'aux ': 'des ', 'à des ': 'des ', 'à un ': 'd’un ', 'à une ': 'd’une ' }[low(m[4])] || 'de' + m[4].slice(1)), (m, t) => !/^(?:idée|vue|pensée|perspective|nouvelle|fin|moment|point|début|fond|milieu|simple|seule?|même|cause|approche|annonce|lecture|réveil|sortie|volant|maison|école)/i.test(post(m, t)));
  r('preposition', 'merci par(?! avance)', 'Se dice « merci pour » o « merci de » + infinitivo.', () => 'merci pour', null, true);
  r('preposition', va("(d[ée]pend(?:re|s|ent|ait|aient|ra|rait|u)?) (à la |à l'|aux? |à (?=(?:moi|toi|lui|elle|nous|vous|eux|elles|qui|quoi)(?!\\p{L})))"), '« dépendre » se construye con « de ».', m => m[3] + ' ' + ({ 'à la ': 'de la ', "à l'": 'de l’', 'au ': 'du ', 'aux ': 'des ' }[low(m[4])] || 'de '), (m, t) => !/^(?:fois|moins|contraire|fond|total|final|cas|quotidien|premier|plus|long|départ|début|niveau|fin|base|inverse|origine|heure|maximum|minimum|mieux|bout|cours)/i.test(post(m, t)));
  r('preposition', va("(affect(?:e|ent|ait|aient|era|er)) (à (?:la |l'|notre |nos |leurs? |votre |vos |ma |mon |mes |sa |son |ses |tout |tous |toute |toutes )|aux? )"), '« affecter » (influir en) va sin preposición: « affecter la santé ».', m => m[3] + ' ' + ({ 'au ': 'le ', 'aux ': 'les ' }[low(m[4])] || m[4].slice(2)));
  r('orthographe', "(suis|es|est|sommes|êtes|sont|étais|était|étaient|sera|seront|être|serait) ((?:très |pas |toujours |déjà |enfin |presque )?)près à", 'Preparado es « prêt »: « il est prêt à partir ».', (m, t) => m[3] + ' ' + m[4] + agree('prêt', pre(m, t)) + ' à', null, true);
  r('preposition', "en (le|la|les) (matin|matinée|soir|soirée|après-midi|week-end|week-ends|journée|matins|soirs)", 'Con las partes del día no va preposición: « le matin ».', m => m[3] + ' ' + m[4], null, true);
  r('preposition', "en (le|la|les) (\\p{L}+)", 'Delante de « le, la, les » se dice « dans », « à » o « sur ».', m => 'dans ' + m[3] + ' ' + m[4], (m, t) => VLEX.by && lex(low(m[4])).some(a => a.c === 'N') && !lex(low(m[4])).some(a => a.c === 'V' && a.t.includes('gr')) && !/(?:(?:croi|croy|cru|foi|confiance|espér|espoir|consist|résult|résid|transform)\p{L}*(?: \p{L}+| en pratique)? |qu')$/iu.test(pre(m, t)) && !/^(?:matin|soir|après|week|journée|matière|personne|circonstance|forme|présence|qualité|possession|cause|foi|compagnie|occurrence|majeur|mineur|faire|lire|prendre)/i.test(m[4]));
  r('preposition', new RegExp('(^|[^\\p{L}\\p{N}-])(en (Canada|Japon|Mexique|Brésil|Chili|Pérou|Portugal|Maroc|Danemark|Sénégal|Vietnam|Cambodge|Liban|Venezuela|Paraguay|Honduras|Nicaragua|Guatemala|Panama|Salvador|Cameroun|Congo|Mali|Niger|Nigeria|Kenya|Qatar|Pakistan|Bangladesh|Népal|Luxembourg|Québec|Royaume-Uni|Costa Rica|Tchad|Togo|Bénin|Gabon|Rwanda|États-Unis|Etats-Unis|Pays-Bas|Philippines))(?![\\p{L}\\p{N}-])', 'gu'), 'Con un país masculino: « au Canada, aux États-Unis ».', m => (/s$/.test(m[3]) && /^[ÉE]tats|^Pays|^Phil/.test(m[3]) ? 'aux ' : 'au ') + m[3]);
  r('preposition', new RegExp('(^|[^\\p{L}\\p{N}-])(en (Paris|Lyon|Marseille|Toulouse|Nice|Nantes|Bordeaux|Lille|Strasbourg|Rennes|Montpellier|Madrid|Barcelone|Londres|Berlin|Rome|Milan|Bruxelles|Genève|Montréal|New York|Buenos Aires|Lima|Bogota|Bogotá|Tokyo|Pékin|Moscou|Lisbonne|Séville|Caracas|Quito|Montevideo|Dublin|Amsterdam|Prague|Athènes|Istanbul))(?![\\p{L}\\p{N}-])', 'gu'), 'Con una ciudad: « à Paris ».', m => 'à ' + m[3], (m, t) => !/(?:chang|transform|convert|chez|trafi)\p{L}*(?: \p{L}+)? $/iu.test(pre(m, t)));
  r('calque', 'différente?s? que', '« diferente de » es « différent de ».', m => m[2].replace(/que$/i, 'de'), (m, t) => !/(?:^|[^\p{L}])(?:si|tellement|tant|aussi|plus|moins) $/iu.test(pre(m, t)));
  r('calque', '(?:aussi|plus|moins) (?!bien |souvent |rien |tard |tôt |personne |que )\\p{L}+ comme', 'La comparación va con « que »: « aussi… que », « plus… que ».', m => m[2].replace(/comme$/i, 'que'), (m, t) => { const w = low(m[2]).split(' ')[1]; if (!/^aussi/i.test(m[2]) && !/^ (?:moi|toi|lui|elles?|nous|vous|eux|celui|celle|ceux|avant|hier|l[ae]s?|l'|une?|[mts](?:on|a|es)|notre|votre|leurs?|en)(?!\p{L})/iu.test(post(m, t))) return false; return VLEX.by ? !lex(w).some(a => a.c === 'V' && a.t.some(y => y[0] === 'q')) : !/(?:[éiu]e?s?|ise?s?)$/.test(w); });   // (aussi connu comme poète)
  r('calque', "autant (?:(?:de |d')\\p{L}+ )?comme", 'Se dice « autant… que ».', m => m[2].replace(/comme$/i, 'que'), (m, t) => !/^[^.;:!?]{0,80} que comme /.test(post(m, t)));
  r('calque', 'plus (bonn?e?s?|bien)', 'El comparativo es « meilleur » (adjetivo) o « mieux » (adverbio).', m => /bien/i.test(m[3]) ? 'mieux' : 'meilleur' + (/nne/i.test(m[3]) ? 'e' : '') + (/s$/i.test(m[3]) ? 's' : ''), (m, t) => !/(?:ne |n'|non )[^.;,]{0,14}$/i.test(pre(m, t)));
  r('calque', 'à cause que', 'Se dice « parce que » (o « à cause de » + nombre).', () => 'parce que', null, true);
  r('calque', "il y (?:a|avait|aura) que", '« Hay que » es « il faut ».', () => 'il faut', (m, t) => !/^ (?:je |j'|tu |ils? |elles? |on |nous |vous |ce |c'|ça |cela )/i.test(post(m, t)), true);
  r('calque', "(ai|as|a|avons|avez|ont|avais|avait|avaient) que (\\p{L}+)", '« Tener que » es « devoir » o « avoir à ».', null, (m, t) => vInf(low(m[4])) && !/n'$/i.test(pre(m, t)) && !/\bn'\s?y\s$/i.test(pre(m, t)));
  r('calque', "(vais|vas|va|allons|allez|vont|allais|allait|allaient) à (\\p{Ll}+)", '« Ir a » + infinitivo es « aller » + infinitivo, sin « à ».', m => m[3] + ' ' + m[4], m => vInf(low(m[4])) && !/^\p{Lu}|^ravir$/u.test(m[4]));
  r('calque', "en change(?= *[,;]| *$)", '« En cambio » es « en revanche » o « par contre ».', () => 'en revanche', (m, t) => /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:et|mais|que) )$/iu.test(pre(m, t)));
  r('calque', "(?:par|pour) (?:un |l')?autre (?:côté|part)", '« Por otro lado » es « d’autre part » o « par ailleurs ».', () => 'd’autre part', (m, t) => !(/l'/i.test(m[2]) && /^ d(?:u|es?|') ?/i.test(post(m, t))), true);
  r('calque', 'depuis (?:mon|ton|son|notre|votre|leur|ce|un|le) point de vue', '« Desde mi punto de vista » es « de mon point de vue ».', m => m[2].replace(/^depuis/i, 'de').replace(/^de le/, 'du').replace(/^de un/, 'd’un'), (m, t) => !/ (?:le|un|ce) /i.test(m[2]) || /^ (?:d|\p{L}+(?:ique|iste|el|al|aire|ien|ain|if)(?!\p{L}))/u.test(post(m, t)), true);
  r('calque', '(?:faire|fais|fait|faisons|faites|font|faisait|faisaient|ferai) (?:une|des|la|cette|quelques|ma|sa) questions?', '« Hacer una pregunta » es « poser une question ».', (m, t) => { const [w, ...x] = m[2].split(' '), k = low(w), part = /(?:^|[^\p{L}])(?:ai|as|a|avons|avez|ont|avais|avait|avaient|aurais|aurait|avoir)(?: \p{L}+)? $/iu.test(pre(m, t)); return [({ faire: 'poser', fais: /(?:^|[^\p{L}])tu (?:\p{L}+ )?$/iu.test(pre(m, t)) ? 'poses' : 'pose', faisons: 'posons', faites: 'posez', font: 'posent', faisait: 'posait', faisaient: 'posaient', ferai: 'poserai' })[k] || (part ? 'posé' : 'pose'), ...x].join(' '); }, (m, t) => !/(?:^|[^\p{L}])(?:en|qui|ce que) $/iu.test(pre(m, t)) && !/^ (?:de (?:principe|vie|mort|goût|temps|confiance|droit|justice|société|sécurité|survie)|d'(?:honneur|argent|État|habitude))/i.test(post(m, t)) && !(/ (?:des|la|cette|ma|sa) /i.test(m[2]) && /^[^.;:!?]{3,60} (?:une?|son|sa|ses|leurs?|notre|l[ae]) \p{L}/iu.test(post(m, t))), true);
  r('calque', "(?:je suis|tu es|il est|elle est|on est|nous sommes|ils sont|elles sont|j'étais|il était|elle était) (?:\\d+|dix|vingt|trente|quarante|cinquante|vingt-\\p{L}+|trente-\\p{L}+) ans", 'La edad se dice con « avoir »: « j’ai trente ans ».', m => m[2].replace(/^(?:je suis|j'étais|\p{L}+ \p{L}+)/iu, y => V_AVOIRS[low(y)] || y), (m, t) => !/^ (?:plus|de plus|moins|après|avant)/i.test(post(m, t)), true);
  r('calque', 'de toutes? formes?(?= *[,;.])', '« De todas formas » es « de toute façon ».', () => 'de toute façon', (m, t) => /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:et|mais|car) )$/iu.test(pre(m, t)));
  r('calque', 'demand(?:er|e|es|ons|ez|ent|é|ais|ait|aient|erai|era) (?:une|des|cette|quelques|ma|la|deux|trois|plusieurs) (?:autres? |petites? |dernières? |seule )?questions?', '« Hacer una pregunta » es « poser une question ».', m => m[2].replace(/^demand/, 'pos').replace(/^Demand/, 'Pos'), null, true);
  r('calque', "(je suis|tu es|il est|elle est|on est|nous sommes|vous êtes|ils sont|elles sont|j'étais|tu étais|il était|elle était) ((?:très |trop |si |vraiment |toujours )?)(faim|soif|sommeil|peur|envie|tort|honte)", 'En francés se dice con « avoir »: « j’ai faim ».', m => V_AVOIRS[low(m[3])] + ' ' + m[4] + m[5], null, true);
  r('calque', "(?:ai|as|a|avons|avez|ont|avais|avait|avaient|aurai|aura|auront|aurait) (?:\\d+|\\p{L}+(?:-\\p{L}+)*) années(?= *(?:[.,;:!?\\n]|$))", 'La edad se dice en « ans »: « j’ai vingt ans ».', m => m[2].replace(/années$/i, 'ans'), m => /\d|^(?:deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|treize|quatorze|quinze|seize|vingt|trente|quarante|cinquante|soixante|quatre-vingt)/i.test(m[2].split(' ')[1]));
  r('calque', "(plus|moins|aussi) ((?:grand|petit|jeune|vieux|vieille|âgé|fort|intelligent|rapide|riche|pauvre|gentil|gentille|beau|belle|haut|important|sympathique|sérieu(?:x|se))e?s?) (?:de|comme) (moi|toi|lui|elle|nous|vous|eux|elles)", 'La comparación va con « que »: « plus grand que moi ».', m => m[3] + ' ' + m[4] + ' que ' + m[5], (m, t) => !/(?:^|[^\p{L}])(?:l[ae]s?|l'|l'une? des|une? des|mon|ma|mes|ton|ta|tes|son|sa|ses|nos|notre|vos|votre|leurs?) (?:\p{L}+ )?$/iu.test(pre(m, t)), true);
  r('calque', 'tant comme', 'Se dice « autant que ».', () => 'autant que', (m, t) => !/^[^.;:!?]{0,80} que comme /.test(post(m, t)));
  r('article', "(?:y a|y avait|y aura|existe|ai|as|a|avons|avez|ont|avais|avait|avaient|avoir|faut|faudrait|cherche|cherchent|trouve|trouvent|trouver|connais|connaît|vois|voir) (autres \\p{L}+)", 'En plural: « d’autres », con « d’ ».', m => m[2].replace(/ autres /i, ' d’autres '), null, true);
  r('calque', 'au même temps', '« Al mismo tiempo » es « en même temps ».', () => 'en même temps');
  r('calque', 'grâces à', 'En francés va en singular: « grâce à ».', () => 'grâce à', (m, t) => !/(?:^|[^\p{L}])(?:ren[dt]\p{L}*|actions? de) $/iu.test(pre(m, t)), true);
  r('calque', va("malgré de(?= (?:les?|ce|cette|ces|mon|ma|mes|son|sa|ses|notre|nos|votre|vos|leurs?) )"), '« malgré » va directamente con el nombre.', () => 'malgré', null, true);
  r('calque', va("malgré de(?= la | l')"), '« malgré » va directamente con el nombre.', () => 'malgré');
  r('calque', va("à part de(?= les? )"), '« à part » va sin « de ».', () => 'à part', null, true);
  r('calque', va("à part de(?= (?:la|ce|cette|ces|mon|ma|mes|son|sa|ses|nos|leurs?) | l')"), '« à part » va sin « de ».', () => 'à part');
  r('calque', "(?:dans|en) le futur", 'Mejor « à l’avenir ».', () => 'à l’avenir', (m, t) => !/(?:déroul|pass|situ|projet|voyag|transport|saut|plong|propuls|envoy|regard|avanc|loin|bond|lanc|déplac)\p{L}*(?: [\p{L}']+)? $/iu.test(pre(m, t)));
  // agreement
  r('orthographe', 'des le', '« Desde » es « dès », con acento.', () => 'dès le', m => !/Le$/.test(m[2]), true);   // (la famille des Le Pen)
  r('article', '(?:(?:au|aux|du) les?|des les)', 'La contracción ya lleva el artículo: « à + le » = « au », « de + les » = « des ».', m => ({ 'au le': 'au', 'du le': 'du' })[m[2].toLowerCase()] || (/^a/i.test(m[2]) ? 'aux' : 'des'), m => !/ L/.test(m[2]), true);
  r('orthographe', va('des la(?= (?:fin|rentrée|naissance|première|semaine|sortie|matinée|nuit|publication|création|maternelle|lecture|petite)(?!\\p{L}))'), '« Desde » es « dès », con acento.', () => 'dès la', null, true);
  r('article', '(?:au|aux|du|des) la', 'Con « la » no hay contracción: « à la », « de la ».', m => /^a/i.test(m[2]) ? 'à la' : 'de la', (m, t) => !/ La$/.test(m[2]) && !/^ (?:mineur|majeur|bémol|dièse|440)/i.test(post(m, t)));
  r('accord', '(beaucoup|trop|assez|tant|combien|énormément|autant) des', 'Después de una cantidad va « de » (« d’ »), sin artículo, salvo « beaucoup des livres que… ».', m => m[3] + ' de', (m, t) => !/^ \p{L}+(?: \p{L}+)? (?:qu|dont|où)/u.test(post(m, t)) && !/(?:dépend|parl|occup|plai|méfi|profit|souffr|inspir|souci|sert|serv|discut|moqu|dout|rapproch|éloign|inquiet|inquiét|inquièt|préoccup|moqu|passionn|charg|nourri|dispos|jou|jouir|jouiss|mani)\p{L}* $/iu.test(pre(m, t)));
  r('accord', 'la plupart de (?!celles|nos|vos|mes|tes|ses|ces|leurs|mon|son|notre)\\p{L}+s', 'Se dice « la plupart des ».', m => m[2].replace(/ de /i, ' des '));
  r('accord', 'la plupart(?: des \\p{L}+)? (est|a|va|fait|peut|veut|doit|sait|pense|croit|dit|prend|utilise|aime|vit)', 'Con « la plupart (des…) » el verbo va en plural.', null, null, true);
  r('accord', 'tout le monde (sont|ont|vont|font|peuvent|veulent|doivent|savent|pensent|croient|utilisent|parlent|disent|aiment)', '« tout le monde » es singular.', null, (m, t) => !/(?:à|de|avec|par|pour|et|ni|ou|sur|dans|que|comme|chez|contre) $/i.test(pre(m, t)), true);
  r('accord', "(?:la police|la famille|l'équipe|le public|la population|le gouvernement) (sont|ont|vont|font|peuvent|veulent|doivent)", 'Un nombre colectivo pide el verbo en singular.', null, (m, t) => !/(?:à|de|avec|par|pour|et|ni|ou|sur|dans|que) $/i.test(pre(m, t)));
  // homophones
  r('orthographe', "(?:tous|toute|toutes) le monde", 'Es « tout le monde ».', () => 'tout le monde', null, true);
  r('orthographe', 'quand à (moi|toi|lui|elle|nous|vous|eux|elles)', '« En cuanto a » es « quant à », con t.', m => 'quant à ' + m[3], (m, t) => !/^ (?:seule?s? )?(?:de|d')/i.test(post(m, t)), true);
  r('orthographe', va("(quand) (?=(?:à (?:la |l'|ce |cette |ces |mon |ma |mes |son |sa |ses |nos |notre |leurs? |votre |vos )|aux? )\\p{L}+(?: \\p{L}+| d'\\p{L}+| d[eu]s? \\p{L}+)?,)"), '¿« En cuanto a »? Entonces es « quant à », con t.', () => 'quant ', (m, t) => /(?:^|[.;:!?\n]\s*)$/.test(pre(m, t)) && !/^(?:à (?:la|l')|aux?) ?(?:fin|début|moment|bout|milieu|heure|instant|aube|automne|printemps|loin|même|matin|soir)/i.test(post(m, t)));
  r('orthographe', va("(sa) (?=(?:me|te|se|nous|vous|ne|va|vaut|fait|dépend|doit|peut|m'|t'|s'|n'))"), 'El demostrativo es « ça » (o « cela »).', () => 'ça ', (m, t) => /^(?:me|te|se|nous|vous|ne|va|vaut|fait|dépend|doit|peut|[mts]'\p{L}+|n'\p{L}+)(?!\p{L})/iu.test(post(m, t)), true);
  r('orthographe', "(?:il |n')y à", '« a » (verbo avoir) va sin acento.', m => m[2].replace(/à$/i, 'a'), null, true);
  r('orthographe', "quoiqu'(?:il|elle|on) en soit", '« Sea como sea » es « quoi qu’il en soit », en dos palabras.', m => 'quoi qu’' + m[2].slice(7), null, true);
  r('orthographe', "quoiqu'(?:ils?|elles?|on) (?:arrive|en dise|en disent|fasse|fassent|dise|disent)", '« Haga lo que haga » es « quoi que », en dos palabras.', m => 'quoi qu’' + m[2].slice(7));
  r('orthographe', '(tous) (est|a|va|sera|était|avait|semble|change|devient|dépend|reste|peut|doit)', '« Todo » es « tout ».', m => 'tout ' + m[4], (m, t) => /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:que |et |mais |car |où |si |quand |presque ))$/iu.test(pre(m, t)), true);
  r('orthographe', va("(jusque) (?=\\d|une heure|deux|trois|quatre|cinq|six|sept|huit|neuf|dix|onze|douze|midi|minuit|demain|hier|maintenant|aujourd'hui)"), 'Aquí hace falta « à »: « jusqu’à ».', () => 'jusqu’à ', null, true);
  r('orthographe', '(?:il|elle|on|cela|ça) (à)(?= \\p{L})', '« a » (verbo avoir) va sin acento.', m => m[2].replace(/à$/i, 'a'), (m, t) => /^(?:il|on) /i.test(m[2]) || /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:si |quand |où |car |mais |que |qu'))$/iu.test(pre(m, t)) && !/^ \p{Lu}\p{L}+(?: \p{Lu}\p{L}+)?,/u.test(post(m, t)), true);
  r('orthographe', va("(a) (pied(?!\\p{L})|vélo(?!\\p{L})|gauche(?!\\p{L})|droite(?!\\p{L})|l'étranger|la fois(?!\\p{L})|cause d|partir d|propos d|condition |mon avis|travers |peine |nouveau|savoir |l'avenir|l'inverse|côté d)"), 'La preposición « à » lleva acento.', m => 'à ' + m[4].trim() + (/ d$/.test(m[4]) ? 'e…' : ''), (m, t) => !/(?:il|elle|on|y|qui|ça|cela|n'y|ne l'|l'|m'|t'|en|nous|vous)\s?$/i.test(pre(m, t)));
  r('orthographe', va("(grâce|quant|face|suite|prête?s?|par rapport) a(?= (\\p{L}+))"), 'La preposición « à » lleva acento.', m => m[3] + ' à', (m, t) => {
    const k = low(m[3]), b = pre(m, t), w = low(m[4]); if (k === 'quant' || k === 'par rapport') return true;
    if (/(?:^|[^\p{L}])(?:l[ae]|une?|ce|cette|[mts](?:a|on)|notre|votre|leur|du|au|autre|quel(?:le)?|quelque|aucune?|chaque|toute?|petite?|premi[eè]re?|derni[eè]re?|nouve(?:au|lle)|belle|bonne|longue|prochaine) $/iu.test(b)) return false;
    if (/^prêt/.test(k)) return vInf(w) || /(?:^|[.;:!?,(\n«]\s*|(?:^|[^\p{L}])(?:suis|es|est|sommes|êtes|sont|étai\p{L}+|êtes|étions|étiez|ser\p{L}+|soi\p{L}+|soyons|soyez|être|été|pas|plus|toujours|déjà|tout|enfin|presque|fin|sembl\p{L}+|sen[st]\p{L}*|parai\p{L}+|paraî\p{L}+|dit|disent|tien\p{L}+|rest\p{L}+|et|ou) )$/iu.test(b);
    return !(w === 'été' || w === 'eu' || VLEX.by && lex(w).length && lex(w).every(x => x.c === 'V' && x.t.every(y => /^q/.test(y))));
  }, true);
  r('orthographe', va("jusqu'a(?= )"), 'La preposición « à » lleva acento.', () => 'jusqu’à', null, true);
  r('orthographe', "d'ou", 'El lugar es « où », con acento.', m => m[2].replace(/ou$/i, 'où'), null, true);
  r('orthographe', va("là ou(?= (?:je |j'|tu |ils? |elles? |on |nous |vous ))"), 'El lugar es « où », con acento.', m => m[2].replace(/ou$/i, 'où'), null, true);
  r('orthographe', va("là ou(?= (?:l[ae]s? |l'|une? |des |mon |ma |mes |son |sa |ses |leurs? |nos |notre |tout |se |s'))"), 'El lugar es « où », con acento.', m => m[2].replace(/ou$/i, 'où'));
  r('orthographe', "(?:moment|jour|endroit|époque|année|ville|pays|lieu|cas|monde|situation) (ou) (?:je|j'|tu|il|elle|on|nous|vous|ils|elles) ?", '¿Lugar o momento? Entonces es « où », con acento.', m => m[2].replace(/ ou /i, ' où '));
  r('orthographe', '(ces|ses) (un|une|le|la|mon|ma|parce|pourquoi)', 'Aquí es « c’est ».', m => 'c’est ' + m[4], (m, t) => !(/^une?$/i.test(m[4]) && /^ (?:ans?|mois|million|milliard|mètre|kilo|semaine|année)/i.test(post(m, t))), true);
  r('orthographe', '(?:ils|elles) (on|son)', '« ont » (avoir) o « sont » (être).', m => m[2].replace(/s?on$/i, y => y.length > 2 ? 'sont' : 'ont'));
  r('orthographe', '(?:il|elle|on) (et) (?!elle|il|moi|toi|lui|eux|nous|vous|son |sa |ses |leurs? |l[ae]s? |mon |ma |mes )\\p{L}+', '¿El verbo ser? Entonces es « est ».', m => m[2].replace(/ et /i, ' est '), (m, t) => !/ (?:\p{Lu}|pas$|plus$|qu|je$|tu$|puis$|donc$|alors$|aussi$)/u.test(m[2].slice(m[2].indexOf(' et ') + 3)) && (/^(?:il|on) /i.test(m[2]) || VLEX.by && lex(low(m[2].split(' ').pop())).some(a => a.c === 'J' || a.c === 'V' && a.t.some(y => y[0] === 'q'))) && !new RegExp(`(?:^|[^\\p{L}])${V_LINK} ?$`, 'iu').test(pre(m, t)));
  // register : a text for the exam, not a message
  r('registre', "(?:j'|c'|(?:je|tu|il|elle|on|nous|vous|ils|elles|ça|cela) )(?:(?:me|te|se|le|la|les|lui|leur|y|en) |[mtsl]')?\\p{L}+ (pas|jamais|rien)", 'Falta « ne »: por escrito, la negación tiene dos partes.', m => { const [, s, x] = /^(j'|c'|\p{L}+ )(.*)$/iu.exec(m[2]) || [], v = /^(?:[aeéêiouy]|h[aé])/i.test(x || ''); return x ? (/^j'/i.test(s) ? 'je ' : /^c'/i.test(s) ? 'ce ' : s) + (v ? 'n’' : 'ne ') + x : ''; }, (m, t) => !/ (?:ne|n) /i.test(m[2]) && !/^(?:il|elle|on) (?:ni|si|et|ou) /i.test(m[2]) && !/^ (?:(?:à|après) pas|mal(?!\p{L}))/iu.test(post(m, t)) && !(/jamais$/i.test(m[2]) && /(?:^|[^\p{L}])(?:que |qu'|si |s'|comme )(?:nous |vous )?$/iu.test(pre(m, t))) && !/(?:^|[^\p{L}])ne $/iu.test(pre(m, t)));
  r('registre', '(?:personne|rien) (?:veut|peut|est|a|va|fait|sait|doit|vient|parle|comprend|change|marche|semble|reste|devrait|pourrait)', 'Falta « ne »: « personne ne veut », « rien ne change ».', m => m[2].replace(/ /, /^[aeéiou]/i.test(m[2].split(' ')[1]) ? ' n’' : ' ne '), (m, t) => !/^rien fait$/i.test(m[2]) && /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:que |qu'|si |mais |et |car |quand |où |presque |donc ))$/iu.test(pre(m, t)));
  r('registre', "c'est (?:les|des)", 'En un texto cuidado: « ce sont ».', m => 'ce sont ' + m[2].slice(-3));
  r('registre', 'malgré que', 'Muy criticado: mejor « bien que » + subjuntivo.', () => 'bien que');
  r('registre', "(aucune?)((?: \\p{L}+)?) (est|a|ont|sont|peut|veut|fait|va|doit|sait|vient|était|avait|sera|existe|semble)", 'Falta « ne »: « aucun n’est venu ».', m => m[3] + m[4] + (/^[aeéê]/i.test(m[5]) ? ' n’' : ' ne ') + m[5], (m, t) => /(?:^|[.;:!?,(\n]\s*|(?:^|[^\p{L}])(?:que |qu'|si |mais |et |car |quand |où ))$/iu.test(pre(m, t)) && (!m[4] || VLEX.by && lex(low(m[4].trim())).some(a => a.c === 'N')));
  r('calque', "(?:ne |n')(?:(?:me|te|se|le|la|les|lui|leur|y|en|nous|vous) |[mtsl]')*(\\p{L}+) pas ((?:(?!plus|sans|que|si|comme|de|ou|et|car|mais|pour)\\p{L}+ )?)(rien|aucune?|personne|jamais|nulle part)", 'Con « rien, aucun, personne, jamais » no va « pas »: una sola negación.', m => m[2].replace(/ pas /i, ' '), (m, t) => !/^(?:est|était|sera|serait|sont|étaient|soit|dit|dis)$/i.test(m[3]) && !/^ (?:que|qu|faire|dire|moins)/i.test(post(m, t)));
  // letters that French does not have
  r('orthographe', new RegExp('(^|[^\\p{L}])(\\p{L}*[áíóúñÁÍÓÚÑ]\\p{L}*|[¿¡])', 'gu'), 'Letra o signo que no existe en francés.', m => /[¿¡]/.test(m[2]) ? '' : (VLEX.by && vSuggest(low(m[2]))) || m[2].replace(/á/g, 'à').replace(/í/g, 'i').replace(/ó/g, 'o').replace(/ú/g, 'u').replace(/ñ/g, 'gn'), m => !/^\p{Lu}/u.test(m[2]), true);
  r('accord', 'le gens', '« gens » es plural: « les gens ».', () => 'les gens', null, true);
  r('genre', '(?:la|une|cette|ma|ta|sa) musée', '« musée » es masculino.', m => ({ la: 'le', une: 'un', cette: 'ce', ma: 'mon', ta: 'ton', sa: 'son' })[low(m[2].split(' ')[0])] + ' musée', null, true);
  r('genre', '(?:un|le|ce|du|au) période', '« période » es femenino.', m => ({ un: 'une', le: 'la', ce: 'cette', du: 'de la', au: 'à la' })[low(m[2].split(' ')[0])] + ' période', null, true);
  r('genre', va("(le fin)(?= (?:du|de la|de l'|des|de l[ea]|de mon|de ma|de son|de sa|de ce|de cette|d'une?) )"), '« fin » (el final) es femenino.', () => 'la fin', (m, t) => !/^ du fin/i.test(post(m, t)), true);
  r('article', '(cet) (\\p{L}+)', 'Delante de consonante: « ce ».', m => 'ce ' + m[4], m => !new RegExp(`^${V_VOW}$`, 'iu').test(m[4]) && !/^[hy]/i.test(m[4]) && (!VLEX.by || lex(low(m[4])).some(a => a.c === 'N' || a.c === 'J')), true);
  r('calque', "(lui|leur) (ai|as|a|avons|avez|ont|avais|avait|avions|avaient) (vu|rencontré|connu|invité|aidé|écouté|regardé|attendu|cherché|remercié)(?= (?:hier|avant-hier|aujourd'hui|ce |cet |cette |à |aux? |dans |chez |en |sur |pour |avec |souvent|quand|plusieurs|la semaine|le (?:matin|soir|lundi|mardi|mercredi|jeudi|vendredi|samedi|dimanche))| *[.,;!?])", 'Este verbo va con objeto directo: « je l’ai vu », « je les ai vus ».', m => /^lui/i.test(m[2]) ? 'l’' + m[4] + ' ' + m[5] : 'les ' + m[4] + ' ' + m[5] + 's');
  r('calque', "(lui|leur) (aide|aides|aidons|aidez|aident|aider|aidait|aidaient|aidera|aideront)", '« aider » va con objeto directo: « je l’aide », « je les aide ».', m => (/^lui/i.test(m[2]) ? 'l’' : 'les ') + m[4], (m, t) => /(?:^|[^\p{L}])(?:je|tu|il|elle|on|nous|vous|ils|elles|ne|pour|de|à|qui|peut|peux|doit|dois|veut|veux|vais|va|voudrais|pourrait) $/iu.test(pre(m, t)));
  r('lexique', 'la gente', '« La gente » es « les gens » (plural).', () => 'les gens', null, true);
  r('calque', '(?:raison|motif) par (?:laquelle|lequel)', '« La razón por la que » es « la raison pour laquelle ».', m => m[2].replace(/ par /i, ' pour '));
  r('lexique', '(pero|porque|muy|también|entonces|además|sino(?!-)|cuando|donde|mucho|muchos|ahora|siempre)', 'Palabra española.', null, null, true);
  return R;
})();
const V_CONJ = va("(?:bien qu|quoiqu|pour qu|afin qu|avant qu|jusqu'à ce qu|sans qu|à condition qu|pourvu qu|à moins qu|faut qu|faudrait qu|faudra qu|se peut qu|dommage qu|(?:est|semble|serait|paraît) (?:important|nécessaire|possible|essentiel|indispensable|normal|temps|rare|étonnant|préférable|regrettable|souhaitable|urgent|impossible) qu|(?:veux|voudrais|souhaite|doute|exige|crains|veut|souhaitent|veulent) qu)(?:e |')");
const V_CONJ2 = va("(?:je pense|je crois|je trouve|j'espère|je suppose|il me semble|il est (?:clair|évident|vrai|certain|probable|sûr)|je suis (?:sûre?|certaine?)|nous pensons|on pense|on sait|je sais) qu(?:e |')");
// connectors and vague words : when one comes back too often, others to choose from
const V_AGAIN = { mais: ['cependant', 'néanmoins', 'en revanche', 'or'], 'parce que': ['car', 'puisque', 'étant donné que', 'en raison de'], donc: ['par conséquent', 'c’est pourquoi', 'dès lors'], aussi: ['également', 'en outre', 'de plus'], beaucoup: ['de nombreux', 'nombre de', 'largement'], très: ['particulièrement', 'fort', 'extrêmement'], chose: ['un élément', 'un aspect', 'un phénomène'], choses: ['des éléments', 'des aspects', 'des phénomènes'], problème: ['une difficulté', 'un enjeu', 'un obstacle'], problèmes: ['des difficultés', 'des enjeux', 'des obstacles'], important: ['essentiel', 'majeur', 'déterminant'], importante: ['essentielle', 'majeure', 'déterminante'], gens: ['les citoyens', 'les individus', 'la population'], dire: ['affirmer', 'soutenir', 'souligner'], dit: ['affirme', 'soutient', 'souligne'], 'il y a': ['on constate', 'il existe', 'on trouve'] };
/* moods : after « bien que », « il faut que »… the subjunctive ; after « je pense que » the indicative ; no conditional after « si » */
const V_LONG = { "c'": 'ce ', "j'": 'je ', "n'": 'ne ', "s'": 'se ', "m'": 'me ', "t'": 'te ' }, V_SHORT = { ce: 'c’', je: 'j’', ne: 'n’', se: 's’', me: 'm’', te: 't’' };
function vMoods(t, T, flag) {
  for (const [re, wantSubj] of [[V_CONJ, true], [V_CONJ2, false]]) {
    re.lastIndex = 0; let m;
    while ((m = re.exec(t))) {
      const end = m.index + m[0].length, before = t.slice(0, m.index + m[1].length); re.lastIndex = Math.max(end - 1, m.index + 1);
      if (/^bien/i.test(m[2]) && /(?:ou|si|aussi|tellement|voi[ts]|voy\p{L}+|voir|vu|sai[ts]|sav\p{L}+|di[ts]|dire|croi[ts]|sens|sent|compris|compren\p{L}+|prouv\p{L}+|espèr\p{L}+|indiqu\p{L}+|confirm\p{L}+|expliqu\p{L}+|constat\p{L}+|semble|sûre?|pens\p{L}+|remarqu\p{L}+|eu|montre\p{L}*|dout\p{L}+|imagin\p{L}+|rappel\p{L}+|souv[ie]\p{L}+|reconna\p{L}+|adme[tt]\p{L}*|admis|avou\p{L}+|not\p{L}+|suppos\p{L}+|précis\p{L}+|enten\p{L}+|devin\p{L}+|assur\p{L}+|signifi\p{L}+|para[iî]\p{L}+|convaincue?s?|persuadée?s?) (?:très |fort )?$/iu.test(before)) continue;
      if (/^doute/i.test(m[2]) && /(?:me|te|se|sans|aucun|nul) $/i.test(before)) continue;
      const i0 = T.findIndex(x => x.a >= end); if (i0 < 0 || /^(?:si|s'|quand|lorsque|lorsqu'|comme)$/.test(T[i0].w)) continue;
      for (let i = i0; i < Math.min(i0 + 7, T.length); i++) {
        const x = T[i], p = T[i - 1] || V_NIL; if (x.p && !/^[«»"“”]$/.test(x.w) || /^(?:qui|qu'|que|dont|où|car|si|s'|quand|comme|parce|puisque|lorsque)$/.test(x.w) && i > i0) break;
        const fin = x.v.filter(y => /^[PIFSCJK]\d$/.test(y)); if (!fin.length || x.inv) continue;
        // a verb, not a noun or an adjective written the same way : alone in its class, or after its subject or its pronoun
        const led = V_SUJ[p.w] || /^(?:c'|ce|cela|ça)$/.test(p.w) || i > i0 && V_CLI.has(p.w) && !/^(?:le|la|les|l'|leur|en)$/.test(p.w) || x.w === 'soit' && p.n.length > 0; if ((x.n.length || x.j.length || x.o) && !led) { if (x.n.length && !V_DET[p.w] && p.w !== "l'") break; continue; }
        const subj = fin.some(y => /^[JK]/.test(y)), ind = fin.filter(y => /^[PIFSC]/.test(y));
        const put = (msg, f, more) => { const v = V_VOWEL.test(f), e = !f ? '' : /'$/.test(p.w) ? !v && V_LONG[p.w] : v && V_SHORT[p.w]; flag(e ? p.a : x.a, x.b, 'mode', msg, (e || '') + f + (f ? more || '' : '')); };   // (c’est → ce soit)
        if (!wantSubj && subj && !ind.length) put('Después de « penser, croire, espérer que… » en afirmativo va el indicativo.', vConj(x, +fin[0][1], 'P'));
        if (wantSubj && !subj) { const who = ind.map(y => +y[1]), f = vConj(x, who.includes(V_SUJ[p.w]) ? V_SUJ[p.w] : who.find(y => y === 3 || y === 6) || (T.slice(i0, i).some(y => y.n.length) ? 3 : who[0]), 'J'); put('Aquí se espera el subjuntivo.', f, ind.every(y => y[0] === 'I') ? ' (o « ait été, ait eu… »)' : ''); }
        break;
      }
    }
  }
  for (let i = 0; i < T.length - 2; i++) if (/^s[i']$/.test(T[i].w) && V_SUJ[T[i + 1].w]) {
    let j = i + 2; while (V_CLI.has((T[j] || V_NIL).w)) j++; const v = T[j] || V_NIL, who = V_SUJ[T[i + 1].w];
    if (v.fin.has(who) && v.v.every(y => /^C/.test(y)) && !/(?:sai[st]|sav\p{L}+|demand\p{L}*|ignor\p{L}*|voir|vérifi\p{L}*|question|dire|dit|comprendre|doute\p{L}*|important|peu|cherch\p{L}*|interrog\p{L}*|comme|examin\p{L}*|détermin\p{L}*|sach\p{L}*|étudi\p{L}*|évalu\p{L}*|précis\p{L}*|indiqu\p{L}*|hésit\p{L}*|réfléch\p{L}*|décid\p{L}*|juger|tester|établir|expliqu\p{L}*)[^.;:!?]{0,28}$/iu.test(t.slice(0, T[i].a)) && !(v.w === 'serait' && T[i + 1].w === 'il' && (/(?:^|[^\p{L}])même $/iu.test(t.slice(0, T[i].a)) || /^(?:excessif|exagéré|réducteur|faux|injuste|tentant|naïf|vain|illusoire|absurde|prématuré|abusif|hasardeux|malvenu|erroné)$/.test((T[j + 1] || V_NIL).w)))) flag(v.a, v.b, 'mode', 'Después de « si » (condición) no va el condicional, sino el imperfecto: « si j’avais », « s’il pouvait ».', vConj(v, who, 'I'));
  }
}
const V_START = W('quand comme aussi jamais selon alors après avant enfin parfois souvent encore chaque chacun certains certaines lorsque puisque quelquefois malgré étudiants hommes femmes'), V_NAME = W('javier dupuis noel riviere leger montaigne eden clement bouchet perret');
/* [{a, b, type, msg, fix, sure}] in the order of the text ; notes : remarks about the whole text */
/* an address (web, e-mail) is not made of words : a name of the same length takes its place */
const V_URL = /(?:https?:\/\/|www\.)[^\s»)]*[^\s»).,;:!?]|[\w.+-]+@[\w-]+(?:\.[\w-]+)+/gi;
function verifier(text) {
  const t = String(text || '').replace(V_URL, m => 'X'.repeat(m.length)).replace(/[’ʼ`´]/g, "'").replace(/[\u00a0\u202f]/g, ' '), out = [], notes = [];
  const add = (a, b, type, msg, fix, sure) => { fix = String(fix || '').replace(/'/g, '’'); if (/^\p{Lu}/u.test(t[a]) && /^\p{Ll}/u.test(fix)) fix = fix[0].toUpperCase() + fix.slice(1); out.push({ a, b, type, msg, fix, sure: !!sure }); };
  for (const R of V_RULES) {
    R.re.lastIndex = 0; let m;
    while ((m = R.re.exec(t))) {
      if (!m[0]) { R.re.lastIndex++; continue; }
      m.at = m.index + m[1].length; m.end = m.at + m[2].length;
      if (!R.test || R.test(m, t)) add(m.at, m.end, R.type, typeof R.msg === 'function' ? R.msg(m, t) : R.msg, R.fix ? R.fix(m, t) : '', R.sure);
      R.re.lastIndex = Math.max(m.at + 1, m.end - 2);
    }
  }
  if (VLEX.by) {
    const T = vTokens(t), once = {}; vMoods(t, T, add); vGrammar(T, add);
    // spelling : a word that is in no dictionary and in no text of the app
    T.forEach((x, i) => {
      if (x.p || x.num || x.w.length < 3 || once[x.w] || x.w.includes("'") || /^[\p{Lu}\d-]+$/u.test(x.s) && x.s.length > 1) return;
      const first = i === 0 || T[i - 1].p && T[i - 1].w !== ',' && T[i - 1].w !== '-'; if (x.up && !first) return;
      if (vKnown(x.w) || vKnown(x.base)) return;
      const ps = x.w.split('-'); if (ps.length > 1 && ps.every((y, k) => !y || vKnown(y) || k < ps.length - 1 && V_PRE.test(y))) return;
      const bad = ps.length > 1 ? ps.find(y => y && !vKnown(y)) : x.w, fix = /^[nv]otres$/.test(bad) && i && /^(?:les|des|aux)$/.test(T[i - 1].w) ? bad.replace('o', 'ô') : vSuggest(bad);
      // with a capital at the start of a sentence it may well be a name : only what looks like a frequent word
      if (x.up && !V_KNOWN[bad]) {
        const n = fix && lexRaw(fix).length ? checkData().forms.get(fix) || 0 : -1;
        if (n < 0 || V_NAME.has(bad) || !(/ment$/.test(fix) || V_START.has(fix) || (noDia(fix) === noDia(bad) ? n : n > 7 && Math.min(bad.length, fix.length) > 5))) return;
      }
      once[x.w] = 1; const a = x.a + x.w.indexOf(bad); add(a, a + bad.length, fix && noDia(fix) === noDia(bad) ? 'accent' : 'orthographe', fix ? '¿Querías escribir esta palabra?' : 'No está en el diccionario: revísala.', fix);
    });
  } else notes.push('El diccionario no se pudo abrir: esta vez no se revisaron la ortografía ni las concordancias.');
  // remarks about the whole text
  const n = countWords(t), low = ' ' + t.toLowerCase().replace(/\s+/g, ' ') + ' ';
  const ca = (t.match(/(?:^|[^\p{L}])ça(?!\p{L})/giu) || []).length; if (ca) notes.push(`« ça » aparece ${ca} ${ca > 1 ? 'veces' : 'vez'}: en un texto formal, « cela ».`);
  for (const [k, alt] of Object.entries(V_AGAIN)) {
    const c = (low.match(new RegExp(`[^\\p{L}]${k}(?!\\p{L})`, 'gu')) || []).length;
    if (c >= 3 && c > n / 70) notes.push(`« ${k} » aparece ${c} veces. Para variar: ${alt.join(', ')}.`);
  }
  const long = phrasesOf(text).filter(s => countWords(s.s) > 45); if (long.length) notes.push(`${long.length > 1 ? long.length + ' frases pasan' : 'Una frase pasa'} de 45 palabras. Empieza por « ${long[0].s.split(' ').slice(0, 5).join(' ')}… »: ¿se puede cortar en dos?`);
  if (n > 150 && !/\n/.test(String(text).trim())) notes.push('El texto es un solo bloque: sepáralo en párrafos (introducción, una idea por párrafo, conclusión).');
  const sp = (String(text).match(/[\p{L}\p{N}»)][;!?](?=\s|$)|[\p{L}»)]:(?=\s|$)/gu) || []).length; if (sp) notes.push(`En francés va un espacio antes de « ; : ! ? » (falta en ${sp} ${sp > 1 ? 'lugares' : 'lugar'}).`);
  // one remark per place : the sure one first, then the longest
  out.sort((a, b) => a.a - b.a || b.sure - a.sure || (b.b - b.a) - (a.b - a.a));
  const kept = []; for (const o of out) { const l = kept.find(k => k.a < o.b && k.b > o.a); if (!l) kept.push(o); else if (o.sure && !l.sure) kept[kept.indexOf(l)] = o; }
  return { list: kept, notes };
}

/* ---- the correction by Claude ---- */
const verOf = sent => Math.floor(hash01(sent.map(x => x.s).join('\n')) * 4294967296).toString(36);
const ECRIRE = 'bonjour-ecrire', PART_WORDS = 330;
const CRITERES = ['Réalisation de la tâche', 'Cohérence et cohésion', 'Adéquation au genre et au lecteur', 'Lexique', 'Morphosyntaxe'];
const numbered = (sent, idx) => idx.map((i, k) => (k && sent[i].p !== sent[idx[k - 1]].p ? '\n' : '') + `[${i + 1}] ${sent[i].s}`).join('\n');
/* what : 'all' (a text of normal length), 'part' (some sentences of a long one : the mistakes only), 'grid' (the whole
   long text : the marks and the advice only) */
const MODEL_C = 'la phrase 2 entière, corrigée'; // the example of the request : it says whether a pasted text is the request itself
function correctionPrompt(w, idx, what) {
  const docs = docsOf(w), pts = pointsOf(w), words = (w.mots || []).map(m => m.fr || m).filter(Boolean), chat = !S.sample;
  const ref = pts.length ? `Éléments clés attendus (des documents que la personne a lus) :\n${pts.map((p, i) => `${i + 1}. ${p}`).join('\n')}`
    : docs.length && what !== 'part' ? `Document${docs.length > 1 ? 's' : ''} de référence :\n${docs.map((d, i) => `--- ${i + 1}. ${d.title}\n${String(d.text).slice(0, Math.floor(12000 / docs.length))}`).join('\n')}` : '';
  const shape = [`"app":"${ECRIRE}"`, `"id":"${w.id}~${verOf(w.sent)}"`];
  if (what !== 'grid') shape.push(`"phrases":[{"n":2,"c":"${MODEL_C}","errors":[{"wrong":"extrait fautif copié tel quel","right":"ce qu’il faut écrire à la place","type":"genre","hint":"pista breve","why":"regla breve"}]}]`);
  if (what !== 'part') shape.push(`"grille":[${CRITERES.map(c => `{"critere":"${c}","note":0,"comment":"una frase"}`).join(',')}]`, '"niveau":"B2"', '"bilan":"dos o tres frases"', '"reussi":["…"]', '"objectifs":["…"]', '"mieux":[{"n":4,"v":"version plus riche d’une phrase déjà correcte","why":"qué mejora"}]', ...(pts.length ? ['"points":[1,3]'] : []));
  return `Tu es professeur de français langue étrangère et examinateur du DALF. La personne qui a écrit ce texte est hispanophone ; elle a un niveau B2 et vise le C1, puis le C2, à l’écrit.

TÂCHE : ${kindName(w)}${w.title ? ` — « ${w.title} »` : ''} (niveau visé : ${w.level || 'C1'}${goalText(w) ? ' ; longueur demandée : ' + goalText(w) : ''})
${w.consigne ? 'Consigne : ' + w.consigne + '\n' : ''}${words.length && ['mots', 'paquet'].includes(w.kind) ? 'Mots à employer : ' + words.join(', ') + '\n' : ''}${ref ? ref + '\n' : ''}
TEXTE (phrases numérotées${what === 'part' ? ' ; extrait d’un texte plus long' : ''}) :
${numbered(w.sent, idx)}

${what === 'grid' ? 'Les fautes de langue ont déjà été relevées à part : ne les énumère pas.' : `CORRECTION, phrase par phrase :
- Relève toutes les vraies erreurs : genre, accords, conjugaison, temps et modes, prépositions, articles, pronoms, orthographe, accents, ponctuation, construction, mots mal choisis, faux amis et calques de l’espagnol, registre trop familier, enchaînement illogique.
- N’invente aucune erreur et ne signale pas un choix simplement différent du tien. Change le moins possible : garde les idées et le style.
- N’inclus que les phrases qui contiennent au moins une erreur, avec leur numéro. « c » est la phrase entière corrigée ; « wrong » est copié exactement du texte.
- « type » : un seul parmi ${Object.keys(ERR).join(', ')}.
- « hint » : en español, una pista que ayude a encontrar la corrección SIN darla. « why » : en español, la regla en una o dos frases.`}
${what === 'part' ? '' : `
ÉVALUATION de l’ensemble, comme au DALF ${w.level || 'C1'} et sans complaisance :
- « grille » : les cinq critères, chacun noté de 0 à 5 (demi-points possibles), con un comentario de una frase en español.
- « niveau » : le niveau que ce texte montre (B1, B1+, B2, B2+, C1, C1+, C2). « bilan », « reussi » (dos o tres logros) y « objectifs » (dos o tres metas concretas para el próximo texto) : en español.
- « mieux » : trois phrases au plus, déjà correctes, dans une version plus riche ou plus idiomatique ; « why » en español.${pts.length ? '\n- « points » : les numéros des éléments clés présents dans le texte.' : ''}
`}
Réponds UNIQUEMENT avec un objet JSON valide${chat ? ', dans un seul bloc de code' : ''}, sans texte autour. À l’intérieur des valeurs, n’emploie jamais de guillemets droits ("), seulement « ». Forme :
{${shape.join(',\n ')}}`;
}
/* the answer pasted from a chat : the JSON may come with a sentence or a code fence around it */
function parseCorrection(text) {
  // when the request was copied together with the answer, the answer is the last one
  const s = String(text || ''), k = s.lastIndexOf('"app"'), a = k < 0 ? s.indexOf('{') : s.lastIndexOf('{', k), b = s.lastIndexOf('}'); if (a < 0 || b <= a) return null;
  let j = s.slice(a, b + 1); if (!j.includes('"')) j = j.replace(/[“”„]/g, '"');
  // words with braces after the answer : stop at the brace that closes it
  let end = -1; for (let i = 0, depth = 0, str = false; i < j.length && end < 0; i++) { const c = j[i]; if (str) { if (c === '\\') i++; else if (c === '"') str = false; } else if (c === '"') str = true; else if (c === '{') depth++; else if (c === '}' && !--depth) end = i; }
  if (end > 0 && end < j.length - 1) try { const d = JSON.parse(j.slice(0, end + 1).replace(/[\u0000-\u001f\u00a0]+/g, ' ').replace(/,\s*([}\]])/g, '$1')); if (d && typeof d === 'object') return d; } catch { }
  const f = j.replace(/[\u0000-\u001f\u00a0]+/g, ' ').replace(/,\s*([}\]])/g, '$1');
  for (const x of [j, j.replace(/,\s*([}\]])/g, '$1'), f, f.replace(/("\w+"\s*:\s*")(.*?)"(?=\s*(?:,\s*"\w+"\s*:|[}\]]))/g, (_, k, v) => k + v.replace(/\\?"/g, '\\"') + '"')]) try { const d = JSON.parse(x); if (d && typeof d === 'object') return d; } catch { }
  return null;
}
/* every field checked : numbers of real sentences, known kinds, sizes ; null when there is nothing to use */
function cleanCorrection(d, sent) {
  if (!d || typeof d !== 'object' || !Array.isArray(sent)) return null;
  const arr = a => Array.isArray(a) ? a : [], one = (v, n) => str(v, n).trim(), list = (a, k, n) => arr(a).map(x => one(x, n)).filter(Boolean).slice(0, k), ph = [];
  for (const x of arr(d.phrases)) {
    const n = Number(x && x.n) - 1; if (!sent[n] || ph.some(y => y.n === n)) continue;
    const c = one(x.c, 3000); if (!c || sentKey(c, true) === sentKey(sent[n].s, true)) continue;
    const errors = arr(x.errors).filter(e => e && typeof e === 'object').slice(0, 15).map(e => ({ wrong: one(e.wrong, 300), right: one(e.right, 300), type: errType(e.type), hint: one(e.hint, 400), why: one(e.why, 600) }));
    ph.push({ n, c, errors: errors.length ? errors : [{ wrong: '', right: '', type: 'syntaxe', hint: '', why: '' }] });
  }
  const r = {
    phrases: ph.sort((a, b) => a.n - b.n), niveau: one(d.niveau, 12), bilan: one(d.bilan, 1500), reussi: list(d.reussi, 4, 400), objectifs: list(d.objectifs, 4, 400),
    grille: arr(d.grille).slice(0, 6).filter(g => g && one(g.critere, 80)).map(g => ({ critere: one(g.critere, 80), note: Math.max(0, Math.min(5, Math.round((Number(g.note) || 0) * 2) / 2)), comment: one(g.comment, 500) })),
    mieux: arr(d.mieux).filter(m => m && sent[Number(m.n) - 1] && one(m.v, 1500)).slice(0, 4).map(m => ({ n: Number(m.n) - 1, v: one(m.v, 1500), why: one(m.why, 500) })),
    points: arr(d.points).map(Number).filter(n => Number.isInteger(n) && n > 0 && n < 40),
  };
  return r.phrases.length || r.grille.length || r.bilan ? r : null;
}
/* the text is ready to be corrected : its sentences are numbered once and for all (the correction refers to them) */
function freezeText(w) {
  w.sent = phrasesOf(w.text); w.words = countWords(w.text);
  if (w.words > (w.counted || 0)) { addVol('w', w.words - (w.counted || 0)); w.counted = w.words; }
}
/* the text that was sent : the answer names it ; if it does not, the one where the words it corrects are found */
function askedOf(w, d, v) {
  const all = w.asked || {}, ph = Array.isArray(d.phrases) ? d.phrases : []; if (all[v]) return all[v];
  const hits = l => ph.filter(p => { const s = l && l[Number(p && p.n) - 1]; return s && Array.isArray(p.errors) && p.errors.some(e => e && e.wrong && s.s.includes(e.wrong)); }).length;
  return [w.sent, ...Object.values(all)].reduce((a, l) => hits(l) > hits(a) ? l : a);
}
function applyCorrection(w, d, asked = w.sent) {
  // the text may have changed since the request : each correction goes to the same sentence in the text of now
  freezeText(w);
  const at = x => { const i = Number(x && x.n) - 1, s = asked[i]; return !s ? 0 : w.sent[i] && w.sent[i].s === s.s ? i + 1 : w.sent.findIndex(y => y.s === s.s) + 1; };
  d = Object.assign({}, d); for (const k of ['phrases', 'mieux']) if (Array.isArray(d[k])) d[k] = d[k].map(x => Object.assign({}, x, { n: at(x) }));
  if (Array.isArray(d.phrases) && d.phrases.length && !d.phrases.some(x => x.n)) return false;
  const cor = cleanCorrection(d, w.sent); if (!cor) return false; delete w.asked;
  const plus = w.sent.filter(x => !asked.some(y => y.s === x.s)).length; if (plus) cor.plus = plus;
  const types = {}; let n = 0; for (const p of cor.phrases) for (const e of p.errors) { types[e.type] = (types[e.type] || 0) + 1; n++; }
  w.cor = cor; w.try = {}; w.status = 'corrige';
  // the figures of the chart : those of the first correction, kept even if the text is deleted later
  if (!w.log) w.log = { at: Date.now(), words: countWords(w.sent.map(x => x.s).join(' ')), n, types, kind: w.kind, note: cor.grille.length ? cor.grille.reduce((a, g) => a + g.note, 0) / cor.grille.length * 5 : null };
  saveDoc('writings', w); touch(3);
  // each sentence goes to « Mes erreurs » at once, for tomorrow ; repairing it now sends it further
  for (const p of cor.phrases) saveDoc('errs', { id: `e_${w.id}_${p.n}`, s: w.sent[p.n].s, c: p.c, errors: p.errors, from: { w: w.id, t: w.title || kindName(w) }, added: Date.now(), srs: redo(null, false) });
  return true;
}
/* Claude version : one request for a text of normal length ; a long one goes in parts of about 330 words, then the whole
   for the marks. The parts already corrected are kept if a request fails, so that trying again does not pay for them twice */
const DONE_PARTS = new Map(), ASKING = new Map();
async function askCorrection(w, say) {
  const all = w.sent.map((_, i) => i), parts = [[]]; let n = 0;
  for (const i of all) { const c = countWords(w.sent[i].s); if (n + c > PART_WORDS && parts[parts.length - 1].length) { parts.push([]); n = 0; } parts[parts.length - 1].push(i); n += c; }
  const ask = async (key, prompt) => { if (!DONE_PARTS.has(key)) { const d = await S.sample.json(prompt, { cache: false }); if (!d || typeof d !== 'object') throw { code: 'invalid_json' }; DONE_PARTS.set(key, d); } return DONE_PARTS.get(key); };
  const base = w.id + '|' + hash01(w.sent.map(x => x.s).join(' ')) + '|';
  if (parts.length === 1 || countWords(w.text) <= PART_WORDS * 1.3) { say('Claude lit ton texte et le corrige…'); return ask(base + 'all', correctionPrompt(w, all, 'all')); }
  const phrases = [];
  for (const [k, p] of parts.entries()) { say(`Claude corrige la partie ${k + 1} sur ${parts.length}…`); const d = await ask(base + k, correctionPrompt(w, p, 'part')); if (!Array.isArray(d.phrases)) { DONE_PARTS.delete(base + k); throw { code: 'invalid_json' }; } phrases.push(...d.phrases); }
  say('Claude évalue l’ensemble…');
  return Object.assign({}, await ask(base + 'grid', correctionPrompt(w, all, 'grid')), { phrases });
}

/* ---- pages of the workshop ---- */
const fold = (title, html, open, id) => `<details class="fold"${open ? ' open' : ''}${id ? ` id="${id}"` : ''}><summary>${title}</summary><div class="in">${html}</div></details>`;
const paraHtml = (R, t) => String(t || '').split(/\n+/).filter(p => p.trim()).map(p => `<p>${tapHtml(R, p.trim())}</p>`).join('');
const num1 = x => (Math.round(x * 10) / 10).toFixed(1).replace('.', ',');
const plural = (n, w) => `${n} ${w}${n > 1 ? 's' : ''}`;
/* the sentence with its wrong extracts marked */
function markErrors(s, errors, c) {
  const gone = c ? diffOps(s, c).filter(x => x[0] === '-').map(x => x[1].a) : [];   // where the correction changes the sentence
  const low = plain(s).toLowerCase() === s.toLowerCase() ? s.toLowerCase() : s.replace(/[’ʼ]/g, "'").toLowerCase(), spans = [];
  for (const e of errors) {
    const x = String(e.wrong || '').replace(/[’ʼ]/g, "'").toLowerCase(); if (!x) continue;
    let i = low.length === s.length ? low.indexOf(x) : -1;
    // the extract as a whole word first (« la » inside « place » is not it), and not twice the same place
    const free = []; for (let k = i; k >= 0; k = low.indexOf(x, k + 1)) if (!/[\p{L}\p{N}]/u.test((low[k - 1] || ' ') + (low[k + x.length] || ' ')) && !spans.some(sp => sp[0] < k + x.length && sp[1] > k)) free.push(k);
    if (free.length) i = free.find(k => gone.some(g => g >= k && g < k + x.length)) ?? free[0];
    if (i >= 0 && !spans.some(sp => sp[0] < i + x.length && sp[1] > i)) spans.push([i, i + x.length]);
  }
  spans.sort((a, b) => a[0] - b[0]); let out = '', at = 0;
  for (const [a, b] of spans) { out += esc(s.slice(at, a)) + `<mark class="err">${esc(s.slice(a, b))}</mark>`; at = b; }
  return out + esc(s.slice(at));
}
const errLine = e => `<div class="eline"><span class="tag red">${esc(ERR[e.type] || e.type)}</span>${e.wrong || e.right ? ` <span class="diff">${e.wrong ? `<del>${esc(e.wrong)}</del>` : ''}${e.right ? ` <ins>${esc(e.right)}</ins>` : ''}</span>` : ''}${e.why ? `<div class="muted small">${esc(e.why)}</div>` : ''}</div>`;
/* a field grows with what is written */
const autoGrow = ta => { const f = () => { ta.style.height = 'auto'; ta.style.height = ta.scrollHeight + 4 + 'px'; }; f(); ta.addEventListener('input', f); return f; };
/* one sentence to repair, with help : the kinds of mistakes, clues in Spanish, what is already right. blind : in the
   notebook the wrong words are not marked until a clue is asked. done(ok) when the learner goes on */
function fixSentence(root, o, done) {
  const n = {}; for (const e of o.errors) n[e.type] = (n[e.type] || 0) + 1;
  let shown = 0, over = false;
  root.innerHTML = `${o.top || ''}${o.before ? `<p class="before">${esc(o.before)}</p>` : ''}
    <p class="qtext" id="fxS" style="margin-bottom:10px">${o.blind ? esc(o.s) : markErrors(o.s, o.errors, o.c)}</p>
    <div class="row" style="gap:6px;margin-bottom:12px">${Object.entries(n).map(([k, v]) => `<span class="tag red">${esc(ERR[k] || k)}${v > 1 ? ' × ' + v : ''}</span>`).join('')}</div>
    <div class="field"><label for="fxT">Corrige-la ici</label><textarea id="fxT" lang="fr" spellcheck="false" class="lined" style="min-height:112px">${esc(o.s)}</textarea></div>
    <div id="fxH"></div>
    <div class="row" id="fxB"><button class="btn small" id="fxHint">Indice</button><button class="btn small ghost" id="fxShow">Voir la correction</button><button class="btn primary grow" id="fxGo">Vérifier</button></div>
    <div id="fxR"></div>`;
  const ta = $('#fxT', root), help = $('#fxH', root); autoGrow(ta);
  ta.addEventListener('keydown', e => { if (e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); check(); } });
  const hint = () => {
    if (!shown && o.blind) $('#fxS', root).innerHTML = markErrors(o.s, o.errors, o.c);
    const e = o.errors[shown++]; if (!e) return;
    help.insertAdjacentHTML('beforeend', `<p class="small hintline"><b>${esc(ERR[e.type] || '')}</b> · ${esc(e.hint || (e.wrong ? 'Mira esta parte: « ' + e.wrong + ' ».' : 'Compara el orden y la forma de las palabras.'))}</p>`);
    if (shown >= o.errors.length) $('#fxHint', root).disabled = true;
  };
  const end = (ok, given, note) => {
    if (over) return; over = true; touch();
    ta.disabled = true; $('#fxB', root).hidden = true; help.innerHTML = '';
    const tried = !ok && sentKey(given, true) !== sentKey(o.s, true);
    $('#fxR', root).innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><div class="kicker" style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'Juste' : 'La correction'}${note ? ' · ' + esc(note) : ''}</div>
      <div class="full diff">${diffHtml(ok ? o.s : given, o.c)}</div>${o.errors.map(errLine).join('')}</div>
      <div class="row" style="margin-top:12px">${tried ? '<button class="btn small" id="fxMine">Ma version est juste aussi</button>' : ''}<button class="btn primary grow" id="fxNext">Continuer</button></div>`;
    $('#fxNext', root).onclick = () => done(ok, shown > 0); $('#fxNext', root).focus();
    $('#fxMine', root)?.addEventListener('click', () => done(true));
  };
  const check = () => {
    const v = ta.value.trim(); if (!v || over) return;
    const r = compareTo(v, [o.c], true);
    if (r === 'same' || (r === 'virgule' && sentKey(v, true) !== sentKey(o.s, true) && !o.errors.some(e => e.type === 'ponctuation'))) { end(true, v, r === 'virgule' ? 'regarde la virgule' : ''); return; }
    if (sentKey(v, true) === sentKey(o.s, true)) { $('#fxR', root).innerHTML = `<p class="hint">Tu n’as encore rien changé : corrige ${o.blind && !shown ? 'la phrase' : 'les mots marqués'}, ou demande un indice.</p>`; return; }
    // which mistakes are repaired : their right words are all there, at their place
    // each word of the correction : is it there, with nothing left to take out before it ? (now : what was typed ; was : the first version)
    const state = a => { const l = []; let cut = false; for (const [op, x] of diffOps(a, o.c)) if (op === '-') cut = true; else { l.push({ k: x.k.toLowerCase(), ok: op === '=' && !cut }); cut = false; } return l; };
    const now = state(v), was = state(o.s), left = diffOps(v, o.c).filter(x => x[0] === '-').map(x => x[1].k);
    const fixed = e => {
      const k = diffToks(e.right).map(x => x.k.toLowerCase()); if (!k.length) return !diffToks(e.wrong).some(x => left.includes(x.k));
      const gone = diffToks(e.wrong).filter(x => !k.includes(x.k.toLowerCase())); if (gone.length && gone.every(x => left.includes(x.k))) return false; // still written
      const at = now.map((_, i) => i).filter(i => k.every((x, j) => now[i + j] && now[i + j].k === x)), i = at.find(i => was.slice(i, i + k.length).some(x => !x.ok)) ?? at[0];
      return i != null && now.slice(i, i + k.length).every(x => x.ok);
    };
    const st = o.errors.map(e => [e, fixed(e)]), rest = st.filter(x => !x[1]).length;
    $('#fxR', root).innerHTML = `<div class="fb ko"><div class="kicker">${rest ? 'Pas encore' : 'Presque : les fautes marquées sont corrigées'}</div>${st.map(([e, ok]) => `<div class="small" style="margin:4px 0"><b style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓' : '✗'}</b> ${esc(ERR[e.type] || '')}${ok ? '' : e.hint ? ' · ' + esc(e.hint) : ''}</div>`).join('')}<p class="small muted" style="margin:6px 0 0">${rest ? 'Essaie encore, ou regarde la correction.' : 'Ta phrase s’écarte encore un peu de la correction : compare.'}</p></div>`;
  };
  $('#fxHint', root).onclick = hint; $('#fxShow', root).onclick = () => end(false, ta.value.trim() || o.s); $('#fxGo', root).onclick = check;
}
/* the sentences of the notebook that are due (or a choice of them), one after the other */
function startErrors(list) {
  const q = (list || sentenceDue()).slice(0, 20); if (!q.length) { toast('Aucune phrase à réécrire aujourd’hui'); return; }
  let i = 0, good = 0;
  openPage('Mes erreurs', root => {
    const draw = () => {
      if (i >= q.length) {
        root.innerHTML = `<div class="hero"><div class="kicker">Résultat</div><div class="big">${good}<small>/ ${q.length}</small></div><p class="lead">${good === q.length ? 'Tout est juste : ces phrases reviendront plus tard.' : 'Les phrases ratées reviennent demain, les autres plus tard.'}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="fin">Fermer</button></div></div>`;
        $('#fin', root).onclick = closePage; return;
      }
      const e = S.errs[q[i].id]; if (!e || e.deleted) { i++; draw(); return; }
      fixSentence(root, { s: e.s, c: e.c, errors: e.errors || [], blind: true, top: `<div class="progress"><i style="width:${Math.round(100 * i / q.length)}%"></i></div><div class="kicker">Ta phrase, à réécrire sans faute · ${i + 1}/${q.length}</div>` }, ok => {
        const n = clone(e); if (!ok || isDue(n.srs)) { n.srs = redo(n.srs, ok); saveDoc('errs', n); } if (ok) good++; i++; draw(); $('#pbody').scrollTop = 0;
      });
    };
    draw();
  });
}

/* a writing opens where it was left : the draft, the sentences to repair, or the corrected text */
function openWriting(w0) {
  openPage(kindName(w0), (root, tools) => {
    const w = S.writings[w0.id] && !S.writings[w0.id].deleted ? S.writings[w0.id] : w0;
    if (w.status === 'brouillon' || !w.cor) editPage(root, tools, w); else if (w.cor.phrases.some(p => !(w.try || {})[p.n])) repairPage(root, w); else resultPage(root, w);
  });
}
const redraw = () => { const y = PAGES.length; showPage(); return y; };
function delWriting(w) {
  // the figures stay for the charts, the text goes ; its sentences stay in « Mes erreurs »
  if (S.writings[w.id]) saveDoc('writings', Object.assign({ id: w.id, deleted: true }, w.log ? { log: w.log } : {}));
  closePage(); toast('Texte supprimé');
}
const sureBtn = (b, fn) => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer la suppression'; return; } fn(); };
/* the words to use, found in the text (inflected forms too) */
function usesWord(text, m) {
  const t = ' ' + norm(text).replace(/[^\p{L}\p{N}']+/gu, ' ') + ' ', b = norm(stripPart(stripSe(stripArt(String(m.fr || m).replace(/\(.*?\)|…/g, ' '))))).replace(/[^\p{L}\p{N}']+/gu, ' ').trim();
  if (!b) return false; if (t.includes(' ' + b + ' ') || t.includes("'" + b + ' ')) return true;
  const key = b.split(' ').sort((x, y) => y.length - x.length)[0], pos = m.pos || (b.includes(' ') ? 'v.' : '');
  const forms = new Set([...formsFor(key, key, pos), ...formsFor(key, key, 'n.'), key.slice(0, Math.max(4, key.length - 2))].filter(f => f.length > 2)), stem = key.slice(0, Math.max(4, key.length - 2));
  return t.split(/[ ']/).some(x => forms.has(x) || (stem.length >= 5 && x.startsWith(stem)));
}
function editPage(root, tools, w) {
  const R = tapCtx(w.title || ''), docs = docsOf(w), exam = w.exam && S.state.exam && S.state.exam.id === w.exam && !S.state.exam.end ? S.state.exam : null;
  const mots = w.mots || [], target = ['mots', 'paquet'].includes(w.kind), arg = S.deckById.argumenter;
  const top = exam ? [] : errorCounts(6).slice(0, 3), ex = k => { const e = alive('errs').filter(e => (e.errors || []).some(x => x.type === k && x.wrong && x.right)).sort((a, b) => b.added - a.added)[0]; return e ? e.errors.find(x => x.type === k && x.wrong && x.right) : null; };
  tools.innerHTML = `${exam ? '<span class="wcount" id="wLeft"></span>' : ''}<span class="wcount" id="wCount" aria-live="off"></span>`;
  const send = S.sample ? `<button class="btn primary grow" id="wAsk">Corriger avec Claude</button>` : `<button class="btn primary grow" id="wAsk">Faire corriger</button>`;
  root.innerHTML = `<div class="row" style="gap:6px"><span class="tag">${esc(kindName(w))}</span>${w.kind === 'libre' || w.kind === 'mots' ? '' : `<span class="tag red">${esc(w.level || 'C1')}</span>`}${goalText(w) ? `<span class="muted small">${esc(goalText(w))}</span>` : ''}</div>
    ${w.kind === 'libre' ? `<div class="field"><label for="wTitle">Titre</label><input type="text" id="wTitle" value="${esc(w.title || '')}" placeholder="Ex. : Ma journée à Fontainebleau"></div>` : `<h1 style="font-size:24px;margin-top:10px">${tapHtml(R, w.title || '')}</h1>`}
    ${w.consigne ? `<div class="consigne">${paraHtml(R, w.consigne)}</div>` : ''}
    ${docs.length ? `<h2>${docs.length > 1 ? 'Les documents' : 'Le texte'}</h2>${docs.map((d, i) => fold(`${docs.length > 1 ? `<span class="muted">${i + 1}</span> ` : ''}${esc(typo(d.title))}${d.type ? ` <span class="muted small" style="font-weight:500">· ${esc(d.type)}</span>` : ''}`, `<div class="doc">${paraHtml(R, d.text)}</div>`)).join('')}` : ''}
    ${top.length ? fold('Avant d’écrire : tes erreurs les plus fréquentes', `<ul class="plain">${top.map(([k, v]) => { const e = ex(k); return `<li><b>${esc(ERR[k])}</b> <span class="muted small">(${v} dans tes derniers textes)</span>${e ? `<div class="small diff"><del>${esc(e.wrong)}</del> <ins>${esc(e.right)}</ins></div>` : ''}</li>`; }).join('')}</ul>`, !w.text) : ''}
    ${!exam && (w.pistes || []).length ? fold('Des pistes', `<ul class="plain">${w.pistes.map(p => `<li>${tapHtml(R, p)}</li>`).join('')}</ul>`) : ''}
    ${!exam && mots.length && !target ? fold('Des expressions pour ce sujet', `<div class="chips wrapc">${mots.map(m => `<button class="chip" data-ins="${esc(m.fr || m)}">${esc(m.fr || m)}</button>`).join('')}</div><p class="hint" style="margin:0">Touche une expression pour l’ajouter à ton texte.</p>`) : ''}
    ${!exam && arg && !target ? fold('Des expressions pour argumenter', deckTags(arg).map(tg => `<div class="tiny muted" style="font-weight:700;margin:8px 0 4px">${esc(tg[0].toUpperCase() + tg.slice(1))}</div><div class="chips wrapc">${arg.cards.filter(c => c.tag === tg).map(c => `<button class="chip" data-ins="${esc(c.fr)}" title="${esc(c.es)}">${esc(c.fr)}</button>`).join('')}</div>`).join('')) : ''}
    ${target && mots.length ? `<div class="chips wrapc" id="wTarget" style="margin-top:12px">${mots.map((m, i) => `<button class="chip" data-m="${i}" title="${esc(m.es || '')}">${esc(m.fr || m)}</button>`).join('')}</div>` : ''}
    <div class="field" style="margin-top:14px"><label for="wText">Ton texte</label><textarea id="wText" class="lined" lang="fr" spellcheck="${exam ? 'false' : 'true'}" placeholder="Écris ici. Ton brouillon est enregistré au fur et à mesure.">${esc(w.text || '')}</textarea></div>
    ${exam ? '<p class="hint">Examen blanc : pas d’aide ni de dictionnaire. Tu demanderas la correction après avoir rendu ta copie.</p>' : `<div class="row"><button class="btn" id="wLocal">Vérifier sans IA</button>${send}</div><div id="wSend"></div><div id="wLoc"></div>`}
    <div class="row" style="margin-top:26px">${S.writings[w.id] ? '<button class="btn ghost small" id="txDel" style="color:var(--red)">Supprimer ce texte</button>' : ''}</div>`;
  const ta = $('#wText', root), cnt = $('#wCount', tools);
  const grow = () => { const pb = $('#pbody'), y = pb.scrollTop; ta.style.height = 'auto'; ta.style.height = Math.max(260, ta.scrollHeight + 4) + 'px'; pb.scrollTop = y; };
  const count = () => {
    const n = countWords(ta.value), over = w.max && n > w.max * 1.1;
    cnt.textContent = w.max ? `${n} / ${w.min}–${w.max}` : w.min ? `${n} / ${w.min}` : plural(n, 'mot'); cnt.className = 'wcount' + (over ? ' over' : w.min && n >= w.min ? ' ok' : '');
    if (target) for (const b of $$('[data-m]', root)) b.classList.toggle('used', usesWord(ta.value, mots[+b.dataset.m]));
  };
  // (what is written is kept at each letter : a new version of the page, a call or a flat battery must not cost a text)
  let told = false;
  const stale = () => {
    const cur = S.writings[w.id]; if (!cur || cur === w) return false;
    // deleted elsewhere while it is open here : nothing is taken from the screen, and the next letter saves it again
    if (cur.deleted) { if (!told && ta.value.trim()) toast('Ce texte a été supprimé ailleurs. Si tu continues à écrire, il sera de nouveau enregistré.'); told = true; return false; }
    toast((cur.cor ? 'Ce texte a été corrigé ailleurs : voici la correction' : 'Ce texte a changé ailleurs : voici la dernière version') + (Date.now() - (S.kept || 0) < 3000 ? '. Ce que tu as écrit ici est gardé dans un autre brouillon' : '')); redraw(); return true;
  };
  S.onSync = () => { if (ta.isConnected) stale(); };
  const keep = () => { if (stale()) return; const t0 = w.text; w.text = ta.value; w.words = countWords(w.text); if (w.text.trim() || (S.writings[w.id] && !S.writings[w.id].deleted)) { if (w.text !== t0 || w.kind === 'libre') saveDoc('writings', w, true); } };
  grow(); count();
  ta.addEventListener('input', () => { grow(); count(); keep(); });
  $('#wTitle', root)?.addEventListener('input', e => { w.title = e.target.value.trim().slice(0, 120); w.tt = Date.now(); if (ta.value.trim()) keep(); });
  let placed = false; ta.addEventListener('focus', () => { placed = true; });   // before the first touch, an expression goes at the end
  const insert = x => { const a = placed ? ta.selectionStart : ta.value.length, b = placed ? ta.selectionEnd : a, before = ta.value.slice(0, a), t = (before && !/[\s’']$/.test(before) ? ' ' : '') + x + ' '; ta.value = before + t + ta.value.slice(b); ta.focus(); try { ta.setSelectionRange(a + t.length, a + t.length); } catch { } grow(); count(); keep(); };
  for (const b of $$('[data-ins]', root)) b.addEventListener('click', () => insert(b.dataset.ins));
  for (const b of $$('[data-m]', root)) b.addEventListener('click', () => { const m = mots[+b.dataset.m]; toast(`${m.fr || m}${m.es ? ' — ' + m.es : ''}`); });
  if (!exam) bindTap(root, () => R);
  $('#txDel', root)?.addEventListener('click', e => sureBtn(e.currentTarget, () => delWriting(w)));
  $('#wLocal', root)?.addEventListener('click', async e => {
    if (countWords(ta.value) < 3) { toast('Écris d’abord quelques phrases'); return; }
    const btn = e.currentTarget; if (!VLEX.by) { btn.disabled = true; $('#wLoc', root).innerHTML = '<p class="think" style="margin:14px 0">J’ouvre le dictionnaire…</p>'; await loadLex(); btn.disabled = false; if (!root.isConnected) return; }
    const { list, notes } = verifier(ta.value), box = $('#wLoc', root), text = ta.value;
    const ctx = x => esc(text.slice(Math.max(0, x.a - 28), x.a).replace(/^\S*\s/, x.a > 28 ? '… ' : '$&').replace(/\n/g, ' ')) + `<mark class="err">${esc(text.slice(x.a, x.b))}</mark>` + esc(text.slice(x.b, x.b + 24).replace(/\n/g, ' ').replace(/\s\S*$/, ' …'));
    box.innerHTML = `<div class="card" style="margin-top:14px"><h3>${list.length ? plural(list.length, 'passage') + ' à vérifier' : 'Rien à signaler avec ces règles'}</h3><p class="hint" style="margin:4px 0 8px">Un dictionnaire et des règles, sur ton appareil : ils ne voient pas tout et se trompent parfois. « Sûr » : c’est presque toujours une faute.</p>
      ${list.map((x, i) => `<div class="vline"><div class="row" style="gap:6px;justify-content:space-between;flex-wrap:nowrap"><span><span class="tag red">${esc(ERR[x.type])}</span>${x.sure ? ' <span class="tiny muted">sûr</span>' : ''}</span><button class="btn small ghost" data-go="${i}">Voir dans le texte</button></div><div class="ex">${ctx(x)}</div><div class="small">${esc(x.msg)}${x.fix ? ` <b class="fixw">${esc(x.fix)}</b>` : ''}</div></div>`).join('')}
      ${notes.length ? `<ul class="plain small" style="margin-top:10px">${notes.map(n => `<li>${esc(n)}</li>`).join('')}</ul>` : ''}</div>`;
    for (const b of $$('[data-go]', box)) b.addEventListener('click', () => {
      const x = list[+b.dataset.go], bad = text.slice(x.a, x.b); let a = ta.value.slice(x.a, x.b) === bad ? x.a : ta.value.indexOf(bad); if (a < 0) { toast('Ce passage a changé : vérifie de nouveau'); return; }
      ta.focus(); try { ta.setSelectionRange(a, a + bad.length); } catch { }
      const frac = a / Math.max(1, ta.value.length), pb = $('#pbody'); pb.scrollTop += ta.getBoundingClientRect().top - pb.getBoundingClientRect().top + ta.offsetHeight * frac - 140;
    });
    box.scrollIntoView({ block: 'start', behavior: 'auto' });
  });
  $('#wAsk', root)?.addEventListener('click', async () => {
    if (stale()) return; const n = countWords(ta.value); if (n < 5) { toast('Écris d’abord quelques phrases'); return; }
    w.text = ta.value; if (!ASKING.has(w.id)) freezeText(w); saveDoc('writings', w);
    const box = $('#wSend', root);
    if (!S.sample) { bridgeBox(box, w); box.scrollIntoView({ block: 'nearest' }); return; }
    const btn = $('#wAsk', root); btn.disabled = ta.readOnly = true;
    const say = t => { if (box.isConnected) box.innerHTML = `<p class="think" style="margin:14px 0">${esc(t)}</p><p class="hint">Tu peux fermer cette page : la correction t’attendra dans Écrire → Atelier.</p>`; };
    const job = ASKING.get(w.id) || { asked: w.sent, run: askCorrection(w, say).finally(() => ASKING.delete(w.id)) }; ASKING.set(w.id, job); say('Claude lit ton texte et le corrige…');
    try {
      // the text of now : it may have gone on elsewhere while Claude was reading
      const d = await job.run, cur = S.writings[w.id] || w, had = !!cur.cor;
      if (cur.deleted) { if (root.isConnected) { closePage(); toast('Ce texte a été supprimé ailleurs'); } return; }
      if (!had && !applyCorrection(cur, d, job.asked)) { DONE_PARTS.clear(); throw { code: 'invalid_json' }; }
      if (root.isConnected || $('#wText')?.value === cur.text) redraw(); else if (!had) toast('Ta correction est prête : Écrire → Atelier');
    }
    catch (e) { hideClaudeIfDenied(e); if (!root.isConnected) return; btn.disabled = ta.readOnly = false; box.innerHTML = `<p class="small" style="color:var(--red);margin:14px 0">${esc(sampleErr(e))}</p>`; if (!S.sample) bridgeBox(box, w); }
  });
  // the request was copied before : its answer can be pasted at once
  if (PWA && !exam && w.sent && !w.cor) bridgeBox($('#wSend', root), w);
  if (exam) {
    const left = $('#wLeft', tools), tick = () => { const s = exam.t0 + exam.mins * 60000 - Date.now(); left.textContent = s > 0 ? clock(s) : 'temps écoulé'; left.classList.toggle('over', s < 10 * 60000); }; tick();
    const it = setInterval(() => { if (!left.isConnected) { clearInterval(it); return; } tick(); }, 1000);
  }
}
const clock = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); return m >= 60 ? `${Math.floor(m / 60)} h ${pad(m % 60)}` : `${m} min`; };
/* no Claude in the page : the request is copied, sent by hand in Claude, and its answer pasted back */
function bridgeBox(box, w) {
  // each version of the text sent for a correction is kept (the last four) : the answer goes back to its sentences
  const ask = () => { freezeText(w); const l = Object.entries(w.asked || {}).filter(([v]) => v !== verOf(w.sent)).slice(-3); w.asked = Object.fromEntries([...l, [verOf(w.sent), w.sent]]); saveDoc('writings', w); return correctionPrompt(w, w.sent.map((_, i) => i), 'all'); };
  box.innerHTML = `<div class="card" style="margin-top:14px"><h3>Correction par Claude</h3>
    <ol class="steps"><li>Copie la demande : elle contient ton texte.</li><li>Ouvre Claude, colle-la et envoie-la.</li><li>Copie toute sa réponse (le bloc de code) et colle-la ici.</li></ol>
    <div class="row"><button class="btn primary small" id="bCopy">Copier la demande</button><a class="btn small" href="https://claude.ai/new" target="_blank" rel="noopener">Ouvrir Claude ↗</a><button class="btn small" id="bPaste">Coller la correction</button></div>
    <textarea id="bOut" aria-label="La demande à copier" readonly hidden style="margin-top:10px;height:110px"></textarea>
    <div id="bIn" hidden style="margin-top:10px"><textarea aria-label="La réponse de Claude" placeholder="Colle ici la réponse de Claude"></textarea><p class="small" id="bErr" role="status" style="color:var(--red);margin:6px 0 0" hidden></p><div class="row end" style="margin-top:8px"><button class="btn primary small" id="bGo">Voir la correction</button></div></div></div>`;
  $('#bCopy', box).onclick = async () => {
    const prompt = ask();
    try { await navigator.clipboard.writeText(prompt); toast('Copié : colle la demande dans Claude'); }
    catch { const t = $('#bOut', box); t.hidden = false; t.value = prompt; t.focus(); t.select(); toast('Copie le texte sélectionné (Tout sélectionner → Copier)'); }
  };
  const take = text => {
    const d = parseCorrection(text); if (!d) return 'Réponse illisible : copie tout le bloc de code de Claude, de la première accolade à la dernière.';
    if (Array.isArray(d.phrases) && d.phrases.some(p => p && p.c === MODEL_C)) return 'C’est ta demande, pas la réponse : envoie-la à Claude, puis copie ce qu’il répond.';
    // the answer says which text it corrects : it may be another one than the text on screen
    const [id, v] = String(d.id || '').split('~'), x = (id && id !== w.id && S.writings[id] && !S.writings[id].deleted && S.writings[id].sent) ? S.writings[id] : w;
    if (id && id !== x.id) return 'Cette correction est celle d’un autre texte.';
    if (x.cor) return `Cette correction est déjà dans « ${x.title || kindName(x)} ».`;
    if (!applyCorrection(x, d, askedOf(x, d, v))) return 'Il n’y a pas de correction dans ce texte.';
    if (x !== w) { closePage(); openWriting(x); } else redraw(); return '';
  };
  $('#bPaste', box).onclick = async () => {
    let t = ''; try { t = navigator.clipboard && navigator.clipboard.readText ? await navigator.clipboard.readText() : ''; } catch { }
    if (!box.isConnected) return; const m = t && parseCorrection(t) ? take(t) : ''; if (t && parseCorrection(t) && !m) return;
    $('#bIn', box).hidden = false; bad(m); $('#bIn textarea', box).focus();
  };
  // (the message stays under the field : the answer has to be copied again, it takes a while)
  const bad = m => { const p = $('#bErr', box); if (p) { p.textContent = m; p.hidden = !m; } };
  $('#bGo', box).onclick = () => bad(take($('#bIn textarea', box).value)); $('#bIn textarea', box).addEventListener('input', () => bad(''));
}
/* (a corrected text may have gone on elsewhere while its page is open here) */
const nowOf = w => { const c = S.writings[w.id]; if (c && c.deleted) toast('Ce texte avait été supprimé ailleurs : il est de nouveau dans tes textes'); return c && !c.deleted && c.cor ? c : w; };
/* first step : the learner repairs the sentences, one by one, before seeing the corrected text */
function repairPage(root, w) {
  const list = w.cor.phrases, left = () => list.filter(p => !(w.try || {})[p.n]);
  const draw = () => {
    const p = left()[0]; if (!p) { redraw(); return; }
    const k = list.indexOf(p), prev = w.sent[p.n - 1];
    fixSentence(root, {
      s: w.sent[p.n].s, c: p.c, errors: p.errors, before: prev && prev.p === w.sent[p.n].p ? '… ' + ((list.find(x => x.n === p.n - 1) || {}).c || prev.s) : '',
      top: `<div class="progress"><i style="width:${Math.round(100 * k / list.length)}%"></i></div><div class="row" style="justify-content:space-between;margin-bottom:10px"><div class="kicker" style="margin:0">À toi de corriger · phrase ${k + 1} sur ${list.length}</div><button class="btn small ghost" id="rSkip">Voir le texte corrigé</button></div>${k ? '' : `<p class="hint" style="margin:0 0 12px">Claude a trouvé des erreurs dans ${plural(list.length, 'phrase')} sur ${w.sent.length}. Corrige-les d’abord : la version corrigée du texte vient après.</p>`}`,
    }, (ok, helped) => {
      const c = nowOf(w); c.try = Object.assign({}, c.try, { [p.n]: ok ? (helped ? 'aide' : 'ok') : 'ko' }); saveDoc('writings', c);
      const e = S.errs[`e_${w.id}_${p.n}`]; if (ok && !helped && e && !e.deleted) { const n = clone(e); n.srs = redo(null, true); saveDoc('errs', n); }
      if (c !== w) { redraw(); return; } draw(); $('#pbody').scrollTop = 0;
    });
    $('#rSkip', root).onclick = () => { const c = nowOf(w); c.try = Object.assign({}, c.try); for (const x of c.cor.phrases) if (!c.try[x.n]) c.try[x.n] = 'vu'; saveDoc('writings', c); redraw(); };
  };
  draw();
}
/* second step : the corrected text, the marks, the advice */
function resultPage(root, w) {
  if (w.status !== 'fini') { w.status = 'fini'; saveDoc('writings', w); }
  const cor = w.cor, by = new Map(cor.phrases.map(p => [p.n, p])), n = cor.phrases.reduce((a, p) => a + p.errors.length, 0), words = countWords(w.sent.map(x => x.s).join(' ')), pts = pointsOf(w);
  const total = cor.grille.reduce((a, g) => a + g.note, 0), good = Object.values(w.try || {}).filter(x => x === 'ok').length;
  let R = tapCtx(w.title || ''), clean = false;
  const text = () => { const ps = []; w.sent.forEach((x, i) => { const p = by.get(i); (ps[x.p] = ps[x.p] || []).push(!p ? tapHtml(R, x.s) : clean ? tapHtml(R, p.c) : `<span class="diff">${diffHtml(x.s, p.c)}</span>`); }); return ps.map(p => `<p>${p.join(' ')}</p>`).join(''); };
  const lessons = [...new Set(errTypesOf(cor).map(k => ERR_LESSON[k]).filter(id => S.lessonById[id]))].slice(0, 3);
  // the corrected sentences where the words to use appear can become contexts of these words
  const keepers = (w.mots || []).filter(m => m.id && S.words[m.id] && !S.words[m.id].deleted).map(m => { const s = w.sent.map((x, i) => by.has(i) ? by.get(i).c : x.s).map(s => markIn(s, S.words[m.id].fr, S.words[m.id].pos)).find(Boolean); return s ? { id: m.id, s } : null; }).filter(Boolean);
  root.innerHTML = `<div class="hero"><div class="kicker">${esc(kindName(w))} · ${esc(frDate(ymd(new Date(w.log ? w.log.at : w.created)), { day: 'numeric', month: 'long' }))}</div><h1 style="font-size:22px">${esc(typo(w.title || 'Texte libre'))}</h1>
      <div class="stat" style="margin-top:12px"><div><b>${words}</b>mots</div><div><b>${n}</b>erreur${n > 1 ? 's' : ''}</div><div><b>${num1(100 * n / Math.max(1, words))}</b>erreur${100 * n / Math.max(1, words) >= 2 ? 's' : ''} pour 100 mots</div>${cor.phrases.length ? `<div><b>${good}/${cor.phrases.length}</b>phrases corrigées sans aide</div>` : ''}</div></div>
    ${cor.bilan ? `<p class="bilan">${esc(cor.bilan)}</p>` : ''}
    <div class="row" style="justify-content:space-between;margin-top:22px"><h2 style="margin:0">Ton texte corrigé</h2>${cor.phrases.length ? '<button class="btn small" id="rClean">Sans les marques</button>' : ''}</div>
    <div class="card doc" id="rText" style="margin-top:10px">${text()}</div>${cor.plus ? `<p class="hint">${cor.plus > 1 ? `${cor.plus} phrases ajoutées ou changées après la demande : Claude ne les a pas relues.` : 'Une phrase ajoutée ou changée après la demande : Claude ne l’a pas relue.'}</p>` : ''}
    ${cor.phrases.length ? fold(`Les explications (${n})`, cor.phrases.map(p => `<div class="vline"><div class="ex diff">${diffHtml(w.sent[p.n].s, p.c)}</div>${p.errors.map(errLine).join('')}</div>`).join('')) : '<p class="muted">Aucune faute relevée. Bravo !</p>'}
    ${cor.grille.length ? `<h2>Comme au DALF</h2><div class="card"><div class="row" style="justify-content:space-between"><span class="small">Note indicative de Claude${cor.niveau ? ` · niveau estimé : <b>${esc(cor.niveau)}</b>` : ''}</span><b style="font-size:20px">${String(total).replace('.', ',')}<span class="muted small"> / ${cor.grille.length * 5}</span></b></div>
      ${cor.grille.map(g => `<div class="crit"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><b class="small">${esc(g.critere)}</b><span class="small">${String(g.note).replace('.', ',')} / 5</span></div><div class="bar" style="width:100%"><i style="width:${g.note * 20}%;background:var(--blue)"></i></div>${g.comment ? `<div class="small muted">${esc(g.comment)}</div>` : ''}</div>`).join('')}</div>` : ''}
    ${pts.length ? `<h2>Les éléments attendus</h2><div class="card"><ul class="plain">${pts.map((p, i) => { const ok = cor.points.includes(i + 1); return `<li><b style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? '✓' : '○'}</b> ${tapHtml(R, p)}${ok ? '' : ' <span class="tiny muted">(absent)</span>'}</li>`; }).join('')}</ul></div>` : ''}
    ${cor.reussi.length || cor.objectifs.length ? `<h2>Pour la suite</h2><div class="card">${cor.reussi.length ? `<div class="tiny muted" style="font-weight:700">Réussi</div><ul class="plain">${cor.reussi.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}${cor.objectifs.length ? `<div class="tiny muted" style="font-weight:700;margin-top:10px">Pour ton prochain texte</div><ul class="plain">${cor.objectifs.map(x => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}</div>` : ''}
    ${cor.mieux.length ? `<h2>Plus riche</h2><div class="card">${cor.mieux.map(m => `<div class="vline"><div class="small muted">${esc(by.has(m.n) ? by.get(m.n).c : w.sent[m.n].s)}</div><div class="ex">${tapHtml(R, m.v)}</div>${m.why ? `<div class="small">${esc(m.why)}</div>` : ''}</div>`).join('')}</div>` : ''}
    ${lessons.length ? `<h2>À revoir</h2><div class="row">${lessons.map(id => `<button class="btn small" data-l="${esc(id)}">${esc(typo(S.lessonById[id].title))}</button>`).join('')}</div>` : ''}
    ${cor.phrases.length ? '<p class="hint">Les phrases corrigées sont dans « Mes erreurs » : elles reviendront à réécrire, comme les cartes.</p>' : ''}
    <div class="row" style="margin-top:20px">${keepers.length ? `<button class="btn small" id="rKeep">Garder ${keepers.length > 1 ? 'ces phrases' : 'cette phrase'} comme contexte${keepers.length > 1 ? 's' : ''}</button>` : ''}<button class="btn small" id="rAgain">Refaire ce sujet</button><button class="btn ghost small" id="txDel" style="color:var(--red)">Supprimer</button></div>`;
  bindTap(root, () => R);
  $('#rClean', root)?.addEventListener('click', e => { clean = !clean; $('#rText', root).innerHTML = text(); e.currentTarget.textContent = clean ? 'Avec les marques' : 'Sans les marques'; });
  for (const b of $$('[data-l]', root)) b.addEventListener('click', () => openLesson(S.lessonById[b.dataset.l]));
  $('#rKeep', root)?.addEventListener('click', e => { for (const k of keepers) { const x = clone(S.words[k.id]); x.ex = [{ fr: k.s, src: 'Ma phrase' }, ...(x.ex || []).filter(y => norm(y.fr) !== norm(k.s))].slice(0, 6); saveWord(x); } e.currentTarget.disabled = true; toast(keepers.length > 1 ? 'Contextes ajoutés' : 'Contexte ajouté'); });
  $('#rAgain', root).onclick = () => { const o = {}; for (const k of ['kind', 'sid', 'title', 'consigne', 'level', 'min', 'max', 'mots', 'pistes', 'dossier', 'docs', 'points']) if (w[k] !== undefined) o[k] = clone(w[k]); closePage(); startWriting(o); };
  $('#txDel', root).onclick = e => sureBtn(e.currentTarget, () => delWriting(w));
}
const errTypesOf = cor => { const n = {}; for (const p of cor.phrases) for (const e of p.errors) n[e.type] = (n[e.type] || 0) + 1; return Object.keys(n).sort((a, b) => n[b] - n[a]); };

/* ---- « Phrases du jour » : the examples of the decks, from Spanish into French, without any help from Claude ---- */
const TRAD_N = 5;
const tradToday = () => Object.values(S.state.trad).filter(c => c.t && ymd(new Date(c.t)) === ymd()).length;
/* the sentences of the day : the ones that come back first, then the words of the carnet to review, then a draw of the day */
const NICHE = new Set(['maths-ot', 'escalade', 'ski']); // specialised decks : their sentences come a little later when nothing of them is in the carnet
function tradPick(n) {
  const t = TODAY(), all = [], done = S.state.trad;
  for (const d of S.decks) for (const c of d.cards) if (c.ex_fr && c.ex_es && countWords(c.ex_es) <= 26) all.push({ k: c.id, c, d });
  const by = new Map(all.map(x => [x.k, x])), out = Object.entries(done).filter(([k, c]) => isDue(c) && by.has(k)).sort((a, b) => a[1].due - b[1].due).map(([k]) => by.get(k)).slice(0, n);
  const fresh = all.filter(x => !done[x.k]).map(x => { const w = S.words[wordId(x.c.fr)], mine = w && !w.deleted; return [(mine ? (nextDue(w) <= t ? 0 : 1) : NICHE.has(x.d.id) ? 2.6 : 2) + hash01(`${x.k}|${t}`), x]; }).sort((a, b) => a[0] - b[0]);
  for (const [, x] of fresh) { if (out.length >= n) break; out.push(x); }
  return out;
}
function startTrad(n = TRAD_N) {
  const q = tradPick(n); if (!q.length) { toast('Aucune phrase pour l’instant'); return; }
  let i = 0, good = 0;
  openPage('Phrases du jour', root => {
    let R = null; bindTap(root, () => R);
    const draw = () => {
      if (i >= q.length) {
        root.innerHTML = `<div class="hero"><div class="kicker">Résultat</div><div class="big">${good}<small>/ ${q.length}</small></div><p class="lead">${good === q.length ? 'Sans faute !' : 'Les phrases ratées reviennent demain.'}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="again">Encore ${TRAD_N}</button><button class="btn" id="fin">Fermer</button></div></div>`;
        $('#fin', root).onclick = closePage; $('#again', root).onclick = () => { closePage(); startTrad(); }; return;
      }
      const x = q[i], model = x.c.ex_fr.replace(/[[\]]/g, ''), key = stripArt(x.c.fr); let hints = 0, over = false; R = null;
      root.innerHTML = `<div class="progress"><i style="width:${Math.round(100 * i / q.length)}%"></i></div><div class="kicker">Traduis en français · ${i + 1}/${q.length}</div>
        <p class="qtext">${esc(x.c.ex_es)}</p>
        <div class="field"><label for="tT">En français</label><textarea id="tT" class="lined" lang="fr" spellcheck="false" autocapitalize="sentences" style="min-height:112px"></textarea></div>
        <div id="tH"></div><div class="row" id="tB"><button class="btn small" id="tHint">Indice</button><button class="btn small ghost" id="tShow">Je ne sais pas</button><button class="btn primary grow" id="tGo">Vérifier</button></div><div id="tR"></div>`;
      const ta = $('#tT', root); autoGrow(ta); ta.focus({ preventScroll: true });
      const mark = ok => { S.state.trad[x.k] = redo(S.state.trad[x.k] || (ok ? { k: 2 } : null), ok); trimMap(S.state.trad, 700); saveState(); };
      const end = (kind, v) => {
        if (over) return; over = true; touch(); addVol('w', countWords(v)); ta.disabled = true; $('#tB', root).hidden = true; $('#tH', root).innerHTML = ''; R = tapCtx(x.d.title);
        const ok = kind === 'same' || kind === 'virgule', other = v && !kind;
        if (kind !== '' || !v) { mark(ok); if (ok) good++; }
        $('#tR', root).innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><div class="kicker" style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'Juste' + (kind === 'virgule' ? ' · regarde la virgule' : '') : kind === 'accents' ? 'Les accents comptent' : v ? 'Compare avec le modèle' : 'Le modèle'}</div>
          ${v && !ok ? `<div class="full diff">${diffHtml(v, model)}</div>` : ''}<div class="${v && !ok ? 'small' : 'full'}">${tapHtml(R, x.c.ex_fr, { br: true })}</div>${x.c.note ? `<div class="small muted">${tapHtml(R, x.c.note)}</div>` : ''}<div id="tAsk"></div></div>
          ${other ? `<p class="hint">Une traduction peut être juste sans être celle du modèle : à toi de juger.</p><div class="row"><button class="btn" id="tBad">À refaire</button><button class="btn primary grow" id="tOk">Ma phrase est juste</button>${S.sample ? '<button class="btn small ghost" id="tClaude">Demander à Claude</button>' : ''}</div>` : `<div class="row" style="margin-top:12px">${speakBtn('id="tSpk"')}<button class="btn primary grow" id="tNext">${i + 1 < q.length ? 'Suivante' : 'Voir le résultat'}</button></div>`}`;
        const next = () => { i++; draw(); $('#pbody').scrollTop = 0; };
        $('#tNext', root)?.addEventListener('click', next); $('#tNext', root)?.focus({ preventScroll: true });
        $('#tSpk', root)?.addEventListener('click', e => speak(model, e.currentTarget));
        $('#tBad', root)?.addEventListener('click', () => { mark(false); next(); }); $('#tOk', root)?.addEventListener('click', () => { mark(true); good++; next(); });
        $('#tClaude', root)?.addEventListener('click', async e => {
          const b = e.currentTarget, box = $('#tAsk', root); b.disabled = true; box.innerHTML = '<p class="think small">Claude compare…</p>';
          try { const r = await S.sample.json(`Traduction de l'espagnol vers le français. Phrase espagnole : « ${x.c.ex_es} ». Modèle : « ${model} ». Traduction proposée : « ${v.slice(0, 400)} ».\nLa traduction proposée est-elle correcte en français (langue, accents, sens), même si elle diffère du modèle ? Réponds UNIQUEMENT en JSON : {"ok": true ou false, "fix": "la traduction proposée corrigée avec le minimum de changements, ou chaîne vide", "why": "explicación en español, dos frases como máximo"}`, { cache: false }); if (!r || typeof r !== 'object') throw { code: 'invalid_json' }; box.innerHTML = `<p class="small" style="margin:10px 0 0"><b style="color:${r.ok ? 'var(--green)' : 'var(--red)'}">${r.ok ? 'Juste' : 'À corriger'}</b>${!r.ok && r.fix ? ` · <span class="diff">${diffHtml(v, String(r.fix))}</span>` : ''}<br>${esc(String(r.why || ''))}</p>`; }
          catch (err) { hideClaudeIfDenied(err); box.innerHTML = `<p class="muted small">${esc(sampleErr(err))}</p>`; b.disabled = false; }
        });
      };
      const check = () => { const v = ta.value.trim(); if (!v) { ta.focus(); return; } end(compareTo(v, [model]), v); };
      ta.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); check(); } });
      $('#tGo', root).onclick = check; $('#tShow', root).onclick = () => end('non', '');
      $('#tHint', root).onclick = e => { const t = [`Le mot du paquet : ${x.c.fr}`, `La phrase commence par « ${model.split(' ').slice(0, 3).join(' ')}… »`][hints++]; if (t) $('#tH', root).insertAdjacentHTML('beforeend', `<p class="small hintline">${esc(typo(t))}</p>`); if (hints > 1) e.currentTarget.disabled = true; };
    };
    draw();
  });
}

/* ---- the subjects ---- */
const kinds2 = { essai: 'Essais', lettre: 'Lettres', synthese: 'Synthèses', c2: 'Niveau C2', libre: 'Libre' };
/* the opposed articles of the week (written by Claude on Fridays) : one file of two texts for a synthesis */
function weekFiles() {
  const by = new Map(); for (const n of S.news) if (n.dossier) { if (!by.has(n.dossier)) by.set(n.dossier, []); by.get(n.dossier).push(n); }
  return [...by].map(([id, ns]) => ({ id, ns: ns.sort((a, b) => (a.order || 0) - (b.order || 0)), date: ns[0].date })).filter(f => f.ns.length >= 2).sort((a, b) => b.date.localeCompare(a.date));
}
const weekTask = f => { const c = f.ns.map(n => n.consigne).find(Boolean) || ''; return { kind: 'synthese', sid: 'wk:' + f.id, level: 'C1', title: 'Deux points de vue : ' + f.ns.map(n => n.title).join(' / ').slice(0, 160), consigne: c || 'Tu rédigeras une synthèse de ces deux articles en 220 à 240 mots : dégage les idées essentielles, regroupe-les et présente-les avec tes propres mots, sans donner ton avis.', docs: f.ns.map(n => ({ title: n.title, type: n.role === 'pour' ? 'pour' : n.role === 'contre' ? 'contre' : 'article', text: [n.chapo, n.body].filter(Boolean).join('\n\n').slice(0, 9000) })) }; };
function tasksOf(kind) {
  if (kind === 'synthese') return [...weekFiles().slice(0, 2).map(weekTask), ...S.dossiers.filter(d => d.synthese).map(d => ({ kind, sid: d.id, level: d.level || 'C1', title: d.title, theme: d.theme, consigne: d.synthese.consigne, dossier: d.id }))];
  const l = S.sujets.filter(s => s.kind === kind).map(s => ({ kind, sid: s.id, level: s.level, title: s.title, theme: s.theme, consigne: s.consigne, min: s.min || KIND[kind][1], mots: (s.mots || []).map(m => typeof m === 'string' ? { fr: m } : m), pistes: s.pistes }));
  if (kind === 'essai') for (const d of S.dossiers) if (d.essai) l.push({ kind, sid: d.id + ':essai', level: d.level || 'C1', title: d.title, theme: d.theme, consigne: d.essai.consigne, dossier: d.id });
  if (kind === 'c2') for (const d of S.dossiers) if (d.texte) l.push({ kind, sid: d.id, level: 'C2', title: d.title, theme: d.theme, consigne: d.texte.consigne, dossier: d.id });
  return l;
}
const taskDone = sid => Object.values(S.writings).some(w => w && w.sid === sid && !w.deleted && w.status !== 'brouillon');
/* the subject of the week : not done yet ; an essay, a synthesis, a letter, a synthesis… a C2 one now and then */
/* the two opposed texts published on Friday : proposed for a week, beside the subject of the week */
const weekDebate = () => { const f = weekFiles()[0]; return f && f.date >= daysAgo(8) ? weekTask(f) : null; };
function weekSubject() {
  const wk = Math.floor((TODAY() + 3) / 7), turn = ['essai', 'synthese', 'lettre', 'synthese', 'essai', 'c2'];
  for (let k = 0; k < turn.length; k++) { const all = tasksOf(turn[(wk + k) % turn.length]).filter(t => !String(t.sid).startsWith('wk:')), pool = all.filter(t => !taskDone(t.sid)), l = pool.length ? pool : k ? pool : all; if (l.length) return l[Math.floor(hash01('s' + wk) * l.length)]; }
  return null;
}
/* a short text with words of the carnet : the ones missed most or due */
function myWordsTask() {
  const ws = liveWords(); if (ws.length < 3) return null; const t = TODAY();
  const l = ws.map(w => [lapses(w) * 2 + (nextDue(w) <= t ? 2 : 0) + Math.random() * 3, w]).sort((a, b) => b[0] - a[0]).slice(0, 4).map(x => x[1]);
  return { kind: 'mots', sid: '', title: 'Avec mes mots', consigne: 'Écris un paragraphe qui ait du sens : un souvenir, une opinion, une petite histoire. Emploie ces mots, à la forme qui convient.', mots: l.map(w => ({ id: w.id, fr: w.fr, es: w.es, pos: w.pos })) };
}
const taskRow = (t, i) => `<button class="item${taskDone(t.sid) ? ' read' : ''}" data-task="${i}"><div class="m" style="margin:0 0 4px"><span class="tag${t.level === 'C2' ? ' red' : ''}">${esc(KIND[t.kind][0])}</span>${t.theme ? `<span>${esc(t.theme)}</span>` : ''}${t.dossier || t.docs ? '<span>avec documents</span>' : ''}${taskDone(t.sid) ? '<span>fait</span>' : ''}</div><div class="t">${esc(typo(t.title))}</div></button>`;
const writeRow = w => { const r = w.cor ? w.cor.phrases.filter(p => !(w.try || {})[p.n]).length : 0, l = w.log; return `<button class="item" data-write="${esc(w.id)}"><div class="m" style="margin:0 0 4px"><span class="tag${w.status === 'brouillon' ? ' red' : ' green'}">${w.status === 'brouillon' ? 'Brouillon' : r ? `${r} à corriger` : 'Corrigé'}</span><span>${esc(kindName(w))}</span><span>${plural(l && w.status !== 'brouillon' ? l.words : w.words || 0, 'mot')}</span>${l && w.status !== 'brouillon' ? `<span>${num1(100 * l.n / Math.max(1, l.words))} erreur${100 * l.n / Math.max(1, l.words) >= 2 ? 's' : ''} pour 100 mots</span>` : ''}</div><div class="t">${esc(typo(w.title || 'Sans titre'))}</div></button>`; };
function bindWrites(v) { for (const b of $$('[data-write]', v)) b.addEventListener('click', () => { const w = S.writings[b.dataset.write]; if (w && !w.deleted) openWriting(w); }); }

/* ---- the tab ---- */
function renderEcrire(v) {
  if (!['atelier', 'erreurs', 'progres'].includes(S.ecr)) S.ecr = 'atelier';
  const due = sentenceDue().length;
  v.innerHTML = `<div class="seg tight" role="group" aria-label="Vue">${[['atelier', 'Atelier'], ['erreurs', `Mes erreurs${due ? ` (${due})` : ''}`], ['progres', 'Progrès']].map(([k, l]) => `<button data-seg="${k}" aria-pressed="${S.ecr === k}">${l}</button>`).join('')}</div><div id="ecr"></div>`;
  for (const b of $$('[data-seg]', v)) b.addEventListener('click', () => { S.ecr = b.dataset.seg; refresh(); });
  ({ atelier: atelierView, erreurs: errorsView, progres: progressView })[S.ecr]($('#ecr', v));
}
function atelierView(v) {
  const due = sentenceDue().length, dr = drafts(), done = alive('writings').filter(w => w.status !== 'brouillon').sort((a, b) => (b.log ? b.log.at : b.created) - (a.log ? a.log.at : a.created)), wk = weekSubject(), td = tradToday(), ex = S.state.exam, db = weekDebate();
  if (!kinds2[S.wkind]) S.wkind = 'essai';
  const libre = S.wkind === 'libre', list = libre ? [] : tasksOf(S.wkind), show = S.wmore === S.wkind ? list : list.slice(0, 5), month = ymd().slice(0, 7), running = ex && !ex.end;
  v.innerHTML = `<h1>Écrire</h1><p class="lead">Écris de vrais textes. Tu corriges d’abord toi-même, puis tu vois la version corrigée ; tes erreurs reviennent comme des cartes.</p>
    ${due ? `<div class="card" style="margin-top:14px"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div><b>${plural(due, 'phrase')} à réécrire</b><div class="muted small">Tes erreurs passées, à corriger de mémoire.</div></div><button class="btn primary small" id="eDue">Réécrire</button></div></div>` : ''}
    ${dr.length ? `<h2>En cours</h2><div class="card" style="padding:4px 16px">${dr.map(writeRow).join('')}</div>` : ''}
    <h2>Phrases du jour</h2><div class="card"><p style="margin:0 0 12px">${TRAD_N} phrases des paquets, de l’espagnol au français. La comparaison se fait mot à mot, accents compris, sans IA.</p><div class="row"><button class="btn${td >= TRAD_N ? '' : ' primary'} small" id="eTrad" ${S.decks.length ? '' : 'disabled'}>${td >= TRAD_N ? 'En faire d’autres' : 'Commencer'}</button>${td ? `<span class="muted small">${plural(td, 'phrase')} aujourd’hui</span>` : ''}</div></div>
    <h2>Choisir un sujet</h2>
    ${wk ? `<div class="card" style="padding:4px 16px;margin-bottom:12px"><div class="tiny muted" style="font-weight:700;padding-top:12px">Sujet de la semaine</div>${taskRow(wk, 'wk')}${db ? `<div class="tiny muted" style="font-weight:700;padding-top:12px">Le débat de la semaine</div>${taskRow(db, 'db')}` : ''}</div>` : ''}
    <div class="chips wrapc">${Object.entries(kinds2).map(([k, l]) => `<button class="chip" data-kind="${k}" aria-pressed="${k === S.wkind}">${l}</button>`).join('')}</div>
    ${libre ? `<div class="card" style="padding:4px 16px"><button class="item" id="eFree"><div class="t">Texte libre</div><div class="s">Ta journée, une sortie, un mail, une idée : ce que tu veux.</div></button>${liveWords().length >= 3 ? '<button class="item" id="eMine"><div class="t">Avec mes mots</div><div class="s">Un paragraphe avec quatre mots de ton carnet, parmi les plus difficiles ou à revoir.</div></button>' : ''}</div>`
      : `<div class="card" style="padding:4px 16px">${show.map(taskRow).join('') || '<p class="muted">Sujets en cours de chargement.</p>'}</div>${list.length > show.length ? `<button class="btn small" id="eMore" style="margin-top:10px">Voir les ${list.length} sujets</button>` : ''}`}
    ${S.dossiers.length ? `<h2>Examen blanc</h2><div class="card"><p style="margin:0 0 12px">${running ? `Ton examen blanc ${esc(ex.lvl)} a commencé.` : ex && ex.month === month ? 'Tu as fait celui de ce mois-ci. Tu peux en refaire un quand tu veux.' : 'Une fois par mois, dans les conditions du DALF : un dossier, une durée limitée, aucune aide.'}</p><button class="btn small${running ? ' primary' : ''}" id="eExam">${running ? 'Reprendre' : 'Voir l’épreuve'}</button></div>` : ''}
    ${done.length ? `<h2>Textes corrigés</h2><div class="card" style="padding:4px 16px">${(S.wall2 ? done : done.slice(0, 5)).map(writeRow).join('')}</div>${done.length > 5 && !S.wall2 ? `<button class="btn small" id="eAll" style="margin-top:10px">Voir les ${done.length} textes</button>` : ''}` : ''}`;
  $('#eDue', v)?.addEventListener('click', () => startErrors()); $('#eTrad', v)?.addEventListener('click', () => startTrad());
  for (const b of $$('[data-kind]', v)) b.addEventListener('click', () => { S.wkind = b.dataset.kind; refresh(); });
  for (const b of $$('[data-task]', v)) b.addEventListener('click', () => startWriting(b.dataset.task === 'wk' ? wk : b.dataset.task === 'db' ? db : show[+b.dataset.task]));
  $('#eFree', v)?.addEventListener('click', () => startWriting({ kind: 'libre', title: '' })); $('#eMine', v)?.addEventListener('click', () => { const t = myWordsTask(); if (t) startWriting(t); });
  $('#eMore', v)?.addEventListener('click', () => { S.wmore = S.wkind; refresh(); }); $('#eAll', v)?.addEventListener('click', () => { S.wall2 = true; refresh(); });
  $('#eExam', v)?.addEventListener('click', openExam); bindWrites(v);
}
function errorsView(v) {
  const all = alive('errs').sort((a, b) => (b.added || 0) - (a.added || 0)), due = sentenceDue(), n = {};
  for (const e of all) for (const k of new Set((e.errors || []).map(x => x.type))) n[k] = (n[k] || 0) + 1;
  if (S.ekind && !n[S.ekind]) S.ekind = '';
  const list = S.ekind ? all.filter(e => e.errors.some(x => x.type === S.ekind)) : all, t = TODAY(), les = S.ekind && S.lessonById[ERR_LESSON[S.ekind]];
  v.innerHTML = `<h1>Mes erreurs</h1><p class="lead">${all.length ? `${plural(all.length, 'phrase')} de tes textes, avec ${all.length > 1 ? 'leurs corrections' : 'sa correction'}. Chacune revient, jusqu’à ce que tu l’écrives juste cinq fois de suite.` : 'Quand un de tes textes est corrigé, tes phrases à refaire arrivent ici.'}</p>
    ${all.length ? `<div class="row" style="margin:14px 0"><button class="btn primary" id="xGo" ${due.length ? '' : 'disabled'}>Réécrire${due.length ? ` (${due.length})` : ''}</button>${due.length ? '' : '<span class="muted small">Rien à réécrire aujourd’hui.</span>'}</div>
    <div class="chips"><button class="chip" data-k="" aria-pressed="${!S.ekind}">Toutes</button>${Object.entries(n).sort((a, b) => b[1] - a[1]).map(([k, c]) => `<button class="chip" data-k="${k}" aria-pressed="${S.ekind === k}">${esc(ERR[k] || k)} (${c})</button>`).join('')}</div>
    ${les ? `<div class="row" style="margin:0 0 12px"><button class="btn small" id="xLes">Leçon : ${esc(typo(les.title))}</button><button class="btn small" id="xKind">Réécrire ces phrases</button></div>` : ''}
    <div class="card" style="padding:4px 16px">${list.slice(0, S.emore ? 400 : 30).map(e => `<details class="erow"><summary><div class="ex diff">${diffHtml(e.s, e.c)}</div><div class="m"><span>${[...new Set(e.errors.map(x => ERR[x.type] || x.type))].map(esc).join(', ')}</span><span>${e.srs.due > t + 9999 ? 'maîtrisée' : e.srs.due <= t ? 'à réécrire' : 'dans ' + ivlLabel(e.srs.due - t)}</span></div></summary>${e.errors.map(errLine).join('')}<div class="row" style="margin:8px 0 12px"><span class="muted tiny grow">${esc(e.from && e.from.t || '')}</span><button class="btn small ghost" data-x="${esc(e.id)}" style="color:var(--red)">Retirer</button></div></details>`).join('')}</div>${list.length > 30 && !S.emore ? `<button class="btn small" id="xMore" style="margin-top:10px">Voir les ${list.length} phrases</button>` : ''}`
    : `<div class="empty" style="margin-top:16px">Pas encore d’erreurs enregistrées.<div class="row" style="margin-top:12px;justify-content:center"><button class="btn primary small" id="xWrite">Écrire un texte</button></div></div>`}`;
  $('#xGo', v)?.addEventListener('click', () => startErrors(due)); $('#xWrite', v)?.addEventListener('click', () => { S.ecr = 'atelier'; refresh(); });
  for (const b of $$('[data-k]', v)) b.addEventListener('click', () => { S.ekind = b.dataset.k; refresh(); });
  $('#xLes', v)?.addEventListener('click', () => openLesson(les)); $('#xKind', v)?.addEventListener('click', () => startErrors(shuffle(list).slice(0, 10))); $('#xMore', v)?.addEventListener('click', () => { S.emore = true; refresh(); });
  for (const b of $$('[data-x]', v)) b.addEventListener('click', () => { saveDoc('errs', { id: b.dataset.x, deleted: true }); refresh(); toast('Phrase retirée'); });
}

/* ---- progress : small charts, one measure each ; the numbers also in a table ---- */
function tipFor(box) { const t = document.createElement('div'); t.className = 'ctip'; t.hidden = true; box.append(t); return (x, y, html) => { if (html == null) { t.hidden = true; return; } t.innerHTML = html; t.hidden = false; const w = t.offsetWidth, W = box.clientWidth; t.style.left = Math.max(0, Math.min(W - w, x - w / 2)) + 'px'; t.style.top = Math.max(0, y - t.offsetHeight - 10) + 'px'; }; }
const niceMax = v => { if (v <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(v))); return [1, 2, 2.5, 5, 10].map(k => k * p).find(k => k >= v); };
/* data : [{label, v, tip}] ; kind : 'line' (points joined) or 'cols' */
function chart(box, data, kind, fmt = x => String(x)) {
  const W = Math.max(260, box.clientWidth), H = 168, l = 34, r = 10, t = 12, b = 26, max = niceMax(Math.max(...data.map(d => d.v), kind === 'line' ? 1 : 10)), ax = v => Number.isInteger(v) ? v.toLocaleString('fr-FR') : fmt(v), y = v => t + (H - t - b) * (1 - v / max), iw = W - l - r;
  const x = i => kind === 'line' ? (data.length > 1 ? l + 8 + (iw - 16) * i / (data.length - 1) : l + iw / 2) : l + iw * (i + 0.5) / data.length;
  const every = Math.ceil(data.length / Math.max(2, Math.floor(iw / 58))), bw = Math.min(24, iw / data.length - 4);
  const bar = (i, d) => { const h = Math.max(0, y(0) - y(d.v)), k = Math.min(4, h), x0 = x(i) - bw / 2; return h > 0.5 ? `<path class="mk" data-i="${i}" d="M${x0} ${y(0)}v${-(h - k)}q0 ${-k} ${k} ${-k}h${bw - 2 * k}q${k} 0 ${k} ${k}v${h - k}z"/>` : ''; };
  box.innerHTML = `<svg viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${esc(data.map(d => d.label + ' : ' + fmt(d.v)).join(', ')).slice(0, 600)}">
    ${[0, 0.5, 1].map(k => `<line class="grid" x1="${l}" x2="${W - r}" y1="${y(max * k)}" y2="${y(max * k)}"/><text class="ax" x="${l - 6}" y="${y(max * k) + 4}" text-anchor="end">${esc(ax(max * k))}</text>`).join('')}
    ${data.map((d, i) => (data.length - 1 - i) % every ? '' : `<text class="ax" x="${x(i)}" y="${H - 8}" text-anchor="${kind === 'line' && data.length > 1 && i === data.length - 1 ? 'end' : 'middle'}">${esc(d.label)}</text>`).join('')}
    ${kind === 'line' ? `<polyline class="ln" points="${data.map((d, i) => x(i) + ',' + y(d.v)).join(' ')}"/>${data.map((d, i) => `<circle class="pt" data-i="${i}" cx="${x(i)}" cy="${y(d.v)}" r="4.5"/>`).join('')}` : data.map((d, i) => bar(i, d)).join('')}
    ${data.map((d, i) => { const w = kind === 'line' ? (iw - 16) / Math.max(1, data.length - 1) : iw / data.length; return `<rect class="hit" data-i="${i}" x="${x(i) - w / 2}" y="0" width="${w}" height="${H - b}" fill="transparent"/>`; }).join('')}</svg>`;
  const tip = tipFor(box), on = e => { const i = e.target.dataset && e.target.dataset.i; for (const m of $$('.mk,.pt', box)) m.classList.toggle('on', m.dataset.i === i); if (i == null) { tip(); return; } const d = data[+i]; tip(x(+i), y(d.v), `<b>${esc(fmt(d.v))}</b><br>${esc(d.tip || d.label)}`); };
  box.addEventListener('pointermove', on); box.addEventListener('pointerdown', on); box.addEventListener('pointerleave', () => { tip(); for (const m of $$('.on', box)) m.classList.remove('on'); });
}
/* words of the last weeks (Monday to Sunday) */
function weeksVol(n) {
  const out = [], now = new Date(), mon = new Date(now.getFullYear(), now.getMonth(), now.getDate() - (now.getDay() + 6) % 7);
  for (let k = n - 1; k >= 0; k--) { const a = new Date(mon.getFullYear(), mon.getMonth(), mon.getDate() - 7 * k); let r = 0, w = 0; for (let j = 0; j < 7; j++) { const v = S.state.vol[ymd(new Date(a.getFullYear(), a.getMonth(), a.getDate() + j))]; if (v) { r += v.r || 0; w += v.w || 0; } } out.push({ a, r, w }); }
  return out;
}
function progressView(v) {
  const ws = corrected(), last = ws.slice(-20), rate = w => 100 * w.log.n / Math.max(1, w.log.words), wk = weeksVol(12), types = errorCounts(20).slice(0, 8), top = types.length ? types[0][1] : 1, tot = wk.reduce((a, x) => [a[0] + x.r, a[1] + x.w], [0, 0]);
  const day = (d, o) => d.toLocaleDateString('fr-FR', o || { day: 'numeric', month: 'short' }), nf = x => Math.round(x).toLocaleString('fr-FR'), avg = l => l.length ? 100 * l.reduce((a, w) => a + w.log.n, 0) / Math.max(1, l.reduce((a, w) => a + w.log.words, 0)) : 0;
  const table = (h, rows) => `<details class="tbl"><summary>Voir les chiffres</summary><div class="scroll"><table><tr>${h.map(x => `<th>${esc(x)}</th>`).join('')}</tr>${rows.map(r => `<tr>${r.map(x => `<td>${esc(x)}</td>`).join('')}</tr>`).join('')}</table></div></details>`;
  v.innerHTML = `<h1>Progrès</h1><p class="lead">D’après tes textes corrigés et tes lectures.</p>
    <div class="card" style="margin-top:14px"><div class="stat"><div><b>${ws.length}</b>texte${ws.length > 1 ? 's' : ''} corrigé${ws.length > 1 ? 's' : ''}</div><div><b>${ws.length ? num1(avg(ws.slice(-5))) : '—'}</b>erreur${ws.length && avg(ws.slice(-5)) < 2 ? '' : 's'} pour 100 mots${ws.length > 1 ? ` (${Math.min(5, ws.length)} derniers)` : ''}</div>${ws.length >= 10 ? `<div><b>${num1(avg(ws.slice(0, 5)))}</b>au début (5 premiers)</div>` : ''}</div></div>
    <h2>Erreurs pour 100 mots</h2><div class="card">${ws.length >= 2 ? `<div class="chart" id="c1"></div>${table(['Date', 'Texte', 'Mots', 'Erreurs', 'Pour 100 mots'], last.slice().reverse().map(w => [day(new Date(w.log.at)), w.deleted ? 'Texte supprimé' : w.title || kindName(w), w.log.words, w.log.n, num1(rate(w))]))}` : `<p class="muted" style="margin:0">Le graphique commence avec deux textes corrigés. ${ws.length ? 'Il en manque un.' : ''}</p>`}</div>
    ${types.length ? `<h2>Types d’erreurs</h2><div class="card"><p class="muted small" style="margin:0 0 10px">${ws.length > 1 ? `Dans tes ${Math.min(20, ws.length)} derniers textes` : 'Dans ton texte corrigé'}.</p><div class="hbars">${types.map(([k, n]) => `<div class="hb"><span class="small">${esc(ERR[k])}</span><span class="trk"><i style="width:${Math.max(2, 100 * n / top)}%"></i></span><b class="small">${n}</b></div>`).join('')}</div></div>` : ''}
    <h2>Mots écrits par semaine</h2><div class="card">${tot[1] ? `<div class="chart" id="c2"></div>` : '<p class="muted" style="margin:0">Rien d’écrit ces douze dernières semaines.</p>'}</div>
    <h2>Mots lus par semaine</h2><div class="card">${tot[0] ? `<div class="chart" id="c3"></div>` : '<p class="muted" style="margin:0">Le compte commence avec cette version : ouvre un texte et lis-le jusqu’au bout.</p>'}<p class="hint">Estimation : les paragraphes parcourus, si tu as passé assez de temps sur la page pour les lire.</p>${tot[0] + tot[1] ? table(['Semaine du', 'Mots écrits', 'Mots lus'], wk.slice().reverse().map(x => [day(x.a), nf(x.w), nf(x.r)])) : ''}</div>
    <h2>Se situer</h2><div class="card"><p style="margin:0 0 10px">Pour comparer avec l’examen : les sujets et les grilles d’évaluation officiels du DELF et du DALF. Une note donnée par Claude reste indicative ; une personne qui enseigne le français la confirmera mieux.</p><div class="row"><a class="btn small" href="https://france-education-international.fr/es/node/245" target="_blank" rel="noopener">Exemples de sujets ↗</a><a class="btn small" href="https://www.france-education-international.fr/en/article/dalf-c1" target="_blank" rel="noopener">DALF C1 ↗</a><a class="btn small" href="https://www.france-education-international.fr/en/article/dalf-c2" target="_blank" rel="noopener">DALF C2 ↗</a></div></div>`;
  if ($('#c1', v)) chart($('#c1', v), last.map(w => ({ label: day(new Date(w.log.at)), v: rate(w), tip: `${w.deleted ? 'Texte supprimé' : w.title || kindName(w)} · ${day(new Date(w.log.at))}` })), 'line', num1);
  if ($('#c2', v)) chart($('#c2', v), wk.map(x => ({ label: day(x.a), v: x.w, tip: 'mots, semaine du ' + day(x.a) })), 'cols', nf);
  if ($('#c3', v)) chart($('#c3', v), wk.map(x => ({ label: day(x.a), v: x.r, tip: 'mots, semaine du ' + day(x.a) })), 'cols', nf);
}

/* ---- the mock exam : a file, a duration, no help. S.state.exam : the last one ---- */
const EXAM = { C1: { mins: 150, txt: 'Deux textes à partir du même dossier : une synthèse de 220 à 240 mots, puis un essai argumenté de 250 mots au moins. 2 h 30 en tout.' }, C2: { mins: 210, txt: 'Un texte structuré de 700 mots au moins (article, éditorial, rapport, discours…) à partir d’un dossier d’environ 2 000 mots. 3 h 30.' } };
function examFile(lvl) {
  const l = S.dossiers.filter(d => lvl === 'C2' ? d.texte : d.synthese && d.essai), free = l.filter(d => !taskDone(d.id) && !Object.values(S.writings).some(w => w && w.dossier === d.id)), pool = free.length ? free : l;
  return pool.length ? pool[Math.floor(hash01(ymd().slice(0, 7) + lvl) * pool.length)] : null;
}
function openExam() {
  openPage('Examen blanc', (root, tools) => {
    const ex = S.state.exam, on = ex && !ex.end, d = ex && S.dossiers.find(x => x.id === ex.dossier);
    const task = k => { const id = `${ex.id}-${k}`, c = k === 'c2' ? d.texte : d[k]; return S.writings[id] && !S.writings[id].deleted ? S.writings[id] : { id, status: 'brouillon', kind: k, sid: d.id + (k === 'essai' ? ':essai' : ''), exam: ex.id, level: ex.lvl, title: d.title, consigne: c.consigne, dossier: d.id, min: KIND[k][1], max: KIND[k][2], text: '', words: 0, created: Date.now() }; };
    const parts = d ? (ex.lvl === 'C2' ? ['c2'] : ['synthese', 'essai']).map(task) : [];
    const row = w => `<button class="item" data-part="${esc(w.id)}"><div class="m" style="margin:0 0 4px"><span class="tag">${esc(kindName(w))}</span><span>${goalText(w)}</span><span>${plural(w.words || 0, 'mot')}${on ? ' pour l’instant' : ''}</span></div><div class="t">${on ? (w.text ? 'Continuer' : 'Commencer') : w.cor ? 'Voir la correction' : w.text ? 'Relire et demander la correction' : 'Pas écrit'}</div></button>`;
    root.innerHTML = on && d ? `<div class="hero"><div class="kicker">DALF ${esc(ex.lvl)} · examen blanc</div><div class="big" id="xLeft"></div><p class="lead">Le temps continue même si tu fermes l’app.</p></div>
        <h2>${esc(typo(d.title))}</h2><p class="muted small">${d.docs.length} documents. Tu les retrouves ${parts.length > 1 ? 'dans chaque partie' : 'sur la page du texte'}.</p><div class="card" style="padding:4px 16px">${parts.map(row).join('')}</div>
        <div class="row" style="margin-top:18px"><button class="btn primary" id="xEnd">Rendre ma copie</button></div><p class="hint">Après, tu demanderas la correction de chaque texte.</p>`
      : `<h1 style="font-size:26px">Examen blanc</h1><p class="lead">La production écrite du DALF, dans ses conditions : du calme, une montre, aucune aide.</p>
        ${ex && d ? `<h2>Le dernier</h2><div class="card" style="padding:4px 16px">${parts.map(row).join('')}</div>` : ''}
        <h2>${ex ? 'En refaire un' : 'Choisir l’épreuve'}</h2><div class="stack">${['C1', 'C2'].filter(examFile).map(l => `<div class="card"><h3>DALF ${l}</h3><p class="muted small" style="margin:6px 0 12px">${EXAM[l].txt}</p><button class="btn primary small" data-start="${l}">Commencer le ${l}</button></div>`).join('')}</div>
        <p class="hint">Dossiers et sujets écrits par Claude sur le modèle de l’examen. Pour t’entraîner aussi avec de vrais sujets : <a href="https://france-education-international.fr/es/node/245" target="_blank" rel="noopener">exemples officiels ↗</a>. Le DALF évalue aussi l’écoute et l’oral.</p>`;
    for (const b of $$('[data-part]', root)) b.addEventListener('click', () => { const w = parts.find(x => x.id === b.dataset.part); if (on || w.text) openWriting(w); });
    for (const b of $$('[data-start]', root)) b.addEventListener('click', () => { const l = b.dataset.start, f = examFile(l); if (!f) return; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer : le chronomètre démarre'; return; } S.state.exam = { id: 'x' + Date.now().toString(36), month: ymd().slice(0, 7), lvl: l, dossier: f.id, t0: Date.now(), mins: EXAM[l].mins, t: Date.now() }; saveState(); showPage(); });
    $('#xEnd', root)?.addEventListener('click', e => { const b = e.currentTarget; if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Confirmer : rendre ma copie'; return; } S.state.exam = Object.assign({}, ex, { end: Date.now(), t: Date.now() }); saveState(); showPage(); });
    if ($('#xLeft', root)) { const el = $('#xLeft', root), tick = () => { const s = ex.t0 + ex.mins * 60000 - Date.now(); el.innerHTML = s > 0 ? `${clock(s)}<small>restantes</small>` : '<span style="font-size:30px">Temps écoulé</span>'; }; tick(); const it = setInterval(() => { if (!el.isConnected) clearInterval(it); else tick(); }, 1000); }
  });
}

/* ---- on the home page : what there is to write today, in three lines at most ---- */
function writeCard() {
  const due = sentenceDue().length, td = tradToday(), d = drafts()[0], wk = d ? null : weekSubject(), rows = [];
  if (due) rows.push(['due', `${plural(due, 'phrase')} à réécrire`, 'Tes erreurs passées']);
  if (td < TRAD_N && S.decks.length) rows.push(['trad', 'Phrases du jour', td ? `${plural(td, 'phrase')} sur ${TRAD_N} aujourd’hui` : `${TRAD_N} phrases à traduire, sans IA`]);
  if (d) rows.push(['draft', d.title || 'Texte libre', `${kindName(d)} en cours · ${plural(d.words || 0, 'mot')}${goalText(d) ? ' sur ' + (d.min || d.max) : ''}`]);
  else if (wk) rows.push(['week', wk.title, `Sujet de la semaine · ${KIND[wk.kind][0][0].toLowerCase() + KIND[wk.kind][0].slice(1)}`]);
  return rows.length ? `<h2>Écriture</h2><div class="card" style="padding:4px 16px" id="wCard">${rows.map(([k, t, s]) => `<button class="item" data-w2="${k}"><div class="t" style="font-family:var(--ui)">${esc(typo(t))}</div><div class="s">${esc(s)}</div></button>`).join('')}</div>` : '';
}
function bindWriteCard(v) {
  const go = { due: () => startErrors(), trad: () => startTrad(), draft: () => { const d = drafts()[0]; if (d) openWriting(d); }, week: () => { const t = weekSubject(); if (t) startWriting(t); } };
  for (const b of $$('[data-w2]', v)) b.addEventListener('click', () => go[b.dataset.w2]());
}

/* ================= GRAMMAIRE ================= */
/* a missed exercise comes back like a sentence of « Mes erreurs » : S.state.exos, key « lesson#fingerprint of the question » */
const exKey = x => x.lesson.id + '#' + Math.floor(hash01(x.q + '|' + (x.s || '')) * 4294967296).toString(36);
const lessonEx = l => (l.exercises || []).map(e => Object.assign({ lesson: l }, e));
const exosDue = () => { const m = S.state.exos; return S.lessons.flatMap(lessonEx).filter(x => isDue(m[exKey(x)])).sort((a, b) => m[exKey(a)].due - m[exKey(b)].due); };
function recordEx(x, ok) { const m = S.state.exos, k = exKey(x); if (ok && (!m[k] || !isDue(m[k]))) return; m[k] = redo(m[k], ok); trimMap(m, 400); saveState(); }
/* a typed answer : 'same', 'virgule' (right, look at the comma), 'ponct' (the comma is what the lesson is about), 'accents', ''.
   An answer that is itself a sign (« : ») is compared as it is */
function checkTyped(x, v) {
  const models = (Array.isArray(x.answer) ? x.answer : [x.answer]).map(String), word = s => /[\p{L}\p{N}]/u.test(s);
  if (!word(v)) return models.some(m => plain(m) === plain(v)) ? 'same' : '';
  const r = compareTo(v, models.filter(word));
  return r === 'virgule' && x.lesson.id === 'ponctuation' ? 'ponct' : r;
}
const lvTag = l => `<span class="tag ${l === 'B2' ? 'green' : 'red'}">${esc(l || 'B2')}</span>`;
function renderGram(v) {
  const g = S.state.grammar, due = exosDue().length;
  const levels = ['B2', 'C1', 'C2'];
  v.innerHTML = `<h1>Grammaire B2 → C2</h1><p class="lead">Leçons courtes avec contrastes espagnol-français, et exercices corrigés. Les exercices ratés reviennent dès le lendemain, jusqu’à ce que tu les saches.</p>
    <div class="row" style="margin:14px 0 4px">${due ? `<button class="btn primary" id="redoEx">À refaire (${due})</button>` : ''}<button class="btn${due ? '' : ' primary'}" id="drill" ${S.lessons.length ? '' : 'disabled'}>Grammaire express (10)</button></div>
    ${levels.map(lv => { const ls = S.lessons.filter(l => (l.level || 'B2') === lv); return ls.length ? `<h2>Niveau ${lv}</h2><div class="card" style="padding:2px 16px">${ls.map(l => { const p = g[l.id], last = p && (p.score != null ? p.score : p.best); return `<button class="item" data-l="${esc(l.id)}"><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><div class="t">${esc(typo(l.title))}</div>${p ? `<div class="bar" title="${last} %"><i style="width:${last}%"></i></div>` : ''}</div><div class="m"><span>${esc(l.tag || '')}</span><span>${(l.exercises || []).length} exercices</span>${p ? `<span>dernier score ${last} %${p.best > last ? `, record ${p.best} %` : ''}</span>` : ''}</div></button>`; }).join('')}</div>` : ''; }).join('')}
    ${S.lessons.length ? '' : '<div class="empty">Leçons en cours de chargement.</div>'}`;
  $('#redoEx', v)?.addEventListener('click', () => runExercises('À refaire', exosDue().slice(0, 15), null));
  $('#drill', v)?.addEventListener('click', () => startDrill());
  for (const b of $$('[data-l]', v)) b.addEventListener('click', () => openLesson(S.lessonById[b.dataset.l]));
}
/* lesson blocks; every French word can be tapped (the Spanish translations cannot) */
function blocksHtml(blocks, R) {
  const t = x => tapHtml(R, x, { rich: true });
  return (blocks || []).map(b => {
    if (b.h) return `<h3>${t(b.h)}</h3>`;
    if (b.p) return `<p>${t(b.p)}</p>`;
    if (b.ul) return `<ul>${b.ul.map(x => `<li>${t(x)}</li>`).join('')}</ul>`;
    if (b.table) return `<div class="scroll"><table>${b.table.map((r, i) => `<tr>${r.map(c => i ? `<td>${t(c)}</td>` : `<th>${t(c)}</th>`).join('')}</tr>`).join('')}</table></div>`;
    if (b.ex) return `<div class="exs">${b.ex.map(e => `<div class="ex">${t(e.fr)}${e.es ? `<span class="es">${esc(e.es)}</span>` : ''}</div>`).join('')}</div>`;
    if (b.tip) return `<div class="tip">${t(b.tip)}</div>`;
    return '';
  }).join('');
}
function openLesson(l) {
  if (!l) return;
  openPage(l.title, root => {
    const R = tapCtx(l.title);
    const head = tapHtml(R, l.title), intro = l.intro ? tapHtml(R, l.intro, { rich: true }) : '';
    root.innerHTML = `<article class="lesson"><div class="row">${lvTag(l.level)}${l.tag ? `<span class="tag">${esc(l.tag)}</span>` : ''}</div>
      <h1 style="font-size:26px;margin-top:10px">${head}</h1>${intro ? `<p class="lead" style="font-family:var(--read)">${intro}</p>` : ''}
      ${blocksHtml(l.blocks, R)}</article>
      <p class="hint">Touche un mot de la leçon pour le chercher et l’ajouter à tes mots.</p>
      <div class="card" style="margin-top:24px"><h3>Exercices</h3><p class="muted small" style="margin:4px 0 12px">${(l.exercises || []).length} questions, corrigées une par une.</p><button class="btn primary" id="go" ${(l.exercises || []).length ? '' : 'disabled'}>Commencer</button></div>`;
    $('#go', root).onclick = () => runExercises(l.title, lessonEx(l), l.id);
    bindTap(root, () => R);
  });
}
/* ten questions : the missed ones that are due first, then the lessons mastered least (by their last score) */
function startDrill() {
  const g = S.state.grammar, due = shuffle(exosDue().slice(0, 12)).slice(0, 6), had = new Set(due.map(exKey));
  const pool = S.lessons.flatMap(l => { const p = g[l.id], w = p ? (100 - (p.score != null ? p.score : p.best)) / 25 + 0.5 : 2; return lessonEx(l).filter(x => !had.has(exKey(x))).map(x => ({ x, w: w + Math.random() * 2 })); });
  const chosen = [...due, ...shuffle(pool.sort((a, b) => b.w - a.w).slice(0, 40)).slice(0, 10 - due.length).map(x => x.x)];
  if (chosen.length) runExercises('Grammaire express', shuffle(chosen), null);
}
function runExercises(title, list, lessonId) {
  openPage(title, root => {
    let i = 0, score = 0, R = null;
    bindTap(root, () => R);
    const draw = () => {
      if (i >= list.length) {
        const pct = Math.round(100 * score / list.length);
        if (lessonId) { const p = S.state.grammar[lessonId] || { best: 0, tries: 0 }; S.state.grammar[lessonId] = { best: Math.max(p.best || 0, pct), tries: (p.tries || 0) + 1, last: Date.now(), score: pct }; saveState(); }

        root.innerHTML = `<div class="hero"><div class="kicker">Résultat</div><div class="big">${score}<small>/ ${list.length}</small></div><p class="lead">${pct >= 85 ? 'Excellent.' : pct >= 60 ? 'Bien : relis les explications des erreurs.' : 'Reprends la leçon puis réessaie.'}${score < list.length ? ' Les exercices ratés reviennent demain.' : ''}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="again">Recommencer</button><button class="btn" id="fin">Fermer</button></div></div>`;
        $('#fin', root).onclick = closePage; $('#again', root).onclick = () => { i = 0; score = 0; list = shuffle(list); delete root.dataset.answered; draw(); };
        return;
      }
      const x = list[i], typed = x.type === 'input' || x.type === 'rewrite';
      const answers = typed ? (Array.isArray(x.answer) ? x.answer : [x.answer]).map(String) : [String((x.options || [])[x.answer])];
      // the words of the sentence can be tapped before the answer too (the blank stays hidden in the sheet until then)
      R = tapCtx(x.lesson.title); R.fill = blankFill([answers[0]]); R.hideSrc = x.lesson.title;
      const head = x.type === 'rewrite' ? `<p class="consigne2">${tapHtml(R, x.q)}</p><p class="qtext">${tapHtml(R, x.s)}</p>` : `<p class="qtext">${tapBlank(R, x.q)}</p>`;
      root.innerHTML = `<div class="progress"><i style="width:${Math.round(100 * i / list.length)}%"></i></div>
        <div class="kicker">${esc(x.lesson.title.length > 50 ? x.lesson.title.slice(0, 48) + '…' : x.lesson.title)} · ${i + 1}/${list.length}</div>
        ${head}
        ${x.type === 'rewrite' ? `<div class="field"><textarea id="inp" class="lined" lang="fr" spellcheck="false" autocapitalize="sentences" aria-label="Ta phrase" placeholder="Écris la nouvelle phrase" style="min-height:112px"></textarea></div><div class="row"><button class="btn small ghost" id="from">Reprendre la phrase</button><button class="btn primary grow" id="ok">Valider</button></div>`
          : x.type === 'input' ? `<div class="row"><input type="text" id="inp" autocomplete="off" autocapitalize="off" autocorrect="off" spellcheck="false" lang="fr" placeholder="Ta réponse" style="flex:1"><button class="btn primary" id="ok">Valider</button></div>`
          : `<div class="opts">${(x.options || []).map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`}
        <div id="fb"></div>`;
      const finish = (ok, given, note, open) => {
        // open : a rewritten sentence that differs from the models ; the learner may say that it is right too
        if (ok) score++; if (!open) recordEx(x, ok); touch(); if (x.type === 'rewrite') addVol('w', countWords(given));
        R.reveal = true;
        const near = x.type === 'rewrite' ? answers.map(a => [diffOps(given, a).filter(o => o[0] !== '=').length, a]).sort((a, b) => a[0] - b[0])[0][1] : answers[0], more = x.type === 'rewrite' ? answers.filter(a => a !== near) : [];
        const full = x.type === 'rewrite' ? (ok ? '' : `<div class="diff">${diffHtml(given, near)}</div>`) + `<div>${tapHtml(R, near)}</div>` : tapHtml(R, String(x.q).replace('___', () => '[' + answers[0].replace(/[[\]]/g, '') + ']'), { br: true });
        $('#fb', root).innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><div class="kicker" style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'Juste' : open ? 'Compare avec le modèle' : 'Pas tout à fait'}${note ? ' · ' + esc(note) : ''}</div><div class="full">${full}</div>${more.length ? `<div class="small muted">Aussi possible : ${more.map(a => tapHtml(R, a)).join(' <span aria-hidden="true">/</span> ')}</div>` : ''}${x.explain ? `<div class="small" style="margin-top:6px">${tapHtml(R, x.explain, { rich: true })}</div>` : ''}<div id="why"></div></div>
          <div class="row" style="margin-top:12px">${S.sample ? `<button class="btn small" id="whyBtn">Pourquoi ? (Claude)</button>` : ''}${open ? '<button class="btn small" id="mine">Ma phrase est juste aussi</button>' : ''}<button class="btn primary grow" id="next">${open ? 'À refaire' : i + 1 < list.length ? 'Suivante' : 'Voir le résultat'}</button></div>`;
        const go = good => { if (open) { recordEx(x, good); if (good) score++; } i++; draw(); $('#pbody').scrollTop = 0; };
        $('#next', root).onclick = () => go(false); $('#next', root).focus({ preventScroll: true }); $('#fb', root).scrollIntoView({ block: 'nearest' });
        $('#mine', root)?.addEventListener('click', () => go(true));
        $('#whyBtn', root)?.addEventListener('click', e => explainWhy(x, near, given, e.currentTarget));
      };
      if (typed) {
        const inp = $('#inp', root); if (inp.tagName === 'TEXTAREA') autoGrow(inp); inp.focus({ preventScroll: true });
        const go = () => {
          if (root.dataset.answered === String(i)) return; const v = inp.value.trim(); if (!v) return; root.dataset.answered = String(i);
          const r = checkTyped(x, v), ok = r === 'same' || r === 'virgule';
          inp.disabled = true; $('#ok', root).disabled = true; $('#from', root)?.remove();
          finish(ok, v, r === 'virgule' ? 'regarde la virgule' : r === 'ponct' ? 'la virgule compte ici' : r === 'accents' ? 'les accents comptent' : ok || x.type === 'rewrite' ? '' : 'tu as écrit « ' + v + ' »', x.type === 'rewrite' && !r);
        };
        $('#ok', root).onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } });
        $('#from', root)?.addEventListener('click', e => { inp.value = x.s; inp.focus(); e.currentTarget.remove(); });
      } else {
        for (const b of $$('.opt', root)) b.addEventListener('click', () => {
          if (root.dataset.answered === String(i)) return; root.dataset.answered = String(i);
          const k = +b.dataset.k; const ok = k === x.answer;
          for (const o of $$('.opt', root)) { o.disabled = true; if (+o.dataset.k === x.answer) o.classList.add('right'); }
          if (!ok) b.classList.add('wrong');
          finish(ok, x.options[k]);
        });
      }
    };
    draw();
  });
}
async function explainWhy(x, ans, given, btn) {
  if (!S.sample) return; btn.disabled = true; const box = $('#why');
  box.innerHTML = '<p class="think small">Claude réfléchit…</p>';
  const prompt = `Exercice de grammaire française (leçon : « ${x.lesson.title} ») : ${x.q}${x.s ? `\nPhrase de départ : « ${x.s} »` : ''}${x.options ? `\nOptions : ${x.options.join(' / ')}` : ''}
Bonne réponse : « ${ans} ». Réponse de l'apprenant : « ${given || '—'} ».
Explique en ESPAGNOL, en 3 à 5 phrases simples, pourquoi la bonne réponse est correcte${given && norm(given) !== norm(ans) ? ' et pourquoi celle de l’apprenant ne convient pas' : ''}, avec la règle à retenir et, si utile, le contraste avec l'espagnol. Texte brut, sans titre.`;
  try { await S.sample(prompt, { modelTier: 'quick', onText: ({ text }) => { box.innerHTML = `<p class="small" style="margin:10px 0 0;white-space:pre-wrap">${esc(text)}</p>`; } }); }
  catch (e) { hideClaudeIfDenied(e); box.innerHTML = `<p class="muted small">${esc(sampleErr(e))}</p>`; btn.disabled = false; }
}

/* ================= Boot ================= */
function showDate() { $('#today').innerHTML = `<span class="dl">${esc(frDate(ymd(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span class="ds">${esc(frDate(ymd(), { weekday: 'short', day: 'numeric', month: 'short' }))}</span>`; }
showDate();
takeDrafts(); S.ready = true;   // (from here on, what another tab writes is looked at)
window.addEventListener('hashchange', route);
if (PWA) S.newsImported = loadImported();
initCloud();
loadData().then(() => { S.loaded = true; checkedAt = Date.now(); route(); if (PWA && needRetry()) retrySoon(2); }).catch(() => { $('#view').innerHTML = '<p class="muted">Impossible de charger le contenu. Recharge la page.</p>'; });
}
