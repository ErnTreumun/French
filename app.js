{
'use strict';
/* ================= Utilities ================= */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ESC[c]);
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
const stripSe = s => String(s || '').replace(/^(se|s['’])\s*/i, '').trim();
const stripPart = s => String(s || '').replace(/^(du|de la|de l['’])\s*/i, '').trim();
const LS = {
  get(k, d) { try { const v = localStorage.getItem('carnet:' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set(k, v) { try { localStorage.setItem('carnet:' + k, JSON.stringify(v)); } catch { } },
  trySet(k, v) { try { localStorage.setItem('carnet:' + k, JSON.stringify(v)); return true; } catch { return false; } },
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
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.hidden = false; clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600); }

/* ================= State ================= */
const defState = () => ({ settings: { dir: 'both', newPerDay: 20, newOrder: 'mix', fs: 19, rate: 0.9 }, grammar: {}, stats: { days: {} }, read: {}, favs: {}, upd: 0 });
const S = {
  decks: [], deckById: {}, lessons: [], lessonById: {}, stories: [], news: [], newsDb: [], newsImported: [],
  words: LS.get('words', {}),
  state: (() => { const s = Object.assign(defState(), LS.get('state', {})); s.settings = Object.assign(defState().settings, s.settings); s.stats = Object.assign({ days: {} }, s.stats); if (!s.favs || typeof s.favs !== 'object') s.favs = {}; return s; })(),
  texts: LS.get('texts', []),
  db: null, uid: null, sample: null, tts: null, cloud: 'local', loaded: false,
  tab: 'aujourdhui', lire: 'actu', mots: 'mes', storyTheme: 'tous', newsDate: null, breveDate: null, homeStory: {}, q: '', sort: 'recent', from: 'all', wall: false, deckList: new Set(),
};
const liveWords = () => Object.values(S.words).filter(w => w && !w.deleted);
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
function saveWord(w) { w.upd = Date.now(); S.words[w.id] = w; LS.set('words', S.words); dirty.add(w.id); persistDirty(); pushWord(w.id); updateBadge(); }
const writing = {};
function wordsCol() { return S.db.doc('data/users/' + S.uid + '/carnet').collection('words'); }
async function pushWord(id) {
  if (!S.db || !S.uid) return;
  if (writing[id]) { writing[id].again = true; return; }
  writing[id] = { again: false };
  try {
    do { writing[id].again = false; const w = S.words[id]; if (w) await wordsCol().doc(id).set(clone(w)); } while (writing[id].again);
    dirty.delete(id); persistDirty();
  } catch (e) { if (e && e.code === 'quota_exceeded') toast('Stockage plein : supprime des mots anciens.'); }
  finally { delete writing[id]; }
}
function flushDirty() { for (const id of [...dirty]) pushWord(id); }
let stT, stBusy = false, stAgain = false;
function saveState() { S.state.upd = Date.now(); LS.set('state', S.state); clearTimeout(stT); stT = setTimeout(pushState, 2000); }
async function pushState() {
  if (!S.db || !S.uid) return;
  if (stBusy) { stAgain = true; return; }
  stBusy = true;
  try { do { stAgain = false; await S.db.doc('data/users/' + S.uid + '/state').set(clone(S.state)); } while (stAgain); } catch { }
  finally { stBusy = false; }
}
let txT;
function saveTexts() {
  S.texts = S.texts.slice(0, 40); LS.set('texts', S.texts); clearTimeout(txT);
  txT = setTimeout(async () => {
    if (!S.db || !S.uid) return;
    const items = []; let size = 0;
    for (const t of S.texts) { const n = JSON.stringify(t).length; if (size + n > 200000) break; items.push(t); size += n; }
    try { await S.db.doc('data/users/' + S.uid + '/texts').set({ items: clone(items), upd: Date.now() }); } catch { }
  }, 1500);
}
function touch(n = 1) { const d = ymd(); S.state.stats.days[d] = (S.state.stats.days[d] || 0) + n; const keys = Object.keys(S.state.stats.days).sort(); while (keys.length > 120) delete S.state.stats.days[keys.shift()]; saveState(); }
function streak() {
  const days = S.state.stats.days; let n = 0; const d = new Date();
  if (!days[ymd(d)]) d.setDate(d.getDate() - 1);
  while (days[ymd(d)]) { n++; d.setDate(d.getDate() - 1); }
  return n;
}
function mergeState(r) {
  const L = S.state;
  for (const [k, v] of Object.entries(r.grammar || {})) { const l = L.grammar[k] || {}; L.grammar[k] = { best: Math.max(v.best || 0, l.best || 0), tries: Math.max(v.tries || 0, l.tries || 0), last: Math.max(v.last || 0, l.last || 0) }; }
  Object.assign(L.read, r.read || {});
  for (const [k, v] of Object.entries(r.favs || {})) { const l = L.favs[k]; if (v && typeof v === 'object' && (!l || (v.t || 0) > (l.t || 0))) L.favs[k] = { on: !!v.on, t: v.t || 0 }; }
  for (const [d, n] of Object.entries((r.stats && r.stats.days) || {})) L.stats.days[d] = Math.max(n, L.stats.days[d] || 0);
  if ((r.upd || 0) > (L.upd || 0)) { L.settings = Object.assign(L.settings, r.settings || {}); document.documentElement.style.setProperty('--fs', L.settings.fs + 'px'); }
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
      if (!snap.metadata.fromCache) { clearTimeout(timer); setSync('ok'); }
      let changed = false; const seen = new Set();
      for (const d of snap.docs) {
        const r = d.data(); seen.add(d.id); const l = S.words[d.id];
        if (!l || (r.upd || 0) > (l.upd || 0)) { S.words[d.id] = clone(r); changed = true; }
        else if ((l.upd || 0) > (r.upd || 0)) dirty.add(d.id);
      }
      if (!snap.metadata.fromCache) for (const id of Object.keys(S.words)) if (!seen.has(id)) dirty.add(id);
      LS.set('words', S.words); persistDirty(); flushDirty();
      if (changed && S.loaded) { updateBadge(); softRefresh(); }
    }, () => { clearTimeout(timer); setSync('off'); });
    S.db.doc('data/users/' + uid + '/state').onSnapshot(snap => {
      if (!snap.exists) { if (!snap.metadata.fromCache) pushState(); return; }
      const r = snap.data(); const before = JSON.stringify(S.state);
      mergeState(r); LS.set('state', S.state);
      if (JSON.stringify(S.state) !== before && S.loaded) softRefresh();
      const merged = clone(S.state); delete merged.upd; const rr = clone(r); delete rr.upd;
      if (!snap.metadata.fromCache && JSON.stringify(merged) !== JSON.stringify(rr)) { clearTimeout(stT); stT = setTimeout(pushState, 1500); }
    }, () => { });
    S.db.doc('data/users/' + uid + '/texts').onSnapshot(snap => {
      if (!snap.exists) return;
      const items = (snap.data().items || []); const ids = new Set(S.texts.map(t => t.id)); let ch = false;
      for (const it of items) if (!ids.has(it.id)) { S.texts.push(it); ch = true; }
      if (ch) { S.texts.sort((a, b) => (b.created || 0) - (a.created || 0)); LS.set('texts', S.texts); if (S.loaded) softRefresh(); }
    }, () => { });
  } catch { setSync('local'); }
}
function softRefresh() {
  const v = $('#view'); const ae = document.activeElement;
  const busy = $$('#view textarea, #view #pTitle').some(e => e.value) || (v.contains(ae) && ae.matches('input,textarea,select') && ae.id !== 'q');
  if ($('#page').hidden && $('#sheet').hidden && !busy) refresh(); else { S.viewStale = true; updateBadge(); }
}

/* ================= Standalone app (PWA): this device's storage and voice; no paid service ================= */
const backupJSON = () => JSON.stringify({ app: 'carnet', v: 1, words: S.words, state: S.state, texts: S.texts });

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
    res = base ? Object.assign(base, { form: res.form || `forme de ${res.lemmaOf}` }) : null;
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
  const [decks, gram, stories] = await Promise.all([get('decks', m.decks), get('grammar', m.grammar), get('stories', m.stories), loadNews(m)]);
  S.decks = decks.filter(Boolean).filter(d => Array.isArray(d.cards));
  S.deckById = Object.fromEntries(S.decks.map(d => [d.id, d]));
  S.lessons = gram.filter(Boolean).flatMap(g => g.lessons || []).filter(l => l && l.id);
  S.lessonById = Object.fromEntries(S.lessons.map(l => [l.id, l]));
  S.stories = stories.filter(Boolean).flatMap(s => s.stories || []).filter(s => s && s.id && s.text);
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
const TABS = ['aujourdhui', 'lire', 'mots', 'grammaire'];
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
  else if (S.tab === 'mots') renderMots(v);
  else renderGram(v);
  updateBadge();
}
function updateBadge() { const n = dueCount().total; const b = $('#badge'); b.hidden = !n; b.textContent = n > 99 ? '99+' : n; }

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
  // « À la une » : the articles (Claude's review) ; the brèves only when there is no article at all
  const arts = S.news.filter(n => n.kind !== 'breve'), brv = S.news.filter(n => n.kind === 'breve'), src = arts.length ? arts : brv;
  const lastDate = src[0]?.date; const top = src.filter(n => n.date === lastDate).slice(0, 3);
  const weekend = [0, 6].includes(new Date().getDay());
  const late = !lastDate || lastDate >= ymd() ? '' : !PWA ? (weekend ? 'Pas de revue de presse le week-end. Les brèves du jour sont dans l’app installée.' : 'La revue de presse du jour arrive dans la matinée.')
    : arts.length ? (weekend ? 'Pas de revue de presse le week-end.' : 'Les articles de Claude d’aujourd’hui ne sont pas encore collés ici (Lire → Actu → «&nbsp;Coller les articles de Claude&nbsp;»).')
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
  ${arts.length && brv.length ? `<div class="row" style="margin-top:10px"><button class="btn small ghost" id="goBreves">Les brèves de la presse →</button></div>` : ''}
  ${stories ? `<h2>Les récits du jour</h2>${stories}` : ''}
  <h2>Grammaire express</h2>
  <div class="card"><p style="margin:0 0 12px">10 questions tirées des leçons B2–C1, en priorité celles que tu maîtrises le moins.</p>
    <div class="row"><button class="btn primary small" id="goDrill" ${S.lessons.length ? '' : 'disabled'}>Commencer</button><span class="muted small">${gDone} leçon${gDone > 1 ? 's' : ''} travaillée${gDone > 1 ? 's' : ''} sur ${S.lessons.length}</span></div></div>`;
  bindCommon(v);
  $('#goRev', v)?.addEventListener('click', () => startReview());
  $('#goQuiz', v)?.addEventListener('click', () => startQuiz());
  $('#goDecks', v)?.addEventListener('click', () => { S.mots = 'paquets'; location.hash = '#mots'; });
  $('#goDrill', v)?.addEventListener('click', () => startDrill());
  $('#goBreves', v)?.addEventListener('click', () => { S.lire = 'breves'; location.hash = '#lire'; });
  for (const c of $$('[data-scard]', v)) bindStoryCard(c);
}
/* the two stories of the day on the home page : one written by Claude, one by an author (unread ones first, one a day).
   « Un autre au hasard » only changes the card, so that the reader can choose before opening it */
function storyOfDay(kind) {
  const all = S.stories.filter(s => kind === 'auteur' ? !!s.author : !s.author);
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
const THEMES = { tous: 'Tous', classique: 'Classiques', escalade: 'Escalade', labo: 'Labo', train: 'Train', paris: 'Paris', voyage: 'Voyage', societe: 'Société', absurde: 'Absurde', quotidien: 'Quotidien' };
const themeLabel = t => THEMES[t] || (t ? t[0].toUpperCase() + t.slice(1) : 'Récit');
const byline = s => s.author ? `${s.author}${s.year ? ', ' + s.year : ''}` : 'Écrit par Claude';
function storyCredit(s) {
  if (!s.author) return '<p class="hint">Micro-fiction écrite par Claude pour cette app. Le glossaire aussi.</p>';
  const src = s.source && safeUrl(s.source.url) ? ` Source : <a href="${esc(safeUrl(s.source.url))}" target="_blank" rel="noopener">${esc(s.source.name || 'Wikisource')} ↗</a>` : '';
  return `<p class="hint">Texte de ${esc(s.author)}${s.work ? `, <i>${esc(s.work)}</i>` : ''}${s.year ? ` (${esc(String(s.year))})` : ''}, dans le domaine public.${src} Glossaire préparé par Claude.</p>`;
}

/* ================= LIRE ================= */
function renderLire(v) {
  // the brèves (press headlines, installed app) have their own tab, apart from the articles of Claude's review
  const hasBreves = PWA || S.news.some(n => n.kind === 'breve');
  if (S.lire === 'breves' && !hasBreves) S.lire = 'actu';
  const seg = `<div class="seg${hasBreves ? ' tight' : ''}" role="group" aria-label="Type de lecture">${[['actu', 'Actu'], ...(hasBreves ? [['breves', 'Brèves']] : []), ['recits', 'Récits'], ['coller', 'Mes textes']].map(([k, l]) => `<button data-seg="${k}" aria-pressed="${S.lire === k}">${l}</button>`).join('')}</div>`;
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
    body = `<h1>Brèves</h1><p class="lead">Les titres du jour de la presse (Le Monde, France 24, franceinfo, Le Figaro ; pour Paris actu.fr, France 3, 20 Minutes et Le Parisien) et l’agenda de la Ville (« Que faire à Paris ? » : jazz, marchés, sport…), mis à jour plusieurs fois par jour. Chaque brève a le lien vers l’article complet. Touche n’importe quel mot pendant ta lecture.</p>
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
    const favs = S.stories.filter(s => isFav(s.id)).sort((a, b) => S.state.favs['story:' + b.id].t - S.state.favs['story:' + a.id].t);
    const themes = ['tous', 'favoris', ...new Set(S.stories.map(s => s.theme))];
    const mine = S.texts.filter(t => t.kind === 'story');
    const list = S.storyTheme === 'favoris' ? favs : S.stories.filter(s => S.storyTheme === 'tous' || s.theme === S.storyTheme);
    body = `<h1>Récits courts</h1><p class="lead">À lire entre deux stations : des textes d’auteurs français (classiques du domaine public) et des micro-fictions écrites par Claude.</p>
      <div class="chips" style="margin-top:14px">${themes.map(t => `<button class="chip" data-theme="${esc(t)}" aria-pressed="${t === S.storyTheme}">${t === 'favoris' ? `★ Favoris${favs.length ? ` (${favs.length})` : ''}` : esc(themeLabel(t))}</button>`).join('')}</div>
      ${S.sample ? `<div class="card" style="margin-bottom:12px"><h3>Inventer une histoire</h3><p class="muted small" style="margin:4px 0 10px">Claude écrit un récit inédit sur le thème choisi${liveWords().length >= 3 ? ', avec quelques mots de ton carnet' : ''}.</p>
        <div class="row"><select id="genTheme" style="width:auto;flex:1">${Object.entries(THEMES).filter(([k]) => k !== 'tous' && k !== 'classique').map(([k, l]) => `<option value="${k}"${k === (THEMES[S.storyTheme] && !['tous', 'classique'].includes(S.storyTheme) ? S.storyTheme : 'escalade') ? ' selected' : ''}>${l}</option>`).join('')}</select><button class="btn primary" id="genStory">Écrire</button></div><p id="genMsg" class="hint" hidden></p></div>` : ''}
      ${mine.length ? `<div class="card" style="padding:4px 16px;margin-bottom:12px">${mine.slice(0, 8).map(t => `<button class="item" data-text="${esc(t.id)}"><div class="m" style="margin:0 0 4px"><span class="tag green">Inventé pour toi</span><span>${esc(themeLabel(t.theme))}</span></div><div class="t">${esc(t.title)}</div></button>`).join('')}</div>` : ''}
      <div class="card" style="padding:4px 16px">${list.map(s => { const read = S.state.read['story:' + s.id]; return `<button class="item${read ? ' read' : ''}" data-story="${esc(s.id)}"><div class="m" style="margin:0 0 4px"><span class="tag">${esc(themeLabel(s.theme))}</span><span class="tag ${s.level === 'C1' ? 'red' : 'green'}">${esc(s.level || 'B2')}</span><span>${esc(byline(s))}</span>${read ? '<span>lu</span>' : ''}${isFav(s.id) ? '<span class="fav" aria-label="favori">★</span>' : ''}</div><div class="t">${esc(typo(s.title))}</div><div class="s">${esc(typo(String(s.text).slice(0, 140)))}</div></button>`; }).join('') || `<p class="muted">${S.storyTheme === 'favoris' ? 'Pas encore de favori. En lisant un récit, touche ☆ pour le garder ici.' : 'Aucun récit.'}</p>`}</div>`;
  } else {
    const pasted = S.texts.filter(t => t.kind !== 'story');
    body = `<h1>Mes textes</h1><p class="lead">Colle un article, un mail du labo, un message… et lis-le avec les mêmes outils.</p>
      <div class="card" style="margin-top:14px"><div class="field"><label for="pTitle">Titre</label><input type="text" id="pTitle" placeholder="Ex. : Article sur la réforme"></div>
      <div class="field"><label for="pText">Texte en français</label><textarea id="pText" placeholder="Colle ton texte ici"></textarea></div>
      <div class="row end"><button class="btn primary" id="pGo">Lire ce texte</button></div></div>
      ${pasted.length ? `<h2>Déjà collés</h2><div class="card" style="padding:4px 16px">${pasted.map(t => `<button class="item" data-text="${esc(t.id)}"><div class="t">${esc(t.title)}</div><div class="s">${esc(String(t.text).slice(0, 120))}</div></button>`).join('')}</div>` : ''}`;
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
    const t = { id: 't' + Date.now().toString(36), kind: 'paste', title: $('#pTitle').value.trim() || text.slice(0, 40) + '…', text: text.slice(0, 20000), created: Date.now() };
    S.texts.unshift(t); saveTexts(); corpus = null; openText(t);
  });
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
    S.texts.unshift(t); saveTexts(); corpus = null; msg.hidden = true; openText(t);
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
  });
}
function openStory(s) {
  markRead('story:' + s.id); touch();
  openReader({ title: s.title, kicker: s.author || themeLabel(s.theme), meta: [s.author ? [s.work, s.year].filter(Boolean).join(', ') : 'Écrit par Claude', s.level || 'B2', wc(s.text) + ' mots'], paras: String(s.text).split(/\n\s*\n/), vocab: s.glossary, vocabTitle: 'Glossaire', src: s.title, credit: storyCredit(s), favId: s.id, next: () => { const pool = S.stories.filter(x => !S.state.read['story:' + x.id] && x.id !== s.id); return pool.length ? pick(pool) : null; } });
}
function openText(t) {
  touch();
  openReader({ title: t.title, kicker: t.kind === 'story' ? 'Inventé pour toi' : 'Mon texte', meta: [wc(t.text) + ' mots'], paras: String(t.text).split(/\n\s*\n|\n/).filter(p => p.trim()), vocab: t.glossary, vocabTitle: 'Glossaire', src: t.title, textId: t.id });
}
const wc = s => (String(s).match(/[A-Za-zÀ-ÿœŒ]+/g) || []).length;
function openReader(doc) {
  const R = { tokens: [], paras: [], doc, sel: null };
  openPage(doc.kicker || 'Lecture', (root, tools) => {
    const known = knownForms(); let pi = 0;
    const paras = doc.paras.filter(p => p.trim());
    const bodyHtml = paras.map(p => `<p data-p="${pi}">${tokenize(R, p.trim(), pi++, known)}</p>`).join('');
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
      ${doc.kicker ? `<div class="kicker">${esc(doc.kicker)}</div>` : ''}<h1>${titleHtml}</h1>
      ${doc.chapo ? `<p class="chapo">${chapoHtml}</p>` : ''}
      <div class="meta">${(doc.meta || []).map(m => `<span>${esc(m)}</span>`).join('<span>·</span>')}</div>
      ${srcTop ? `<div class="srctop">${srcTop}</div>` : ''}
      <div class="body" id="rbody">${bodyHtml}</div>
      ${vocab.length ? `<h2>${esc(doc.vocabTitle || 'Vocabulaire')}</h2><div class="vocab card" style="padding:4px 14px">${vocab.map((x, i) => `<div class="v"><div><b>${esc(x.fr)}</b><div class="muted small">${esc(x.es || '')}</div></div><button class="iconbtn${hasWord(x.fr) ? ' on' : ''}" data-v="${i}" aria-label="Ajouter ${esc(x.fr)}">${hasWord(x.fr) ? ico.check : ico.plus}</button></div>`).join('')}</div>` : ''}
      ${doc.breve && safeUrl(doc.sources?.[0]?.url) ? `<div class="row" style="margin-top:18px"><a class="btn" href="${esc(safeUrl(doc.sources[0].url))}" target="_blank" rel="noopener">Lire l’article complet ↗</a></div><p class="hint">Titre et résumé publiés par ${esc(doc.sources[0].name || 'le journal')} dans son flux d’actualités. L’article complet est sur son site, parfois réservé aux abonnés.</p>` : ''}
      ${!doc.breve && (doc.sources || []).length ? `<h2>Sources</h2><div class="sources">${doc.sources.map(s => safeUrl(s.url) ? `<a href="${esc(safeUrl(s.url))}" target="_blank" rel="noopener">${esc(s.name || s.url)} ↗</a>` : '').join('')}</div><p class="hint">Articles rédigés par Claude à partir de ces sources ; lis l’original pour aller plus loin.</p>` : ''}
      <p class="hint">Astuce : touche un mot pour le chercher, puis élargis la sélection avec « + » pour une expression. Les mots soulignés en pointillés sont déjà dans ton carnet.</p>
      ${doc.credit || ''}
      ${doc.next || doc.favId ? `<div class="row" style="margin-top:18px">${doc.favId ? `<button class="btn" id="favBtn" aria-pressed="false"></button>` : ''}${doc.next ? `<button class="btn" id="nextStory">Récit suivant</button>` : ''}</div>` : ''}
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
    $('#nextStory', root)?.addEventListener('click', () => { const n = doc.next(); if (n) { closePage(); openStory(n); } else toast('Tu as tout lu !'); });
    $('#delText', root)?.addEventListener('click', () => { S.texts = S.texts.filter(t => t.id !== doc.textId); saveTexts(); corpus = null; closePage(); });
  });
}
function setFs(d) { const s = S.state.settings; s.fs = Math.max(15, Math.min(26, s.fs + d)); document.documentElement.style.setProperty('--fs', s.fs + 'px'); saveState(); }
function listenAll(R, paras, btn, root) {
  if (!S.tts) return;
  if (btn.classList.contains('on')) { try { S.tts.stop(); } catch { } btn.classList.remove('on'); return; }
  btn.classList.add('on');
  const lines = paras.map((p, i) => ({ text: p.slice(0, 1900), id: 'p' + i, language: 'fr-FR' }));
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
    const txt = R.paras[p]; const i = txt.toLowerCase().replace(/[’']/g, "'").indexOf(target);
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
      <div class="row" style="margin:14px 0 6px"><button class="btn primary" id="rev" ${dc.total ? '' : 'disabled'}>Réviser${dc.total ? ' (' + dc.total + ')' : ''}</button><button class="btn" id="quiz" ${words.length >= 4 ? '' : 'disabled'}>Pratiquer</button>${S.sample ? `<button class="btn" id="write" ${words.length ? '' : 'disabled'}>Écrire</button>` : ''}</div>
      ${words.length ? `<div class="row" style="margin:14px 0 4px"><input type="search" id="q" placeholder="Chercher (français ou espagnol)" value="${esc(S.q)}" style="flex:1 1 180px"></div>
      <div class="row" style="margin:8px 0 4px;flex-wrap:nowrap"><select id="from" aria-label="Quels mots" style="flex:1 1 auto;min-width:0">${[['all', 'Tous mes mots'], ['free', `Hors paquets (${free})`], ...S.decks.filter(d => byDeck[d.id]).map(d => [d.id, `${d.title} (${byDeck[d.id]})`])].map(([k, l]) => `<option value="${esc(k)}"${S.from === k ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select><select id="sort" aria-label="Ordre" style="width:auto;flex:none">${[['recent', 'Récents'], ['due', 'À revoir'], ['hard', 'Difficiles'], ['az', 'A → Z']].map(([k, l]) => `<option value="${k}"${S.sort === k ? ' selected' : ''}>${l}</option>`).join('')}</select></div>
      ${S.from !== 'all' || q ? `<p class="tiny muted" id="wcount" style="margin:8px 2px 0">${list.length ? `${list.length} mot${list.length > 1 ? 's' : ''}${S.from === 'free' ? ' hors paquets : lus, entendus ou ajoutés à la main' : S.from !== 'all' ? ' de « ' + esc(S.deckById[S.from]?.title || '') + ' »' : ''}` : 'Aucun mot ne correspond.'}</p>` : ''}
      <div id="wlist">${list.slice(0, S.wall ? Infinity : 400).map(w => wordRowHtml(w, t)).join('')}</div>
      ${!S.wall && list.length > 400 ? `<button class="btn" id="wall" style="width:100%;margin-top:12px">Afficher les ${list.length - 400} autres</button>` : ''}`
      : `<div class="empty" style="margin-top:16px">Aucun mot encore. Touche des mots dans tes lectures, ajoute ceux que tu as vus ailleurs, ou prends-en dans un paquet thématique.<div class="row" style="margin-top:12px;justify-content:center"><button class="btn primary small" id="addW2">Ajouter un mot</button><button class="btn small" id="toDecks">Voir les paquets</button></div></div>`}`;
  } else {
    body = `<h1>Paquets thématiques</h1><p class="lead">Vocabulaire préparé pour ta vie en France : ajoute ce que tu ne connais pas encore à ton carnet, puis étudie les mots d’un paquet à part si tu veux.</p>
      <div class="stack" style="margin-top:16px">${S.decks.map(d => { const n = d.cards.filter(c => hasWord(c.fr)).length; const pct = Math.round(100 * n / Math.max(1, d.cards.length)); const due = n ? buildQueue(deckIds(d)).length : 0; return `<button class="card item" data-deck="${esc(d.id)}" style="border:1px solid var(--line)"><div class="row" style="justify-content:space-between;flex-wrap:nowrap"><div class="t" style="font-family:var(--ui);font-weight:700">${esc(d.title)}</div><span class="tiny muted" style="white-space:nowrap">${due ? `<span class="tag red">${due} à réviser</span> ` : ''}${n}/${d.cards.length}</span></div><div class="s">${esc(d.subtitle || '')}</div><div class="bar" style="width:100%;margin-top:10px"><i style="width:${pct}%"></i></div></button>`; }).join('') || '<p class="muted">Paquets en cours de chargement.</p>'}</div>`;
  }
  v.innerHTML = seg + body;
  for (const b of $$('[data-seg]', v)) b.addEventListener('click', () => { S.mots = b.dataset.seg; refresh(); });
  $('#rev', v)?.addEventListener('click', () => startReview());
  $('#quiz', v)?.addEventListener('click', () => startQuiz());
  $('#write', v)?.addEventListener('click', () => startWrite());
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
        <div class="row" id="dAdd" style="margin:14px 0">${addAllHtml()}</div>
        <p class="hint" style="margin-bottom:8px">Conseil : n’ajoute que les mots que tu ne connais pas — touche « + » sur chaque carte. Touche un mot d’un exemple pour le chercher.</p>
        ${tags.length > 1 ? tags.map(tg => `<h2>${esc(tg)}</h2>${cardsHtml(d.cards.filter(c => c.tag === tg))}${ownHtml(own.filter(w => w.inDecks[d.id] === tg))}`).join('') + cardsHtml(d.cards.filter(c => !c.tag)) + ownHtml(own.filter(w => !w.inDecks[d.id]))
          : cardsHtml(d.cards) + ownHtml(own)}`;
      bindStudy();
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
      <div id="impBox" hidden style="margin-top:12px"><textarea id="impText" placeholder="Colle ici une sauvegarde (JSON)"></textarea><div class="row end" style="margin-top:8px">${PWA ? '<label class="btn ghost" style="cursor:pointer">Choisir un fichier<input type="file" id="impFile" accept="application/json,.json" hidden></label>' : ''}<button class="btn primary" id="impGo">Importer</button></div></div>
      <textarea id="expText" hidden readonly style="margin-top:12px"></textarea>
      ${PWA ? pwaSettingsHtml() : ''}
      <h2>Statistiques</h2><div class="stat"><div><b>${liveWords().length}</b>mots</div><div><b>${streak()}</b>jours de série</div><div><b>${Object.values(S.state.stats.days).reduce((a, b) => a + b, 0)}</b>activités (120 j)</div></div>`;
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
      try { const d = JSON.parse($('#impText', root).value); if (!d || d.app !== 'carnet') throw 0; let n = 0; for (const w of Object.values(d.words || {})) { const l = S.words[w.id]; if (!l || (w.upd || 0) > (l.upd || 0)) { S.words[w.id] = w; dirty.add(w.id); n++; } } LS.set('words', S.words); persistDirty(); flushDirty(); if (d.state) { mergeState(d.state); saveState(); } if (Array.isArray(d.texts)) { const ids = new Set(S.texts.map(t => t.id)); for (const t of d.texts) if (t && t.id && !ids.has(t.id)) S.texts.push(t); S.texts.sort((a, b) => (b.created || 0) - (a.created || 0)); saveTexts(); } toast(n + ' mots importés'); }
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

/* ---- Writing practice with correction ---- */
function startWrite() {
  if (!S.sample) return;
  const words = liveWords(); if (!words.length) return;
  let w = pick([...words].sort((a, b) => lapses(b) - lapses(a)).slice(0, 12));
  openPage('Écrire', (root) => {
    const draw = (res) => {
      root.innerHTML = `<div class="kicker">Utilise ce mot dans une phrase</div>
        <div class="row" style="justify-content:space-between"><div><div class="lk-main" style="font-size:28px">${esc(w.fr)}</div><div class="lk-es">${esc(w.es || '')}</div></div><button class="btn small ghost" id="other">Un autre mot</button></div>
        <p class="hint">Idée : raconte ta journée, ta dernière séance de grimpe, un débat du labo… Une ou deux phrases suffisent.</p>
        <div class="field"><label for="wTxt">Ta phrase</label><textarea id="wTxt" style="min-height:110px" placeholder="Écris en français…">${esc(res ? res.text : '')}</textarea></div>
        <div class="row end"><button class="btn primary" id="check">Corriger</button></div><div id="wRes" style="margin-top:14px"></div>`;
      $('#other', root).onclick = () => { w = pick(words.filter(x => x.id !== w.id)) || w; draw(); };
      $('#check', root).onclick = () => check();
      if (res && res.r) showRes(res.r, res.text);
    };
    const showRes = (r, text) => {
      const box = $('#wRes', root);
      box.innerHTML = `<div class="fb ${r.correct ? 'ok' : 'ko'}">
        <div class="kicker" style="color:${r.correct ? 'var(--green)' : 'var(--red)'}">${r.correct ? 'Correct' : 'À corriger'}</div>
        ${!r.correct && r.corrected ? `<div class="full diff">${diffHtml(text, r.corrected)}</div>` : ''}
        ${(r.errors || []).map(e => `<div class="small" style="margin:6px 0"><del style="color:var(--red)">${esc(e.wrong || '')}</del> → <b style="color:var(--green)">${esc(e.right || '')}</b><div class="muted">${esc(e.why || '')}</div></div>`).join('')}
        ${r.natural ? `<div style="margin-top:8px"><div class="tiny muted" style="font-weight:700">Plus naturel</div><div class="full">${esc(typo(r.natural))}</div></div>` : ''}
        ${r.comment ? `<div class="small" style="margin-top:8px">${esc(r.comment)}</div>` : ''}</div>
        <div class="row" style="margin-top:12px"><button class="btn" id="keep">Garder la phrase corrigée comme contexte</button></div>`;
      $('#keep', root).onclick = () => { const s = r.corrected || text; const n = clone(S.words[w.id]); const tgt = stripSe(stripArt(n.fr)).split(' ')[0]; const re = new RegExp(`(${tgt.slice(0, Math.max(3, tgt.length - 2)).replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}[\\wÀ-ÿ'’-]*)`, 'i'); const br = re.test(s) ? s.replace(re, '[$1]') : s; n.ex = [{ fr: br, src: 'Ma phrase' }, ...(n.ex || [])].slice(0, 6); saveWord(n); toast('Contexte ajouté'); };
    };
    const check = async () => {
      const text = $('#wTxt', root).value.trim(); if (text.length < 4) { toast('Écris d’abord une phrase'); return; }
      const btn = $('#check', root); btn.disabled = true; $('#wRes', root).innerHTML = '<p class="think">Claude corrige…</p>';
      const prompt = `Tu es un professeur de français langue étrangère bienveillant mais exigeant. L'apprenant est hispanophone (niveau B1 à l'écrit, B2 à l'oral) et doit employer « ${w.fr} » (${w.es}) dans une phrase.
Sa phrase : «${text.slice(0, 1200)}»
Corrige TOUTES les erreurs (orthographe, accords, genre, conjugaison, prépositions, ordre des mots, calques de l'espagnol) et vérifie que le mot cible est bien employé.
Réponds UNIQUEMENT en JSON : {"correct": true ou false, "corrected": "la phrase corrigée avec le minimum de changements (identique si correcte)", "errors": [{"wrong": "extrait fautif", "right": "correction", "why": "explicación breve en español"}], "natural": "une version plus naturelle ou idiomatique si elle apporte quelque chose, sinon chaîne vide", "comment": "una frase de consejo o ánimo, en español"}`;
      try { const r = await S.sample.json(prompt, { cache: false }); if (!r || typeof r !== 'object') throw { code: 'invalid_json' }; touch(); draw({ text, r: { correct: !!r.correct, corrected: String(r.corrected || ''), errors: (Array.isArray(r.errors) ? r.errors : []).slice(0, 8).map(e => ({ wrong: String(e.wrong || ''), right: String(e.right || ''), why: String(e.why || '') })), natural: String(r.natural || ''), comment: String(r.comment || '') } }); }
      catch (e) { hideClaudeIfDenied(e); $('#wRes', root).innerHTML = `<p class="muted">${esc(sampleErr(e))}</p>`; btn.disabled = false; }
    };
    draw();
  });
}
function diffHtml(a, b) {
  const A = a.split(/(\s+)/), B = b.split(/(\s+)/); const n = A.length, m = B.length;
  if (n * m > 40000) return esc(b);
  const L = Array.from({ length: n + 1 }, () => new Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) for (let j = m - 1; j >= 0; j--) L[i][j] = A[i] === B[j] ? L[i + 1][j + 1] + 1 : Math.max(L[i + 1][j], L[i][j + 1]);
  let i = 0, j = 0, out = '';
  while (i < n && j < m) { if (A[i] === B[j]) { out += esc(A[i]); i++; j++; } else if (L[i + 1][j] >= L[i][j + 1]) { if (A[i].trim()) out += `<del>${esc(A[i])}</del>`; else out += esc(A[i]); i++; } else { if (B[j].trim()) out += `<ins>${esc(B[j])}</ins>`; else out += esc(B[j]); j++; } }
  while (i < n) { out += A[i].trim() ? `<del>${esc(A[i])}</del>` : esc(A[i]); i++; }
  while (j < m) { out += B[j].trim() ? `<ins>${esc(B[j])}</ins>` : esc(B[j]); j++; }
  return out;
}

/* ================= GRAMMAIRE ================= */
function renderGram(v) {
  const g = S.state.grammar;
  const levels = ['B2', 'C1'];
  v.innerHTML = `<h1>Grammaire B2 → C1</h1><p class="lead">Leçons courtes avec contrastes espagnol-français, et exercices corrigés.</p>
    <div class="row" style="margin:14px 0 4px"><button class="btn primary" id="drill" ${S.lessons.length ? '' : 'disabled'}>Grammaire express (10)</button></div>
    ${levels.map(lv => { const ls = S.lessons.filter(l => (l.level || 'B2') === lv); return ls.length ? `<h2>Niveau ${lv}</h2><div class="card" style="padding:2px 16px">${ls.map(l => { const p = g[l.id]; return `<button class="item" data-l="${esc(l.id)}"><div class="row" style="flex-wrap:nowrap;justify-content:space-between"><div class="t">${esc(typo(l.title))}</div>${p ? `<div class="bar" title="${p.best}%"><i style="width:${p.best}%"></i></div>` : ''}</div><div class="m"><span>${esc(l.tag || '')}</span><span>${(l.exercises || []).length} exercices</span>${p ? `<span>meilleur score ${p.best} %</span>` : ''}</div></button>`; }).join('')}</div>` : ''; }).join('')}
    ${S.lessons.length ? '' : '<div class="empty">Leçons en cours de chargement.</div>'}`;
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
    root.innerHTML = `<article class="lesson"><div class="row"><span class="tag ${l.level === 'C1' ? 'red' : 'green'}">${esc(l.level || 'B2')}</span>${l.tag ? `<span class="tag">${esc(l.tag)}</span>` : ''}</div>
      <h1 style="font-size:26px;margin-top:10px">${head}</h1>${intro ? `<p class="lead" style="font-family:var(--read)">${intro}</p>` : ''}
      ${blocksHtml(l.blocks, R)}</article>
      <p class="hint">Touche un mot de la leçon pour le chercher et l’ajouter à tes mots.</p>
      <div class="card" style="margin-top:24px"><h3>Exercices</h3><p class="muted small" style="margin:4px 0 12px">${(l.exercises || []).length} questions, corrigées une par une.</p><button class="btn primary" id="go" ${(l.exercises || []).length ? '' : 'disabled'}>Commencer</button></div>`;
    $('#go', root).onclick = () => runExercises(l.title, (l.exercises || []).map(e => Object.assign({ lesson: l }, e)), l.id);
    bindTap(root, () => R);
  });
}
function startDrill() {
  const g = S.state.grammar;
  const scored = S.lessons.map(l => ({ l, w: g[l.id] ? (100 - g[l.id].best) / 25 + 0.5 : 2 }));
  const pool = [];
  for (const { l, w } of scored) for (const e of (l.exercises || [])) pool.push({ e: Object.assign({ lesson: l }, e), w: w + Math.random() * 2 });
  const qs = pool.sort((a, b) => b.w - a.w).slice(0, 40); const chosen = shuffle(qs).slice(0, 10).map(x => x.e);
  if (!chosen.length) return;
  runExercises('Grammaire express', chosen, null);
}
function runExercises(title, list, lessonId) {
  openPage(title, root => {
    let i = 0, score = 0, R = null;
    bindTap(root, () => R);
    const draw = () => {
      if (i >= list.length) {
        const pct = Math.round(100 * score / list.length);
        if (lessonId) { const p = S.state.grammar[lessonId] || { best: 0, tries: 0 }; S.state.grammar[lessonId] = { best: Math.max(p.best || 0, pct), tries: (p.tries || 0) + 1, last: Date.now() }; saveState(); }

        root.innerHTML = `<div class="hero"><div class="kicker">Résultat</div><div class="big">${score}<small>/ ${list.length}</small></div><p class="lead">${pct >= 85 ? 'Excellent.' : pct >= 60 ? 'Bien : relis les explications des erreurs.' : 'Reprends la leçon puis réessaie.'}</p><div class="row" style="margin-top:14px"><button class="btn primary" id="again">Recommencer</button><button class="btn" id="fin">Fermer</button></div></div>`;
        $('#fin', root).onclick = closePage; $('#again', root).onclick = () => { i = 0; score = 0; list = shuffle(list); draw(); };
        return;
      }
      const x = list[i];
      const answers = x.type === 'input' ? (Array.isArray(x.answer) ? x.answer : [x.answer]).map(String) : [String((x.options || [])[x.answer])];
      // the words of the sentence can be tapped before the answer too (the blank stays hidden in the sheet until then)
      R = tapCtx(x.lesson.title); R.fill = blankFill([answers[0]]); R.hideSrc = x.lesson.title;
      const qHtml = tapBlank(R, x.q);
      root.innerHTML = `<div class="progress"><i style="width:${Math.round(100 * i / list.length)}%"></i></div>
        <div class="kicker">${esc(x.lesson.title.length > 50 ? x.lesson.title.slice(0, 48) + '…' : x.lesson.title)} · ${i + 1}/${list.length}</div>
        <p class="qtext">${qHtml}</p>
        ${x.type === 'input' ? `<div class="row"><input type="text" id="inp" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="Ta réponse" style="flex:1"><button class="btn primary" id="ok">Valider</button></div>`
          : `<div class="opts">${(x.options || []).map((o, k) => `<button class="opt" data-k="${k}">${esc(o)}</button>`).join('')}</div>`}
        <div id="fb"></div>`;
      const finish = (ok, given, note) => {
        if (ok) score++; touch();
        R.reveal = true;
        const full = tapHtml(R, String(x.q).replace('___', () => '[' + answers[0].replace(/[[\]]/g, '') + ']'), { br: true });
        $('#fb', root).innerHTML = `<div class="fb ${ok ? 'ok' : 'ko'}"><div class="kicker" style="color:${ok ? 'var(--green)' : 'var(--red)'}">${ok ? 'Juste' : 'Pas tout à fait'}${note ? ' · ' + esc(note) : ''}</div><div class="full">${full}</div>${x.explain ? `<div class="small">${tapHtml(R, x.explain, { rich: true })}</div>` : ''}<div id="why"></div></div>
          <div class="row" style="margin-top:12px">${S.sample ? `<button class="btn small" id="whyBtn">Pourquoi ? (Claude)</button>` : ''}<button class="btn primary grow" id="next">${i + 1 < list.length ? 'Suivante' : 'Voir le résultat'}</button></div>`;
        $('#next', root).onclick = () => { i++; draw(); }; $('#next', root).focus();
        $('#whyBtn', root)?.addEventListener('click', e => explainWhy(x, answers[0], given, e.currentTarget));
      };
      if (x.type === 'input') {
        const inp = $('#inp', root); inp.focus();
        const go = () => {
          if (root.dataset.answered === String(i)) return; const v = inp.value.trim(); if (!v) return; root.dataset.answered = String(i);
          const nv = v.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ');
          const exact = answers.some(a => a.toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ') === nv);
          const loose = !exact && answers.some(a => norm(a) === norm(v));
          inp.disabled = true; $('#ok', root).disabled = true;
          finish(exact || loose, v, loose ? 'attention aux accents' : (!exact ? 'tu as écrit « ' + v + ' »' : ''));
        };
        $('#ok', root).onclick = go; inp.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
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
  const prompt = `Exercice de grammaire française (leçon : « ${x.lesson.title} ») : ${x.q}${x.options ? `\nOptions : ${x.options.join(' / ')}` : ''}
Bonne réponse : « ${ans} ». Réponse de l'apprenant : « ${given || '—'} ».
Explique en ESPAGNOL, en 3 à 5 phrases simples, pourquoi la bonne réponse est correcte${given && norm(given) !== norm(ans) ? ' et pourquoi celle de l’apprenant ne convient pas' : ''}, avec la règle à retenir et, si utile, le contraste avec l'espagnol. Texte brut, sans titre.`;
  try { await S.sample(prompt, { modelTier: 'quick', onText: ({ text }) => { box.innerHTML = `<p class="small" style="margin:10px 0 0;white-space:pre-wrap">${esc(text)}</p>`; } }); }
  catch (e) { hideClaudeIfDenied(e); box.innerHTML = `<p class="muted small">${esc(sampleErr(e))}</p>`; btn.disabled = false; }
}

/* ================= Boot ================= */
function showDate() { $('#today').innerHTML = `<span class="dl">${esc(frDate(ymd(), { weekday: 'long', day: 'numeric', month: 'long' }))}</span><span class="ds">${esc(frDate(ymd(), { weekday: 'short', day: 'numeric', month: 'short' }))}</span>`; }
showDate();
window.addEventListener('hashchange', route);
if (PWA) S.newsImported = loadImported();
initCloud();
loadData().then(() => { S.loaded = true; checkedAt = Date.now(); route(); if (PWA && needRetry()) retrySoon(2); }).catch(() => { $('#view').innerHTML = '<p class="muted">Impossible de charger le contenu. Recharge la page.</p>'; });
}
