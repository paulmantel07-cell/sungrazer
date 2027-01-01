'use strict';
/* Meldet den Spieler an und schickt Anwesenheit und Ergebnisse an Firebase.
   Benutzt best, bestCombo, games, starSum() usw. aus index.html. */
(() => {
  const app = FB.initializeApp(CFG.firebase);
  const auth = FB.initializeAuth(app, { persistence: [FB.indexedDBLocalPersistence, FB.browserLocalPersistence] });
  const db = FB.getFirestore(app);
  const BEAT = 60000, PAUSE = 5 * 60000; // Lebenszeichen je Minute, neuer Besuch nach 5 Minuten Pause
  let me = null, visits = [], secs = 0, lastBeat = 0, busy = false, dirty = false, soon = 0;

  const player = uid => FB.doc(db, 'players', uid), nameDoc = key => FB.doc(db, 'names', key);
  const stats = () => ({
    best: clamp(Math.floor(best), 0, 5000000), combo: clamp(bestCombo, 0, 10000), games: clamp(games, 0, 1000000), stars: clamp(starSum(), 0, 90)
  });
  const LOST = 'Keine Verbindung zum Server. Prüfe dein Internet und versuch es noch einmal.';

  async function register(name) {
    const key = name.toLowerCase();
    try {
      await auth.authStateReady();
      const user = auth.currentUser || (await FB.signInAnonymously(auth)).user;
      const old = await FB.getDoc(player(user.uid));
      if (old.exists()) { adopt(user.uid, old.data()); store.set('name', old.data().name); return ''; } // war auf diesem Gerät schon angemeldet
      if ((await FB.getDoc(nameDoc(key))).exists()) return 'Der Name ist schon vergeben. Probier einen anderen.';
      const now = Date.now(), data = { name, key, created: FB.serverTimestamp(), last: FB.serverTimestamp(), ...stats(), secs: 0, visits: [{ a: now, b: now }] };
      const w = FB.writeBatch(db); w.set(nameDoc(key), { uid: user.uid }); w.set(player(user.uid), data); await w.commit();
      me = user.uid; visits = data.visits; secs = 0; lastBeat = now; dirty = false;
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
  function adopt(uid, d) {
    me = uid; visits = (d.visits || []).slice(-59); secs = d.secs || 0;
    best = Math.max(best, d.best || 0); bestCombo = Math.max(bestCombo, d.combo || 0); games = Math.max(games, d.games || 0);
    store.set('best', best); store.set('combo', bestCombo); store.set('games', games);
    const now = Date.now(), v = visits[visits.length - 1];
    if (!v || now - v.b > PAUSE) visits.push({ a: now, b: now });
    lastBeat = now;
  }
  async function resume() { // Wiederkehrer: Konto prüfen und Besuch eintragen
    try {
      await auth.authStateReady();
      const u = auth.currentUser, d = u && await FB.getDoc(player(u.uid));
      if (!u || !d.exists()) return forget();
      adopt(u.uid, d.data()); beat(true);
    } catch (e) { console.warn('Verbindung:', e.code || e); } // offline einfach weiterspielen
  }
  function forget() { // Konto gelöscht oder Browserdaten weg: neu nach dem Namen fragen, aber nie mitten in einer Runde
    me = null; try { localStorage.removeItem('sonnengier.name'); } catch { /* egal */ }
    const wait = setInterval(() => { if (mode === 'play' || mode === 'dying' || mode === 'won') return; clearInterval(wait); showGate('Dein Konto gibt es auf dem Server nicht mehr. Wähle bitte einen Namen.'); }, 500);
  }
  async function beat(force) {
    if (!me || busy || (document.hidden && !force)) return;
    busy = true; dirty = false;
    const now = Date.now(); let v = visits[visits.length - 1];
    if (!v || now - v.b > PAUSE) { v = { a: now, b: now }; visits.push(v); } else { secs += Math.round(clamp(now - lastBeat, 0, 90000) / 1000); v.b = now; }
    lastBeat = now; visits = visits.slice(-60);
    try { await FB.updateDoc(player(me), { last: FB.serverTimestamp(), ...stats(), secs, visits }); }
    catch (e) { console.warn('Senden:', e.code || e); dirty = true; if (/not-found/.test(e.code)) forget(); else if (/permission-denied/.test(e.code)) { const d = await FB.getDoc(player(me)).catch(() => null); if (d && !d.exists()) forget(); } }
    busy = false;
  }
  online = {
    register,
    changed(now) { dirty = true; if (now && !soon) soon = setTimeout(() => { soon = 0; beat(true); }, 1500); } // neuer Rekord: gleich senden
  };
  setInterval(beat, BEAT);
  document.addEventListener('visibilitychange', () => { if (!me) return; if (document.hidden) beat(true); else if (Date.now() - lastBeat > 20000) beat(); });
  if (getName()) resume();
})();
