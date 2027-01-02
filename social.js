'use strict';
/* Tageslauf, Duelle ("Schlag mich"), Weltrangliste, Crews und Einladungen.
   Jeder Eintrag enthält Startwert und Aufzeichnung des Laufs. Wer eine Liste öffnet, spielt die Läufe im Hintergrund
   nach und zeigt nur, was stimmt. Erfundene Punktzahlen tauchen so gar nicht erst auf. */
const WORLD = 's' + SIM;                // Weltrangliste dieser Spielversion
const TRIES = 3, FRIEND_RUNS = 20, DAY_MS = 864e5;
const HOME = WEBLINK.trim();
const el = (tag, txt, cls) => { const e = document.createElement(tag); if (txt != null) e.textContent = txt; if (cls) e.className = cls; return e; };
const LOSTNET = 'Keine Verbindung. Versuch es gleich noch einmal.';
const NORULES = 'Ranglisten sind noch nicht freigeschaltet. Der Betreiber muss zuerst die neuen Firestore-Regeln veröffentlichen.';
const why = e => /permission-denied/.test(e && e.code) ? NORULES : LOSTNET;

/* ---------- Tageslauf: ein Kurs pro Tag, überall auf der Welt derselbe. Wechsel um Mitternacht MEZ ---------- */
const dayNo = (t = Date.now()) => Math.floor((t + 36e5) / DAY_MS);
const daySeed = d => Math.imul(d ^ 0x5bd1e995, 2654435761) >>> 1 || 1;
const dayLabel = d => new Date(d * DAY_MS).toLocaleDateString('de-DE', { day: 'numeric', month: 'long', timeZone: 'UTC' });
const dailyLeft = () => acct.day.d === dayNo() ? Math.max(0, TRIES - acct.day.k) : TRIES;

function prepareRun() { // läuft vor jedem Start ohne Level
  if (run.kind !== 'daily') return true;
  const d = dayNo();
  if (acct.day.d !== d) acct.day = { d, k: 0, b: 0 };
  if (acct.day.k >= TRIES) { showBoard('day'); return false; }
  acct.day.k++; saveAcct(); if (online) online.changed(true);
  run = { kind: 'daily', day: d, seed: daySeed(d), nr: acct.day.k };
  return true;
}
function startDaily() { level = -1; run = { kind: 'daily' }; startGame(); }

function runGoal() { // Zeile links oben
  if (run.kind === 'daily') { const b = acct.day.b, left = b - g.score; return `Versuch ${run.nr}/${TRIES}` + (b ? left >= 0 ? `, noch ${fmt(left)}` : ', neuer Tagesbestwert!' : ''); }
  const left = run.score - g.score; return left >= 0 ? `Noch ${fmt(left)} bis ${run.name}` : `${run.name} geschlagen!`;
}

function runDone() { // direkt nach dem Aufprall
  const e = { score: g.score, combo: Math.min(g.maxCombo, 9999), seed: g.seed, rec: packLog(g.log) };
  g.e = e; g.bonus = '';
  if (run.kind === 'endless') submit(WORLD, e);
  else if (run.kind === 'daily') {
    g.prev = acct.day.b;
    if (run.nr === 1) { acct.runs++; addCoins(100); g.bonus = 'Tagesprämie: 100 Sternfunken'; }
    if (e.score > acct.day.b) acct.day.b = e.score;
    saveAcct(); submit('d' + run.day, e);
  } else {
    let d = acct.duels.find(z => z.id === run.id);
    if (!d) { d = { id: run.id, n: run.name, m: 0, s: run.score, b: 0, c: 0, t: Date.now() }; acct.duels.unshift(d); }
    if (d.b <= d.s && e.score > d.s) { addCoins(150); g.bonus = 'Duell gewonnen: 150 Sternfunken'; }
    d.b = Math.max(d.b, e.score); d.t = Date.now(); acct.duels = acct.duels.slice(0, 20); saveAcct(); submit(run.id, e);
  }
}

