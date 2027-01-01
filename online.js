'use strict';
/* Meldet den Spieler an und schickt Anwesenheit und Ergebnisse an Firebase.
   Benutzt best, bestCombo, games, starSum() usw. aus index.html. */
(() => {
  const app = FB.initializeApp(CFG.firebase);
  const auth = FB.initializeAuth(app, { persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence] });
  const db = FB.getFirestore(app);
  const BEAT = 60000, PAUSE = 5 * 60000; // Lebenszeichen je Minute, neuer Besuch nach 5 Minuten Pause
  let me = null, visits = [], secs = 0, lastBeat = 0, busy = null, again = false, soon = 0, soonAt = 0, moving = false, state = { t: 0, bad: '' }, inv = '', invSent = -1;

  const player = uid => FB.doc(db, 'players', uid), nameDoc = key => FB.doc(db, 'names', key);
  const stats = () => ({
    best: clamp(Math.floor(best), 0, 5000000), combo: clamp(bestCombo, 0, 10000), games: clamp(games, 0, 1000000), stars: clamp(starSum(), 0, 90)
  });
  // Firebase kennt nur E-Mail-Konten. Die Adresse ist erfunden und hängt an der Kennung, nicht am Namen.
  const mail = uid => uid.toLowerCase() + '@spieler.sungrazer.example.com';
  const LOST = 'Keine Verbindung zum Server. Prüfe dein Internet und versuch es noch einmal.';

  async function register(name, keep = { secs: 0, visits: [], inv: '' }) { // keep: Spielzeiten, die beim Passwortwechsel mitkommen
    const key = name.toLowerCase();
    try {
      await auth.authStateReady();
      const user = auth.currentUser || (await FB.signInAnonymously(auth)).user;
      const old = await FB.getDoc(player(user.uid));
      if (old.exists()) { adopt(user.uid, old.data()); store.set('name', old.data().name); beat(true); return ''; } // war auf diesem Gerät schon angemeldet
      if ((await FB.getDoc(nameDoc(key))).exists()) return 'Der Name ist schon vergeben. Probier einen anderen.';
      const now = Date.now(), data = { name, key, created: FB.serverTimestamp(), last: FB.serverTimestamp(), ...stats(), secs: keep.secs, visits: [...keep.visits, { a: now, b: now }].slice(-60) };
      const by = keep.inv || (inviter() !== key ? inviter() : '');
      const go = async extra => { const w = FB.writeBatch(db); w.set(nameDoc(key), { uid: user.uid }); w.set(player(user.uid), { ...data, ...extra }); await w.commit(); };
      if (by) try { await go({ inv: by }); inv = by; } catch (e) { if (!/permission-denied/.test(e.code)) throw e; await go({}); } // alte Regeln kennen "inv" noch nicht
      else await go({});
      me = user.uid; visits = data.visits; secs = data.secs; lastBeat = now; changed(true);
      return '';
    } catch (e) {
      console.warn('Anmeldung:', e.code || e);
      const c = String(e.code || '');
      if (/operation-not-allowed|admin-restricted/.test(c)) return 'Die Anmeldung ist in Firebase noch nicht eingeschaltet (Anbieter „Anonym“).';
      if (/permission-denied/.test(c)) return 'Der Server hat abgelehnt. Entweder war jemand mit dem Namen schneller, oder die Firestore-Regeln fehlen noch.';
      if (/too-many|quota|exhausted/.test(c)) return 'Gerade melden sich zu viele an. Versuch es später noch einmal.';
      if (/api-key|configuration|not-found/.test(c)) return 'Firebase ist noch nicht fertig eingerichtet. Prüfe config.js und ob die Datenbank angelegt ist.';
      return LOST;
    }
  }
  async function login(name, pw) {
    const key = name.toLowerCase();
    for (let i = 0; i < 50 && resuming; i++) await new Promise(f => setTimeout(f, 100));
    moving = true;
    try {
      await auth.authStateReady();
      const nd = await FB.getDoc(nameDoc(key));
      if (!nd.exists()) return 'Diesen Namen gibt es noch nicht.';
      const uid = nd.data().uid;
      if (me) await beat(true);
      try { await FB.signInWithEmailAndPassword(auth, mail(uid), pw); }
      catch (e) { // Handy-Tastaturen hängen gern ein Leerzeichen an
        if (pw.trim() === pw || !/credential|password/.test(e.code)) throw e;
        await FB.signInWithEmailAndPassword(auth, mail(uid), pw.trim());
      }
      const d = await FB.getDoc(player(uid));
      if (!d.exists()) return 'Dieses Konto wurde gelöscht.';
      if (getName() && getName().toLowerCase() !== key) { resetLocal(); forgetSent(); } // fremden Spielstand nicht vermischen
      adopt(uid, d.data()); store.set('name', d.data().name); beat(true);
      return '';
    } catch (e) {
      console.warn('Anmeldung:', e.code || e);
      const c = String(e.code || '');
      if (/credential|password|user-not|invalid-email/.test(c)) return 'Das hat nicht gepasst. Tippe auf „Anzeigen“ und prüfe das Passwort. Hilft das nicht, leg auf dem Gerät, auf dem du noch angemeldet bist, im Profil ein neues fest.';
      if (/permission-denied/.test(c)) return 'Die neuen Firestore-Regeln sind noch nicht veröffentlicht.';
      if (/too-many/.test(c)) return 'Zu viele Versuche. Warte ein paar Minuten.';
      if (/not-allowed/.test(c)) return 'In Firebase ist „E-Mail/Passwort“ noch nicht eingeschaltet.';
      return LOST;
    } finally { moving = false; }
  }
  const hasPassword = () => !!(auth.currentUser && !auth.currentUser.isAnonymous);
  async function setPassword(pw) {
    try {
      await auth.authStateReady();
      if (!me || !auth.currentUser) return LOST;
      await FB.linkWithCredential(auth.currentUser, FB.EmailAuthProvider.credential(mail(me), pw));
      return '';
    } catch (e) {
      console.warn('Passwort:', e.code || e);
      const c = String(e.code || '');
      if (/weak|password-does-not/.test(c)) return 'Das Passwort ist zu schwach. Nimm ein längeres.';
      if (/not-allowed/.test(c)) return 'In Firebase ist „E-Mail/Passwort“ noch nicht eingeschaltet.';
      if (/already/.test(c)) return 'Für dieses Konto gibt es schon ein Passwort.';
      return LOST;
    }
  }
  // Firebase verlangt zum Ändern das alte Passwort. Wer es vergessen hat, zieht deshalb mit Name und
  // Spielstand auf ein frisches Konto um. Das darf nur, wer hier noch angemeldet ist.
  async function changePassword(pw) {
    const old = me, name = getName();
    if (!old) return LOST;
    for (let i = 0; i < 50 && busy; i++) await new Promise(f => setTimeout(f, 100));
    moving = true;
    try {
      const d = await FB.getDoc(player(old)); if (!d.exists()) return LOST;
      pull(d.data(), true); // neuesten Stand sichern
      const keep = { secs, visits: visits.slice(), inv }, boards = [WORLD, 'd' + dayNo()], crews = myCrews(), runs = [];
      for (const b of boards) { const e = await mine(b).catch(() => null); if (e) runs.push([b, { score: e.score, combo: e.combo, seed: e.seed, rec: e.rec }]); }
      const wipe = async more => { const w = FB.writeBatch(db); w.delete(player(old)); w.delete(nameDoc(name.toLowerCase())); if (more) { for (const [b] of runs) w.delete(entry(b, old)); for (const k of crews) w.delete(member(k, old)); if (inv) w.delete(FB.doc(db, 'invites', inv, 'friends', old)); } await w.commit(); };
      me = null;
      try { await wipe(true); } catch (e) { if (!/permission-denied/.test(e.code)) throw e; await wipe(false); }
      await FB.signOut(auth);
      const bad = await register(name, keep); if (bad) return bad + ' Dein Spielstand ist auf diesem Gerät sicher. Lade die Seite neu und melde dich mit deinem Namen wieder an.';
      for (const k of crews) await crewJoin(k).catch(() => {});
      forgetSent(); for (const [b, e] of runs) submit(b, e);
      invSent = -1;
      return await setPassword(pw);
    } catch (e) { console.warn('Passwort:', e.code || e); if (!me && auth.currentUser && auth.currentUser.uid === old) me = old; return LOST; }
    finally { moving = false; }
  }
  // Stand vom Server mit dem auf diesem Gerät zusammenführen
  function pull(d, keep) {
    best = Math.max(best, d.best || 0); bestCombo = Math.max(bestCombo, d.combo || 0); games = Math.max(games, d.games || 0);
    if (d.save) mergeSave(d.save, keep); else saveAll();
    visits = Array.isArray(d.visits) ? d.visits : []; secs = d.secs || 0; inv = d.inv || '';
  }
  function adopt(uid, d) { me = uid; pull(d, games > 0 && getName() === d.name); lastBeat = Date.now(); }
  let resuming = null;
  const resume = () => me || moving || !getName() ? Promise.resolve() : resuming || (resuming = comeBack().finally(() => { resuming = null; }));
  async function comeBack() { // Wiederkehrer: Konto prüfen und Besuch eintragen. Klappt es ohne Netz nicht, versucht es der nächste Takt wieder
    try {
      await auth.authStateReady();
      const u = auth.currentUser, d = u && await FB.getDoc(player(u.uid));
      if (moving) return;
      if (!u || !d.exists()) return forget();
      adopt(u.uid, d.data()); await beat(true); if (mode === 'start') enterGame(); onOnline();
    } catch (e) { console.warn('Verbindung:', e.code || e); state = { t: state.t, bad: 'net' }; } // offline einfach weiterspielen
  }
  function forget() { // Konto gelöscht oder Browserdaten weg: neu nach dem Namen fragen, aber nie mitten in einer Runde
    const pw = hasPassword();
    me = null; try { localStorage.removeItem('sonnengier.name'); } catch { /* egal */ }
    const wait = setInterval(() => { if (mode === 'play' || mode === 'dying' || mode === 'won') return; clearInterval(wait); if (pw) showGate('Dein Passwort wurde geändert oder dein Konto gelöscht. Melde dich bitte neu an.', true); else showGate('Dein Konto gibt es auf dem Server nicht mehr. Wähle bitte einen Namen.'); }, 500);
  }
  /* ---------- Abgleich zwischen Geräten ----------
     Immer lesen, zusammenführen, schreiben, und zwar als Transaktion: Hat ein anderes Gerät dazwischen gespeichert,
     fängt Firebase von vorn an. So kann kein alter Stand einen neueren überschreiben. */
  async function sync(id) {
    const before = exportSave(), stop = new Error('Abbruch'); let gone = false;
    const go = withSave => FB.runTransaction(db, async tx => {
      const d = await tx.get(player(id)); if (me !== id) throw stop;
      if (!d.exists()) { gone = true; throw stop; }
      pull(d.data(), true);
      const now = Date.now(), v = visits[visits.length - 1];
      if (!v || now - v.b > PAUSE) visits.push({ a: now, b: now });
      else { v.b = Math.max(v.b, now); secs += Math.round(clamp(now - lastBeat, 0, 90000) / 1000); }
      visits = visits.slice(-60);
      tx.update(player(id), { last: FB.serverTimestamp(), ...stats(), secs, visits, ...(withSave ? { save: exportSave() } : {}) });
    });
    let bad = '';
    try { await go(true); }
    catch (e) { if (e !== stop) { if (!/permission-denied/.test(e.code)) throw e; await go(false); bad = 'rules'; } } // wenigstens Bestwert und Anwesenheit
    if (me !== id) return;
    if (gone) return forget();
    lastBeat = Date.now(); state = bad ? { t: state.t, bad } : { t: lastBeat, bad };
    if (exportSave() !== before) onSync();
    if (inv && invSent < FRIEND_RUNS && games !== invSent) { const n = games; await FB.setDoc(FB.doc(db, 'invites', inv, 'friends', id), { name: getName(), games: Math.min(n, 1000000), at: FB.serverTimestamp() }).then(() => { invSent = n; }, () => {}); }
  }
  function beat(force) {
    if (!me) return resume();
    if (document.hidden && !force) return Promise.resolve();
    if (busy) { if (force) again = true; return busy; }
    clearTimeout(soon); soon = 0;
    busy = Promise.race([sync(me), new Promise((_, no) => setTimeout(() => no(new Error('Zeit abgelaufen')), 20000))]) // Handys frieren Anfragen im Hintergrund ein
      .catch(e => { console.warn('Abgleich:', e.code || e); state = { t: state.t, bad: /permission-denied/.test(e.code) ? 'rules' : 'net' }; })
      .finally(() => { busy = null; if (again) { again = false; return beat(true); } });
    return busy;
  }
  // now: gleich senden (Kauf, Rekord, Crew). Sonst nach einer Runde höchstens alle 15 Sekunden.
  function changed(now) {
    const t = Date.now(), at = t + (now ? 1500 : Math.max(1500, 15000 - (t - lastBeat)));
    if (soon && soonAt <= at) return;
    clearTimeout(soon); soonAt = at; soon = setTimeout(() => { soon = 0; beat(true); }, at - t);
  }

  /* ---------- Ranglisten, Duelle, Crews, Einladungen ---------- */
  const entry = (b, u) => FB.doc(db, 'boards', b, 'entries', u), entries = b => FB.collection(db, 'boards', b, 'entries');
  const member = (k, u) => FB.doc(db, 'crews', k, 'members', u);
  const rows = s => s.docs.map(d => ({ id: d.id, ...d.data() }));
  const pack = e => ({ name: getName(), score: e.score, combo: e.combo, seed: e.seed, rec: e.rec, v: SIM, c: look.comet, t: look.trail, at: FB.serverTimestamp() });
  const put = (b, e) => FB.setDoc(entry(b, me), pack(e));
  const mine = async b => { const d = await FB.getDoc(entry(b, me)); return d.exists() ? d.data() : null; };
  const crewJoin = k => FB.setDoc(member(k, me), { name: getName(), at: FB.serverTimestamp() });
  online = {
    register, login, setPassword, changePassword, hasPassword, changed, put, mine, crewJoin,
    ready: () => !!me, state: () => state, syncNow: () => beat(true),
    top: async (b, n) => rows(await FB.getDocs(FB.query(entries(b), FB.orderBy('score', 'desc'), FB.limit(n)))),
    above: async (b, score) => (await FB.getCount(FB.query(entries(b), FB.where('score', '>', score)))).data().count,
    scores: async (b, ids) => { const all = []; for (let i = 0; i < ids.length; i += 30) all.push(...rows(await FB.getDocs(FB.query(entries(b), FB.where(FB.documentId(), 'in', ids.slice(i, i + 30)))))); return all; },
    withdraw: async bs => { const w = FB.writeBatch(db); for (const b of bs) w.delete(entry(b, me)); await w.commit(); },
    duelNew: (id, e) => FB.setDoc(FB.doc(db, 'boards', id), { uid: me, ...pack(e) }),
    duelGet: async id => { const d = await FB.getDoc(FB.doc(db, 'boards', id)); return d.exists() ? d.data() : null; },
    crewGet: async k => { const d = await FB.getDoc(FB.doc(db, 'crews', k)); return d.exists() ? d.data() : null; },
    crewNew: async (k, name) => { const w = FB.writeBatch(db); w.set(FB.doc(db, 'crews', k), { name, owner: me, at: FB.serverTimestamp() }); w.set(member(k, me), { name: getName(), at: FB.serverTimestamp() }); await w.commit(); },
    crewLeave: k => FB.deleteDoc(member(k, me)),
    crewMembers: async k => rows(await FB.getDocs(FB.query(FB.collection(db, 'crews', k, 'members'), FB.limit(90)))),
    friends: async () => rows(await FB.getDocs(FB.query(FB.collection(db, 'invites', getName().toLowerCase(), 'friends'), FB.limit(50))))
  };
  setInterval(() => beat(), BEAT);
  const fresh = gap => { if (Date.now() - lastBeat > gap) beat(); };
  document.addEventListener('visibilitychange', () => { if (!document.hidden) fresh(3000); else if (soon) beat(true); }); // im Hintergrund nur, wenn noch etwas offen ist
  addEventListener('focus', () => fresh(3000)); addEventListener('pageshow', () => fresh(3000)); addEventListener('online', () => beat());
  addEventListener('pointerdown', () => { if (mode !== 'play') fresh(10000); });
  if (getName()) resume();
})();
