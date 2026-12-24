import { t, setLang, getLang, savedLang, LANGS, locale } from './i18n.js';
import { auth, db, createAccount, EMU } from './fb.js';
import { vLanding, initLanding, stopLanding, landingAct } from './landing.js';
import { SUR, AY } from './quran.js';
import { makeXlsx, readXlsx, readCsv } from './xlsx.js';
import { vPrivacy, CONTACT_EMAIL } from './privacy.js';
import { drawAtt, drawTable, attPng, attPdf } from './attreport.js';
import { onAuthStateChanged, signInWithEmailAndPassword, createUserWithEmailAndPassword, signOut, sendPasswordResetEmail, updatePassword } from 'firebase/auth';
import { getDocs, waitForPendingWrites, doc, getDoc, setDoc as _setDoc, updateDoc as _updateDoc, collection, query, where, onSnapshot, writeBatch as _writeBatch, deleteField } from 'firebase/firestore';

/* ───────────── helpers ───────────── */
const $ = id => document.getElementById(id);
const esc = v => String(v ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const pad = n => String(n).padStart(2, '0');
const iso = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const dt = s => new Date(s + 'T12:00:00');
const addDays = (s, n) => { const d = dt(s); d.setDate(d.getDate() + n); return iso(d); };
const addMonths = (s, n) => { const d = dt(s), day = d.getDate(); d.setDate(1); d.setMonth(d.getMonth() + n); d.setDate(Math.min(day, new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate())); return iso(d); };
const TRIAL_DAYS = 60;
// "5 days" with proper Arabic number agreement
const nDays = n => getLang() !== 'ar' ? n : n === 1 ? 'يوم واحد' : n === 2 ? 'يومين' : n <= 10 ? n + ' أيام' : n + ' يومًا';
// subscription of an institution: state none | ok | soon (7 days or less) | expired
function subInfo(i) {
  if (!i || !i.subEnd) return { state: 'none', days: null, plan: (i && i.plan) || '' };
  const days = Math.round((dt(i.subEnd) - dt(todayIso())) / 864e5);
  return { state: days < 0 ? 'expired' : days <= 7 ? 'soon' : 'ok', days, plan: i.plan || 'trial', end: i.subEnd };
}
const todayIso = () => iso(new Date());
const fmt = (s, o) => new Intl.DateTimeFormat(locale(), o).format(dt(s));
const dayName = (dow, w = 'long') => new Intl.DateTimeFormat(locale(), { weekday: w }).format(new Date(2024, 0, 7 + dow, 12));
const fmtTime = v => { if (!v) return ''; const [h, m] = v.split(':').map(Number); return new Intl.DateTimeFormat(locale(), { hour: 'numeric', minute: '2-digit' }).format(new Date(2024, 0, 1, h, m)); };
const rid = () => Math.random().toString(36).slice(2, 10);
const genPass = () => String(Math.floor(100000 + Math.random() * 900000));
const uniq = a => [...new Set(a)];
const ALPH = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
const genCode = () => Array.from({ length: 5 }, () => ALPH[Math.floor(Math.random() * ALPH.length)]).join('');
const errMsg = e => {
  const c = (e && (e.code || e.message)) || '';
  if (/invalid-credential|wrong-password|user-not-found|invalid-email/.test(c)) return t('errLogin');
  if (/email-already-in-use/.test(c)) return t('errEmailUsed');
  if (/weak-password/.test(c)) return t('errWeakPass');
  if (/permission-denied/.test(c)) return t('errDenied');
  if (/unavailable|network/.test(c)) return t('errOffline');
  if (/requires-recent-login/.test(c)) return t('reauthNeeded');
  return t('errGeneric');
};

const I = {
  clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6H9v6H5a1 1 0 01-1-1z"/>',
  users: '<circle cx="9" cy="8" r="3.2"/><path d="M3.5 19c.6-3.2 2.8-5 5.5-5s4.9 1.8 5.5 5"/><circle cx="17" cy="9" r="2.4"/><path d="M16 14.2c2.3.2 3.9 1.8 4.5 4.8"/>',
  teacher: '<circle cx="12" cy="7.5" r="3.3"/><path d="M5 20c.8-4 3.6-6.2 7-6.2s6.2 2.2 7 6.2"/>',
  book: '<path d="M4 5.5C6.5 4 9.5 4 12 5.8 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 .3-2.5-1.8-5.5-1.8-8-.3z"/><path d="M12 5.8v13.5"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M12 2.5v3M12 18.5v3M4.2 7l2.6 1.5M17.2 15.5l2.6 1.5M4.2 17l2.6-1.5M17.2 8.5l2.6-1.5"/>',
  globe: '<circle cx="12" cy="12" r="8.5"/><path d="M3.5 12h17M12 3.5c2.5 2.6 2.5 14.4 0 17M12 3.5c-2.5 2.6-2.5 14.4 0 17"/>',
  plus: '<path d="M12 5v14M5 12h14"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>',
  back: '<path d="M15 6l-6 6 6 6"/>', fwd: '<path d="M9 6l6 6-6 6"/>', search: '<circle cx="11" cy="11" r="6"/><path d="M20 20l-4.5-4.5"/>',
  out: '<path d="M15 4h3a2 2 0 012 2v12a2 2 0 01-2 2h-3M10 16l-4-4 4-4M6 12h10"/>', dots: '<circle cx="6" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="18" cy="12" r="1.4"/>',
  copy: '<rect x="8" y="8" width="11" height="11" rx="2"/><path d="M5 15V6a1 1 0 011-1h9"/>', key: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l2 2"/>',
  cal: '<rect x="4" y="5" width="16" height="15" rx="3"/><path d="M4 10h16M9 3v4M15 3v4"/>', shield: '<path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6z"/>',
  dl: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>', up: '<path d="M12 20V9M7 14l5-5 5 5M5 4h14"/>',
};
const ic = (n, s = 20) => `<svg class="ic" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${I[n]}</svg>`;

/* ───────────── state ───────────── */
const S = {
  screen: 'boot', user: null, role: null, instId: null, inst: null, me: null, teacherId: null, studentId: null, photos: {},
  students: [], teachers: [], groups: [], sessions: [], staff: [], staffAtt: [], apps: [], insts: [],
  tab: 'home', gid: null, day: todayIso(), open: null, sheet: null, err: '', q: '', fstatus: 'active', flevel: '', toast: '', busy: false,
  subs: [],
};
const stop = () => { S.subs.forEach(u => { try { u(); } catch (e) {} }); S.subs = []; };
let toastT;
// ---- offline support ----
// Firestore saves every write on the device at once and sends it when it can. Its promise only settles when the
// server confirms, so without internet the screen would wait forever. W() lets the screen move on after a short
// wait (or at once when offline) while the write keeps going in the background; a later failure is still shown.
const NET = { pending: 0, sentT: 0 };
function W(p) {
  NET.pending++; netUI(); let detached = false;
  const q = p.finally(() => { NET.pending--; if (!NET.pending && detached) { NET.sentT = Date.now(); setTimeout(netUI, 3200); } netUI(); });
  q.catch(e => { if (detached) toast(errMsg(e)); });
  if (!navigator.onLine) { detached = true; return Promise.resolve(); }
  return Promise.race([q, new Promise(r => setTimeout(() => { detached = true; r(); }, 3500))]);
}
const setDoc = (...a) => W(_setDoc(...a));
const updateDoc = (...a) => W(_updateDoc(...a));
const writeBatch = d => { const b = _writeBatch(d), c = b.commit.bind(b); b.commit = () => W(c()); return b; };
function netUI() {
  let el = document.getElementById('net');
  if (!el) { el = document.createElement('div'); el.id = 'net'; el.setAttribute('role', 'status'); el.setAttribute('aria-live', 'polite'); document.body.appendChild(el); }
  const off = !navigator.onLine, n = NET.pending + (NET.old ? 1 : 0), sent = !off && !n && Date.now() - NET.sentT < 3000;
  el.className = off ? 'off' : n ? 'busy' : sent ? 'ok' : '';
  el.textContent = off ? (n ? t('netOffPending') : t('netOff')) : n ? t('netSending') : sent ? t('netSent') : '';
}
addEventListener('online', () => { netUI(); if (S.retryOnline && auth.currentUser) { S.retryOnline = false; S.err = ''; S.screen = 'loading'; render(); resolveRole(auth.currentUser).catch(e => { S.err = errMsg(e); S.screen = 'role'; }).finally(render); } });
addEventListener('offline', netUI);
// records saved on the device before the app was closed are not counted by W(); watch them here
function trackQueued() {
  let settled = false; const p = waitForPendingWrites(db); p.then(() => { settled = true; }, () => {});
  setTimeout(() => { if (settled) return; NET.old = true; netUI(); p.then(() => { NET.old = false; NET.sentT = Date.now(); netUI(); setTimeout(netUI, 3200); }, () => { NET.old = false; netUI(); }); }, 400);
}
if ('serviceWorker' in navigator && (!EMU || /[?&]sw\b/.test(location.search))) navigator.serviceWorker.register('./sw.js').catch(() => {});

const toast = m => { S.toast = m; renderToast(); clearTimeout(toastT); toastT = setTimeout(() => { S.toast = ''; renderToast(); }, 2600); };
const isManager = () => S.role === 'director' || S.role === 'admin_staff';
const instPath = p => `institutions/${S.instId}/${p}`;
const activeStudents = () => S.students.filter(s => (s.status || 'active') === 'active');
const tById = id => S.teachers.find(x => x.id === id);
const sById = id => S.students.find(x => x.id === id);
const gById = id => S.groups.find(x => x.id === id);
const workDays = () => (S.inst && S.inst.workDays) || [6, 0, 1, 2, 3];
const weekStart = () => (S.inst && S.inst.weekStart != null ? S.inst.weekStart : 6);
const weekOf = s => { const d = dt(s), back = (d.getDay() - weekStart() + 7) % 7; const a = addDays(s, -back); return Array.from({ length: 7 }, (_, i) => addDays(a, i)); };
const sessionOf = (gid, day) => S.sessions.find(x => x.groupId === gid && x.date === day);

/* ───────────── boot & auth ───────────── */
// first visit: follow the browser language (Arabic, French, otherwise English)
setLang(savedLang() || (/^ar/i.test(navigator.language || '') ? 'ar' : /^fr/i.test(navigator.language || '') ? 'fr' : 'en'));

onAuthStateChanged(auth, async user => {
  stop();
  S.user = user; S.role = null; S.instId = null; S.inst = null; S.me = null; S.gid = null; S.sheet = null;
  if (!user) { if (S.screen === 'boot' || S.screen === 'main' || S.screen === 'admin' || S.screen === 'pending' || S.screen === 'loading') S.screen = S.err ? 'role' : 'landing'; render(); return; }
  S.screen = 'loading'; render();
  try { await resolveRole(user); } catch (e) { console.error(e); S.err = errMsg(e); S.screen = 'role'; if (/unavailable|offline|network/i.test((e && (e.code || e.message)) || '')) { S.err = t('errFirstOnline'); S.retryOnline = true; } else await signOut(auth); }
  render();
});

async function resolveRole(user) {
  S.isOwner = false; S.ownerInst = null;
  const adm = await getDoc(doc(db, 'admins', user.uid)).catch(() => null);
  if (adm && adm.exists()) {
    S.isOwner = true; S.role = 'owner'; S.screen = 'admin';
    const ap = await getDoc(doc(db, 'applications', user.uid)).catch(() => null);
    S.ownerInst = ap && ap.exists() && ap.data().status === 'approved' ? ap.data().instId : null;
    listenAdmin(); return;
  }
  let instId = null; try { instId = localStorage.getItem('instId'); } catch (e) {}
  const app = await getDoc(doc(db, 'applications', user.uid)).catch(() => null);
  if (app && app.exists()) {
    const a = app.data();
    if (a.status === 'pending' || a.status === 'rejected') { S.app = a; S.screen = 'pending'; return; }
    if (a.instId) instId = a.instId;
  }
  if (!instId) throw { code: 'invalid-credential' };
  await enterInst(user, instId);
}
async function enterInst(user, instId) {
  const m = await getDoc(doc(db, `institutions/${instId}/members/${user.uid}`));
  if (!m.exists()) throw { code: 'invalid-credential' };
  const me = m.data();
  if (!me.active) { S.err = t('errInactive'); await signOut(auth); return; }
  const instDoc = await getDoc(doc(db, 'institutions', instId));
  if (instDoc.exists() && instDoc.data().status === 'suspended') { S.err = t('errSuspended'); if (S.isOwner) { S.role = 'owner'; S.screen = 'admin'; listenAdmin(); return; } await signOut(auth); return; }
  S.me = me; S.instId = instId;
  try { localStorage.setItem('instId', instId); } catch (e) {}
  S.role = me.role === 'teacher' ? 'teacher' : me.role === 'student' ? 'student' : me.role === 'admin' ? 'admin_staff' : 'director';
  S.teacherId = me.teacherId || null; S.studentId = me.studentId || null; S.photos = {};
  S.tab = 'home'; S.day = todayIso(); S.screen = 'main';
  listenInst(); trackQueued();
}

function listenInst() {
  const sub = (q, k, after) => S.subs.push(onSnapshot(q, sn => { S[k] = sn.docs.map(d => ({ id: d.id, ...d.data() })); after && after(); render(); }, e => { console.error(k, e); S.err = errMsg(e); render(); }));
  S.subs.push(onSnapshot(doc(db, 'institutions', S.instId), d => { S.inst = d.exists() ? { id: d.id, ...d.data() } : null; if (S.inst && S.inst.status === 'suspended') { stop(); S.inst = null; S.err = t('errSuspended'); if (S.isOwner) { S.role = 'owner'; S.screen = 'admin'; listenAdmin(); render(); } else signOut(auth); return; } render(); }, e => console.error(e)));
  if (S.role === 'student') {
    S.subs.push(onSnapshot(doc(db, instPath('students/' + S.studentId)), d => { S.students = d.exists() ? [{ id: d.id, ...d.data() }] : []; render(); }, e => { console.error(e); S.err = errMsg(e); render(); }));
    sub(query(collection(db, instPath('groups')), where('studentIds', 'array-contains', S.studentId)), 'groups');
  } else if (S.role === 'teacher') {
    sub(query(collection(db, instPath('groups')), where('teacherId', '==', S.teacherId)), 'groups');
    sub(query(collection(db, instPath('students')), where('teacherIds', 'array-contains', S.teacherId)), 'students');
    sub(query(collection(db, instPath('sessions')), where('teacherId', '==', S.teacherId)), 'sessions');
    S.subs.push(onSnapshot(doc(db, instPath('teachers/' + S.teacherId)), d => { S.myTeacher = d.exists() ? d.data() : null; render(); }, () => {}));
  } else {
    sub(collection(db, instPath('students')), 'students');
    sub(collection(db, instPath('teachers')), 'teachers');
    sub(collection(db, instPath('groups')), 'groups');
    sub(query(collection(db, instPath('sessions')), where('date', '>=', addDays(todayIso(), -150))), 'sessions');
    sub(collection(db, instPath('staff')), 'staff');
    sub(collection(db, instPath('staffAtt')), 'staffAtt');
  }
}
function listenAdmin() {
  S.subs.push(onSnapshot(collection(db, 'applications'), sn => { S.apps = sn.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, e => console.error(e)));
  S.subs.push(onSnapshot(collection(db, 'institutions'), sn => { S.insts = sn.docs.map(d => ({ id: d.id, ...d.data() })); render(); }, e => console.error(e)));
}

/* ───────────── shared pieces ───────────── */
const logo = (s = 40) => `<img class="logo" src="icon.svg" alt="" width="${s}" height="${s}">`;
const field = (label, input, hint = '') => `<label class="fl"><span>${label}${hint ? ` <i>${hint}</i>` : ''}</span>${input}</label>`;
const inp = (name, val = '', attrs = '') => `<input name="${name}" value="${esc(val)}" ${attrs}>`;
const langBtn = () => `<button class="iconbtn" data-act="langSheet" aria-label="${t('language')}">${ic('globe')}<span>${LANGS[getLang()].name}</span></button>`;
const errBox = () => S.err ? `<div class="msg bad" role="alert">${esc(S.err)}</div>` : '';
const empty = (title, body = '') => `<div class="empty"><b>${title}</b>${body ? `<p>${body}</p>` : ''}</div>`;
const pill = (txt, cls = '') => `<span class="pill ${cls}">${esc(txt)}</span>`;
// student photos live in photos/{id}; loaded once and dropped into every <img data-photo=id>
function loadPhoto(id) {
  if (id in S.photos) return; S.photos[id] = null;
  getDoc(doc(db, instPath('photos/' + id))).then(d => { S.photos[id] = d.exists() ? d.data().data : ''; document.querySelectorAll(`img[data-photo="${id}"]`).forEach(i => { i.src = S.photos[id]; i.hidden = !S.photos[id]; }); }).catch(() => { S.photos[id] = ''; });
}
const avatar = (s, cls = '') => { const ch = esc(String(s.name || '').trim()[0] || '?'); if (!s.hasPhoto) return `<div class="av ${cls}">${ch}</div>`; loadPhoto(s.id); const src = S.photos[s.id];
  return `<div class="av ph ${cls}"><span>${ch}</span><img data-photo="${s.id}" alt="" ${src ? `src="${src}"` : 'hidden'}></div>`; };
const enrolled = s => (s.status || 'active') === 'active';
const RES = [['current', 'resCurrent', 'excused'], ['pass', 'resPass', 'present'], ['fail', 'resFail', 'absent']];
const schoolYear = () => { const d = new Date(), y = d.getFullYear(); return d.getMonth() >= 8 ? `${y}/${y + 1}` : `${y - 1}/${y}`; };
const histRow = (h = {}) => `<div class="hrowf"><input name="hYear" value="${esc(h.year || '')}" placeholder="${schoolYear()}" maxlength="20" dir="ltr" aria-label="${t('schoolYear')}"><input name="hLevel" value="${esc(h.level || '')}" list="lvlList" maxlength="40" placeholder="${t('level')}" aria-label="${t('level')}"><select name="hRes" aria-label="${t('result')}"><option value="">—</option>${RES.map(([v, k]) => `<option value="${v}" ${h.result === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select><button type="button" class="iconbtn" data-act="delHist" aria-label="${t('delete')}">${ic('x', 16)}</button></div>`;
function histTable(s) {
  const H = (s.history || []).slice().sort((a, b) => String(b.year).localeCompare(String(a.year)));
  if (!H.length) return `<p class="note">${t('noHistory')}</p>`;
  return `<table class="htab"><thead><tr><th>${t('schoolYear')}</th><th>${t('level')}</th><th>${t('result')}</th></tr></thead><tbody>${H.map(h => { const r = RES.find(x => x[0] === h.result);
    return `<tr><td dir="ltr">${esc(h.year || '—')}</td><td>${esc(h.level || '—')}</td><td>${r ? pill(t(r[1]), r[2]) : '—'}</td></tr>`; }).join('')}</tbody></table>`;
}
// the profile a student sees, and the top of the director's student sheet
function profileHtml(s, own) {
  const gs = own ? S.groups : (s.groupIds || []).map(gById).filter(Boolean);
  const kv = (k, v, ltr) => v ? `<div class="kv"><span>${t(k)}</span><b ${ltr ? 'dir="ltr"' : ''}>${esc(v)}</b></div>` : '';
  const d = x => x && fmt(x, { dateStyle: 'long' });
  return `<div class="profile">${avatar(s, 'xl')}<h2 class="h2">${esc(s.name)}</h2><div class="meta"><span dir="ltr">${esc(s.regNo || '')}</span></div>
   <div class="enr">${t('enrollStatus')}: ${enrolled(s) ? pill(t('enrolled'), 'present') : pill(t('notEnrolled'), 'absent')}</div></div>
   <div class="kvs">${kv('studentNo', s.regNo, 1)}${kv('currentLevel', s.level)}${kv('joinDate', d(s.joinDate))}${kv('birthDate', d(s.birthDate))}${kv('regDate', d(s.regDate))}${own ? '' : kv('phone', s.phone, 1) + kv('guardianName', s.guardianName) + kv('guardianPhone', s.guardianPhone, 1) + kv('address', s.address) + kv('notes', s.notes)}</div>
   <h3 class="h3">${t(own ? 'myGroups' : 'groupsOfStudent')}</h3>${gs.length ? `<div class="tags">${gs.map(g => pill(gTitle(g) + (own ? '' : ' · ' + ((tById(g.teacherId) || {}).name || '')), g.kind)).join('')}</div>` : `<p class="note">${t('notAssigned')}</p>`}
   <h3 class="h3">${t('gradeHistory')}</h3>${histTable(s)}`;
}
async function readPhoto(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; });
    const N = 240, c = document.createElement('canvas'); c.width = c.height = N;
    const m = Math.min(img.naturalWidth, img.naturalHeight), x = c.getContext('2d');
    x.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, N, N);
    return c.toDataURL('image/jpeg', 0.78);
  } finally { URL.revokeObjectURL(url); }
}
const STL = { present: 'present', late: 'late', absent: 'absent', excused: 'excused' };
const MK = { present: '✓', late: 'L', absent: '✗', excused: 'E' };
const markSym = st => getLang() === 'ar' ? ({ present: '✓', late: 'م', absent: '✗', excused: 'ع' })[st] : MK[st];
const GR = [['excellent', 'gExcellent'], ['good', 'gGood'], ['pass', 'gPass'], ['redo', 'gRedo']];

/* ───────────── public screens ───────────── */
function vLang() {
  return `<main class="auth"><div class="brandbig">${logo(76)}<h1>${t('app')}</h1><p>${t('tagline')}</p></div>
  <section class="card"><h2 class="h2">${t('chooseLang')}</h2><div class="choices">
  ${Object.entries(LANGS).map(([k, v]) => `<button class="choice" data-act="pickLang" data-v="${k}" lang="${k}"><b>${v.name}</b></button>`).join('')}</div></section></main>`;
}
function vRole() {
  return `<main class="auth"><div class="toprow"><button class="iconbtn" data-act="go" data-v="landing">${ic('back')}<span>${t('homePage')}</span></button>${langBtn()}</div><div class="brandbig">${logo(76)}<h1>${t('app')}</h1><p>${t('tagline')}</p></div>${errBox()}
  <section class="card"><h2 class="h2">${t('chooseRole')}</h2><div class="roles">
   <button class="role" data-act="go" data-v="dirLogin">${ic('shield', 28)}<b>${t('roleDirector')}</b><span>${t('roleDirectorHint')}</span></button>
   <button class="role" data-act="go" data-v="tLogin">${ic('teacher', 28)}<b>${t('roleTeacher')}</b><span>${t('roleTeacherHint')}</span></button>
   <button class="role" data-act="go" data-v="sLogin">${ic('users', 28)}<b>${t('roleStudent')}</b><span>${t('roleStudentHint')}</span></button>
  </div></section></main>`;
}
const authHead = title => `<main class="auth"><div class="toprow"><button class="iconbtn" data-act="go" data-v="role">${ic('back')}<span>${t('back')}</span></button>${langBtn()}</div><div class="brandbig sm">${logo(56)}<h1>${title}</h1></div>${errBox()}`;
function vDirLogin() {
  return authHead(t('dirLogin')) + `<form class="card form" data-form="dirLogin">
   ${field(t('email'), inp('email', '', 'type="email" autocomplete="email" required dir="ltr"'))}
   ${field(t('password'), inp('password', '', 'type="password" autocomplete="current-password" required minlength="6" dir="ltr"'))}
   <button class="btn primary wide" ${S.busy ? 'disabled' : ''}>${t('signIn')}</button>
   <button type="button" class="link" data-act="forgot">${t('forgot')}</button></form>
   <button class="btn ghost wide" data-act="go" data-v="dirSignup">${t('noAccount')}</button></main>`;
}
function vDirSignup() {
  return authHead(t('dirSignup')) + `<form class="card form" data-form="dirSignup">
   ${field(t('instName'), inp('instName', '', 'required maxlength="120"'))}
   ${field(t('instType'), `<div class="seg">${[['quran', 'typeQuran'], ['school', 'typeSchool']].map(([v, k], i) => `<label><input type="radio" name="type" value="${v}" ${i ? '' : 'checked'}><span>${t(k)}</span></label>`).join('')}</div>`)}
   <div class="two">${field(t('country'), inp('country', 'The Gambia', 'maxlength="60"'))}${field(t('city'), inp('city', '', 'maxlength="60"'))}</div>
   ${field(t('directorName'), inp('name', '', 'required maxlength="80" autocomplete="name"'))}
   ${field(t('phone'), inp('phone', '', 'type="tel" maxlength="30" dir="ltr" autocomplete="tel"'))}
   ${field(t('email'), inp('email', '', 'type="email" required autocomplete="email" dir="ltr"'))}
   ${field(t('password'), inp('password', '', 'type="password" required minlength="6" autocomplete="new-password" dir="ltr"'))}
   <p class="agree">${t('agreeA')} <button type="button" class="lnk" data-act="go" data-v="privacy">${t('privacy')}</button></p>
   <button class="btn primary wide" ${S.busy ? 'disabled' : ''}>${t('signUp')}</button></form>
   <button class="btn ghost wide" data-act="go" data-v="dirLogin">${t('haveAccount')}</button></main>`;
}
function vTLogin(st) {
  return authHead(t(st ? 'sLogin' : 'tLogin')) + `<form class="card form" data-form="tLogin"><p class="note">${t(st ? 'sLoginHint' : 'tLoginHint')}</p>
   ${field(t('instCode'), inp('inst', '', 'required autocapitalize="characters" autocomplete="organization" dir="ltr" class="code"'))}
   ${field(t(st ? 'studentNo' : 'teacherCode'), inp('code', '', st ? `required autocomplete="username" dir="ltr" class="code" placeholder="2026-0001"` : 'required autocapitalize="characters" autocomplete="username" dir="ltr" class="code"'))}
   ${field(t('password'), inp('password', '', 'type="password" required autocomplete="current-password" dir="ltr" inputmode="numeric"'))}
   <button class="btn primary wide" ${S.busy ? 'disabled' : ''}>${t('signIn')}</button></form></main>`;
}
function vPending() {
  const a = S.app || {}, rej = a.status === 'rejected';
  return `<main class="auth"><div class="toprow">${langBtn()}</div><div class="brandbig sm">${logo(56)}</div>
  <section class="card center"><h2 class="h2">${rej ? t('rejectedTitle') : t('pendingTitle')}</h2><p>${rej ? t('rejectedBody') : t('pendingBody', { name: esc(a.instName) })}</p>
  <button class="btn" data-act="signOut">${ic('out')} ${t('signOut')}</button></section></main>`;
}

/* ───────────── platform owner ───────────── */
function subPill(i) {
  const x = subInfo(i);
  if (x.state === 'none') return pill(t('subNone'), '');
  if (x.state === 'expired') return pill(t('subExpiredAgo', { n: nDays(-x.days) }), 'absent');
  const lbl = x.plan === 'paid' ? 'planPaid' : 'planTrial';
  if (x.state === 'soon') return pill(t(lbl) + ' · ' + (x.days === 0 ? t('subToday') : t('subDaysLeft', { n: nDays(x.days) })), 'gold');
  return pill(t(lbl) + ' · ' + t('subUntil', { d: fmt(x.end, { day: 'numeric', month: 'short', year: 'numeric' }) }), x.plan === 'paid' ? 'ok' : '');
}
function subBanner() {
  if (S.role !== 'director' || !S.inst) return '';
  const x = subInfo(S.inst); if (!['soon', 'expired'].includes(x.state)) return '';
  const msg = x.state === 'expired' ? t('subBannerExp') : t(x.plan === 'paid' ? 'subBannerSoonPaid' : 'subBannerSoon', { n: nDays(x.days), d: fmt(x.end, { day: 'numeric', month: 'long' }) });
  return `<div class="subbanner ${x.state}" role="status"><b>${x.state === 'expired' ? '⛔' : '⏳'} ${msg}</b><span>${t('subContact')} <a href="mailto:${CONTACT_EMAIL}" dir="ltr">${CONTACT_EMAIL}</a></span></div>`;
}
function vAdmin() {
  const pend = S.apps.filter(a => a.status === 'pending'), tab = S.atab || 'ov';
  const act = S.insts.filter(i => i.status !== 'suspended'), sus = S.insts.filter(i => i.status === 'suspended');
  const appOf = i => S.apps.find(a => a.id === i.directorUid) || {};
  const typeOf = x => t(x.type === 'school' ? 'typeSchool' : 'typeQuran');
  const ago = iso => iso ? fmt(iso.slice(0, 10), { day: 'numeric', month: 'short', year: 'numeric' }) : '—';
  const tabs = [['ov', 'home', 'ownOverview'], ['apps', 'plus', 'applications', pend.length], ['insts', 'book', 'institutions']];
  const tabBtn = ([k, i, l, n]) => `<button data-act="atab" data-v="${k}" aria-current="${tab === k ? 'page' : 'false'}">${ic(i, 22)}<span>${t(l)}</span>${n ? `<em class="nb">${n}</em>` : ''}</button>`;
  const appCard = a => `<article class="card reqcard"><div class="rtop"><div class="av">${esc((a.instName || '?').trim()[0])}</div><div class="grow"><b>${esc(a.instName)}</b><span class="meta">${typeOf(a)} · ${esc([a.city, a.country].filter(Boolean).join('، '))}</span></div>${pill(t('stPending'), 'gold')}</div>
   <dl class="kv"><dt>${t('director')}</dt><dd>${esc(a.name || '—')}</dd><dt>${t('phone')}</dt><dd dir="ltr">${esc(a.phone || '—')}</dd><dt>${t('email')}</dt><dd dir="ltr">${esc(a.email || '—')}</dd><dt>${t('reqDate')}</dt><dd>${ago(a.createdAt)}</dd></dl>
   <div class="acts"><button class="btn primary" data-act="approve" data-v="${a.id}">${ic('check')} ${t('approve')}</button><button class="btn" data-act="rejectApp" data-v="${a.id}">${ic('x')} ${t('reject')}</button></div></article>`;
  const stPill = i => i.status === 'suspended' ? pill(t('stSuspended'), 'absent') : pill(t('stActive'), 'ok');
  const due = S.insts.filter(i => i.status !== 'suspended' && ['soon', 'expired'].includes(subInfo(i).state)).sort((a, b) => String(a.subEnd).localeCompare(String(b.subEnd)));
  let body;
  if (tab === 'ov') {
    const kpi = (n, l, ico, cls) => `<div class="kpi ${cls}"><div class="kic">${ic(ico, 22)}</div><div><b>${n}</b><span>${t(l)}</span></div></div>`;
    const recent = S.insts.slice().sort((a, b) => String(b.createdAt || '').localeCompare(String(a.createdAt || ''))).slice(0, 5);
    body = welcome(esc(t('ownWelcome')), esc(t('ownLead')))
      + `<div class="kpis">${kpi(S.insts.length, 'institutions', 'book', 'k1')}${kpi(act.length, 'instActive', 'check', 'k3')}${kpi(sus.length, 'instSuspended', 'x', 'k5')}${kpi(pend.length, 'applications', 'plus', 'k2')}</div>
      ${due.length ? `<section class="card subdue"><div class="chead"><h3 class="h3">${t('subDueT')} <small>${due.length}</small></h3></div><div class="tact">${due.map(i => `<button class="trow plain" data-act="instView" data-v="${i.id}"><div class="av">${esc((i.name || '?').trim()[0])}</div><div class="grow"><b>${esc(i.name)}</b><span class="meta">${t(subInfo(i).plan === 'paid' ? 'planPaid' : 'planTrial')} · ${fmt(i.subEnd, { day: 'numeric', month: 'long', year: 'numeric' })}</span></div>${subPill(i)}</button>`).join('')}</div></section>` : ''}
      <div class="dgrid"><section class="card span2"><div class="chead"><h3 class="h3">${t('applications')} <small>${pend.length}</small></h3>${pend.length > 2 ? `<button class="btn sm" data-act="atab" data-v="apps">${t('seeAll')}</button>` : ''}</div>${pend.length ? `<div class="reqs">${pend.slice(0, 2).map(appCard).join('')}</div>` : `<div class="emptyday">${ic('check', 28)}<p>${t('noApplications')}</p></div>`}</section>
      <section class="card"><div class="chead"><h3 class="h3">${t('recentInsts')}</h3><button class="btn sm" data-act="atab" data-v="insts">${t('seeAll')}</button></div>${recent.length ? `<div class="tact">${recent.map(i => `<button class="trow plain" data-act="instView" data-v="${i.id}"><div class="av">${esc((i.name || '?').trim()[0])}</div><div class="grow"><b>${esc(i.name)}</b><span class="meta">${typeOf(i)} · ${ago(i.createdAt)}</span></div>${stPill(i)}</button>`).join('')}</div>` : `<p class="note">${t('noInsts')}</p>`}</section></div>`;
  } else if (tab === 'apps') {
    const done = S.apps.filter(a => a.status === 'rejected');
    body = `<div class="sec"><h2 class="h2">${t('applications')} <small>${pend.length}</small></h2></div>${pend.length ? `<div class="reqs">${pend.map(appCard).join('')}</div>` : `<div class="card emptyday">${ic('check', 28)}<p>${t('noApplications')}</p></div>`}
     ${done.length ? `<h3 class="h3 sh">${t('rejectedApps')} <small>${done.length}</small></h3><div class="list">${done.map(a => `<div class="row"><div class="av">${esc((a.instName || '?').trim()[0])}</div><div class="grow"><b>${esc(a.instName)}</b><span class="meta">${esc(a.name || '')} · <span dir="ltr">${esc(a.phone || '')}</span></span></div><button class="btn sm" data-act="reopenApp" data-v="${a.id}">${t('reconsider')}</button></div>`).join('')}</div>` : ''}`;
  } else {
    const q = (S.aq || '').trim().toLowerCase(), fl = S.afilter || 'all';
    const L = S.insts.filter(i => fl === 'all' || (fl === 'due' ? due.includes(i) : (fl === 'suspended') === (i.status === 'suspended')))
      .filter(i => !q || [i.name, i.code, i.city, appOf(i).name].some(x => String(x || '').toLowerCase().includes(q)))
      .sort((a, b) => String(a.name).localeCompare(String(b.name), locale()));
    body = `<div class="sec"><h2 class="h2">${t('institutions')} <small>${S.insts.length}</small></h2></div>
     <div class="searchbox">${ic('search', 18)}<input id="q" data-aq="1" value="${esc(S.aq || '')}" placeholder="${t('searchInsts')}" aria-label="${t('search')}"></div>
     <div class="chips">${[['all', 'all', S.insts.length], ['active', 'instActive', act.length], ['suspended', 'instSuspended', sus.length], ['due', 'subDueChip', due.length]].map(([v, k, n]) => `<button class="${fl === v ? 'on' : ''}" data-act="afilter" data-v="${v}">${t(k)} <small>${n}</small></button>`).join('')}</div>
     ${L.length ? `<div class="tblwrap"><table class="dtable"><thead><tr><th>${t('institution')}</th><th>${t('instCode')}</th><th>${t('director')}</th><th>${t('phone')}</th><th>${t('since')}</th><th>${t('subscription')}</th><th>${t('status')}</th></tr></thead><tbody>${L.map(i => { const a = appOf(i);
       return `<tr data-act="instView" data-v="${i.id}" tabindex="0"><td><div class="who"><div class="av">${esc((i.name || '?').trim()[0])}</div><div><b>${esc(i.name)}</b><span class="meta">${typeOf(i)}${i.city ? ' · ' + esc(i.city) : ''}</span></div></div></td><td><span class="mono" dir="ltr">${esc(i.code)}</span></td><td>${esc(a.name || '—')}</td><td dir="ltr" class="mute">${esc(a.phone || '—')}</td><td>${ago(i.createdAt)}</td><td>${subPill(i)}</td><td>${stPill(i)}</td></tr>`; }).join('')}</tbody></table></div>
     <div class="list mobonly">${L.map(i => `<button class="row" data-act="instView" data-v="${i.id}"><div class="av">${esc((i.name || '?').trim()[0])}</div><div class="grow"><b>${esc(i.name)}</b><span class="meta">${typeOf(i)} · <span dir="ltr">${esc(i.code)}</span></span><span class="meta">${subPill(i)}</span></div>${stPill(i)}</button>`).join('')}</div>` : empty(t('noInsts'))}`;
  }
  const cur = t((tabs.find(x => x[0] === tab) || tabs[0])[2]);
  return `<div class="shell owner">
  <aside class="side"><div class="sbrand">${logo(40)}<div><b>${t('app')}</b><span>${t('adminTitle')}</span></div></div>
   <nav class="tabs" aria-label="${t('adminTitle')}">${tabs.map(tabBtn).join('')}${S.ownerInst ? `<button class="only-side" data-act="enterInst">${ic('home', 22)}<span>${t('myInst')}</span></button>` : ''}</nav>
   <div class="sfoot"><div class="me"><div class="av">${ic('shield', 18)}</div><div class="grow"><b>${t('ownerRole')}</b><span>${esc(auth.currentUser ? auth.currentUser.email || '' : '')}</span></div></div><div class="sacts">${langBtn()}<button class="iconbtn" data-act="signOut" title="${t('signOut')}" aria-label="${t('signOut')}">${ic('out')}</button></div></div></aside>
  <div class="mainc"><header class="bar">${logo(34)}<div class="bt"><b>${t('adminTitle')}</b><span>${t('app')}</span></div>
   <div class="ptitle"><b>${cur}</b><span>${fmt(todayIso(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${hijri(todayIso())}</span></div>
   <div class="bacts">${S.ownerInst ? `<button class="iconbtn only-mob" data-act="enterInst" aria-label="${t('myInst')}" title="${t('myInst')}">${ic('home')}</button>` : ''}<span class="only-mob">${langBtn()}</span><button class="iconbtn only-mob" data-act="signOut" aria-label="${t('signOut')}">${ic('out')}</button></div></header>
   <main class="page">${errBox()}${body}</main></div></div>`;
}
function sheetInstView(id) {
  const i = S.insts.find(x => x.id === id); if (!i) return '';
  const a = S.apps.find(x => x.id === i.directorUid) || {}, susp = i.status === 'suspended';
  const ph = String(a.phone || '').replace(/\D/g, '');
  return `<div class="form"><div class="rtop"><div class="av xl">${esc((i.name || '?').trim()[0])}</div><div class="grow"><h2 class="h2">${esc(i.name)}</h2><span class="meta">${t(i.type === 'school' ? 'typeSchool' : 'typeQuran')}${i.city ? ' · ' + esc(i.city) : ''}${i.country ? '، ' + esc(i.country) : ''}</span></div>${susp ? pill(t('stSuspended'), 'absent') : pill(t('stActive'), 'ok')}</div>
   <dl class="kv"><dt>${t('instCode')}</dt><dd><b class="code" dir="ltr">${esc(i.code)}</b></dd><dt>${t('director')}</dt><dd>${esc(a.name || '—')}</dd><dt>${t('phone')}</dt><dd dir="ltr">${esc(a.phone || '—')}</dd><dt>${t('email')}</dt><dd dir="ltr">${esc(a.email || '—')}</dd><dt>${t('since')}</dt><dd>${i.createdAt ? fmt(i.createdAt.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</dd>
   ${susp ? `<dt>${t('suspendedOn')}</dt><dd>${i.suspendedAt ? fmt(i.suspendedAt.slice(0, 10), { day: 'numeric', month: 'long', year: 'numeric' }) : '—'}</dd><dt>${t('suspendReason')}</dt><dd>${esc(i.suspendReason || '—')}</dd>` : ''}</dl>
   ${ph ? `<div class="acts"><a class="btn" target="_blank" rel="noopener" href="https://wa.me/${ph}">${t('whatsapp')}</a><button class="btn" data-act="copy" data-v="${esc(i.code)}">${ic('copy', 18)} ${t('copy')}</button></div>` : ''}
   ${(() => { const x = subInfo(i), base = i.subEnd && i.subEnd > todayIso() ? i.subEnd : todayIso();
     return `<form class="subbox" data-form="subInst" data-id="${i.id}"><div class="chead"><b>${t('subscription')}</b>${subPill(i)}</div>
      <div class="grid2">${field(t('plan'), `<select name="plan"><option value="trial" ${x.plan !== 'paid' ? 'selected' : ''}>${t('planTrial')}</option><option value="paid" ${x.plan === 'paid' ? 'selected' : ''}>${t('planPaid')}</option></select>`)}
      ${field(t('subEndL'), `<input type="date" name="subEnd" value="${esc(i.subEnd || '')}" dir="ltr">`)}</div>
      <div class="qadd"><span>${t('subExtend')}</span>${[[1, 'm1'], [3, 'm3'], [6, 'm6'], [12, 'y1']].map(([n, k]) => `<button type="button" class="btn sm" data-act="subAdd" data-v="${n}" data-base="${base}">+ ${t('sub_' + k)}</button>`).join('')}</div>
      <button class="btn primary">${ic('check', 18)} ${t('subSave')}</button></form>`; })()}
   ${susp ? `<div class="warnbox ok"><p>${t('reactivateHint')}</p><button class="btn primary" data-act="reactivateInst" data-v="${i.id}">${ic('check')} ${t('reactivate')}</button></div>`
   : `<form class="warnbox" data-form="suspendInst" data-id="${i.id}"><b>${t('suspendTitle')}</b><p>${t('suspendHint')}</p>${field(t('suspendReason'), `<input name="reason" maxlength="200" placeholder="${t('suspendReasonEx')}">`, t('optional'))}<button class="btn danger">${ic('x')} ${t('suspend')}</button></form>`}
   <div class="acts"><button type="button" class="btn" data-act="closeSheet">${t('close')}</button></div></div>`;
}
async function approve(id) {
  const a = S.apps.find(x => x.id === id); if (!a) return;
  let code; for (let k = 0; k < 8; k++) { code = genCode(); const c = await getDoc(doc(db, 'codes', code)); if (!c.exists()) break; }
  const ref = doc(collection(db, 'institutions')), school = a.type === 'school';
  const b = writeBatch(db);
  b.set(ref, { name: a.instName, type: a.type, code, status: 'active', city: a.city || '', country: a.country || '', workDays: school ? [1, 2, 3, 4, 5] : [6, 0, 1, 2, 3], weekStart: school ? 1 : 6, directorUid: id, plan: 'trial', subEnd: addDays(todayIso(), TRIAL_DAYS), createdAt: new Date().toISOString() });
  b.set(doc(db, 'codes', code), { instId: ref.id });
  b.set(doc(db, `institutions/${ref.id}/members/${id}`), { role: 'director', active: true, name: a.name || '' });
  b.update(doc(db, 'applications', id), { status: 'approved', instId: ref.id, code });
  await b.commit();
  if (auth.currentUser && id === auth.currentUser.uid) { S.ownerInst = ref.id; render(); }
  toast(t('approvedMsg', { code }));
}

/* ───────────── main shell ───────────── */
function tabsFor() {
  if (S.role === 'student') return [['home', 'users', 'navProfile'], ['settings', 'gear', 'navSettings']];
  return S.role === 'teacher'
    ? [['home', 'book', 'navMyClasses'], ['settings', 'gear', 'navSettings']]
    : [['home', 'home', 'navHome'], ['students', 'users', 'navStudents'], ['teachers', 'teacher', 'navTeachers'], ['groups', 'book', 'navGroups'], ['staff', 'shield', 'navStaff']];
}
function vMain() {
  if (!S.inst) return `<div class="center pad">${t('loading')}</div>`;
  const tabs = tabsFor();
  let body;
  if (S.gid && gById(S.gid)) body = vDay();
  else if (S.role === 'teacher') body = S.tab === 'settings' ? vSettings() : vTeacherHome();
  else if (S.role === 'student') body = S.tab === 'settings' ? vSettings() : vStudentHome();
  else body = { home: vDash, students: vStudents, teachers: vTeachers, groups: vGroups, staff: vStaff, settings: vSettings }[S.tab]();
  const who = S.role === 'student' ? (S.students[0] ? S.students[0].name : '') : S.role === 'teacher' ? (S.myTeacher ? S.myTeacher.name : '') : (S.me && S.me.name) || '';
  const sub = S.role === 'student' ? who : S.role === 'teacher' ? who : t(S.inst.type === 'school' ? 'typeSchool' : 'typeQuran');
  const roleName = t(S.role === 'student' ? 'roleStudent' : S.role === 'teacher' ? 'roleTeacher' : 'roleDirector');
  const cur = S.gid && gById(S.gid) ? gTitle(gById(S.gid)) : t((tabs.find(x => x[0] === S.tab) || ['', '', 'navSettings'])[2]);
  const tabBtn = ([k, i, l]) => `<button data-act="tab" data-v="${k}" aria-current="${S.tab === k && !S.gid ? 'page' : 'false'}">${ic(i, 22)}<span>${t(l)}</span></button>`;
  return `<div class="shell">
  <aside class="side">
   <div class="sbrand">${logo(40)}<div><b>${esc(S.inst.name)}</b><span>${esc(t(S.inst.type === 'school' ? 'typeSchool' : 'typeQuran'))}</span></div></div>
   <nav class="tabs" aria-label="${t('app')}">${tabs.map(tabBtn).join('')}${isManager() ? `<button class="only-side" data-act="tab" data-v="settings" aria-current="${S.tab === 'settings' && !S.gid ? 'page' : 'false'}">${ic('gear', 22)}<span>${t('navSettings')}</span></button>` : ''}</nav>
   <div class="sfoot"><div class="me"><div class="av">${esc(String(who || S.inst.name).trim()[0] || '?')}</div><div class="grow"><b>${esc(who || roleName)}</b><span>${esc(roleName)}</span></div></div>
    <div class="sacts">${S.isOwner ? `<button class="iconbtn" data-act="toAdmin" title="${t('adminTitle')}" aria-label="${t('adminTitle')}">${ic('shield')}</button>` : ''}${langBtn()}<button class="iconbtn" data-act="signOut" title="${t('signOut')}" aria-label="${t('signOut')}">${ic('out')}</button></div></div>
  </aside>
  <div class="mainc">
   <header class="bar">${logo(34)}<div class="bt"><b>${esc(S.inst.name)}</b><span>${esc(sub)}</span></div>
    <div class="ptitle"><b>${esc(cur)}</b><span>${fmt(todayIso(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${hijri(todayIso())}</span></div>
    <div class="bacts">${S.isOwner ? `<button class="iconbtn only-mob" data-act="toAdmin" aria-label="${t('adminTitle')}" title="${t('adminTitle')}">${ic('shield')}</button>` : ''}<span class="only-mob">${langBtn()}</span>${isManager() ? `<button class="iconbtn only-mob" data-act="tab" data-v="settings" aria-label="${t('navSettings')}" ${S.tab === 'settings' ? 'aria-current="page"' : ''}>${ic('gear')}</button>` : ''}</div></header>
   <main class="page">${errBox()}${body}</main>
  </div></div>`;
}
// Hijri date next to the Gregorian one (Umm al-Qura calendar)
const hijri = s => { try { return new Intl.DateTimeFormat(getLang() === 'ar' ? 'ar-u-ca-islamic-umalqura-nu-latn' : getLang() + '-u-ca-islamic-umalqura', { day: 'numeric', month: 'long', year: 'numeric' }).format(dt(s)); } catch (e) { return ''; } };

/* ───────────── director: dashboard ───────────── */
// attendance share for a set of marks
const tally = ms => { const c = { present: 0, late: 0, absent: 0, excused: 0 }; ms.forEach(m => { if (m && c[m.status] != null) c[m.status]++; }); c.total = c.present + c.late + c.absent + c.excused; c.rate = c.total ? Math.round((c.present + c.late) / c.total * 100) : null; return c; };
function donut(c, size = 132) {
  const r = 52, C = 2 * Math.PI * r; let off = 0;
  const seg = ['present', 'late', 'excused', 'absent'].map(k => { const v = c.total ? c[k] / c.total : 0, d = `<circle class="seg ${k}" r="${r}" cx="60" cy="60" stroke-dasharray="${v * C} ${C}" stroke-dashoffset="${-off * C}"/>`; off += v; return v ? d : ''; }).join('');
  return `<svg class="donut" width="${size}" height="${size}" viewBox="0 0 120 120" aria-hidden="true"><circle class="seg track" r="${r}" cx="60" cy="60"/>${seg}<text x="60" y="58" text-anchor="middle" class="dv">${c.rate == null ? '—' : c.rate + '%'}</text><text x="60" y="76" text-anchor="middle" class="dl">${t('presRate')}</text></svg>`;
}
function trendChart() {
  const td = todayIso(), dates = uniq(S.sessions.map(x => x.date).filter(d => d <= td)).sort().slice(-10);
  if (!dates.length) return `<p class="note">${t('noDataYet')}</p>`;
  const W = 560, H = 190, bw = Math.min(38, (W - 20) / dates.length - 12), gap = (W - dates.length * bw) / (dates.length + 1);
  return `<svg class="trend" viewBox="0 0 ${W} ${H + 34}" role="img" aria-label="${t('trendTitle')}">${[0, 50, 100].map(v => `<line x1="0" x2="${W}" y1="${H - v / 100 * (H - 24)}" y2="${H - v / 100 * (H - 24)}" class="gl"/><text x="${getLang() === 'ar' ? W : 0}" y="${H - v / 100 * (H - 24) - 4}" class="gt" text-anchor="${getLang() === 'ar' ? 'end' : 'start'}">${v}%</text>`).join('')}
   ${dates.map((d, k) => { const c = tally(S.sessions.filter(x => x.date === d).flatMap(x => Object.values(x.marks || {}))), v = c.rate || 0, h = v / 100 * (H - 24), x = getLang() === 'ar' ? W - gap - k * (bw + gap) - bw : gap + k * (bw + gap);
     return `<g><rect x="${x}" y="${H - h}" width="${bw}" height="${Math.max(h, 2)}" rx="6" class="bar ${d === td ? 'today' : ''}"><title>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}: ${c.rate == null ? '—' : v + '%'}</title></rect><text x="${x + bw / 2}" y="${H - h - 6}" text-anchor="middle" class="bv">${c.rate == null ? '' : v}</text><text x="${x + bw / 2}" y="${H + 16}" text-anchor="middle" class="bx">${dayName(dt(d).getDay(), 'short')}</text><text x="${x + bw / 2}" y="${H + 30}" text-anchor="middle" class="bx2">${dt(d).getDate()}</text></g>`; }).join('')}</svg>`;
}
const welcome = (title, sub, extra = '') => `<section class="welcome"><div class="wtext"><small>${fmt(todayIso(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} · ${hijri(todayIso())}</small><h2>${title}</h2><p>${sub}</p></div>${extra}</section>`;
/* director: "start here" checklist (progress kept per institution on this device) */
const obKey = () => 'ob:' + S.instId;
const obGet = () => { try { return JSON.parse(localStorage.getItem(obKey()) || '{}'); } catch (e) { return {}; } };
const obSet = k => { const o = obGet(); o[k] = 1; try { localStorage.setItem(obKey(), JSON.stringify(o)); } catch (e) {} };
function onboard() {
  const o = obGet(); if (o.hide) return '';
  const used = S.sessions.some(x => x.teacherId && Object.keys(x.marks || {}).length);
  const steps = [
    { k: 'settings', ok: !!o.settings || S.teachers.length > 0, go: `<button class="btn sm" data-act="tab" data-v="settings">${t('obOpen')}</button><button class="btn sm light" data-act="obMark" data-v="settings">${ic('check', 16)} ${t('obFine')}</button>` },
    { k: 'teachers', ok: S.teachers.length > 0, go: `<button class="btn sm primary" data-act="teacherForm">${t('obAddT')}</button>` },
    { k: 'groups', ok: S.groups.length > 0, go: `<button class="btn sm primary" data-act="tab" data-v="groups">${t('obOpen')}</button>` },
    { k: 'students', ok: S.students.length > 0, go: `<button class="btn sm primary" data-act="importForm">${ic('up', 16)} ${t('impBtn')}</button><button class="btn sm" data-act="tab" data-v="students">${t('obOpen')}</button>` },
    { k: 'assign', ok: S.groups.some(g => (g.studentIds || []).length), go: `<button class="btn sm primary" data-act="tab" data-v="groups">${t('obOpen')}</button>` },
    { k: 'codes', ok: !!o.codes || used, go: `<button class="btn sm" data-act="tab" data-v="teachers">${t('obOpen')}</button><button class="btn sm light" data-act="obMark" data-v="codes">${ic('check', 16)} ${t('obSent')}</button>` },
  ];
  const n = steps.filter(x => x.ok).length; if (n === steps.length) return '';
  const cur = steps.findIndex(x => !x.ok);
  return `<section class="card onb"><div class="onbhead"><div><h3 class="h3">${t('startHere')}</h3><p class="meta">${t('obLead')}</p></div><button class="btn sm ghost" data-act="obHide">${t('obHide')}</button></div>
   <div class="onbbar"><i style="width:${Math.round(n / steps.length * 100)}%"></i></div><small class="meta">${t('obProg', { n, m: steps.length })}</small>
   <ol class="onbl">${steps.map((x, i) => `<li class="${x.ok ? 'done' : i === cur ? 'cur' : ''}"><span class="onbn">${x.ok ? ic('check', 16) : i + 1}</span><div class="grow"><b>${t('ob_' + x.k)}</b>${i === cur ? `<p>${t('ob_' + x.k + 'H')}</p><div class="onbact">${x.go}</div>` : ''}</div></li>`).join('')}</ol></section>`;
}
function vDash() {
  const banner = subBanner();
  const st = activeStudents(), td = todayIso(), dow = dt(td).getDay();
  const todays = S.groups.filter(g => (g.days || []).includes(dow)).sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
  const today = tally(S.sessions.filter(x => x.date === td).flatMap(x => Object.values(x.marks || {})));
  const ym = td.slice(0, 7), month = tally(S.sessions.filter(x => x.date.slice(0, 7) === ym).flatMap(x => Object.values(x.marks || {})));
  const tch = S.teachers.filter(x => x.active !== false);
  const kpi = (n, l, sub, ico, cls) => `<div class="kpi ${cls}"><div class="kic">${ic(ico, 22)}</div><div><b>${n}</b><span>${l}</span>${sub ? `<small>${sub}</small>` : ''}</div></div>`;
  const name = S.me && S.me.name ? S.me.name : '';
  const lastOf = x => { const d = S.sessions.filter(z => z.teacherId === x.id && Object.keys(z.marks || {}).length).map(z => z.date).sort().pop(); return d; };
  return banner + welcome(esc(t('salamName', { name: name ? (getLang() === 'ar' ? '، ' : ', ') + '\u0001' : '' })).replace('\u0001', `<bdi>${esc(name)}</bdi>`), esc(t('dashLead', { inst: '\u0001' })).replace('\u0001', `<bdi>${esc(S.inst.name)}</bdi>`),
    `<div class="codebox"><span>${t('instCodeIs')}</span><b class="code" dir="ltr">${esc(S.inst.code)}</b><button class="btn light sm" data-act="copy" data-v="${esc(S.inst.code)}">${ic('copy', 16)} ${t('copy')}</button><small>${t('instCodeHint')}</small></div>`)
  + `${onboard()}
  <div class="kpis">${kpi(st.length, t('dashStudents'), t('levelsCount', { n: levels().length }), 'users', 'k1')}${kpi(tch.length, t('dashTeachers'), t('staffCount', { n: S.staff.filter(x => x.active !== false).length }), 'teacher', 'k2')}${kpi(S.groups.filter(g => g.kind === 'halaqa').length, t('dashHalaqas'), t('todayCount', { n: todays.filter(g => g.kind === 'halaqa').length }), 'book', 'k3')}${kpi(S.groups.filter(g => g.kind === 'class').length, t('dashClasses'), t('todayCount', { n: todays.filter(g => g.kind === 'class').length }), 'cal', 'k4')}</div>
  <div class="dgrid">
   <section class="card span2"><div class="chead"><h3 class="h3">${t('trendTitle')}</h3><span class="pill ok">${t('thisMonth')}: ${month.rate == null ? '—' : month.rate + '%'}</span></div>${trendChart()}</section>
   <section class="card"><h3 class="h3">${t('dashToday')} <small>${fmt(td, { weekday: 'long', day: 'numeric', month: 'long' })}</small></h3>
    <div class="todayatt">${donut(today)}<div class="legend col">${['present', 'late', 'absent', 'excused'].map(k => `<span><i class="dot ${k}"></i>${t(k)} <b>${today[k]}</b></span>`).join('')}</div></div></section>
   <section class="card span2"><h3 class="h3">${t('todaySchedule')} <small>${todays.length}</small></h3>
    ${todays.length ? `<div class="sched">${todays.map(g => { const s = sessionOf(g.id, td), n = s ? Object.keys(s.marks || {}).length : 0, tt = tById(g.teacherId), all = (g.studentIds || []).length;
      return `<button class="srow" data-act="openGroup" data-v="${g.id}"><span class="stime"><b>${g.start ? fmtTime(g.start) : '—'}</b><small>${g.end ? fmtTime(g.end) : ''}</small></span><div class="av ${g.kind}">${ic(g.kind === 'class' ? 'cal' : 'book', 18)}</div><div class="grow"><b>${esc(gTitle(g))}</b><span class="meta">${esc(tt ? tt.name : '—')} · ${t('studentsCount', { n: all })}</span></div><div class="prog"><i style="width:${all ? n / all * 100 : 0}%"></i></div>${groupNow(g) || studentNow(g) ? nowPill() : ''}${n ? pill(t('tallyOf', { a: n, b: all }), 'ok') : pill(t('notRecorded'), 'none')}</button>`; }).join('')}</div>` : `<div class="emptyday">${ic('cal', 28)}<p>${t('noLessonsToday')}</p></div>`}</section>
   <section class="card"><h3 class="h3">${t('tActivity')}</h3>${tch.length ? `<div class="tact">${tch.map(x => { const d = lastOf(x), gs = S.groups.filter(g => g.teacherId === x.id).length;
      return `<div class="trow"><div class="av">${esc(String(x.name).trim()[0] || '?')}</div><div class="grow"><b>${esc(x.name)}</b><span class="meta">${t('groupsN', { n: gs })} · ${d ? t('lastRec') + ' ' + fmt(d, { weekday: 'short', day: 'numeric', month: 'short' }) : t('noRecYet')}</span></div>${d === td ? `<i class="dot present" title="${t('today')}"></i>` : ''}</div>`; }).join('')}</div>` : `<p class="note">${t('noTeachers')}</p>`}</section>
  </div>`;
}
const gTitle = g => g.kind === 'class' ? (g.subject && String(g.name || '').includes(g.subject) ? g.name : [g.subject, g.name].filter(Boolean).join(' · ')) : g.name;

/* ───────────── director: students ───────────── */
const levels = () => uniq([...S.students.map(s => (s.level || '').trim()), ...S.groups.filter(g => g.kind === 'class').map(g => (g.grade || '').trim())].filter(Boolean)).sort((a, b) => a.localeCompare(b, locale(), { numeric: true }));
const levelPick = (cur, req) => { const L = levels(); return `<select name="level" data-lvl ${req ? 'required' : ''}><option value="">${t(req ? 'chooseLevel' : 'noLevel')}</option>${L.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}<option value="__new">➕ ${t('newLevel')}</option></select><input name="levelNew" maxlength="40" placeholder="${t('levelEx')}" hidden>`; };
const levelVal = v => (v.level === '__new' ? (v.levelNew || '') : (v.level || '')).trim();
function vStudents() {
  const q = S.q.trim().toLowerCase();
  const lv = levels(); if (S.flevel && !lv.includes(S.flevel)) S.flevel = '';
  const L = S.students.filter(s => S.fstatus === 'all' || (s.status || 'active') === S.fstatus).filter(s => !S.flevel || (s.level || '') === S.flevel)
    .filter(s => !q || String(s.name).toLowerCase().includes(q) || String(s.regNo || '').toLowerCase().includes(q))
    .sort((a, b) => String(a.name).localeCompare(String(b.name), locale()));
  return `<div class="sec"><h2 class="h2">${t('students')} <small>${activeStudents().length}</small></h2><div class="btnrow"><button class="btn" data-act="importForm">${ic('up', 18)} ${t('impBtn')}</button><button class="btn primary" data-act="studentForm">${ic('plus', 18)} ${t('addStudent')}</button></div></div>
  <div class="searchbox">${ic('search', 18)}<input id="q" value="${esc(S.q)}" placeholder="${t('searchStudents')}" aria-label="${t('search')}"></div>
  <div class="chips">${[['active', 'stActive'], ['inactive', 'stInactive'], ['left', 'stLeft'], ['all', 'all']].map(([v, k]) => `<button class="${S.fstatus === v ? 'on' : ''}" data-act="fstatus" data-v="${v}">${t(k)}</button>`).join('')}</div>
  ${lv.length ? `<div class="chips"><button class="${S.flevel ? '' : 'on'}" data-act="flevel" data-v="">${t('allLevels')}</button>${lv.map(x => `<button class="${S.flevel === x ? 'on' : ''}" data-act="flevel" data-v="${esc(x)}">${esc(x)} <small>${S.students.filter(s => s.level === x && (s.status || 'active') === 'active').length}</small></button>`).join('')}</div>` : ''}
  ${L.length ? `<div class="tblwrap"><table class="dtable"><thead><tr><th>${t('fullName')}</th><th>${t('studentNo')}</th><th>${t('level')}</th><th>${t('navGroups')}</th><th>${t('joinDate')}</th><th>${t('enrollStatus')}</th></tr></thead><tbody>${L.map(s => { const gs = (s.groupIds || []).map(gById).filter(Boolean), stt = s.status || 'active';
    return `<tr data-act="studentView" data-v="${s.id}" tabindex="0"><td><div class="who">${avatar(s)}<b>${esc(s.name)}</b></div></td><td><span dir="ltr" class="mono">${esc(s.regNo || '')}</span></td><td>${s.level ? esc(s.level) : '<span class="mute">—</span>'}</td><td>${gs.length ? gs.map(g => pill(esc(gTitle(g)), g.kind)).join(' ') : '<span class="mute">—</span>'}</td><td>${s.joinDate ? fmt(s.joinDate, { day: 'numeric', month: 'short', year: 'numeric' }) : '—'}</td><td>${pill(t(stt === 'active' ? 'stActive' : stt === 'left' ? 'stLeft' : 'stInactive'), stt === 'active' ? 'ok' : 'none')}</td></tr>`; }).join('')}</tbody></table></div>
  <div class="list mobonly">${L.map(s => { const gs = (s.groupIds || []).map(gById).filter(Boolean);
    return `<button class="row" data-act="studentView" data-v="${s.id}">${avatar(s)}<div class="grow"><b>${esc(s.name)}</b><span class="meta"><span dir="ltr">${esc(s.regNo || '')}</span>${s.level ? ' · ' + esc(s.level) : ''}${gs.length ? ' · ' + gs.map(g => esc(gTitle(g))).join('، ') : ''}</span></div>${(s.status || 'active') !== 'active' ? pill(t(s.status === 'left' ? 'stLeft' : 'stInactive'), 'none') : ''}</button>`; }).join('')}</div>` : empty(t('noStudents'))}`;
}
function sheetStudentForm(id) {
  const s = id ? sById(id) : null, d = s || { regDate: todayIso(), joinDate: todayIso(), status: 'active' };
  if (s && s.hasPhoto) loadPhoto(s.id);
  const src = s && s.hasPhoto ? S.photos[s.id] : '';
  return `<form class="form" data-form="student" data-id="${id || ''}"><h2 class="h2">${s ? t('editStudent') : t('addStudent')}</h2>
   <div class="photopick"><div class="av xl ph"><span>${ic('users', 30)}</span><img id="phPrev" ${s ? `data-photo="${s.id}"` : ''} alt="" ${src ? `src="${src}"` : 'hidden'}></div>
    <div><b>${t('photo')}</b> <i class="opt">${t('optional')}</i><div class="acts"><label class="btn sm">${ic('plus', 16)} ${t(s && s.hasPhoto ? 'photoChange' : 'photoAdd')}<input type="file" id="phFile" accept="image/*" hidden></label>${s && s.hasPhoto ? `<button type="button" class="btn sm" data-act="delPhoto">${t('photoRemove')}</button>` : ''}</div></div>
    <input type="hidden" name="photo" value=""></div>
   ${field(t('fullName'), inp('name', d.name, 'required maxlength="100"'))}
   <div class="two">${field(t('birthDate'), inp('birthDate', d.birthDate, 'type="date"'), t('optional'))}${field(t('joinDate'), inp('joinDate', d.joinDate, 'type="date"'))}</div>
   ${field(t('regDate'), inp('regDate', d.regDate, 'type="date"'))}
   ${field(t('level'), levelPick(d.level), t('levelHint'))}
   ${field(t('phone'), inp('phone', d.phone, 'type="tel" dir="ltr" maxlength="30"'), t('optional'))}
   ${field(t('guardianName'), inp('guardianName', d.guardianName, 'maxlength="100"'), t('optional'))}
   ${field(t('guardianPhone'), inp('guardianPhone', d.guardianPhone, 'type="tel" dir="ltr" maxlength="30"'), t('optional'))}
   ${field(t('address'), inp('address', d.address, 'maxlength="200"'), t('optional'))}
   ${field(t('notes'), `<textarea name="notes" rows="2" maxlength="500">${esc(d.notes)}</textarea>`, t('optional'))}
   <h3 class="h3">${t('gradeHistory')}</h3><p class="note">${t('gradeHistoryHint')}</p>
   <datalist id="lvlList">${levels().map(x => `<option value="${esc(x)}">`).join('')}</datalist>
   <div id="histRows">${(d.history || []).map(histRow).join('')}</div>
   <button type="button" class="btn sm" data-act="addHist">${ic('plus', 16)} ${t('addYear')}</button>
   ${s ? field(t('enrollStatus'), `<select name="status">${[['active', 'stActive'], ['inactive', 'stInactive'], ['left', 'stLeft']].map(([v, k]) => `<option value="${v}" ${d.status === v ? 'selected' : ''}>${t(k)}</option>`).join('')}</select>`) : ''}
   <div class="acts"><button class="btn primary">${ic('check', 18)} ${t('save')}</button><button type="button" class="btn" data-act="closeSheet">${t('cancel')}</button></div></form>`;
}
/* student attendance history: one month as a table, printable as image / PDF */
const GRL = g => g ? t((GR.find(x => x[0] === g) || [])[1] || '') : '';
function stuHist(s, mo) {
  const id = s.id, all = S.sessions.filter(x => x.marks && x.marks[id]);
  mo = mo || todayIso().slice(0, 7);
  const recs = all.filter(x => x.date.slice(0, 7) === mo).sort((a, b) => a.date.localeCompare(b.date));
  const c = { present: 0, late: 0, absent: 0, excused: 0 }; recs.forEach(x => { const m = x.marks[id]; if (c[m.status] != null) c[m.status]++; });
  const multi = new Set(recs.map(x => x.groupId)).size > 1;
  const rows = recs.map(x => { const m = x.marks[id], g = gById(x.groupId), h = m.hifz;
    return { date: x.date, day: fmt(x.date, { weekday: 'long' }), dm: fmt(x.date, { day: 'numeric', month: 'short' }), group: g ? gTitle(g) : '', st: m.status,
      hifz: h && h.surah ? `${SUR[h.surah - 1]} ${h.from || ''}–${h.to || ''}` : '', review: m.review || '', grade: GRL(m.grade), note: m.reason || '' }; });
  const has = k => rows.some(r => r[k]);
  const cols = [['day', 'dayCol'], ...(multi ? [['group', 'stGroupCol']] : []), ['st', 'stStatus'], ...['hifz', 'review', 'grade', 'note'].filter(has).map(k => [k, { hifz: 'hifz', review: 'review', grade: 'assessment', note: 'stNote' }[k]])];
  return { mo, rows, c, cols, rate: rateOf(recs.map(x => x.marks[id])), rateAll: rateOf(all.map(x => x.marks[id])), minMo: addDays(todayIso(), -150).slice(0, 7) };
}
const hMonths = mo => { try { const last = new Date(+mo.slice(0, 4), +mo.slice(5, 7), 0).getDate(), lc = getLang() === 'ar' ? 'ar-u-ca-islamic-umalqura-nu-latn' : getLang() + '-u-ca-islamic-umalqura';
  const f = d => new Intl.DateTimeFormat(lc, { month: 'long', year: 'numeric' }).format(dt(d)), a = f(mo + '-01'), b = f(mo + '-' + last), am = new Intl.DateTimeFormat(lc, { month: 'long' }).format(dt(mo + '-01'));
  return a === b ? a : am + ' – ' + b; } catch (e) { return ''; } };
function stuHistHtml(s, mo) {
  const H = stuHist(s, mo), first = new Date(H.mo + '-01T12:00:00');
  const cell = (r, k) => k === 'day' ? `<b>${esc(r.day)}</b><small>${esc(r.dm)}</small>` : k === 'st' ? pill(t(r.st), r.st) : esc(r[k]) || '<span class="mute">—</span>';
  const nav = `<div class="monav"><button class="btn sm ghost" data-act="shMo" data-v="-1" ${H.mo <= H.minMo ? 'disabled' : ''} aria-label="‹">${getLang() === 'ar' ? '›' : '‹'}</button><b>${fmt(H.mo + '-01', { month: 'long', year: 'numeric' })}<small>${hMonths(H.mo)}</small></b><button class="btn sm ghost" data-act="shMo" data-v="1" ${H.mo >= todayIso().slice(0, 7) ? 'disabled' : ''} aria-label="›">${getLang() === 'ar' ? '‹' : '›'}</button></div>`;
  return `<div class="chead"><h3 class="h3">${t('studentHistory')}</h3><div class="btnrow"><button class="btn sm primary" data-act="stuRep" data-v="pdf" ${H.rows.length ? '' : 'disabled'}>${ic('dl', 16)} PDF</button><button class="btn sm" data-act="stuRep" data-v="png" ${H.rows.length ? '' : 'disabled'}>${ic('dl', 16)} ${t('arPng')}</button></div></div>
   ${nav}
   <div class="rates"><span>${t('thisMonthRate')}: <b>${H.rate}</b></span><span>${t('presRate')}: <b>${H.rateAll}</b></span></div>
   <div class="legend">${['present', 'late', 'absent', 'excused'].map(k => `<span><i class="dot ${k}"></i>${t(k)} <b>${H.c[k]}</b></span>`).join('')}</div>
   ${H.rows.length ? `<div class="shwrap"><table class="sht"><thead><tr><th>#</th>${H.cols.map(([, l]) => `<th>${t(l)}</th>`).join('')}</tr></thead><tbody>${H.rows.map((r, i) => `<tr><td class="num">${i + 1}</td>${H.cols.map(([k]) => `<td class="c-${k}">${cell(r, k)}</td>`).join('')}</tr>`).join('')}</tbody></table></div>` : `<p class="note">${t('noRecMonth')}</p>`}`;
}
async function stuReport(kind) {
  const s = sById(S.sheet.id), H = stuHist(s, S.sheet.mo), last = new Date(+H.mo.slice(0, 4), +H.mo.slice(5, 7), 0).getDate();
  const gs = (s.groupIds || []).map(gById).filter(Boolean).map(gTitle).join('، ');
  const R = { rtl: getLang() === 'ar', inst: S.inst.name, title: t('stuRepTitle'), sub: `${t('issued')}: ${fmt(todayIso(), { dateStyle: 'long' })} · ${hijri(todayIso())}`,
    period: fmt(H.mo + '-01', { month: 'long', year: 'numeric' }), periodH: `${hijri(H.mo + '-01')} – ${hijri(H.mo + '-' + String(last).padStart(2, '0'))}`,
    info: [[t('fullName'), s.name], [t('studentNo'), s.regNo || '—'], [t('currentLevel'), s.level || '—'], [t('groupsOfStudent'), gs || '—'], [t('thisMonthRate'), H.rate], [t('presRate'), H.rateAll]],
    heads: ['#', ...H.cols.map(([, l]) => t(l))],
    rows: H.rows.map((r, i) => [String(i + 1), ...H.cols.map(([k]) => k === 'day' ? `${r.day} ${r.dm}` : k === 'st' ? { st: r.st, label: t(r.st) } : r[k] || '—')]),
    summary: ['present', 'late', 'absent', 'excused'].map(k => [k, `${t(k)}: ${H.c[k]}`]),
    footer: t('app') + ' · \u2066fattyyakub9-ops.github.io/Personal-\u2069' };
  const D = await drawTable(R), blob = kind === 'pdf' ? await attPdf(D) : await attPng(D);
  const name = `student-${(s.regNo || s.id).replace(/[^\w-]/g, '')}-${H.mo}.${kind === 'pdf' ? 'pdf' : 'png'}`;
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  toast(t('arSaved'));
}
function sheetStudentView(id) {
  const s = sById(id); if (!s) return '';
  const gs = (s.groupIds || []).map(gById).filter(Boolean);
  const acc = s.uid ? `<div class="kv"><span>${t('studentAccount')}</span><b>${s.loginActive === false ? pill(t('loginStopped'), 'absent') : pill(t('loginActive'), 'present')}</b></div>
     <div class="acts sub"><button class="btn sm" data-act="studentLogin" data-v="${id}">${ic('key', 16)} ${t('resetPassword')}</button><button class="btn sm ${s.loginActive === false ? '' : 'danger'}" data-act="toggleStudentLogin" data-v="${id}">${s.loginActive === false ? t('activate') : t('stopLogin')}</button></div>`
    : `<p class="note">${t('studentAccountHint')}</p><button class="btn sm primary" data-act="studentLogin" data-v="${id}">${ic('key', 16)} ${t('createLogin')}</button>`;
  return `${profileHtml(s)}
   <h3 class="h3">${t('studentAccount')}</h3>${acc}
   ${stuHistHtml(s, S.sheet.mo)}
   <div class="acts"><button class="btn primary" data-act="studentForm" data-v="${id}">${t('edit')}</button><button class="btn" data-act="closeSheet">${t('close')}</button></div>`;
}
async function saveStudent(f, id) {
  const fd = new FormData(f), v = Object.fromEntries(fd);
  const hy = fd.getAll('hYear'), hl = fd.getAll('hLevel'), hr = fd.getAll('hRes');
  const history = hy.map((y, i) => ({ year: y.trim(), level: (hl[i] || '').trim(), result: hr[i] || '' })).filter(h => h.year || h.level);
  const data = { name: v.name.trim(), birthDate: v.birthDate || '', history, regDate: v.regDate || '', joinDate: v.joinDate || '', phone: v.phone.trim(), guardianName: v.guardianName.trim(), guardianPhone: v.guardianPhone.trim(), address: v.address.trim(), notes: v.notes.trim() };
  if (!data.name) return;
  data.level = levelVal(v);
  const old = id ? sById(id) : null, ref = id ? doc(db, instPath('students/' + id)) : doc(collection(db, instPath('students'))), sid = ref.id;
  const oldLv = old ? (old.level || '') : '', b = writeBatch(db);
  // a student registered in a class level joins every school class of that level (and leaves those of the old level)
  let gids = old ? (old.groupIds || []).slice() : [];
  if (data.level !== oldLv) S.groups.filter(g => g.kind === 'class').forEach(g => {
    const ids = g.studentIds || [], gl = (g.grade || '').trim();
    if (oldLv && gl === oldLv && ids.includes(sid)) { b.update(doc(db, instPath('groups/' + g.id)), { studentIds: ids.filter(x => x !== sid) }); gids = gids.filter(x => x !== g.id); }
    else if (data.level && gl === data.level && !ids.includes(sid)) { b.update(doc(db, instPath('groups/' + g.id)), { studentIds: [...ids, sid] }); gids.push(g.id); }
  });
  gids = uniq(gids); data.groupIds = gids; data.teacherIds = uniq(gids.map(gById).filter(Boolean).map(g => g.teacherId).filter(Boolean));
  if (v.photo === 'DEL') { data.hasPhoto = false; b.delete(doc(db, instPath('photos/' + sid))); S.photos[sid] = ''; }
  else if (v.photo) { data.hasPhoto = true; b.set(doc(db, instPath('photos/' + sid)), { data: v.photo }); S.photos[sid] = v.photo; }
  if (id) { if (v.status) data.status = v.status; b.update(ref, data); }
  else {
    const y = (data.regDate || todayIso()).slice(0, 4), n = S.students.filter(s => String(s.regNo || '').startsWith(y + '-')).map(s => +String(s.regNo).split('-')[1] || 0);
    data.regNo = y + '-' + String((n.length ? Math.max(...n) : 0) + 1).padStart(4, '0');
    b.set(ref, { ...data, status: 'active', createdAt: new Date().toISOString() });
  }
  await b.commit();
  S.sheet = null; toast(t('saved'));
}


/* ───────────── director: import students from Excel / CSV ───────────── */
const IMP_COLS = ['name', 'level', 'birthDate', 'joinDate', 'guardianName', 'guardianPhone', 'phone', 'address'];
const IMP_LABEL = { name: 'fullName', level: 'level', birthDate: 'birthDate', joinDate: 'joinDate', guardianName: 'guardianName', guardianPhone: 'guardianPhone', phone: 'phone', address: 'address' };
// header words (any language) that identify each column
const IMP_KEYS = {
  name: ['الاسم', 'اسم الطالب', 'name', 'full name', 'student', 'nom', 'élève', 'eleve'],
  level: ['الصف', 'الفصل', 'المستوى', 'grade', 'class', 'level', 'classe', 'niveau'],
  birthDate: ['الميلاد', 'birth', 'naissance', 'dob'],
  joinDate: ['الالتحاق', 'join', 'admission', 'inscription', 'entrée', 'entree'],
  guardianName: ['ولي', 'guardian', 'parent', 'tuteur'],
  guardianPhone: ['هاتف ولي', 'جوال ولي', 'guardian phone', 'parent phone', 'téléphone du', 'telephone du'],
  phone: ['هاتف', 'جوال', 'phone', 'mobile', 'téléphone', 'telephone', 'tel'],
  address: ['العنوان', 'address', 'adresse'],
};
const normName = x => String(x || '').replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي').replace(/\s+/g, ' ').trim().toLowerCase();
function impDate(v) {
  if (v === '' || v == null) return '';
  if (typeof v === 'number' && v > 1000 && v < 80000) { const d = new Date(Date.UTC(1899, 11, 30) + Math.round(v) * 864e5); return d.toISOString().slice(0, 10); }
  const s = String(v).trim().replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c));
  let m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})/);
  if (m) return `${m[1]}-${m[2].padStart(2, '0')}-${m[3].padStart(2, '0')}`;
  m = s.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/); // day/month/year, as used in The Gambia and the Arab world
  if (m && +m[2] <= 12 && +m[1] <= 31) return `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}`;
  if (/^\d{4}$/.test(s)) return s + '-01-01';
  return '';
}
const impText = v => (typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(v)) : String(v ?? '')).trim();
function impMap(head) {
  // returns column index for each field, guessing from the header row; null if the header is not recognised
  const h = head.map(x => normName(x)), map = {}, used = new Set();
  const order = ['guardianPhone', 'guardianName', 'birthDate', 'joinDate', 'level', 'address', 'phone', 'name'];
  for (const f of order) {
    const i = h.findIndex((x, i) => !used.has(i) && x && IMP_KEYS[f].some(k => x.includes(normName(k))));
    if (i >= 0) { map[f] = i; used.add(i); }
  }
  return map.name != null ? map : null;
}
async function loadImport(file) {
  S.imp = { file: file.name, busy: false };
  try {
    const raw = /\.csv$|\.txt$/i.test(file.name) ? readCsv(await file.text()) : readXlsx(await file.arrayBuffer());
    const rows = raw.filter(r => r.some(x => impText(x)));
    if (!rows.length) throw new Error('empty');
    let map = impMap(rows[0]), body = rows.slice(1);
    if (!map) { map = Object.fromEntries(IMP_COLS.map((f, i) => [f, i])); body = rows; } // no header: use the template order
    const have = new Set(S.students.map(s => normName(s.name) + '|' + normName(s.level))), seen = new Set();
    const ok = [], dup = [], bad = [];
    body.forEach((r, i) => {
      const g = f => map[f] == null ? '' : r[map[f]];
      const o = { line: i + (map === null ? 1 : 2), name: impText(g('name')).slice(0, 100), level: impText(g('level')).slice(0, 40), birthDate: impDate(g('birthDate')), joinDate: impDate(g('joinDate')),
        guardianName: impText(g('guardianName')).slice(0, 100), guardianPhone: impText(g('guardianPhone')).slice(0, 30), phone: impText(g('phone')).slice(0, 30), address: impText(g('address')).slice(0, 200) };
      if (!o.name) { if (Object.values(o).some((v, k) => k > 0 && v)) bad.push(o); return; }
      const key = normName(o.name) + '|' + normName(o.level);
      if (have.has(key) || seen.has(key)) { dup.push(o); return; }
      seen.add(key); ok.push(o);
    });
    // match grade spelling to an existing grade (e.g. extra spaces)
    const L = levels(); ok.forEach(o => { const m = L.find(x => normName(x) === normName(o.level)); if (m) o.level = m; });
    Object.assign(S.imp, { ok, dup, bad, cols: Object.keys(map) });
  } catch (x) { console.error(x); S.imp.err = true; }
  render();
}
function impTemplate() {
  const head = IMP_COLS.map(f => t(IMP_LABEL[f]));
  const ex = getLang() === 'ar' ? [['أحمد محمد جالو', 'الصف الأول', '2016-03-12', '2024-09-05', 'محمد جالو', '+220 700 0001', '', 'سرّكندا'], ['عائشة لامين سيسي', 'الصف الثاني', '2015-07-01', '2023-09-04', 'لامين سيسي', '+220 700 0002', '', 'بكاو']]
    : [['Ahmad Muhammad Jallow', 'Grade 1', '2016-03-12', '2024-09-05', 'Muhammad Jallow', '+220 700 0001', '', 'Serrekunda'], ['Aisha Lamin Ceesay', 'Grade 2', '2015-07-01', '2023-09-04', 'Lamin Ceesay', '+220 700 0002', '', 'Bakau']];
  const bytes = makeXlsx([{ name: t('students'), rows: [head, ...ex] }], getLang() === 'ar');
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = 'students-template.xlsx'; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
}
function sheetImport() {
  const m = S.imp;
  const steps = `<ol class="impsteps"><li>${t('impS1')} <button type="button" class="btn sm" data-act="impTemplate">${ic('dl', 16)} ${t('impTpl')}</button></li><li>${t('impS2')}</li><li>${t('impS3')}</li></ol>
   <p class="hint">${t('impLevelHint')}</p>`;
  const pick = `<label class="btn primary block filebtn">${ic('up', 18)} ${t('impPick')}<input type="file" id="impFile" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden></label>`;
  if (!m) return `<div class="form"><h2 class="h2">${t('impTitle')}</h2>${steps}${pick}</div>`;
  if (m.err) return `<div class="form"><h2 class="h2">${t('impTitle')}</h2><div class="msg bad">${t('impBadFile')}</div>${steps}${pick}</div>`;
  if (m.done) return `<div class="form"><h2 class="h2">${t('impTitle')}</h2><div class="impdone">✓ ${t('impDone', { n: m.done })}</div>${m.levels.length ? `<p class="hint">${t('impDoneLv')}</p><div class="tags">${m.levels.map(([l, n]) => `<span class="pill">${esc(l)} · ${n}</span>`).join('')}</div>` : ''}<button class="btn primary block" data-act="closeSheet">${t('close')}</button></div>`;
  const byLv = {}; m.ok.forEach(o => { const k = o.level || t('noLevel'); byLv[k] = (byLv[k] || 0) + 1; });
  const known = new Set(levels());
  const newLv = Object.keys(byLv).filter(l => l !== t('noLevel') && !known.has(l));
  const show = m.ok.slice(0, 50);
  return `<div class="form"><h2 class="h2">${t('impTitle')}</h2>
   <div class="kv"><span>${t('impFile')}</span><b dir="auto">${esc(m.file)}</b></div>
   <div class="impstats"><div><b>${m.ok.length}</b><span>${t('impNew')}</span></div><div><b>${m.dup.length}</b><span>${t('impDup')}</span></div><div><b>${m.bad.length}</b><span>${t('impBad')}</span></div></div>
   ${Object.keys(byLv).length ? `<h3 class="h3">${t('impByLevel')}</h3><div class="tags">${Object.entries(byLv).map(([l, n]) => `<span class="pill">${esc(l)} · ${n}</span>`).join('')}</div>` : ''}
   ${newLv.length ? `<p class="hint">${t('impNewLv', { list: newLv.map(esc).join('، ') })}</p>` : ''}
   ${m.ok.length ? `<div class="imptbl"><table class="dtable"><thead><tr><th>#</th><th>${t('fullName')}</th><th>${t('level')}</th><th>${t('birthDate')}</th><th>${t('guardianPhone')}</th></tr></thead><tbody>${show.map((o, i) => `<tr><td>${i + 1}</td><td>${esc(o.name)}</td><td>${esc(o.level)}</td><td dir="ltr">${esc(o.birthDate)}</td><td dir="ltr">${esc(o.guardianPhone)}</td></tr>`).join('')}</tbody></table>${m.ok.length > show.length ? `<p class="hint">${t('impMore', { n: m.ok.length - show.length })}</p>` : ''}</div>` : ''}
   ${m.dup.length ? `<details class="impdet"><summary>${t('impDupList')} (${m.dup.length})</summary><p>${m.dup.map(o => esc(o.name) + (o.level ? ` (${esc(o.level)})` : '')).join('، ')}</p></details>` : ''}
   ${m.bad.length ? `<details class="impdet"><summary>${t('impBadList')} (${m.bad.length})</summary><p>${m.bad.map(o => t('impLine', { n: o.line })).join('، ')}</p></details>` : ''}
   <div class="btnrow"><button class="btn" data-act="impReset">${t('impOther')}</button>${m.ok.length ? `<button class="btn primary grow" data-act="impGo" ${m.busy ? 'disabled' : ''}>${m.busy ? t('impWorking', { n: m.prog || 0, all: m.ok.length }) : t('impGo', { n: m.ok.length })}</button>` : ''}</div></div>`;
}
async function runImport() {
  const m = S.imp; if (!m || !m.ok.length || m.busy) return;
  m.busy = true; m.prog = 0; render();
  const today = todayIso(), y = today.slice(0, 4);
  let seq = Math.max(0, ...S.students.filter(s => String(s.regNo || '').startsWith(y + '-')).map(s => +String(s.regNo).split('-')[1] || 0));
  const classes = S.groups.filter(g => g.kind === 'class'), add = {}; // groupId -> new student ids
  const rows = m.ok.map(o => {
    const ref = doc(collection(db, instPath('students'))), gids = o.level ? classes.filter(g => (g.grade || '').trim() === o.level).map(g => g.id) : [];
    gids.forEach(g => (add[g] = add[g] || []).push(ref.id));
    return { ref, data: { name: o.name, level: o.level, birthDate: o.birthDate, joinDate: o.joinDate || today, regDate: today, guardianName: o.guardianName, guardianPhone: o.guardianPhone, phone: o.phone, address: o.address, notes: '', history: [],
      groupIds: gids, teacherIds: uniq(gids.map(gById).filter(Boolean).map(g => g.teacherId).filter(Boolean)), regNo: y + '-' + String(++seq).padStart(4, '0'), status: 'active', createdAt: new Date().toISOString() } };
  });
  for (let i = 0; i < rows.length; i += 400) {
    const b = writeBatch(db); rows.slice(i, i + 400).forEach(r => b.set(r.ref, r.data)); await b.commit();
    m.prog = Math.min(rows.length, i + 400); render();
  }
  const gs = Object.keys(add);
  if (gs.length) { const b = writeBatch(db); gs.forEach(g => { const x = gById(g); b.update(doc(db, instPath('groups/' + g)), { studentIds: uniq([...(x.studentIds || []), ...add[g]]) }); }); await b.commit(); }
  const lv = {}; m.ok.forEach(o => { if (o.level) lv[o.level] = (lv[o.level] || 0) + 1; });
  S.imp = { done: rows.length, levels: Object.entries(lv) }; render();
}

/* ───────────── director: teachers ───────────── */
function vTeachers() {
  const L = S.teachers.slice().sort((a, b) => String(a.code).localeCompare(String(b.code)));
  return `<div class="sec"><h2 class="h2">${t('teachers')} <small>${S.teachers.filter(x => x.active !== false).length}</small></h2><button class="btn primary" data-act="teacherForm">${ic('plus', 18)} ${t('addTeacher')}</button></div>
  ${L.length ? `<div class="list">${L.map(x => { const gs = S.groups.filter(g => g.teacherId === x.id);
    return `<button class="row" data-act="teacherForm" data-v="${x.id}"><div class="av">${esc(String(x.name).trim()[0] || '?')}</div><div class="grow"><b>${esc(x.name)}</b><span class="meta"><code dir="ltr">${esc(x.code)}</code>${gs.length ? ' · ' + gs.map(g => esc(gTitle(g))).join('، ') : ''}</span></div>${x.active === false ? pill(t('inactive'), 'none') : ''}</button>`; }).join('')}</div>` : empty(t('noTeachers'))}`;
}
function sheetTeacherForm(id) {
  const x = id ? tById(id) : null;
  const gs = x ? S.groups.filter(g => g.teacherId === x.id) : [];
  return `<form class="form" data-form="teacher" data-id="${id || ''}"><h2 class="h2">${x ? t('editTeacher') : t('addTeacher')}</h2>
   ${x ? `<div class="kv"><span>${t('teacherCode')}</span><b class="code" dir="ltr">${esc(x.code)}</b></div>` : ''}
   ${field(t('fullName'), inp('name', x && x.name, 'required maxlength="100"'))}
   ${field(t('phone'), inp('phone', x && x.phone, 'type="tel" dir="ltr" maxlength="30"'), t('optional'))}
   ${x ? '' : field(t('password'), inp('password', genPass(), 'required minlength="6" dir="ltr" class="code"'), t('autoPass'))}
   ${field(t('notes'), `<textarea name="notes" rows="2" maxlength="300">${esc(x && x.notes)}</textarea>`, t('optional'))}
   ${gs.length ? `<h3 class="h3">${t('assignments')}</h3><div class="tags">${gs.map(g => pill(gTitle(g), g.kind)).join('')}</div>` : ''}
   <div class="acts"><button class="btn primary" ${S.busy ? 'disabled' : ''}>${ic('check', 18)} ${t('save')}</button><button type="button" class="btn" data-act="closeSheet">${t('cancel')}</button></div>
   ${x ? `<div class="acts sub"><button type="button" class="btn" data-act="resetPass" data-v="${x.id}">${ic('key', 18)} ${t('resetPassword')}</button><button type="button" class="btn ${x.active === false ? '' : 'danger'}" data-act="toggleTeacher" data-v="${x.id}">${x.active === false ? t('activate') : t('deactivate')}</button></div>` : ''}</form>`;
}
function sheetCred(c) {
  const msg = t(c.student ? 'studentCredMsg' : 'credMsg', { name: c.name, inst: S.inst.code, code: c.code, pass: c.pass });
  return `<div class="form"><h2 class="h2">${t('credentials')}</h2><p class="note">${t(c.student ? 'studentCredHint' : 'credHint')}</p>
   <div class="cred"><div class="kv"><span>${t('fullName')}</span><b>${esc(c.name)}</b></div><div class="kv"><span>${t('instCode')}</span><b class="code" dir="ltr">${esc(S.inst.code)}</b></div><div class="kv"><span>${t(c.student ? 'studentNo' : 'teacherCode')}</span><b class="code" dir="ltr">${esc(c.code)}</b></div><div class="kv"><span>${t('password')}</span><b class="code" dir="ltr">${esc(c.pass)}</b></div></div>
   <div class="acts"><a class="btn primary" target="_blank" rel="noopener" href="https://wa.me/${esc(String(c.phone || '').replace(/\D/g, ''))}?text=${encodeURIComponent(msg)}">${t('sendWhatsApp')}</a><button class="btn" data-act="copy" data-v="${esc(msg)}">${ic('copy', 18)} ${t('copy')}</button><button class="btn" data-act="closeSheet">${t('close')}</button></div></div>`;
}
const loginEmail = (code, inst) => `${inst}.${code}.${Date.now().toString(36)}@teachers.invalid`.toLowerCase();
async function saveTeacher(f, id) {
  const v = Object.fromEntries(new FormData(f));
  const name = v.name.trim(); if (!name) return;
  if (id) { await updateDoc(doc(db, instPath('teachers/' + id)), { name, phone: v.phone.trim(), notes: v.notes.trim() }); S.sheet = null; toast(t('saved')); return; }
  const nums = S.teachers.map(x => +String(x.code || '').replace(/\D/g, '') || 0);
  const code = 'T' + String((nums.length ? Math.max(...nums) : 0) + 1).padStart(3, '0');
  const email = loginEmail(code, S.inst.code), uid = await createAccount(email, v.password);
  const tid = doc(collection(db, instPath('teachers'))).id, b = writeBatch(db);
  b.set(doc(db, instPath('teachers/' + tid)), { name, phone: v.phone.trim(), notes: v.notes.trim(), code, email, uid, active: true, createdAt: new Date().toISOString() });
  b.set(doc(db, instPath('members/' + uid)), { role: 'teacher', teacherId: tid, active: true, name });
  b.set(doc(db, 'logins', S.inst.code + '_' + code), { instId: S.instId, email });
  await b.commit();
  S.sheet = { k: 'cred', c: { name, code, pass: v.password, phone: v.phone } };
}
async function resetTeacherPass(id) {
  const x = tById(id); if (!x) return;
  const pass = genPass(), email = loginEmail(x.code, S.inst.code), uid = await createAccount(email, pass), b = writeBatch(db);
  if (x.uid) b.delete(doc(db, instPath('members/' + x.uid)));
  b.set(doc(db, instPath('members/' + uid)), { role: 'teacher', teacherId: id, active: x.active !== false, name: x.name });
  b.update(doc(db, instPath('teachers/' + id)), { uid, email });
  b.set(doc(db, 'logins', S.inst.code + '_' + x.code), { instId: S.instId, email });
  await b.commit();
  S.sheet = { k: 'cred', c: { name: x.name, code: x.code, pass, phone: x.phone } };
}
async function studentLogin(id) {
  const s = sById(id); if (!s || !s.regNo) return;
  const pass = genPass(), email = loginEmail(s.regNo, S.inst.code), uid = await createAccount(email, pass), b = writeBatch(db), on = s.loginActive !== false;
  if (s.uid) b.delete(doc(db, instPath('members/' + s.uid)));
  b.set(doc(db, instPath('members/' + uid)), { role: 'student', studentId: id, active: on, name: s.name });
  b.update(doc(db, instPath('students/' + id)), { uid, email, loginActive: on });
  b.set(doc(db, 'logins', S.inst.code + '_' + s.regNo), { instId: S.instId, email });
  await b.commit();
  S.sheet = { k: 'cred', c: { name: s.name, code: s.regNo, pass, phone: s.guardianPhone || s.phone, student: true } };
}
async function toggleStudentLogin(id) {
  const s = sById(id); if (!s || !s.uid) return; const on = s.loginActive === false, b = writeBatch(db);
  b.update(doc(db, instPath('students/' + id)), { loginActive: on });
  b.update(doc(db, instPath('members/' + s.uid)), { active: on });
  await b.commit(); toast(t('saved'));
}
async function toggleTeacher(id) {
  const x = tById(id); if (!x) return; const on = x.active === false, b = writeBatch(db);
  b.update(doc(db, instPath('teachers/' + id)), { active: on });
  if (x.uid) b.update(doc(db, instPath('members/' + x.uid)), { active: on });
  await b.commit(); S.sheet = null; toast(t('saved'));
}

/* ───────────── director: groups & classes ───────────── */
function vGroups() {
  const sec = (kind, title, addAct) => { const L = S.groups.filter(g => g.kind === kind).sort((a, b) => gTitle(a).localeCompare(gTitle(b), locale()));
    return `<div class="sec"><h2 class="h2">${title} <small>${L.length}</small></h2><button class="btn primary" data-act="groupForm" data-kind="${kind}">${ic('plus', 18)} ${t(addAct)}</button></div>
    ${L.length ? `<div class="list">${L.map(g => { const tt = tById(g.teacherId);
      return `<div class="row"><div class="av ${g.kind}">${ic(g.kind === 'class' ? 'cal' : 'book', 18)}</div><button class="grow plain" data-act="groupForm" data-v="${g.id}"><b>${esc(gTitle(g))}</b><span class="meta">${esc(tt ? tt.name : '—')} · ${t('studentsCount', { n: (g.studentIds || []).length })}${(g.days || []).length ? ' · ' + g.days.map(d => dayName(d, 'short')).join(' ') : ''}</span></button><button class="iconbtn" data-act="openGroup" data-v="${g.id}" aria-label="${t('openDay')}">${ic('fwd')}</button></div>`; }).join('')}</div>` : ''}`; };
  return `${sec('halaqa', t('dashHalaqas'), 'addHalaqa')}${sec('class', t('dashClasses'), 'addClass')}${S.groups.length ? '' : empty(t('noGroups'))}`;
}
function sheetGroupForm(id, kind) {
  const g = id ? gById(id) : { kind, days: workDays().slice(), studentIds: [], slots: {}, kinds: {} };
  const cls = g.kind === 'class', tchs = S.teachers.filter(x => x.active !== false || x.id === g.teacherId).sort((a, b) => String(a.code).localeCompare(String(b.code)));
  if (!tchs.length) return `<div class="form"><p class="msg">${t('needTeacher')}</p><div class="acts"><button class="btn primary" data-act="tab" data-v="teachers">${t('navTeachers')}</button><button class="btn" data-act="closeSheet">${t('close')}</button></div></div>`;
  const ordered = [...workDays()].sort((a, b) => (a - weekStart() + 7) % 7 - (b - weekStart() + 7) % 7);
  const studs = S.students.filter(s => (s.status || 'active') === 'active' || (g.studentIds || []).includes(s.id)).sort((a, b) => String(a.name).localeCompare(String(b.name), locale()));
  return `<form class="form" data-form="group" data-id="${id || ''}" data-kind="${g.kind}"><h2 class="h2">${id ? t('edit') : t(cls ? 'addClass' : 'addHalaqa')}</h2>
   ${cls ? field(t('subject'), inp('subject', g.subject, `required maxlength="60" placeholder="${t('subjectEx')}"`)) : ''}
   ${field(cls ? t('className') : t('groupName'), inp('name', g.name, 'required maxlength="80"'))}
   ${cls ? `${field(t('level'), levelPick(g.grade), t('levelGroupHint'))}<p class="note" id="lvlNote" hidden></p>${field(t('room'), inp('room', g.room, 'maxlength="40"'), t('optional'))}` : ''}
   ${field(t('teacher'), `<select name="teacherId" required><option value="">${t('chooseTeacher')}</option>${tchs.map(x => `<option value="${x.id}" ${g.teacherId === x.id ? 'selected' : ''}>${esc(x.name)} (${esc(x.code)})</option>`).join('')}</select>`)}
   ${field(t('days'), `<div class="daypick">${ordered.map(d => `<label><input type="checkbox" name="day" value="${d}" ${(g.days || []).includes(d) ? 'checked' : ''}><span>${dayName(d, 'short')}</span></label>`).join('')}</div>`)}
   <div class="two">${field(t('startTime'), inp('start', g.start, 'type="time"'))}${field(t('endTime'), inp('end', g.end, 'type="time"'))}</div>
   <h3 class="h3">${t('assignStudents')} <small id="selCount">${(g.studentIds || []).length}</small></h3>${cls ? '' : `<p class="note">${t('slotHint')}</p>`}
   <div class="searchbox">${ic('search', 18)}<input id="sq" placeholder="${t('searchStudents')}" aria-label="${t('search')}"></div>
   <div class="picklist">${studs.map(s => { const on = (g.studentIds || []).includes(s.id);
     return `<div class="pick ${on ? 'on' : ''}" data-level="${esc(s.level || '')}" data-name="${esc(String(s.name).toLowerCase())} ${esc(s.regNo || '')}"><label><input type="checkbox" name="sid" value="${s.id}" ${on ? 'checked' : ''}><b>${esc(s.name)}</b><small dir="ltr">${esc(s.regNo || '')}</small></label>
      ${cls ? '' : `<div class="slot"><label class="sl"><small>${t('slotTime')} · ${t('optional')}</small><input type="time" name="slot_${s.id}" value="${esc((g.slots || {})[s.id] || '')}"></label><label class="sl"><small>${t('studyKind')}</small><select name="kind_${s.id}"><option value="hifz">${t('kindHifz')}</option><option value="mur" ${(g.kinds || {})[s.id] === 'mur' ? 'selected' : ''}>${t('kindMur')}</option></select></label></div>`}</div>`; }).join('') || `<p class="note">${t('noStudents')}</p>`}</div>
   <div class="acts sticky"><button class="btn primary">${ic('check', 18)} ${t('save')}</button><button type="button" class="btn" data-act="closeSheet">${t('cancel')}</button></div></form>`;
}
async function saveGroup(f, id, kind) {
  const fd = new FormData(f), v = Object.fromEntries(fd);
  const sids = fd.getAll('sid'), days = fd.getAll('day').map(Number);
  const data = { kind, name: (v.name || '').trim(), teacherId: v.teacherId, days, start: v.start || '', end: v.end || '', studentIds: sids, updatedAt: new Date().toISOString() };
  if (kind === 'class') Object.assign(data, { subject: (v.subject || '').trim(), grade: levelVal(v), room: (v.room || '').trim() });
  else { data.slots = {}; data.kinds = {}; sids.forEach(s => { data.slots[s] = v['slot_' + s] || ''; data.kinds[s] = v['kind_' + s] || 'hifz'; }); }
  const ref = id ? doc(db, instPath('groups/' + id)) : doc(collection(db, instPath('groups')));
  const before = id ? (gById(id).studentIds || []) : [];
  const after = S.groups.filter(g => g.id !== ref.id).concat([{ id: ref.id, ...data }]);
  const b = writeBatch(db);
  b.set(ref, id ? data : { ...data, createdAt: new Date().toISOString() }, { merge: true });
  uniq([...before, ...sids]).forEach(sid => { if (!sById(sid)) return; const gs = after.filter(g => (g.studentIds || []).includes(sid));
    b.update(doc(db, instPath('students/' + sid)), { groupIds: gs.map(g => g.id), teacherIds: uniq(gs.map(g => g.teacherId).filter(Boolean)) }); });
  await b.commit(); S.sheet = null; toast(t('saved'));
}

/* ───────────── director: staff & their attendance ───────────── */
const byName = (a, b) => String(a.name).localeCompare(String(b.name), locale());
function people() {
  const st = S.staff.filter(x => x.active !== false).sort(byName).map(x => ({ key: 's_' + x.id, name: x.name, job: x.job || '', sec: 'staffSection' }));
  const tc = S.teachers.filter(x => x.active !== false).sort(byName).map(x => ({ key: 't_' + x.id, name: x.name, job: t('teacher'), sec: 'teachersSection' }));
  return [...st, ...tc];
}
const attOf = d => S.staffAtt.find(x => x.id === d);
const markOf = (d, k) => { const r = attOf(d); return (r && r.marks && r.marks[k]) || null; };
const nearWork = (s, dir) => { for (let i = 0; i < 8; i++) { const d = addDays(s, i * dir); if (workDays().includes(dt(d).getDay())) return d; } return s; };
const nowHM = () => { const d = new Date(); return pad(d.getHours()) + ':' + pad(d.getMinutes()); };
// worked minutes for one mark: null when times are missing, -1 when check-out is before check-in
const workMin = x => { if (!x || !x.time || !x.out || (x.status !== 'present' && x.status !== 'late')) return null; const d = toMin(x.out) - toMin(x.time); return d > 0 ? d : -1; };
const fail = e => { console.error(e); toast(errMsg(e)); };
const hm = m => m == null || m < 0 ? '—' : t('hm', { h: Math.floor(m / 60), m: pad(m % 60) });
const printHead = title => `<div class="printhead">${logo(48)}<div><b>${esc(S.inst.name)}</b><span>${title}</span></div><small>${t('issued')}: ${fmt(todayIso(), { dateStyle: 'medium' })}</small></div>`;
const printBtn = () => `<button class="btn wide noprint" data-act="print">${ic('copy', 18)} ${t('print')}</button>`;
const dayLong = d => fmt(d, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });

function vStaff() {
  if (S.sperson) return vStaffPerson();
  const mode = S.staffMode || 'day';
  const chips = `<div class="chips noprint">${[['day', 'staffDaily'], ['week', 'staffWeekly'], ['month', 'staffMonthly'], ['list', 'staffList']].map(([v, k]) => `<button class="${mode === v ? 'on' : ''}" data-act="staffMode" data-v="${v}">${t(k)}</button>`).join('')}</div>`;
  return `<div class="sec noprint"><h2 class="h2">${t('staff')} <small>${S.staff.filter(x => x.active !== false).length}</small></h2><button class="btn primary" data-act="staffForm">${ic('plus', 18)} ${t('addStaff')}</button></div>${chips}`
    + (mode === 'list' ? vStaffList() : mode === 'day' ? vStaffDay() : vStaffPeriod(mode));
}
function vStaffList() {
  const L = S.staff.slice().sort((a, b) => (a.active === false) - (b.active === false) || byName(a, b));
  return L.length ? `<div class="list">${L.map(x => `<button class="row" data-act="staffForm" data-v="${x.id}"><div class="av staff">${esc(String(x.name).trim()[0] || '?')}</div><div class="grow"><b>${esc(x.name)}</b><span class="meta">${esc(x.job || '')}${x.phone ? ` · <span dir="ltr">${esc(x.phone)}</span>` : ''}</span></div>${x.active === false ? pill(t('staffStopped'), 'none') : ''}</button>`).join('')}</div>` : empty(t('noStaff'));
}
function vStaffDay() {
  const d = S.sday || (S.sday = nearWork(todayIso(), -1)), P = people();
  const c = { present: 0, late: 0, absent: 0, excused: 0 }; let tot = 0;
  P.forEach(p => { const x = markOf(d, p.key); if (x && c[x.status] != null) c[x.status]++; const w = workMin(x); if (w > 0) tot += w; });
  const n = c.present + c.late + c.absent + c.excused;
  let sec = '';
  const rows = P.map((p, i) => { const x = markOf(d, p.key), w = workMin(x), off = x && (x.status === 'absent' || x.status === 'excused');
    const head = p.sec !== sec ? `<div class="attsec">${t(p.sec)}</div>` : ''; sec = p.sec;
    return head + `<div class="arow staffrow ${x ? x.status : ''}"><span class="n">${i + 1}</span><div class="grow"><b>${esc(p.name)}</b><span class="meta">${esc(p.job)}</span></div>
     <span class="printmark">${x ? t(x.status) : '—'}</span><div class="mini noprint">${['present', 'late', 'absent', 'excused'].map(k => `<button class="${x && x.status === k ? 'on ' + k : ''}" data-act="smark" data-st="${k}" data-v="${p.key}" aria-label="${t(k)}" title="${t(k)}">${markSym(k)}</button>`).join('')}</div>
     ${off ? '' : `<div class="times"><label><span>${t('checkIn')}</span><input type="time" data-tin="${p.key}" value="${esc(x && x.time || '')}"></label><label><span>${t('checkOut')}</span><input type="time" data-tout="${p.key}" value="${esc(x && x.out || '')}"></label>
      <div class="hrs ${w === -1 ? 'bad' : ''}"><span>${t('workHours')}</span><b>${w === -1 ? t('outBeforeIn') : hm(w)}</b></div></div>`}</div>`; }).join('');
  return `${printHead(t('staffReportDay') + ' · ' + dayLong(d))}
  <div class="dnav noprint"><button class="iconbtn" data-act="sdayStep" data-v="-1" aria-label="${t('prevDay')}">${ic('back')}</button><label class="dpick">${ic('cal', 18)}<b>${fmt(d, { weekday: 'long', day: 'numeric', month: 'long' })}</b><input type="date" id="sday" value="${d}" aria-label="${t('lessonDay')}"></label><button class="iconbtn" data-act="sdayStep" data-v="1" aria-label="${t('nextDay')}">${ic('fwd')}</button><button class="btn sm" data-act="sdayToday">${t('today')}</button></div>
  ${P.length ? `<section class="card tally"><div class="tl"><b>${t('tallyOf', { a: n, b: P.length })}</b><button class="btn sm noprint" data-act="sAllPresent">${ic('check', 16)} ${t('markAllPresent')}</button></div>
   <div class="bar4">${['present', 'late', 'absent', 'excused'].map(k => `<i class="${k}" style="flex:${c[k]}"></i>`).join('')}<i class="none" style="flex:${P.length - n}"></i></div>
   <div class="legend">${['present', 'late', 'absent', 'excused'].map(k => `<span><i class="dot ${k}"></i>${t(k)} <b>${c[k]}</b></span>`).join('')}</div>
   <div class="daytot">${ic('clock', 18)} ${t('dayHours')}: <b>${hm(tot)}</b></div></section>
  <p class="hint noprint">${t('timesHint')}</p>
  <section class="card noprint"><div class="att">${rows}</div></section>
  <table class="grid printonly"><thead><tr><th>#</th><th>${t('fullName')}</th><th>${t('status')}</th><th>${t('checkIn')}</th><th>${t('checkOut')}</th><th>${t('workHours')}</th></tr></thead><tbody>${(() => { let sc = ''; return P.map((p, i) => { const x = markOf(d, p.key), w = workMin(x), off = x && (x.status === 'absent' || x.status === 'excused');
    const h = p.sec !== sc ? `<tr class="psec"><td colspan="6">${t(p.sec)}</td></tr>` : ''; sc = p.sec;
    return h + `<tr><td>${i + 1}</td><td><b>${esc(p.name)}</b><br><small>${esc(p.job)}</small></td><td class="${x ? x.status : ''}">${x ? t(x.status) : '—'}</td><td>${!off && x && x.time ? fmtTime(x.time) : '—'}</td><td>${!off && x && x.out ? fmtTime(x.out) : '—'}</td><td><b>${off || !x ? '—' : w === -1 ? t('outBeforeIn') : hm(w)}</b></td></tr>`; }).join(''); })()}</tbody>
   <tfoot><tr><td colspan="5">${t('dayHours')}</td><td>${hm(tot)}</td></tr></tfoot></table>${printBtn()}` : empty(t('noStaff'))}`;
}
function periodDays(mode) {
  if (mode === 'week') { const w = weekOf(S.sweek || (S.sweek = weekOf(todayIso())[0])); return { days: w.filter(d => workDays().includes(dt(d).getDay()) && d <= todayIso()), title: `${fmt(w[0], { day: 'numeric', month: 'short' })} – ${fmt(w[6], { day: 'numeric', month: 'short', year: 'numeric' })}` }; }
  const mo = S.smonth || (S.smonth = todayIso().slice(0, 7)), [y, mm] = mo.split('-').map(Number), last = new Date(y, mm, 0).getDate();
  return { days: Array.from({ length: last }, (_, i) => `${mo}-${pad(i + 1)}`).filter(d => workDays().includes(dt(d).getDay()) && d <= todayIso()), title: new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(new Date(y, mm - 1, 15)) };
}
const sumUp = (days, k) => { const c = { present: 0, late: 0, absent: 0, excused: 0, min: 0 }; days.forEach(d => { const x = markOf(d, k); if (x && c[x.status] != null) c[x.status]++; const w = workMin(x); if (w > 0) c.min += w; }); return c; };
function periodNav(mode, title) {
  const [a, p, n] = mode === 'week' ? ['sweekStep', 'prevWeek', 'nextWeek'] : ['smonthStep', 'prevMonth', 'nextMonth'];
  return `<div class="dnav noprint"><button class="iconbtn" data-act="${a}" data-v="-1" aria-label="${t(p)}">${ic('back')}</button><b class="grow center">${title}</b><button class="iconbtn" data-act="${a}" data-v="1" aria-label="${t(n)}">${ic('fwd')}</button></div>`;
}
function vStaffPeriod(mode) {
  const { days, title } = periodDays(mode), P = people(), tot = { present: 0, late: 0, absent: 0, excused: 0, min: 0 };
  const rows = P.map((p, i) => { const c = sumUp(days, p.key); Object.keys(tot).forEach(k => tot[k] += c[k]);
    const cells = days.map(d => { const x = markOf(d, p.key), w = workMin(x);
      if (!x) return '<td><span class="mk e">·</span></td>';
      if (x.time || x.out) return `<td><div class="tc ${x.status}"><b dir="ltr">${w == null ? markSym(x.status) : w < 0 ? '!' : Math.floor(w / 60) + ':' + pad(w % 60)}</b><small dir="ltr">${esc(x.time || '?')}–${esc(x.out || '?')}</small></div></td>`;
      return `<td><span class="mk ${x.status}">${markSym(x.status)}</span></td>`; }).join('');
    return `<tr><td class="n">${i + 1}</td><td class="nm"><button class="lnk" data-act="sperson" data-v="${p.key}">${esc(p.name)}</button><small>${esc(p.job)}</small></td>${cells}<td class="n ok">${c.present + c.late}</td><td class="n">${c.late}</td><td class="n ${c.absent ? 'hi' : ''}">${c.absent}</td><td class="n">${c.excused}</td><td class="n hrsc">${hm(c.min)}</td></tr>`; }).join('');
  const rep = t(mode === 'week' ? 'staffReportWeek' : 'staffReportMonth');
  return `<div class="${mode === 'month' ? 'landscape' : ''}">${printHead(rep + ' · ' + title)}${periodNav(mode, title)}
  ${P.length ? `<section class="card"><div class="tablewrap"><table class="grid month"><thead><tr><th>#</th><th class="nm">${t('person')}</th>${days.map(d => `<th>${dayName(dt(d).getDay(), 'short')}<small>${dt(d).getDate()}</small></th>`).join('')}<th>${t('daysPresent')}</th><th>${t('late')}</th><th>${t('absent')}</th><th>${t('excused')}</th><th>${t('totalHours')}</th></tr></thead>
   <tbody>${rows}</tbody><tfoot><tr><td></td><td class="nm">${t('total')}</td>${days.map(() => '<td></td>').join('')}<td class="n ok">${tot.present + tot.late}</td><td class="n">${tot.late}</td><td class="n">${tot.absent}</td><td class="n">${tot.excused}</td><td class="n hrsc">${hm(tot.min)}</td></tr></tfoot></table></div>
   <div class="legend">${['present', 'late', 'absent', 'excused'].map(k => `<span><span class="mk ${k}">${markSym(k)}</span> ${t(k)}</span>`).join('')}</div></section>
  <p class="hint noprint">${t('personHint')}</p>${printBtn()}` : empty(t('noStaff'))}</div>`;
}
function vStaffPerson() {
  const mode = S.staffMode === 'week' ? 'week' : 'month', p = people().find(x => x.key === S.sperson);
  if (!p) { S.sperson = null; return vStaff(); }
  const { days, title } = periodDays(mode), c = sumUp(days, p.key);
  const rows = days.map(d => { const x = markOf(d, p.key), w = workMin(x);
    return `<tr><td class="nm">${fmt(d, { weekday: 'long' })}<small>${fmt(d, { day: 'numeric', month: 'short', year: 'numeric' })}</small></td><td>${x ? `<span class="mk ${x.status}">${markSym(x.status)}</span> ${t(x.status)}` : '—'}</td><td>${x && x.time ? fmtTime(x.time) : '—'}</td><td>${x && x.out ? fmtTime(x.out) : '—'}</td><td class="n hrsc ${w === -1 ? 'hi' : ''}">${w === -1 ? '!' : hm(w)}</td></tr>`; }).join('');
  return `${printHead(t('staffReportPerson') + ' · ' + esc(p.name) + ' (' + esc(p.job) + ') · ' + title)}
  <div class="dayhead noprint"><button class="iconbtn" data-act="sperson" data-v="" aria-label="${t('back')}">${ic('back')}</button><div class="grow"><b>${esc(p.name)}</b><span class="meta">${esc(p.job)}</span></div></div>
  <div class="chips noprint">${[['week', 'staffWeekly'], ['month', 'staffMonthly']].map(([v, k]) => `<button class="${mode === v ? 'on' : ''}" data-act="staffMode" data-v="${v}" data-keep="1">${t(k)}</button>`).join('')}</div>
  ${periodNav(mode, title)}
  <section class="card stats4"><div><b>${c.present + c.late}</b><span>${t('daysPresent')}</span></div><div><b>${c.late}</b><span>${t('late')}</span></div><div><b class="${c.absent ? 'hi' : ''}">${c.absent}</b><span>${t('absent')}</span></div><div><b>${hm(c.min)}</b><span>${t('totalHours')}</span></div></section>
  <section class="card"><div class="tablewrap"><table class="grid plist"><thead><tr><th class="nm">${t('dateCol')}</th><th>${t('status')}</th><th>${t('checkIn')}</th><th>${t('checkOut')}</th><th>${t('workHours')}</th></tr></thead>
  <tbody>${rows || `<tr><td colspan="5">—</td></tr>`}</tbody><tfoot><tr><td class="nm" colspan="4">${t('totalHours')}</td><td class="n hrsc">${hm(c.min)}</td></tr></tfoot></table></div></section>${printBtn()}`;
}
function sheetStaffForm(id) {
  const x = id ? S.staff.find(s => s.id === id) : null;
  return `<form class="form" data-form="staff" data-id="${id || ''}"><h2 class="h2">${x ? t('editStaff') : t('addStaff')}</h2>
   ${field(t('fullName'), inp('name', x && x.name, 'required maxlength="100"'))}
   ${field(t('jobTitle'), inp('job', x && x.job, `required maxlength="60" placeholder="${t('jobEx')}"`))}
   ${field(t('phone'), inp('phone', x && x.phone, 'type="tel" dir="ltr" maxlength="30"'), t('optional'))}
   ${field(t('notes'), `<textarea name="notes" rows="2" maxlength="300">${esc(x && x.notes)}</textarea>`, t('optional'))}
   ${x ? field(t('status'), `<select name="active"><option value="1">${t('staffActive')}</option><option value="0" ${x.active === false ? 'selected' : ''}>${t('staffStopped')}</option></select>`) : ''}
   <div class="acts"><button class="btn primary">${ic('check', 18)} ${t('save')}</button><button type="button" class="btn" data-act="closeSheet">${t('cancel')}</button></div></form>`;
}
async function saveStaff(f, id) {
  const v = Object.fromEntries(new FormData(f)), data = { name: v.name.trim(), job: v.job.trim(), phone: v.phone.trim(), notes: v.notes.trim() };
  if (!data.name) return;
  if (id) await updateDoc(doc(db, instPath('staff/' + id)), { ...data, active: v.active !== '0' });
  else await setDoc(doc(collection(db, instPath('staff'))), { ...data, active: true, createdAt: new Date().toISOString() });
  S.sheet = null; toast(t('saved'));
}
const writeMarks = (d, patch) => setDoc(doc(db, instPath('staffAtt/' + d)), { date: d, marks: patch }, { mergeFields: ['date', ...Object.keys(patch).map(k => 'marks.' + k)] });
async function markStaff(keys, status) {
  const d = S.sday, patch = {};
  keys.forEach(k => { const old = markOf(d, k) || {}, x = { status };
    if (status === 'present' || status === 'late') { const tm = old.time || (d === todayIso() ? nowHM() : ''); if (tm) x.time = tm; if (old.out) x.out = old.out; }
    patch[k] = x; });
  await writeMarks(d, patch);
}
async function setStaffTime(k, f, val) {
  const d = S.sday, old = markOf(d, k) || {}, x = { ...old, status: old.status === 'late' ? 'late' : 'present' };
  if (val) x[f] = val; else delete x[f];
  await writeMarks(d, { [k]: x });
}

/* ───────────── settings ───────────── */
/* ───────────── backup: the whole institution as one Excel file ───────────── */
const XH = {
  ar: { students: 'الطلاب', teachers: 'المعلمون', groups: 'الحلقات والمواد', quran: 'سجل الحلقات', lessons: 'سجل الدروس', staff: 'حضور الموظفين',
    sCols: ['#', 'رقم الطالب', 'الاسم', 'الصف', 'الحالة', 'الحلقات والمواد', 'ولي الأمر', 'هاتف ولي الأمر', 'هاتف الطالب', 'تاريخ الميلاد', 'تاريخ الالتحاق', 'تاريخ التسجيل', 'العنوان', 'ملاحظات'],
    tCols: ['#', 'الاسم', 'رمز المعلم', 'الهاتف', 'الحالة', 'الحلقات والمواد', 'ملاحظات'],
    gCols: ['#', 'الاسم', 'النوع', 'المعلم', 'المادة', 'الصف', 'الشعبة / القاعة', 'الأيام', 'من', 'إلى', 'عدد الطلاب', 'الطلاب'],
    qCols: ['التاريخ', 'اليوم', 'الحلقة', 'المعلم', 'الطالب', 'الحالة', 'السورة', 'من آية', 'إلى آية', 'المراجعة', 'التقييم', 'السبب', 'ملاحظة'],
    lCols: ['التاريخ', 'اليوم', 'المادة', 'المعلم', 'الكتاب', 'من صفحة', 'إلى صفحة', 'الوحدة', 'الفصل', 'الموضوع', 'ملاحظات', 'حاضر', 'غائب'],
    fCols: ['التاريخ', 'اليوم', 'الاسم', 'الوظيفة', 'الحالة', 'الحضور', 'الانصراف', 'ساعات العمل'] },
  en: { students: 'Students', teachers: 'Teachers', groups: 'Groups & subjects', quran: 'Quran records', lessons: 'Lesson log', staff: 'Staff attendance',
    sCols: ['#', 'Student no.', 'Name', 'Grade', 'Status', 'Groups & subjects', 'Guardian', 'Guardian phone', 'Student phone', 'Birth date', 'Joined', 'Registered', 'Address', 'Notes'],
    tCols: ['#', 'Name', 'Teacher code', 'Phone', 'Status', 'Groups & subjects', 'Notes'],
    gCols: ['#', 'Name', 'Type', 'Teacher', 'Subject', 'Grade', 'Section / room', 'Days', 'From', 'To', 'Students', 'Student names'],
    qCols: ['Date', 'Day', 'Group', 'Teacher', 'Student', 'Status', 'Surah', 'From ayah', 'To ayah', 'Revision', 'Assessment', 'Reason', 'Note'],
    lCols: ['Date', 'Day', 'Subject', 'Teacher', 'Book', 'From page', 'To page', 'Unit', 'Chapter', 'Topic', 'Notes', 'Present', 'Absent'],
    fCols: ['Date', 'Day', 'Name', 'Job', 'Status', 'Check-in', 'Check-out', 'Hours worked'] },
  fr: { students: 'Élèves', teachers: 'Enseignants', groups: 'Groupes et matières', quran: 'Suivi coranique', lessons: 'Cahier de cours', staff: 'Présence du personnel',
    sCols: ['#', 'N° élève', 'Nom', 'Classe', 'Statut', 'Groupes et matières', 'Tuteur', 'Tél. tuteur', 'Tél. élève', 'Date de naissance', 'Arrivée', 'Inscription', 'Adresse', 'Notes'],
    tCols: ['#', 'Nom', 'Code enseignant', 'Téléphone', 'Statut', 'Groupes et matières', 'Notes'],
    gCols: ['#', 'Nom', 'Type', 'Enseignant', 'Matière', 'Classe', 'Section / salle', 'Jours', 'De', 'À', 'Élèves', 'Noms des élèves'],
    qCols: ['Date', 'Jour', 'Groupe', 'Enseignant', 'Élève', 'Statut', 'Sourate', 'Du verset', 'Au verset', 'Révision', 'Évaluation', 'Motif', 'Note'],
    lCols: ['Date', 'Jour', 'Matière', 'Enseignant', 'Livre', 'De la page', 'À la page', 'Unité', 'Chapitre', 'Sujet', 'Notes', 'Présents', 'Absents'],
    fCols: ['Date', 'Jour', 'Nom', 'Poste', 'Statut', 'Arrivée', 'Départ', 'Heures'] },
};
async function exportXlsx() {
  const H = XH[getLang()] || XH.en, nm = (L, id) => ((L.find(x => x.id === id) || {}).name || ''), num = v => v === '' || v == null || isNaN(+v) ? (v || '') : +v;
  const stLabel = x => t({ active: 'stActive', inactive: 'stInactive', left: 'stLeft' }[x || 'active'] || 'stActive');
  const gradeLabel = g => g ? t((GR.find(x => x[0] === g) || [])[1] || '') : '';
  const groupsOf = sid => S.groups.filter(g => (g.studentIds || []).includes(sid)).map(g => g.name).join('، ');
  const all = (await getDocs(collection(db, instPath('sessions')))).docs.map(d => d.data()).sort((a, b) => String(a.date).localeCompare(String(b.date)));
  const day = d => dayName(dt(d).getDay());
  const students = [H.sCols, ...S.students.slice().sort(byName).map((s, i) => [i + 1, s.regNo || '', s.name, s.level || '', stLabel(s.status), groupsOf(s.id), s.guardianName || '', s.guardianPhone || '', s.phone || '', s.birthDate || '', s.joinDate || '', s.regDate || '', s.address || '', s.notes || ''])];
  const teachers = [H.tCols, ...S.teachers.slice().sort(byName).map((x, i) => [i + 1, x.name, x.code || '', x.phone || '', x.active === false ? t('stInactive') : t('stActive'), S.groups.filter(g => g.teacherId === x.id).map(g => g.name).join('، '), x.notes || ''])];
  const groups = [H.gCols, ...S.groups.slice().sort(byName).map((g, i) => [i + 1, g.name, t(g.kind === 'class' ? 'kindClass' : 'kindHalaqa'), nm(S.teachers, g.teacherId), g.subject || '', g.grade || '', g.room || '', (g.days || []).map(d => dayName(d)).join('، '), g.start || '', g.end || '', (g.studentIds || []).length, (g.studentIds || []).map(id => nm(S.students, id)).join('، ')])];
  const quran = [H.qCols], lessons = [H.lCols];
  all.forEach(se => { const g = gById(se.groupId) || {}, marks = se.marks || {};
    if (g.kind === 'class') { const ms = Object.values(marks), L = se.lesson || {};
      if (se.lesson || ms.length) lessons.push([se.date, day(se.date), g.name || '', nm(S.teachers, se.teacherId), L.book || '', num(L.fromPage), num(L.toPage), L.unit || '', L.chapter || '', L.topic || '', L.notes || '', ms.filter(m => m.status === 'present' || m.status === 'late').length, ms.filter(m => m.status === 'absent' || m.status === 'excused').length]);
      return; }
    Object.entries(marks).sort((a, b) => nm(S.students, a[0]).localeCompare(nm(S.students, b[0]), locale())).forEach(([sid, m]) => { const h = m.hifz || {};
      quran.push([se.date, day(se.date), g.name || '', nm(S.teachers, se.teacherId), nm(S.students, sid), t(m.status || ''), h.surah ? SUR[h.surah - 1] : '', num(h.from), num(h.to), m.review || '', gradeLabel(m.grade), m.reason || '', m.note || '']); }); });
  const P = [...S.staff.map(x => ({ key: 's_' + x.id, name: x.name, job: x.job || '' })), ...S.teachers.map(x => ({ key: 't_' + x.id, name: x.name, job: t('teacher') }))];
  const staff = [H.fCols];
  S.staffAtt.slice().sort((a, b) => String(a.id).localeCompare(String(b.id))).forEach(r => Object.entries(r.marks || {}).forEach(([k, x]) => { const p = P.find(q => q.key === k); if (!p || !x) return; const w = workMin(x);
    staff.push([r.id, day(r.id), p.name, p.job, t(x.status || ''), x.time || '', x.out || '', w > 0 ? `${Math.floor(w / 60)}:${pad(w % 60)}` : '']); }));
  const bytes = makeXlsx([{ name: H.students, rows: students }, { name: H.teachers, rows: teachers }, { name: H.groups, rows: groups }, { name: H.quran, rows: quran }, { name: H.lessons, rows: lessons }, { name: H.staff, rows: staff }], getLang() === 'ar');
  const url = URL.createObjectURL(new Blob([bytes], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
  const a = document.createElement('a'); a.href = url; a.download = `backup-${S.inst.code || 'institution'}-${todayIso()}.xlsx`;
  document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  return { students: students.length - 1, quran: quran.length - 1, lessons: lessons.length - 1, staff: staff.length - 1 };
}
function vSettings() {
  const mgr = isManager();
  return `${mgr ? `<form class="card form" data-form="inst"><h2 class="h2">${t('instSettings')}</h2>
   <div class="kv"><span>${t('instCode')}</span><b class="code" dir="ltr">${esc(S.inst.code)}</b></div>
   ${field(t('instName'), inp('name', S.inst.name, 'required maxlength="120"'))}
   ${field(t('workDays'), `<div class="daypick">${[6, 0, 1, 2, 3, 4, 5].map(d => `<label><input type="checkbox" name="wd" value="${d}" ${workDays().includes(d) ? 'checked' : ''}><span>${dayName(d, 'short')}</span></label>`).join('')}</div>`)}
   ${field(t('weekStart'), `<select name="weekStart">${[6, 0, 1].map(d => `<option value="${d}" ${weekStart() === d ? 'selected' : ''}>${dayName(d)}</option>`).join('')}</select>`)}
   <div class="acts"><button class="btn primary">${ic('check', 18)} ${t('save')}</button></div></form>
   ${S.role === 'director' ? (() => { const x = subInfo(S.inst); return `<section class="card form"><h2 class="h2">${t('subscription')}</h2>${subBanner()}
     <div class="kv"><span>${t('plan')}</span><b>${x.state === 'none' ? t('subNone') : t(x.plan === 'paid' ? 'planPaid' : 'planTrial')}</b></div>
     ${x.end ? `<div class="kv"><span>${t('subEndL')}</span><b>${fmt(x.end, { day: 'numeric', month: 'long', year: 'numeric' })}</b></div><div class="kv"><span>${t('subRemain')}</span><b>${x.days < 0 ? t('subExpiredAgo', { n: nDays(-x.days) }) : x.days === 0 ? t('subToday') : t('subDaysLeft', { n: nDays(x.days) })}</b></div>` : ''}
     <p class="hint">${t('subRenewHint')} <a href="mailto:${CONTACT_EMAIL}" dir="ltr">${CONTACT_EMAIL}</a></p></section>`; })() : ''}
   <section class="card form"><h2 class="h2">${t('backupT')}</h2><p class="hint">${t('backupHint')}</p>
   <div class="acts"><button class="btn primary" data-act="exportXlsx">${ic('copy', 18)} ${t('backupBtn')}</button></div></section>` : ''}
   <section class="card form"><h2 class="h2">${t('language')}</h2><div class="choices">${Object.entries(LANGS).map(([k, v]) => `<button class="choice ${getLang() === k ? 'on' : ''}" data-act="pickLang" data-v="${k}" lang="${k}"><b>${v.name}</b></button>`).join('')}</div></section>
   <form class="card form" data-form="pass"><h2 class="h2">${t('account')}</h2>${S.role === 'student' ? `<div class="kv"><span>${t('studentNo')}</span><b class="code" dir="ltr">${esc(S.students[0] ? S.students[0].regNo : '')}</b></div>` : S.role !== 'teacher' ? `<div class="kv"><span>${t('email')}</span><b dir="ltr">${esc(S.user.email)}</b></div>` : `<div class="kv"><span>${t('teacherCode')}</span><b class="code" dir="ltr">${esc(S.myTeacher ? S.myTeacher.code : '')}</b></div>`}
   ${field(t('newPassword'), inp('password', '', 'type="password" minlength="6" required autocomplete="new-password" dir="ltr"'))}
   <div class="acts"><button class="btn">${ic('key', 18)} ${t('changePassword')}</button></div></form>
   <button class="btn wide ghost" data-act="go" data-v="privacy">${t('privacy')}</button>
   <button class="btn wide danger" data-act="signOut">${ic('out', 18)} ${t('signOut')}</button>`;
}

/* ───────────── student home ───────────── */
function vStudentHome() {
  const me = S.students[0];
  if (!me) return `<div class="center pad">${t('loading')}</div>`;
  return `<section class="card">${profileHtml(me, true)}</section>`;
}

/* ───────────── teacher home ───────────── */
function vTeacherHome() {
  const name = S.myTeacher ? S.myTeacher.name : '', td = todayIso(), dow = dt(td).getDay();
  const L = S.groups.slice().sort((a, b) => String(a.start || '').localeCompare(String(b.start || '')));
  const today = L.filter(g => (g.days || []).includes(dow)), rest = L.filter(g => !(g.days || []).includes(dow));
  const studs = uniq(L.flatMap(g => g.studentIds || [])).length;
  const done = today.reduce((n, g) => { const s = sessionOf(g.id, td); return n + (s ? Object.keys(s.marks || {}).length : 0); }, 0);
  const due = today.reduce((n, g) => n + (g.studentIds || []).length, 0);
  const card = (g, isToday) => { const s = sessionOf(g.id, td), n = s ? Object.keys(s.marks || {}).length : 0, all = (g.studentIds || []).length;
    const sn = isToday ? studentNow(g) : null, on = isToday && (groupNow(g) || !!sn);
    return `<button class="gcard ${g.kind} ${isToday ? 'today' : ''} ${on ? 'now' : ''}" data-act="openGroup" data-v="${g.id}"><div class="gtop"><div class="av ${g.kind}">${ic(g.kind === 'class' ? 'cal' : 'book', 20)}</div><div class="grow"><b>${esc(gTitle(g))}</b><span class="meta">${t(g.kind === 'class' ? 'kindClass' : 'kindHalaqa')} · ${t('studentsCount', { n: all })}</span></div>${on ? nowPill() : isToday ? (n ? pill(t('tallyOf', { a: n, b: all }), 'ok') : pill(t('today'), 'gold')) : ''}</div>
    ${sn && sn.length ? `<div class="nowturn">${t('nowTurn')}: <b>${sn.map(id => esc((sById(id) || {}).name || '')).join('، ')}</b></div>` : ''}
    <div class="gmeta"><span>${ic('clock', 15)} ${g.start ? fmtTime(g.start) + (g.end ? ' – ' + fmtTime(g.end) : '') : '—'}</span><span>${ic('cal', 15)} ${(g.days || []).map(d => dayName(d, 'short')).join(' · ') || '—'}</span></div>
    ${isToday ? `<div class="prog full"><i style="width:${all ? n / all * 100 : 0}%"></i></div>` : ''}</button>`; };
  return welcome(esc(t('welcomeT', { name: '\u0001' })).replace('\u0001', `<bdi>${esc(name)}</bdi>`), esc(t('teacherLead')))
  + `<div class="kpis three">${[[today.length, 'todayGroups', 'book', 'k1'], [studs, 'myStudentsN', 'users', 'k2'], [due ? `${done}<small>/${due}</small>` : '—', 'recordedToday', 'check', 'k3']].map(([n, l, i, c]) => `<div class="kpi ${c}"><div class="kic">${ic(i, 22)}</div><div><b>${n}</b><span>${t(l)}</span></div></div>`).join('')}</div>
  ${!L.length ? empty(t('noMyGroups')) : `${today.length ? `<h2 class="h2 sh">${t('todayGroups')} <small>${fmt(td, { weekday: 'long', day: 'numeric', month: 'long' })}</small></h2><div class="ggrid">${today.map(g => card(g, true)).join('')}</div>` : `<div class="card emptyday">${ic('cal', 28)}<p>${t('noLessonsToday')}</p></div>`}
  ${rest.length ? `<h2 class="h2 sh">${t('myClasses')}</h2><div class="ggrid">${rest.map(g => card(g, false)).join('')}</div>` : ''}`}`;
}

/* ───────────── teaching day (shared by teacher and director) ───────────── */
function groupDays(g) { return (g.days && g.days.length) ? g.days : workDays(); }
function nearDay(g, s, dir) { for (let i = 0; i < 8; i++) { const d = addDays(s, i * dir); if (groupDays(g).includes(dt(d).getDay())) return d; } return s; }
function vDay() {
  const g = gById(S.gid), week = weekOf(S.day).filter(d => groupDays(g).includes(dt(d).getDay()));
  const isDay = groupDays(g).includes(dt(S.day).getDay());
  return `<div class="dayhead"><button class="iconbtn" data-act="closeGroup" aria-label="${t('back')}">${ic('back')}</button><div class="grow"><b>${esc(gTitle(g))}</b><span class="meta">${t(g.kind === 'class' ? 'kindClass' : 'kindHalaqa')}${isManager() ? ' · ' + esc((tById(g.teacherId) || {}).name || '') : ''}</span></div><button class="btn sm" data-act="dayToday">${t('today')}</button></div>
  <div class="week"><button class="iconbtn" data-act="weekStep" data-v="-7" aria-label="${t('back')}">${ic('back')}</button><div class="days">${week.map(d => { const s = sessionOf(g.id, d), x = dt(d);
     return `<button class="${d === S.day ? 'on' : ''} ${d === todayIso() ? 'tdy' : ''}" data-act="pickDay" data-v="${d}"><small>${dayName(x.getDay(), 'short')}</small><b>${x.getDate()}</b>${s && Object.keys(s.marks || {}).length ? '<i></i>' : ''}</button>`; }).join('')}</div><button class="iconbtn" data-act="weekStep" data-v="7" aria-label="${t('next')}">${ic('fwd')}</button></div>
  <h2 class="h2 dtitle">${fmt(S.day, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</h2>
  ${isDay ? '' : `<p class="msg">${t('notWorkDay')}</p>`}
  ${g.kind === 'class' ? vClassDay(g) : vHalaqaDay(g)}`;
}
const groupStudents = g => (g.studentIds || []).map(sById).filter(Boolean);
function tallyCard(g, ses) {
  const st = groupStudents(g), m = (ses && ses.marks) || {}, c = { present: 0, late: 0, absent: 0, excused: 0 };
  st.forEach(s => { const x = m[s.id]; if (x && c[x.status] != null) c[x.status]++; });
  const n = c.present + c.late + c.absent + c.excused;
  return `<section class="card tally"><div class="tl"><b>${t('tallyOf', { a: n, b: st.length })}</b><button class="btn sm" data-act="allPresent">${ic('check', 16)} ${t('markAllPresent')}</button></div>
   <div class="bar4">${['present', 'late', 'absent', 'excused'].map(k => `<i class="${k}" style="flex:${c[k]}"></i>`).join('')}<i class="none" style="flex:${st.length - n}"></i></div>
   <div class="legend">${['present', 'late', 'absent', 'excused'].map(k => `<span><i class="dot ${k}"></i>${t(k)} <b>${c[k]}</b></span>`).join('')}</div></section>`;
}
function lastHifz(g, sid) {
  const prev = S.sessions.filter(x => x.groupId === g.id && x.date < S.day && x.marks && x.marks[sid] && x.marks[sid].hifz && x.marks[sid].hifz.surah).sort((a, b) => b.date.localeCompare(a.date))[0];
  return prev ? prev.marks[sid].hifz : null;
}
// "Now": the lesson or student whose time it is, today only
const toMin = v => { if (!v) return null; const [h, m] = String(v).split(':').map(Number); return h * 60 + (m || 0); };
const nowMin = () => { const d = new Date(); return d.getHours() * 60 + d.getMinutes(); };
function groupNow(g) {
  if (!(g.days || []).includes(dt(todayIso()).getDay())) return false;
  const a = toMin(g.start); if (a == null) return false;
  const b = toMin(g.end) ?? a + 60, n = nowMin(); return n >= a && n < b;
}
function studentNow(g) {
  if (!(g.days || []).includes(dt(todayIso()).getDay())) return null;
  const sl = g.slots || {}, ids = (g.studentIds || []).filter(id => sl[id]).sort((x, y) => toMin(sl[x]) - toMin(sl[y]));
  if (!ids.length) return null;
  const n = nowMin(), times = [...new Set(ids.map(id => toMin(sl[id])))].sort((x, y) => x - y);
  // each student's turn lasts one slot (the usual gap between times, 30 min by default), never longer
  const gaps = times.slice(1).map((v, k) => v - times[k]).filter(v => v > 0 && v <= 60);
  const step = gaps.length ? Math.min(...gaps) : 30;
  for (let k = 0; k < times.length; k++) {
    const a = times[k], b = Math.min(a + step, times[k + 1] ?? Infinity);
    if (n >= a && n < b) return ids.filter(id => toMin(sl[id]) === a);
  }
  return null;
}
const nowPill = () => `<span class="nowpill"><i></i>${t('nowLabel')}</span>`;
function vHalaqaDay(g) {
  const ses = sessionOf(g.id, S.day), marks = (ses && ses.marks) || {};
  const sl = g.slots || {}, st = groupStudents(g).sort((a, b) => String(sl[a.id] || '99').localeCompare(String(sl[b.id] || '99')) || String(a.name).localeCompare(String(b.name), locale()));
  if (!st.length) return empty(t('noStudents'));
  const anySlot = st.some(s => sl[s.id]), today = S.day === todayIso(), nowIds = today && anySlot ? studentNow(g) || [] : [];
  const banner = gBanner(g);
  return banner + tallyCard(g, ses) + `<div class="cards">${st.map(s => { const m = marks[s.id], open = S.open === s.id, kind = (g.kinds || {})[s.id] || 'hifz', slot = (g.slots || {})[s.id];
    let det = ''; if (m) { if (m.hifz && m.hifz.surah) det += `<span>${t('hifz')}: <b>${SUR[m.hifz.surah - 1]} ${esc(m.hifz.from)}–${esc(m.hifz.to)}</b></span>`; if (m.review) det += `<span>${t('review')}: <b>${esc(m.review)}</b></span>`; if (m.grade) det += `<span>${t('assessment')}: <b>${t(GR.find(x => x[0] === m.grade)?.[1] || '')}</b></span>`; if (m.reason) det += `<span>${t(m.status === 'late' ? 'reasonLate' : m.status === 'excused' ? 'excuse' : 'reason')}: <b>${esc(m.reason)}</b></span>`; }
    const isNow = nowIds.includes(s.id);
    return `<article class="scard ${m ? m.status : ''} ${isNow ? 'now' : ''} ${m && !open ? 'done' : ''}" ${isNow ? 'id="nowcard"' : ''}><div class="shead" ${m && !open ? `data-act="openSlot" data-v="${s.id}" role="button" tabindex="0" title="${t('tapEdit')}"` : ''}>${anySlot ? `<div class="tchip ${slot ? '' : 'none'}">${slot ? fmtTime(slot) : '—'}</div>` : avatar(s)}<div class="grow"><b>${esc(s.name)} ${isNow ? nowPill() : ''}</b><span class="meta">${t(kind === 'mur' ? 'kindMur' : 'kindHifz')}${m && !open ? ` · <span class="edhint">✎ ${t('tapEdit')}</span>` : ''}</span></div>${m ? pill(t(m.status), m.status) : pill(t('notRecorded'), 'none')}</div>
    ${det ? `<div class="det">${det}</div>` : ''}
    ${open ? slotForm(g, s, m, kind) : m ? '' : `<div class="qk"><button class="btn ok" data-act="quick" data-st="present" data-v="${s.id}">${ic('check', 16)} ${t('present')}</button><button class="btn no" data-act="quick" data-st="absent" data-v="${s.id}">${ic('x', 16)} ${t('absent')}</button><button class="btn sq" data-act="openSlot" data-v="${s.id}" aria-label="${t('details')}">${ic('dots', 18)}</button></div>`}</article>`; }).join('')}</div>` + weekGrid(g);
}
function slotForm(g, s, m, kind) {
  m = m || { status: 'present' };
  const h = m.hifz || {}, sug = !m.hifz && kind !== 'mur' ? lastHifz(g, s.id) : null;
  const sh = sug ? { surah: sug.surah, from: Math.min(+sug.to + 1, AY[sug.surah - 1] || 999), to: '' } : h;
  // the form shows only what fits the chosen status: present → lesson, revision, assessment; late → the same plus the reason for lateness;
  // excused → the excuse; absent → nothing. Switching status just shows or hides parts (see the change listener).
  return `<form class="slotf" data-form="slot" data-id="${s.id}" data-st="${m.status}">
   <div class="seg four">${['present', 'late', 'absent', 'excused'].map(k => `<label><input type="radio" name="status" value="${k}" ${m.status === k ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>
   <div class="only-late">${field(t('reasonLate'), inp('reasonLate', m.status === 'late' ? m.reason : '', `maxlength="120" placeholder="${t('reasonLateEx')}"`), t('optional'))}</div>
   <div class="only-excused">${field(t('excuse'), inp('reasonExc', m.status === 'excused' ? m.reason : '', `maxlength="120" placeholder="${t('reasonEx')}"`), t('optional'))}</div>
   <div class="only-present">
   ${kind !== 'mur' ? `<fieldset><legend>${t('hifz')}${sug ? ` <i>${t('continueFrom')}</i>` : ''}</legend><select name="surah" aria-label="${t('surah')}"><option value="">${t('surah')}</option>${SUR.map((n, i) => `<option value="${i + 1}" ${+sh.surah === i + 1 ? 'selected' : ''}>${i + 1}. ${n}</option>`).join('')}</select>
   <div class="two">${inp('from', sh.from, `type="number" min="1" inputmode="numeric" placeholder="${t('fromAyah')}" aria-label="${t('fromAyah')}"`)}${inp('to', sh.to, `type="number" min="1" inputmode="numeric" placeholder="${t('toAyah')}" aria-label="${t('toAyah')}"`)}</div></fieldset>` : ''}
   ${field(t('review'), inp('review', m.review, `maxlength="80" placeholder="${t('reviewEx')}"`), t('optional'))}
   ${field(t('assessment'), `<div class="seg four">${GR.map(([v, k]) => `<label><input type="radio" name="grade" value="${v}" ${m.grade === v ? 'checked' : ''}><span>${t(k)}</span></label>`).join('')}</div>`)}
   </div>
   <div class="acts"><button class="btn primary">${ic('check', 18)} ${t('save')}</button><button type="button" class="btn" data-act="closeSlot">${t('cancel')}</button></div></form>`;
}
// share of recorded days the student came (present or late); '—' when nothing is recorded
const rateOf = ms => { const n = ms.filter(m => m && m.status).length; return n ? Math.round(ms.filter(m => m && (m.status === 'present' || m.status === 'late')).length / n * 100) + '%' : '—'; };
function weekGrid(g) {
  const days = weekOf(S.day).filter(d => groupDays(g).includes(dt(d).getDay())), st = groupStudents(g);
  if (!st.length) return '';
  return `<section class="card"><div class="chead"><h3 class="h3">${t('weekGrid')}</h3><button class="btn sm" data-act="attRep" data-v="${g.id}">${ic('dl', 16)} ${t('arBtn')}</button></div><div class="tablewrap"><table class="grid"><thead><tr><th>#</th><th class="nm">${t('students')}</th>${days.map(d => `<th>${dayName(dt(d).getDay(), 'short')}<small>${dt(d).getDate()}</small></th>`).join('')}<th>${t('presRate')}</th></tr></thead><tbody>
  ${st.map((s, i) => { const ms = []; const cells = days.map(d => { const x = sessionOf(g.id, d), m = x && x.marks && x.marks[s.id]; ms.push(m); return `<td>${m ? `<span class="mk ${m.status}">${markSym(m.status)}</span>` : (d <= todayIso() ? '<span class="mk e">·</span>' : '')}</td>`; }).join('');
    return `<tr><td class="n">${i + 1}</td><td class="nm">${esc(s.name)}</td>${cells}<td class="n">${rateOf(ms)}</td></tr>`; }).join('')}</tbody></table></div></section>`;
}

/* ───────────── attendance report (image / PDF) ───────────── */
function attData(g, mode, ref) {
  const gd = groupDays(g), today = todayIso();
  let days, period, periodH;
  if (mode === 'week') { const w = weekOf(ref); days = w.filter(d => gd.includes(dt(d).getDay())); period = `${fmt(w[0], { day: 'numeric', month: 'short' })} – ${fmt(w[6], { day: 'numeric', month: 'short', year: 'numeric' })}`; periodH = `${hijri(w[0])} – ${hijri(w[6])}`; }
  else { const mo = ref.slice(0, 7), [y, mm] = mo.split('-').map(Number), last = new Date(y, mm, 0).getDate();
    days = Array.from({ length: last }, (_, i) => `${mo}-${pad(i + 1)}`).filter(d => gd.includes(dt(d).getDay()) && d <= today);
    period = new Intl.DateTimeFormat(locale(), { month: 'long', year: 'numeric' }).format(new Date(y, mm - 1, 15)); periodH = `${hijri(mo + '-01')} – ${hijri(`${mo}-${pad(last)}`)}`; }
  const st = groupStudents(g), tot = { present: 0, late: 0, absent: 0, excused: 0 };
  const rows = st.map((s, i) => {
    const c = { present: 0, late: 0, absent: 0, excused: 0 };
    const marks = days.map(d => { const x = sessionOf(g.id, d), m = x && x.marks && x.marks[s.id]; if (m && c[m.status] != null) { c[m.status]++; tot[m.status]++; return m.status; } return d <= today ? '·' : ''; });
    const n = c.present + c.late + c.absent + c.excused, r = n ? Math.round((c.present + c.late) / n * 100) : null;
    return { n: i + 1, name: s.name, marks, sums: [c.present, c.late, c.absent, c.excused], rate: r == null ? '—' : r + '%', rateN: r };
  });
  const N = tot.present + tot.late + tot.absent + tot.excused;
  const tch = tById(g.teacherId) || (S.role === 'teacher' && g.teacherId === S.teacherId ? S.myTeacher : null);
  return {
    rtl: getLang() === 'ar', inst: S.inst ? S.inst.name : '', title: t(mode === 'week' ? 'arWeekT' : 'arMonthT'), period, periodH,
    sub: `${t('issued')}: ${fmt(today, { day: 'numeric', month: 'long', year: 'numeric' })} · ${hijri(today)}`,
    info: [[t(g.kind === 'class' ? 'arSubject' : 'arHalaqa'), gTitle(g)], [t('teacher'), tch ? tch.name : '—'], [t('arStudents'), String(st.length)], [t('arDays'), String(days.filter(d => d <= today).length)]],
    cols: { name: t('students'), days: days.map(d => ({ top: dayName(dt(d).getDay(), 'short'), bottom: mode === 'week' ? fmt(d, { day: 'numeric', month: 'short' }) : String(dt(d).getDate()) })), sums: [t('present'), t('late'), t('absent'), t('excused')], rate: t('presRate') },
    rows, total: { label: t('total'), sums: [tot.present, tot.late, tot.absent, tot.excused], rate: N ? Math.round((tot.present + tot.late) / N * 100) + '%' : '—' },
    legend: ['present', 'late', 'absent', 'excused'].map(k => [k, t(k)]), sym: markSym, footer: t('app') + ' · \u2066fattyyakub9-ops.github.io/Personal-\u2069',
    file: `attendance-${mode}-${(S.inst && S.inst.code) || ''}-${mode === 'week' ? days[0] || ref : ref.slice(0, 7)}`,
  };
}
function sheetAttRep(sh) {
  const g = gById(sh.gid); if (!g) return '';
  const R = attData(g, sh.mode, sh.ref);
  setTimeout(() => attPreview(sh), 0);
  const share = !!(navigator.canShare && navigator.share);
  return `<div class="form arep"><h2 class="h2">${t('arTitle')}</h2><p class="hint">${esc(gTitle(g))}</p>
   <div class="seg two"><label><input type="radio" name="armode" value="week" ${sh.mode === 'week' ? 'checked' : ''}><span>${t('arWeek')}</span></label><label><input type="radio" name="armode" value="month" ${sh.mode === 'month' ? 'checked' : ''}><span>${t('arMonth')}</span></label></div>
   <div class="dnav"><button type="button" class="iconbtn" data-act="arStep" data-v="-1" aria-label="${t(sh.mode === 'week' ? 'prevWeek' : 'prevMonth')}">${ic('back')}</button><b class="grow center">${esc(R.period)}</b><button type="button" class="iconbtn" data-act="arStep" data-v="1" aria-label="${t(sh.mode === 'week' ? 'nextWeek' : 'nextMonth')}">${ic('fwd')}</button></div>
   <div class="arprev" id="arPrev"><span class="hint">${t('loading')}</span></div>
   <div class="btnrow"><button type="button" class="btn primary grow" data-act="arDl" data-v="png">${ic('dl', 18)} ${t('arPng')}</button><button type="button" class="btn grow" data-act="arDl" data-v="pdf">${ic('dl', 18)} PDF</button>${share ? `<button type="button" class="btn grow" data-act="arDl" data-v="share">${ic('fwd', 18)} ${t('arShare')}</button>` : ''}</div>
   <div class="acts"><button type="button" class="btn" data-act="closeSheet">${t('close')}</button></div></div>`;
}
let arTok = 0;
async function attPreview(sh) {
  const box = $('arPrev'); if (!box) return;
  const tok = ++arTok, g = gById(sh.gid); if (!g) return;
  const D = await drawAtt(attData(g, sh.mode, sh.ref)); if (tok !== arTok || !$('arPrev')) return;
  const blob = await attPng(D); const url = URL.createObjectURL(blob);
  box.innerHTML = `<img src="${url}" alt="${esc(t('arTitle'))}">`; S.arLast = { sh: JSON.stringify(sh), D };
}
async function attDownload(kind) {
  const sh = S.sheet, g = gById(sh.gid), R = attData(g, sh.mode, sh.ref);
  const D = S.arLast && S.arLast.sh === JSON.stringify(sh) ? S.arLast.D : await drawAtt(R);
  const blob = kind === 'pdf' ? await attPdf(D) : await attPng(D), name = R.file + (kind === 'pdf' ? '.pdf' : '.png');
  if (kind === 'share') {
    const f = new File([blob], name, { type: 'image/png' });
    if (navigator.canShare && navigator.canShare({ files: [f] })) { try { await navigator.share({ files: [f], title: R.title }); } catch (e) { /* cancelled */ } return; }
  }
  const url = URL.createObjectURL(blob), a = document.createElement('a'); a.href = url; a.download = name; document.body.appendChild(a); a.click(); setTimeout(() => { a.remove(); URL.revokeObjectURL(url); }, 4000);
  toast(t('arSaved'));
}
// group time banner, with "now" while the lesson is on (when no per-student times are shown)
function gBanner(g) {
  if (!g.start && !g.end) return '';
  const on = S.day === todayIso() && groupNow(g) && !(g.kind === 'halaqa' && (g.studentIds || []).some(id => (g.slots || {})[id]));
  return `<div class="gtime ${on ? 'now' : ''}">${ic('clock', 18)}<span>${t(g.kind === 'class' ? 'lessonTime' : 'groupTime')}</span><b><bdi>${g.start ? fmtTime(g.start) : '—'}</bdi>${g.end ? ` – <bdi>${fmtTime(g.end)}</bdi>` : ''}</b>${on ? nowPill() : ''}</div>`;
}
function vClassDay(g) {
  const ses = sessionOf(g.id, S.day), marks = (ses && ses.marks) || {}, L = (ses && ses.lesson) || {};
  const st = groupStudents(g).sort((a, b) => String(a.name).localeCompare(String(b.name), locale()));
  const prev = S.sessions.filter(x => x.groupId === g.id && x.lesson && (x.lesson.topic || x.lesson.book) && x.date !== S.day).sort((a, b) => b.date.localeCompare(a.date)).slice(0, 10);
  return gBanner(g) + tallyCard(g, ses) + `<section class="card"><h3 class="h3">${t('attendance')}</h3>${st.length ? `<div class="att">${st.map((s, i) => { const m = marks[s.id];
     return `<div class="arow ${m ? m.status : ''}"><span class="n">${i + 1}</span><b class="grow">${esc(s.name)}</b><div class="mini">${['present', 'late', 'absent', 'excused'].map(k => `<button class="${m && m.status === k ? 'on ' + k : ''}" data-act="quick" data-st="${k}" data-v="${s.id}" aria-label="${t(k)}" title="${t(k)}">${markSym(k)}</button>`).join('')}</div></div>`; }).join('')}</div>` : empty(t('noStudents'))}</section>
  <form class="card form" data-form="lesson"><h3 class="h3">${t('lesson')}</h3>
   ${field(t('book'), inp('book', L.book, 'maxlength="100"'))}
   <div class="two">${field(t('fromPage'), inp('fromPage', L.fromPage, 'type="number" min="0" inputmode="numeric"'))}${field(t('toPage'), inp('toPage', L.toPage, 'type="number" min="0" inputmode="numeric"'))}</div>
   <div class="two">${field(t('unit'), inp('unit', L.unit, 'maxlength="60"'))}${field(t('chapter'), inp('chapter', L.chapter, 'maxlength="60"'))}</div>
   ${field(t('topic'), inp('topic', L.topic, 'maxlength="160"'))}
   ${field(t('homework'), `<textarea name="notes" rows="2" maxlength="400">${esc(L.notes)}</textarea>`, t('optional'))}
   <div class="acts"><button class="btn primary">${ic('check', 18)} ${t('saveLesson')}</button></div></form>
  <section class="card"><h3 class="h3">${t('prevLessons')}</h3>${prev.length ? `<div class="hist">${prev.map(x => { const l = x.lesson;
     return `<button class="hrow plain" data-act="pickDay" data-v="${x.date}"><span class="date">${fmt(x.date, { day: 'numeric', month: 'short' })}</span><span class="grow"><b>${esc(l.topic || '')}</b><span class="meta">${[l.book, (l.fromPage || l.toPage) ? `${t('pages')} ${esc(l.fromPage || '')}–${esc(l.toPage || '')}` : '', l.unit && `${t('unit')} ${esc(l.unit)}`, l.chapter && `${t('chapter')} ${esc(l.chapter)}`].filter(Boolean).map(esc).join(' · ')}</span></span></button>`; }).join('')}</div>` : `<p class="note">${t('noPrevLessons')}</p>`}</section>` + weekGrid(g);
}
async function writeSession(g, patch, fields) {
  const ref = doc(db, instPath(`sessions/${g.id}_${S.day}`));
  await setDoc(ref, { groupId: g.id, teacherId: g.teacherId, date: S.day, updatedAt: new Date().toISOString(), ...patch }, { mergeFields: ['groupId', 'teacherId', 'date', 'updatedAt', ...fields] });
}
const markPatch = (sid, m) => ({ patch: { marks: { [sid]: m } }, fields: [`marks.${sid}`] });

/* ───────────── sheets & render ───────────── */
function vSheet() {
  const s = S.sheet; if (!s) return '';
  let body = '';
  if (s.k === 'studentForm') body = sheetStudentForm(s.id);
  else if (s.k === 'studentView') body = sheetStudentView(s.id);
  else if (s.k === 'teacherForm') body = sheetTeacherForm(s.id);
  else if (s.k === 'import') body = sheetImport();
  else if (s.k === 'attRep') body = sheetAttRep(s);
  else if (s.k === 'cred') body = sheetCred(s.c);
  else if (s.k === 'instView') body = sheetInstView(s.id);
  else if (s.k === 'groupForm') body = sheetGroupForm(s.id, s.kind);
  else if (s.k === 'staffForm') body = sheetStaffForm(s.id);
  else if (s.k === 'lang') body = `<div class="form"><h2 class="h2">${t('chooseLang')}</h2><div class="choices">${Object.entries(LANGS).map(([k, v]) => `<button class="choice ${getLang() === k ? 'on' : ''}" data-act="pickLang" data-v="${k}" lang="${k}"><b>${v.name}</b></button>`).join('')}</div></div>`;
  return `<div class="scrim" data-act="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true"><div id="sheetErr">${errBox()}</div>${body}</div>`;
}
function render() {
  const root = $('app');
  const keep = document.activeElement && document.activeElement.id === 'q' ? document.activeElement.selectionStart : null;
  const scr = S.screen;
  let html;
  if (scr === 'boot' || scr === 'loading') html = `<div class="splash">${logo(72)}<p>${t('loading')}</p></div>`;
  else if (scr === 'landing') html = vLanding(logo);
  else if (scr === 'privacy') html = `<main class="pvwrap"><div class="toprow"><button class="iconbtn" data-act="privBack">${ic('back')}<span>${t('back')}</span></button>${langBtn()}</div><div class="brandbig sm">${logo(48)}</div><div class="card">${vPrivacy(getLang(), d => fmt(d, { day: 'numeric', month: 'long', year: 'numeric' }))}</div></main>`;
  else if (scr === 'lang') html = vLang();
  else if (scr === 'role') html = vRole();
  else if (scr === 'dirLogin') html = vDirLogin();
  else if (scr === 'dirSignup') html = vDirSignup();
  else if (scr === 'tLogin') html = vTLogin();
  else if (scr === 'sLogin') html = vTLogin(true);
  else if (scr === 'pending') html = vPending();
  else if (scr === 'admin') html = vAdmin();
  else html = vMain();
  const sheetOpen = !!S.sheet, prevSheet = document.querySelector('.sheet');
  const sheetScroll = prevSheet ? prevSheet.scrollTop : 0;
  // keep in-progress form values in an open sheet when live data re-renders
  if (sheetOpen && prevSheet && prevSheet.querySelector('form') && S.sheetKey === JSON.stringify(S.sheet)) { root.querySelector('.base').innerHTML = html; const se = $('sheetErr'); if (se) se.innerHTML = errBox(); }
  else { root.innerHTML = `<div class="base">${html}</div><div id="sheetwrap">${vSheet()}</div><div id="toast" role="status" aria-live="polite"></div>`; S.sheetKey = sheetOpen ? JSON.stringify(S.sheet) : null; const ns = document.querySelector('.sheet'); if (ns) ns.scrollTop = sheetScroll; }
  document.body.classList.toggle('locked', sheetOpen);
  if (keep != null && $('q')) { $('q').focus(); $('q').setSelectionRange(keep, keep); }
  renderToast(); netUI();
  if (scr === 'landing') initLanding(); else stopLanding();
}
// refresh the "now" markers every minute (not while a form sheet is open)
setInterval(() => { if (S.screen === 'main' && !S.sheet && !(document.activeElement && /INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName))) render(); }, 60000);
function renderToast() { const el = $('toast'); if (el) { el.textContent = S.toast; el.className = S.toast ? 'show' : ''; } }
const openSheet = sh => { S.err = ''; S.sheet = sh; S.sheetKey = null; render(); };

/* ───────────── events ───────────── */
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-act]'); if (!el) return;
  const a = el.dataset.act, v = el.dataset.v;
  if (el.tagName === 'A') { if (S.sheet && S.sheet.k === 'cred' && !S.sheet.c.student) obSet('codes'); return; }
  e.preventDefault();
  try {
    switch (a) {
      case 'pickLang': setLang(v); if (S.screen === 'lang') S.screen = 'landing'; if (S.sheet && S.sheet.k === 'lang') S.sheet = null; S.sheetKey = null; render(); break;
      case 'langSheet': openSheet({ k: 'lang' }); break;
      case 'go': S.err = ''; if (v === 'privacy') S.privFrom = S.screen; S.screen = v; render(); scrollTo(0, 0); break;
      case 'privBack': S.screen = S.privFrom || 'landing'; render(); scrollTo(0, 0); break;
      case 'ldScroll': case 'ldSlide': case 'ldPause': landingAct(a, v); break;
      case 'signOut': stop(); S.sheet = null; try { localStorage.removeItem('instId'); } catch (x) {} await signOut(auth); break;
      case 'tab': S.tab = v; S.gid = null; S.sheet = null; S.err = ''; render(); scrollTo(0, 0); break;
      case 'copy': if (S.sheet && S.sheet.k === 'cred' && !S.sheet.c.student) obSet('codes'); try { await navigator.clipboard.writeText(v); toast(t('copied')); } catch (x) { toast(v); } break;
      case 'closeSheet': S.sheet = null; S.err = ''; render(); break;
      case 'forgot': { const em = document.querySelector('[data-form=dirLogin] [name=email]').value.trim(); if (!em) { S.err = t('email') + ' — ' + t('required'); render(); break; } await sendPasswordResetEmail(auth, em).catch(() => {}); S.err = ''; toast(t('resetSent')); break; }
      case 'approve': el.disabled = true; await approve(v); break;
      case 'atab': S.atab = v; S.sheet = null; render(); scrollTo(0, 0); break;
      case 'afilter': S.afilter = v; render(); break;
      case 'instView': openSheet({ k: 'instView', id: v }); break;
      case 'reopenApp': await updateDoc(doc(db, 'applications', v), { status: 'pending' }); break;
      case 'subAdd': { const f = el.closest('form'); f.subEnd.value = addMonths(el.dataset.base, +v); f.subEnd.classList.add('flash'); setTimeout(() => f.subEnd.classList.remove('flash'), 700); break; }
      case 'reactivateInst': el.disabled = true; await updateDoc(doc(db, 'institutions', v), { status: 'active', suspendedAt: deleteField(), suspendReason: deleteField() }); S.sheetKey = ''; toast(t('reactivatedMsg')); render(); break;
      case 'rejectApp': await updateDoc(doc(db, 'applications', v), { status: 'rejected' }); break;
      case 'fstatus': S.fstatus = v; render(); break;
      case 'flevel': S.flevel = v; render(); break;
      case 'studentForm': openSheet({ k: 'studentForm', id: v || null }); break;
      case 'attRep': openSheet({ k: 'attRep', gid: v, mode: 'week', ref: S.day || todayIso() }); break;
      case 'shMo': { const sh = S.sheet, mo = addMonths((sh.mo || todayIso().slice(0, 7)) + '-01', +v).slice(0, 7); S.sheet = { ...sh, mo }; render(); break; }
      case 'stuRep': el.disabled = true; try { await stuReport(v); } catch (x) { console.error(x); toast(t('arFail')); } el.disabled = false; break;
      case 'arStep': { const sh = S.sheet; sh.ref = sh.mode === 'week' ? addDays(sh.ref, 7 * +v) : addMonths(sh.ref.slice(0, 7) + '-01', +v); S.sheet = { ...sh }; render(); break; }
      case 'arDl': { el.disabled = true; try { await attDownload(v); } catch (x) { console.error(x); toast(t('arFail')); } el.disabled = false; break; }
      case 'obMark': obSet(v); render(); break;
      case 'obHide': if (confirm(t('obHideQ'))) { obSet('hide'); render(); } break;
      case 'importForm': S.imp = null; openSheet({ k: 'import' }); break;
      case 'impTemplate': impTemplate(); break;
      case 'impReset': S.imp = null; render(); break;
      case 'impGo': { el.disabled = true; try { await runImport(); } catch (x) { console.error(x); S.imp.busy = false; toast(t('impFail')); render(); } break; }
      case 'studentView': openSheet({ k: 'studentView', id: v }); break;
      case 'teacherForm': openSheet({ k: 'teacherForm', id: v || null }); break;
      case 'groupForm': openSheet({ k: 'groupForm', id: v || null, kind: el.dataset.kind }); break;
      case 'resetPass': S.busy = true; el.disabled = true; await resetTeacherPass(v); S.busy = false; S.sheetKey = null; render(); break;
      case 'toggleTeacher': await toggleTeacher(v); render(); break;
      case 'studentLogin': S.busy = true; el.disabled = true; await studentLogin(v); S.busy = false; S.sheetKey = null; render(); break;
      case 'toggleStudentLogin': await toggleStudentLogin(v); render(); break;
      case 'addHist': { const box = $('histRows'); box.insertAdjacentHTML('beforeend', histRow({ year: schoolYear(), result: 'current' })); break; }
      case 'delHist': el.closest('.hrowf').remove(); break;
      case 'delPhoto': { const f = el.closest('form'); f.photo.value = 'DEL'; const im = $('phPrev'); im.hidden = true; im.removeAttribute('src'); im.removeAttribute('data-photo'); el.remove(); break; }
      case 'openGroup': { const g = gById(v); S.sheet = null; S.gid = v; S.open = null; S.day = nearDay(g, todayIso(), -1); render(); scrollTo(0, 0); const nc = $('nowcard'); if (nc) setTimeout(() => nc.scrollIntoView({ block: 'center', behavior: 'smooth' }), 150); break; }
      case 'closeGroup': S.gid = null; S.open = null; render(); break;
      case 'dayToday': S.day = nearDay(gById(S.gid), todayIso(), -1); S.open = null; render(); scrollTo({ top: 0, behavior: 'smooth' }); break;
      case 'pickDay': S.day = v; S.open = null; render(); scrollTo({ top: 0, behavior: 'smooth' }); break;
      case 'weekStep': { const g = gById(S.gid); S.day = nearDay(g, addDays(weekOf(S.day)[0], +v), 1); S.open = null; render(); break; }
      case 'enterInst': stop(); S.sheet = null; await enterInst(auth.currentUser, S.ownerInst); render(); break;
      case 'toAdmin': stop(); S.sheet = null; S.role = 'owner'; S.screen = 'admin'; listenAdmin(); render(); break;
      case 'staffMode': S.staffMode = v; if (!el.dataset.keep) S.sperson = null; render(); break;
      case 'sperson': S.sperson = v || null; scrollTo(0, 0); render(); break;
      case 'sweekStep': S.sweek = addDays(S.sweek, 7 * v); render(); break;
      case 'staffForm': openSheet({ k: 'staffForm', id: v || null }); break;
      case 'smark': await markStaff([v], el.dataset.st); break;
      case 'sAllPresent': { const r = attOf(S.sday), m = (r && r.marks) || {}; const ks = people().map(p => p.key).filter(k => !m[k]); if (ks.length) await markStaff(ks, 'present'); break; }
      case 'sdayStep': S.sday = nearWork(addDays(S.sday, +v), +v); render(); break;
      case 'sdayToday': S.sday = nearWork(todayIso(), -1); render(); break;
      case 'smonthStep': { const [y, m] = S.smonth.split('-').map(Number), d = new Date(y, m - 1 + +v, 1); S.smonth = d.getFullYear() + '-' + pad(d.getMonth() + 1); render(); break; }
      case 'print': window.print(); break;
      case 'openSlot': S.open = v; render(); break;
      case 'exportXlsx': { el.disabled = true; const o = el.innerHTML; el.textContent = t('backupWorking'); try { await exportXlsx(); toast(t('backupDone')); } catch (x) { console.error(x); toast(errMsg(x)); } el.disabled = false; el.innerHTML = o; break; }
      case 'closeSlot': S.open = null; render(); break;
      case 'quick': { const g = gById(S.gid), ses = sessionOf(g.id, S.day), old = ses && ses.marks && ses.marks[v];
        const m = { ...(old || {}), status: el.dataset.st }; if (m.status !== 'absent' && m.status !== 'excused') delete m.reason;
        const p = markPatch(v, m); await writeSession(g, p.patch, p.fields); break; }
      case 'allPresent': { const g = gById(S.gid), ses = sessionOf(g.id, S.day), marks = (ses && ses.marks) || {}, patch = { marks: {} }, fields = [];
        groupStudents(g).forEach(s => { if (!marks[s.id]) { patch.marks[s.id] = { status: 'present' }; fields.push('marks.' + s.id); } });
        if (fields.length) await writeSession(g, patch, fields); break; }
    }
  } catch (x) { console.error(x); S.busy = false; S.err = errMsg(x); render(); }
});
document.addEventListener('input', e => {
  if (e.target.id === 'q') { if (e.target.dataset.aq) S.aq = e.target.value; else S.q = e.target.value; render(); }
  if (e.target.id === 'sq') { const q = e.target.value.trim().toLowerCase(); document.querySelectorAll('.pick').forEach(p => { p.hidden = q && !p.dataset.name.includes(q); }); }
});
document.addEventListener('change', e => {
  if (e.target.name === 'status' && e.target.form && e.target.form.classList.contains('slotf')) e.target.form.dataset.st = e.target.value;
  if (e.target.id === 'sday' && e.target.value) { S.sday = e.target.value; render(); }
  if (e.target.dataset.tin != null) setStaffTime(e.target.dataset.tin, 'time', e.target.value).catch(fail);
  if (e.target.dataset.tout != null) setStaffTime(e.target.dataset.tout, 'out', e.target.value).catch(fail);
  if (e.target.name === 'armode' && S.sheet && S.sheet.k === 'attRep') { S.sheet = { ...S.sheet, mode: e.target.value }; render(); }
  if (e.target.id === 'impFile' && e.target.files[0]) loadImport(e.target.files[0]);
  if (e.target.id === 'phFile' && e.target.files[0]) {
    const f = e.target.form;
    readPhoto(e.target.files[0]).then(url => { f.photo.value = url; const im = $('phPrev'); im.removeAttribute('data-photo'); im.src = url; im.hidden = false; }).catch(() => toast(t('photoErr')));
  }
  if (e.target.dataset.lvl != null) {
    const f = e.target.form, nw = f.querySelector('[name=levelNew]'), val = e.target.value; nw.hidden = val !== '__new'; nw.required = val === '__new'; if (val === '__new') nw.focus();
    const list = f.querySelector('.picklist'), note = $('lvlNote');
    if (list && val && val !== '__new') { let n = 0; [...list.querySelectorAll('.pick')].filter(p => p.dataset.level === val).reverse().forEach(p => { const c = p.querySelector('[name=sid]'); c.checked = true; p.classList.add('on'); list.prepend(p); n++; });
      $('selCount').textContent = f.querySelectorAll('[name=sid]:checked').length; if (note) { note.hidden = false; note.textContent = t('levelPicked', { n, level: val }); } }
    else if (note) note.hidden = true;
  }
  if (e.target.name === 'sid') { e.target.closest('.pick').classList.toggle('on', e.target.checked); const c = $('selCount'); if (c) c.textContent = document.querySelectorAll('[name=sid]:checked').length; }
});
document.addEventListener('submit', async e => {
  const f = e.target.closest('[data-form]'); if (!f) return; e.preventDefault();
  const k = f.dataset.form, v = Object.fromEntries(new FormData(f)), btn = f.querySelector('button:not([type=button])');
  S.err = ''; if (btn) btn.disabled = true;
  try {
    if (k === 'subInst') { await updateDoc(doc(db, 'institutions', f.dataset.id), { plan: v.plan === 'paid' ? 'paid' : 'trial', subEnd: v.subEnd || '' }); S.sheetKey = ''; toast(t('saved')); }
    else if (k === 'suspendInst') { await updateDoc(doc(db, 'institutions', f.dataset.id), { status: 'suspended', suspendedAt: new Date().toISOString(), suspendReason: (v.reason || '').trim().slice(0, 200) }); S.sheetKey = ''; toast(t('suspendedMsg')); }
    else if (k === 'dirLogin') { S.busy = true; await signInWithEmailAndPassword(auth, v.email.trim(), v.password); }
    else if (k === 'dirSignup') {
      S.busy = true; const cred = await createUserWithEmailAndPassword(auth, v.email.trim(), v.password);
      await setDoc(doc(db, 'applications', cred.user.uid), { status: 'pending', instName: v.instName.trim(), type: v.type, country: v.country.trim(), city: v.city.trim(), name: v.name.trim(), phone: v.phone.trim(), email: v.email.trim(), lang: getLang(), createdAt: new Date().toISOString() });
      S.app = { status: 'pending', instName: v.instName.trim() }; S.screen = 'pending';
    }
    else if (k === 'tLogin') {
      S.busy = true; const key = v.inst.trim().toUpperCase() + '_' + v.code.trim().toUpperCase();
      const l = await getDoc(doc(db, 'logins', key));
      if (!l.exists()) throw { code: 'invalid-credential' };
      try { localStorage.setItem('instId', l.data().instId); } catch (x) {}
      await signInWithEmailAndPassword(auth, l.data().email, v.password);
    }
    else if (k === 'student') await saveStudent(f, f.dataset.id);
    else if (k === 'teacher') { S.busy = true; await saveTeacher(f, f.dataset.id); S.sheetKey = null; }
    else if (k === 'group') await saveGroup(f, f.dataset.id, f.dataset.kind);
    else if (k === 'staff') await saveStaff(f, f.dataset.id);
    else if (k === 'inst') { obSet('settings'); await updateDoc(doc(db, 'institutions', S.instId), { name: v.name.trim(), workDays: new FormData(f).getAll('wd').map(Number), weekStart: +v.weekStart }); toast(t('saved')); }
    else if (k === 'pass') { await updatePassword(auth.currentUser, v.password); f.reset(); toast(t('passChanged')); }
    else if (k === 'slot') {
      const g = gById(S.gid), m = { status: v.status || 'present' };
      const why = m.status === 'late' ? v.reasonLate : m.status === 'excused' ? v.reasonExc : '';
      if (why && why.trim()) m.reason = why.trim();
      if (m.status === 'present' || m.status === 'late') {
      if (v.surah) { const su = +v.surah, mx = AY[su - 1]; m.hifz = { surah: su, from: Math.min(Math.max(+v.from || 1, 1), mx), to: Math.min(Math.max(+v.to || +v.from || 1, 1), mx) }; }
      if (v.review && v.review.trim()) m.review = v.review.trim();
      if (v.grade) m.grade = v.grade;
      }
      const p = markPatch(f.dataset.id, m); await writeSession(g, p.patch, p.fields); S.open = null; toast(t('saved'));
    }
    else if (k === 'lesson') {
      const g = gById(S.gid), L = { book: v.book.trim(), fromPage: v.fromPage, toPage: v.toPage, unit: v.unit.trim(), chapter: v.chapter.trim(), topic: v.topic.trim(), notes: v.notes.trim() };
      await writeSession(g, { lesson: L }, ['lesson']); toast(t('saved'));
    }
  } catch (x) { console.error(x); S.err = errMsg(x); }
  S.busy = false; if (btn) btn.disabled = false; render();
});
addEventListener('keydown', e => { if (e.key === 'Escape' && S.sheet) { S.sheet = null; render(); } else if (e.key === 'Enter' && e.target.matches && e.target.matches('tr[data-act],[role=button][data-act]')) e.target.click(); });
render();