/* ---------- Ergebnisse hochladen. Klappt es nicht, wartet der Eintrag auf diesem Gerät ---------- */
let pend = {}; try { pend = JSON.parse(localStorage.getItem('sonnengier.pend') || '{}'); } catch { pend = {}; }
const savePend = () => store.set('pend', JSON.stringify(pend));
let flushing = false, noRules = false;
let sent = {}; try { sent = JSON.parse(localStorage.getItem('sonnengier.sent') || '{}'); } catch { sent = {}; } // höchste Punktzahl je Liste, die schon oben liegt
const markSent = (b, v) => { sent[b] = v; for (const k of Object.keys(sent)) if (k[0] === 'd' && +k.slice(1) < dayNo()) delete sent[k]; store.set('sent', JSON.stringify(sent)); };
const forgetSent = () => { sent = {}; pend = {}; savePend(); store.set('sent', '{}'); };
function submit(b, e) {
  if (!NET || !getName() || acct.pub.v === 0 || e.score < 1 || e.rec.length > 19000 || (sent[b] || 0) >= e.score) return;
  if (!pend[b] || pend[b].score < e.score) { pend[b] = e; savePend(); }
  flush();
}
async function flush() {
  if (flushing || !online || !online.ready() || acct.pub.v !== 1) return;
  flushing = true;
  for (const b of Object.keys(pend)) {
    const e = pend[b], drop = () => { if (pend[b] === e) { delete pend[b]; savePend(); } };
    if (b[0] === 'd' && +b.slice(1) < dayNo()) { drop(); continue; }
    try { await online.put(b, e); noRules = false; markSent(b, e.score); drop(); }
    catch (x) {
      if (!/permission-denied/.test(x.code)) break;
      try { const m = await online.mine(b); if (m && m.score >= e.score) { markSent(b, m.score); drop(); continue; } noRules = true; } catch { noRules = true; }
    }
  }
  flushing = false; if (rankWait) { const f = rankWait; rankWait = null; f(); }
}
setInterval(flush, 60000);
let rankWait = null;
function setPub(v) { acct.pub = { v, t: Date.now() }; saveAcct(); if (online) online.changed(true); }
$('ppub').onchange = async () => {
  const on = $('ppub').checked; setPub(on ? 1 : 0);
  if (on) { netMsg('Ab der nächsten Runde bist du dabei.'); flush(); return; }
  forgetSent();
  try { await online.withdraw([WORLD, 'd' + dayNo()]); netMsg('Deine Einträge in Weltrangliste und Tageslauf sind entfernt.'); } catch { netMsg('Ausgeschaltet. Die alten Einträge konnten gerade nicht entfernt werden, schalte später noch einmal um.'); }
};

/* ---------- Ergebniskarte ---------- */
function endExtras() {
  if (g.bonus) { $('games').textContent = g.bonus; }
  const net = NET && !!getName();
  $('chal').hidden = !net || g.score < 1; $('chal').textContent = 'Herausfordern'; $('menu').classList.toggle('wide', !$('chal').hidden);
  if (run.kind === 'daily') {
    const left = dailyLeft(), d = g.score - g.prev;
    $('rank').textContent = `Tageslauf, Versuch ${run.nr} von ${TRIES}`;
    $('gap').textContent = !g.prev ? 'Dein Ergebnis für heute. Geht da noch mehr?' : d > 0 ? `Tagesbestwert um ${fmt(d)} verbessert!` : `${fmt(-d)} unter deinem Tagesbestwert`;
    $('again').textContent = left ? `Nochmal (${left} übrig)` : 'Tagesrangliste';
    $('stats').firstChild.innerHTML = `<dt>Heute</dt><dd>${fmt(acct.day.b)}</dd>`;
  } else if (run.kind === 'duel') {
    const d = g.score - run.score, won = d > 0;
    $('rank').textContent = won ? `${run.name} geschlagen!` : `Duell gegen ${run.name}`;
    $('gap').textContent = won ? `${fmt(d)} Punkte Vorsprung` : `Nur noch ${fmt(-d + 1)} Punkte bis zum Sieg!`;
    $('chal').textContent = won ? 'Zurückschlagen' : 'Herausfordern'; if (won) sfx.record();
    $('stats').firstChild.innerHTML = `<dt>Ziel</dt><dd>${fmt(run.score)}</dd>`;
  }
  if (!net || acct.pub.v !== 1) return;
  const b = run.kind === 'endless' ? WORLD : run.kind === 'daily' ? 'd' + run.day : run.id, my = run.kind === 'endless' ? null : Math.max(g.score, run.kind === 'daily' ? acct.day.b : 0), me = g;
  const show = async () => {
    try {
      const s = my ?? ((await online.mine(b)) || {}).score; if (!s || mode !== 'end' || g !== me) return;
      const n = await online.above(b, s); if (mode !== 'end' || g !== me) return;
      $('rankline').textContent = `Platz ${fmt(n + 1)} ${run.kind === 'endless' ? 'weltweit' : run.kind === 'daily' ? 'heute' : 'in diesem Duell'}`; $('rankline').hidden = false; $('games').hidden = !g.bonus || H < 660;
    } catch { /* ohne Netz eben ohne Platz */ }
  };
  if (flushing) rankWait = show; else show();
}
$('rankline').onclick = () => { audio(); run.kind === 'duel' ? showDuel(run.id) : showBoard(run.kind === 'daily' ? 'day' : 'world'); };

/* ---------- "Schlag mich": Link mit demselben Kurs und dem eigenen Lauf als Geist ---------- */
const newId = () => { const a = new Uint8Array(10); crypto.getRandomValues(a); return 'x' + [...a].map(v => 'abcdefghijkmnpqrstuvwxyz23456789'[v % 32]).join(''); };
const duelLink = id => `${HOME}?d=${id}&i=${getName()}`;
$('chal').onclick = async () => {
  audio(); const e = g.e, me = g; if (!e) return;
  if (!g.duel) {
    g.duel = newId(); const id = g.duel;
    acct.duels.unshift({ id, n: '', m: 1, s: e.score, b: 0, c: 0, t: Date.now() }); acct.duels = acct.duels.slice(0, 20); saveAcct();
    online.duelNew(id, e).catch(x => { acct.duels = acct.duels.filter(z => z.id !== id); saveAcct(); if (g === me) { g.duel = null; if (mode === 'end') $('gap').textContent = why(x); } });
  }
  await shareOut(`☄️ ${fmt(e.score)} Punkte in Sungrazer. Schlag mich, wenn du kannst!\n${duelLink(g.duel)}`, $('chal'));
};
async function openDuel(id) { // Einladung ansehen und annehmen
  let d; try { d = await online.duelGet(id); } catch (e) { return tell('Das hat nicht geklappt', why(e)); }
  if (!d || d.v !== SIM || !checkRun(d.seed, d.rec, d.score)) return tell('Duell nicht gefunden', 'Der Link ist abgelaufen oder stammt aus einer älteren Spielversion. Lass dir einen neuen schicken.');
  if (d.name === getName()) return showDuel(id);
  if (!acct.duels.some(z => z.id === id)) { acct.duels.unshift({ id, n: d.name, m: 0, s: d.score, b: 0, c: 0, t: Date.now() }); acct.duels = acct.duels.slice(0, 20); saveAcct(); }
  const yes = await ask({ t: `${d.name} fordert dich heraus`, p: `${fmt(d.score)} Punkte sind zu schlagen. Ihr fliegt genau denselben Kurs, und der Komet von ${d.name} fliegt als Geist mit.`, yes: 'Annehmen', no: 'Später', c: d.c, tr: d.t });
  if (!yes) return showMenu();
  level = -1; run = { kind: 'duel', id, seed: d.seed, rec: d.rec, score: d.score, name: d.name, c: clamp(d.c | 0, 0, COMETS.length - 1), t: safeTrail(d.t) }; startGame();
}
const safeTrail = t => { t = Math.trunc(+t) || 0; return t < 0 ? (t >= -SHOPTRAILS.length ? t : 0) : Math.min(t, 5000); };

/* ---------- Rückfrage-Fenster ---------- */
let askDone = null, pic = null;
function ask(o) {
  for (const i of ['start', 'map', 'end', 'daily', 'goal', 'gotbox', 'shop', 'profile', 'board', 'gate']) $(i).hidden = true;
  mode = 'ask'; held = false; $('ask').hidden = false; $('askt').textContent = o.t; $('askp').textContent = o.p; $('askyes').textContent = o.yes; $('askno').textContent = o.no || ''; $('askno').hidden = !o.no; pic = [clamp(o.c ?? look.comet, 0, COMETS.length - 1), safeTrail(o.tr ?? look.trail)];
  return new Promise(f => { askDone = f; });
}
const answer = v => { const f = askDone; askDone = null; $('ask').hidden = true; if (f) f(v); };
$('askyes').onclick = () => { audio(); answer(true); }; $('askno').onclick = () => { audio(); answer(false); };
const askPic = t => { if (pic) preview($('askpic'), pic[0], pic[1], t); };
const tell = (t, p) => ask({ t, p, yes: 'Alles klar' }).then(showMenu);

/* ---------- Links: ?d= Duell, ?c= Crew, ?i= wer eingeladen hat ---------- */
let link = null; try { link = JSON.parse(localStorage.getItem('sonnengier.link') || 'null'); } catch { link = null; }
function takeLink() {
  const q = new URLSearchParams(location.search), l = {};
  if (/^x[a-z0-9]{10}$/.test(q.get('d') || '')) l.d = q.get('d');
  if (/^[A-Z2-9]{6}$/.test((q.get('c') || '').toUpperCase())) l.c = q.get('c').toUpperCase();
  if (NAME_OK.test(q.get('i') || '')) l.i = q.get('i');
  if (Object.keys(l).length) { link = l; store.set('link', JSON.stringify(l)); }
  if (location.search) try { history.replaceState(null, '', location.pathname); } catch { /* egal */ }
}
const dropLink = () => { link = null; try { localStorage.removeItem('sonnengier.link'); } catch { /* egal */ } };
const inviter = () => link && link.i ? link.i.toLowerCase() : '';
async function gateNote() { // Herausforderung schon bei der Anmeldung zeigen
  const n = $('gnote'); n.hidden = true;
  if (INAPP && !gateLogin && !getName() && !link) { n.hidden = false; n.textContent = 'Schon im Browser gespielt? Dann tippe auf „Ich habe schon einen Namen“ und melde dich mit deinem Passwort an.'; return; }
  if (!link || gateLogin) return;
  if (link.i) { n.hidden = false; n.textContent = link.d ? `${link.i} fordert dich heraus. Such dir einen Namen aus, dann geht es los.` : link.c ? `${link.i} holt dich in seine Crew. Such dir einen Namen aus, dann geht es los.` : `${link.i} hat dich eingeladen.`; }
}
let news = false, checked = false, busyNext = false;
// Wer kein Passwort hat, wird höchstens zweimal erinnert. Auf dem iPhone früh, weil dort nach dem Installieren eine neue Anmeldung kommt
const pwAsked = () => { try { const a = JSON.parse(localStorage.getItem('sonnengier.pwask') || '[]'); return Array.isArray(a) ? a : []; } catch { return []; } };
function pwDue() {
  if (online.hasPassword() || !getName() || location.hostname.endsWith('.github.io')) return false; // auf der alten Adresse fragt umzug.js
  const a = pwAsked(); return a.length ? a.length < 2 && games >= a[0] + 25 : games >= (IOS ? 1 : 5);
}
async function nextUp() { // was auf dem Startbildschirm als Nächstes ansteht
  if (mode !== 'start' || !online || !online.ready() || busyNext) return;
  busyNext = true;
  try {
    if (acct.pub.v === -1 && getName()) {
      const y = await ask({ t: 'Neu: Ranglisten', p: 'Ab jetzt gibt es Weltrangliste, Tageslauf, Crews und Duelle. Wenn du mitmachst, sehen andere deinen Namen, deinen Kometen und deine besten Runden. Du kannst das im Profil jederzeit ändern.', yes: 'Mitmachen', no: 'Lieber nicht' });
      setPub(y ? 1 : 0); busyNext = false; return showMenu();
    }
    flush();
    if (link && link.d) { const d = link.d; dropLink(); busyNext = false; return openDuel(d); }
    if (link && link.c) { const c = link.c; dropLink(); busyNext = false; return openCrew(c); }
    if (link) dropLink();
    if (pwDue()) {
      store.set('pwask', JSON.stringify([...pwAsked(), games]));
      const y = await ask({ t: 'Sichere deinen Namen', p: `Ohne Passwort kommst du nur in ${INAPP ? 'dieser App' : 'diesem Browser'} an „${getName()}“ heran. ${INAPP ? 'Auf einem neuen Handy' : 'In der App auf dem Startbildschirm oder auf einem neuen Handy'} wärst du ausgesperrt.`, yes: 'Passwort festlegen', no: 'Später' });
      busyNext = false; if (!y) return showMenu();
      showProfile(); $('ppw').focus(); return;
    }
    if (!checked) { checked = true; checkNews(); }
  } finally { busyNext = false; }
}
async function checkNews() { // hat jemand meine Herausforderung angenommen? Haben Freunde ihre Runden voll?
  try {
    const fr = (await online.friends()).filter(f => f.games >= FRIEND_RUNS).length; if (fr > acct.fr) { acct.fr = fr; saveAcct(); news = true; refreshBadge(); }
    for (const d of acct.duels.filter(z => z.m).slice(0, 3)) { const l = await online.top(d.id, 10); if (l.length > d.c) { d.n2 = l[0].name; d.b = l[0].score; news = true; } d.c2 = l.length; }
    if (news && mode === 'start') fillStart();
  } catch { /* beim nächsten Mal */ }
}

/* ---------- Ranglisten-Bildschirm ---------- */
let btab = 'world', crewSel = '', crewDay = false, podium = [], ticket = 0, tickT = 0;
const okCache = new Map();
function showBoard(t) {
  for (const i of ['start', 'map', 'end', 'daily', 'goal', 'gotbox', 'shop', 'profile', 'ask']) $(i).hidden = true;
  mode = 'board'; held = false; ghost = null; btab = t || btab; $('board').hidden = false; drawBoard();
}
$('bback').onclick = () => showMenu();
$('btabs').onclick = e => { const b = e.target.closest('button'); if (b) { audio(); btab = b.dataset.tab; drawBoard(); } };
$('toRank').onclick = () => { audio(); showBoard(news ? 'friends' : 'world'); };
$('toDaily').onclick = () => { audio(); $('toDaily').blur(); dailyLeft() ? startDaily() : showBoard('day'); };
const msg = t => { const l = el('li', t, 'msg'); $('blist').replaceChildren(l); return l; };
function btns(...a) { $('bbtns').replaceChildren(...a.filter(Boolean).map(([t, f, go]) => { const b = el('button', t, go ? 'go' : ''); b.onclick = () => { audio(); f(b); }; return b; })); }
function row(i, e) {
  const l = el('li', null, e.name === getName() ? 'me' : ''), c = el('canvas'); l.append(el('b', i), c, el('span', e.name), el('em', e.score == null ? '–' : fmt(e.score)));
  requestAnimationFrame(() => preview(c, clamp(e.c | 0, 0, COMETS.length - 1), safeTrail(e.t), 0, true, true)); return l;
}
// Einträge nacheinander nachspielen und nur die echten anzeigen
async function fill(list, seed, my) {
  const box = $('blist'), good = []; box.replaceChildren();
  for (const e of list) {
    const k = e.id + e.score + e.seed; let ok = okCache.get(k);
    if (ok === undefined) { ok = e.v === SIM && (seed == null || e.seed === seed) && checkRun(e.seed, e.rec, e.score); okCache.set(k, ok); await new Promise(f => setTimeout(f, 0)); if (my !== ticket) return null; }
    if (!ok) continue;
    good.push(e); box.append(row(good.length, e)); if (good.length <= 3) podium = good.slice(0, 3);
  }
  return good;
}
async function drawBoard() {
  const my = ++ticket; podium = []; $('bchips').hidden = true; $('bfoot').textContent = ''; btns();
  for (const b of $('btabs').children) { b.setAttribute('aria-pressed', b.dataset.tab === btab); b.classList.toggle('dot', b.dataset.tab === 'friends' && news); }
  $('bsub').textContent = btab === 'world' ? 'Die besten Endlos-Runden aller Spieler' : btab === 'day' ? dayText() : '';
  msg('Lade …');
  for (let i = 0; i < 60 && !(online && online.ready()); i++) { await new Promise(f => setTimeout(f, 100)); if (my !== ticket) return; }
  if (!online || !online.ready()) return msg(getName() ? LOSTNET : 'Melde dich im Profil mit einem Namen an, um die Ranglisten zu sehen.');
  try {
    if (btab === 'world') await listing(WORLD, null, my, 'Noch steht niemand auf der Liste. Hol dir Platz 1!');
    else if (btab === 'day') {
      btns(dailyLeft() ? [dailyLeft() === TRIES ? 'Tageslauf starten' : `Nochmal (${dailyLeft()} übrig)`, startDaily, true] : null);
      await listing('d' + dayNo(), daySeed(dayNo()), my, 'Heute ist noch niemand geflogen. Mach den Anfang!');
    } else if (btab === 'crews') await crews(my); else await friends(my);
  } catch (e) { console.warn('Rangliste:', e.code || e); if (my === ticket) msg(why(e)); }
}
function dayText() {
  const ms = (dayNo() + 1) * DAY_MS - 36e5 - Date.now(), h = Math.floor(ms / 36e5), m = Math.floor(ms % 36e5 / 6e4);
  return `${dayLabel(dayNo())}: ein Kurs für alle. Neuer Kurs in ${h ? h + ' h ' : ''}${m} min`;
}
async function listing(b, seed, my, empty) {
  const list = await online.top(b, 50); if (my !== ticket) return;
  const good = await fill(list, seed, my); if (!good) return;
  if (!good.length) return msg(empty);
  const at = good.findIndex(e => e.name === getName());
  if (at >= 0) { $('bfoot').textContent = `Du bist auf Platz ${at + 1}`; return; }
  const m = await online.mine(b); if (my !== ticket) return;
  if (!m) { $('bfoot').textContent = acct.pub.v === 1 ? 'Du hast hier noch keinen Eintrag' : 'Du machst bei den Ranglisten nicht mit (Profil)'; return; }
  const n = await online.above(b, m.score); if (my === ticket) $('bfoot').textContent = `Du: Platz ${fmt(n + 1)} mit ${fmt(m.score)}`;
}

/* ---------- Crews ---------- */
const myCrews = () => Object.keys(acct.crews).filter(k => acct.crews[k] % 2 === 1);
const setCrew = (code, inn) => { const n = acct.crews[code] || 0; if ((n % 2 === 1) !== inn) acct.crews[code] = n + 1; saveAcct(); if (online) online.changed(true); };
const crewCode = () => { const a = new Uint8Array(6); crypto.getRandomValues(a); return [...a].map(v => 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'[v % 32]).join(''); };
const crewNames = {};
function form(label, hint, max, btn, go) {
  const f = el('form'), i = el('input'), id = 'f' + hint.replace(/\W/g, ''), l = el('label', label), b = el('button', btn); i.id = l.htmlFor = id; i.maxLength = max; i.placeholder = hint; i.autocomplete = 'off'; i.spellcheck = false;
  f.append(l, i, b); f.onsubmit = async e => { e.preventDefault(); b.disabled = true; const bad = await go(i.value.trim()); b.disabled = false; if (bad) $('bfoot').textContent = bad; }; return f;
}
async function joinCrew(code) {
  if (!/^[A-Z2-9]{6}$/.test(code)) return 'Der Code hat 6 Zeichen, Buchstaben und Zahlen.';
  if (myCrews().length >= 8) return 'Mehr als 8 Crews gehen nicht.';
  try { const c = await online.crewGet(code); if (!c) return 'Diese Crew gibt es nicht. Prüfe den Code.'; await online.crewJoin(code); crewNames[code] = c.name; setCrew(code, true); crewSel = code; } catch (e) { return why(e); }
  return '';
}
async function openCrew(code) {
  let c; try { c = await online.crewGet(code); } catch (e) { return tell('Das hat nicht geklappt', why(e)); }
  if (!c) return tell('Crew nicht gefunden', 'Der Link stimmt nicht mehr. Lass dir einen neuen schicken.');
  if (!myCrews().includes(code)) {
    if (!await ask({ t: `Crew „${c.name}“`, p: 'Tritt bei und vergleiche deine Runden mit den anderen. Die Mitglieder sehen deinen Namen und deine Ergebnisse.', yes: 'Beitreten', no: 'Nein danke' })) return showMenu();
    const bad = await joinCrew(code); if (bad) return tell('Das hat nicht geklappt', bad);
  }
  crewSel = code; showBoard('crews');
}
async function crews(my) {
  const all = myCrews(), chips = $('bchips');
  if (!all.length || crewSel === '+') {
    $('bsub').textContent = 'Eine eigene Rangliste für deine Klasse, deinen Verein oder deine Freunde';
    if (all.length) btns(['Zurück zu meinen Crews', () => { crewSel = ''; drawBoard(); }]);
    $('blist').replaceChildren(Object.assign(el('li', null, 'msg'), { style: 'text-align:left' })); const box = $('blist').firstChild;
    box.append(form('Neue Crew gründen', 'Name der Crew', 20, 'Gründen', async v => {
      if (v.length < 3) return 'Der Name braucht mindestens 3 Zeichen.'; if (all.length >= 8) return 'Mehr als 8 Crews gehen nicht.';
      const code = crewCode(); try { await online.crewNew(code, v); } catch (e) { return why(e); } crewNames[code] = v; setCrew(code, true); crewSel = code; drawBoard(); return '';
    }), form('Mit Code beitreten', 'z. B. K7MP2X', 6, 'Beitreten', async v => { const bad = await joinCrew(v.toUpperCase()); if (!bad) drawBoard(); return bad; }));
    return;
  }
  if (!all.includes(crewSel)) crewSel = all[0];
  await Promise.all(all.filter(k => !crewNames[k]).map(async k => { const c = await online.crewGet(k); crewNames[k] = c ? c.name : 'Aufgelöst'; })); if (my !== ticket) return;
  const code = crewSel; chips.hidden = false;
  chips.replaceChildren(...all.map(k => { const b = el('button', crewNames[k]); b.setAttribute('aria-pressed', k === code); b.onclick = () => { crewSel = k; drawBoard(); }; return b; }), Object.assign(el('button', '+ Crew'), { onclick: () => { crewSel = '+'; drawBoard(); } }));
  const sub = $('bsub'); sub.replaceChildren(`Code ${code}. `, Object.assign(el('button', crewDay ? 'Zeige: Heute' : 'Zeige: Bestwert'), { style: 'background:none;color:var(--sun);font-weight:700;text-decoration:underline;padding:4px', onclick: () => { crewDay = !crewDay; drawBoard(); } }));
  let leave = false;
  btns(['Einladen', b => shareOut(`☄️ Komm in meine Sungrazer-Crew „${crewNames[code]}“! Code: ${code}\n${HOME}?c=${code}&i=${getName()}`, b), true], ['Verlassen', async b => { if (!leave) { leave = true; b.textContent = 'Wirklich?'; return; } try { await online.crewLeave(code); setCrew(code, false); crewSel = ''; drawBoard(); } catch (e) { $('bfoot').textContent = why(e); } }]);
  const mem = await online.crewMembers(code); if (my !== ticket) return;
  const sc = await online.scores(crewDay ? 'd' + dayNo() : WORLD, mem.map(m => m.id)); if (my !== ticket) return;
  const good = await fill(sc.sort((a, b) => b.score - a.score), crewDay ? daySeed(dayNo()) : null, my); if (!good) return;
  const have = new Set(good.map(e => e.id)); for (const m of mem) if (!have.has(m.id)) $('blist').append(row('', { name: m.name, score: null, c: 0, t: 0 }));
  const at = good.findIndex(e => e.name === getName()); $('bfoot').textContent = `${mem.length} ${mem.length === 1 ? 'Mitglied' : 'Mitglieder'}` + (at >= 0 ? `, du bist auf Platz ${at + 1}` : '');
}

/* ---------- Freunde: Duelle und Einladungen ---------- */
const inviteText = () => `☄️ Wie nah traust du dich an die Sonne? Spiel Sungrazer mit mir:\n${HOME}?i=${getName()}`;
async function friends(my) {
  const fr = await online.friends(); if (my !== ticket) return;
  const full = fr.filter(f => f.games >= FRIEND_RUNS).length; if (full > acct.fr) { acct.fr = full; saveAcct(); refreshBadge(); }
  $('bsub').textContent = acct.fr ? 'Der seltene Komet „Zwillingssterne“ gehört dir!' : `Lade Freunde ein. Spielt einer ${FRIEND_RUNS} Runden, bekommst du den seltenen Kometen „Zwillingssterne“.`;
  btns(['Freund einladen', b => shareOut(inviteText(), b), true]);
  const box = $('blist'); box.replaceChildren();
  if (fr.length) { box.append(el('li', 'Eingeladen', 'head')); for (const f of fr.sort((a, b) => b.games - a.games)) { const l = el('li', null, 'duel'); l.append(el('span', ''), el('span', f.name), el('em', f.games >= FRIEND_RUNS ? 'Geschafft!' : `${f.games}/${FRIEND_RUNS} Runden`)); box.append(l); } }
  box.append(el('li', 'Duelle', 'head'));
  if (!acct.duels.length) box.append(el('li', 'Noch keine. Tippe nach einer Runde auf „Herausfordern“ und schick den Link an einen Freund.', 'msg'));
  for (const d of acct.duels) {
    const l = el('li', null, 'duel'), t = el('span'), c = el('canvas'), fresh = d.m && (d.c2 || 0) > d.c; t.append(d.m ? `Deine ${fmt(d.s)} Punkte` : `Gegen ${d.n}`, el('small', d.m ? (fresh ? `Neu: ${d.n2} kam auf ${fmt(d.b)}` : d.c ? `${d.c} ${d.c === 1 ? 'Gegner' : 'Gegner'} angetreten` : 'Noch niemand angetreten') : d.b > d.s ? `Gewonnen mit ${fmt(d.b)}` : d.b ? `${fmt(d.s - d.b + 1)} Punkte fehlen` : `${fmt(d.s)} Punkte zu schlagen`));
    const b = el('button', d.m ? 'Ansehen' : d.b > d.s ? 'Ansehen' : 'Antreten'); b.onclick = () => { audio(); !d.m && d.b <= d.s ? openDuel(d.id) : showDuel(d.id); }; l.append(c, t, b); box.append(l);
    requestAnimationFrame(() => bare(c, (q, n) => drawPlanet(q, n * 0.7, PLANETS[d.id.charCodeAt(3) % PLANETS.length], 1, 2, false)));
  }
}
async function showDuel(id) {
  showBoard('friends'); const my = ++ticket; msg('Lade …');
  try {
    const d = await online.duelGet(id), l = await online.top(id, 50); if (my !== ticket) return; if (!d) return msg('Dieses Duell gibt es nicht mehr.');
    const q = acct.duels.find(z => z.id === id); if (q) { q.c = l.length; q.c2 = l.length; saveAcct(); } news = acct.duels.some(z => z.m && (z.c2 || 0) > z.c);
    $('bsub').textContent = `Herausforderung von ${d.name}, ${fmt(d.score)} Punkte`;
    const mine = d.name === getName();
    btns(mine ? ['Link teilen', b => shareOut(`☄️ ${fmt(d.score)} Punkte in Sungrazer. Schlag mich, wenn du kannst!\n${duelLink(id)}`, b), true] : ['Nochmal antreten', () => openDuel(id), true], ['Alle Duelle', () => drawBoard()]);
    await fill([{ id: d.uid, name: d.name, score: d.score, seed: d.seed, rec: d.rec, v: d.v, c: d.c, t: d.t }, ...l.filter(e => e.name !== d.name)].sort((a, b) => b.score - a.score), d.seed, my);
  } catch (e) { if (my === ticket) msg(why(e)); }
}

/* ---------- Siegertreppchen: drei Planeten mit den Kometen der Besten ---------- */
const MEDAL = [{ a: '#f2b23a', b: '#ffe08f', c: '#bf7a1e', kind: 'gas' }, { a: '#aebac6', b: '#e6edf4', c: '#7d8a99', kind: 'rock' }, { a: '#c9793e', b: '#f0ad78', c: '#8f4d22', kind: 'land' }];
function drawPodium(t) {
  const e = $('podium'), d = Math.min(2, devicePixelRatio || 1), w = Math.round(e.clientWidth * d), h = Math.round(e.clientHeight * d); if (!w || !h) return;
  if (e.width !== w || e.height !== h) { e.width = w; e.height = h; }
  const c = e.getContext('2d'); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, w, h); if (h < 90 * d) return;
  const u = Math.min(w / 3.3, h / 2.15);
  [[1, 0.19, 0.72, 0.3], [2, 0.81, 0.78, 0.27], [0, 0.5, 0.66, 0.38]].forEach(([i, x, y, r]) => {
    const p = podium[i], R0 = u * r, X = w * x, Y = h * y + Math.sin(t * 1.3 + i * 2) * 3 * d; c.save(); c.translate(X, Y); drawPlanet(c, R0, MEDAL[i], t * 0.4 + i, Math.PI / 2, !p);
    c.font = `400 ${R0}px Righteous,Rubik`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = R0 * 0.2; c.strokeStyle = '#1a1026'; c.fillStyle = p ? '#fff1dc' : '#ffffff55'; c.strokeText(i + 1, 0, R0 * 0.06); c.fillText(i + 1, 0, R0 * 0.06);
    if (p) {
      const k = u / 92, at = n => { const a = n * 0.016 * 1.5 + i * 2; return [Math.cos(a) * R0 / k * 1.25, Math.sin(a) * R0 / k * 0.3 - R0 / k * 0.25, n]; }, head = Math.floor(t / 0.016), tr = Array.from({ length: 26 }, (_, n) => at(head - 25 + n)), q = tr[25];
      if (Math.sin(head * 0.016 * 1.5 + i * 2) > 0) { c.save(); c.scale(k, k); drawComet(c, q[0], q[1], tr, clamp(p.c | 0, 0, COMETS.length - 1), safeTrail(p.t), t, 0); c.restore(); }
      else { c.save(); c.globalCompositeOperation = 'destination-over'; c.scale(k, k); drawComet(c, q[0], q[1], tr, clamp(p.c | 0, 0, COMETS.length - 1), safeTrail(p.t), t, 0); c.restore(); }
      const nm = (s, y2, sz, col) => { c.font = `900 ${sz}px Rubik,sans-serif`; const m = c.measureText(s).width, mx = w / 3.1; if (m > mx) c.font = `900 ${sz * mx / m}px Rubik,sans-serif`; c.lineWidth = 4 * d; c.strokeStyle = '#1a1026'; c.strokeText(s, 0, y2); c.fillStyle = col; c.fillText(s, 0, y2); };
      nm(p.name, -R0 - 30 * d, 15 * d, '#fff1dc'); nm(fmt(p.score), -R0 - 13 * d, 14 * d, '#ffd23e');
    }
    c.restore();
  });
}
function onOnline() { nextUp(); flush(); }
