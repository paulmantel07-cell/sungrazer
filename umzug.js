'use strict';
/* Läuft nur auf der alten Adresse. Sobald die neue Seite online ist, zieht das Spiel dorthin um.
   Das neue Gerät-Gedächtnis ist leer, deshalb braucht jeder Spieler Name und Passwort zum Mitnehmen. */
let moveOn = null;
(async () => {
  const NEU = 'https://sungrazer-game.web.app/';
  const nap = ms => new Promise(f => setTimeout(f, ms));
  try { // gehört die neue Adresse wirklich uns und ist sie schon online?
    const r = await fetch(NEU + 'umzug.json', { cache: 'no-store' });
    if (!r.ok || (await r.json()).projekt !== CFG.firebase.projectId) return;
  } catch { return; }
  const target = () => {
    const q = new URLSearchParams(link || {}).toString();
    return NEU + (q ? '?' + q : '') + (getName() ? '#n=' + getName() : '');
  };
  const go = async () => {
    await online.syncNow();
    if (!online.ready() || online.state().bad) return tell('Noch nicht umgezogen', 'Dein Spielstand ließ sich gerade nicht sichern. Prüfe dein Internet und lade die Seite dann neu.');
    location.href = target();
  };
  for (;;) {
    if (!getName()) { if (mode === 'gate' && !$('gname').value) return location.replace(target()); }
    else if (mode === 'start' && online && online.ready()) break;
    await nap(400);
  }
  const pw = online.hasPassword();
  const yes = await ask({
    t: 'Sungrazer ist umgezogen',
    p: pw ? 'Melde dich auf der neuen Seite mit deinem Passwort an, dann ist dein Spielstand wieder da. Passwort vergessen? Tippe auf „Später“ und ändere es im Profil.'
      : 'Damit dein Spielstand mitkommt, legst du jetzt ein Passwort fest. Danach geht es auf der neuen Seite weiter.',
    yes: pw ? 'Zur neuen Seite' : 'Passwort festlegen', no: 'Später'
  });
  if (!yes) return showMenu();
  if (online.hasPassword()) return go();
  moveOn = go; showProfile(); $('ppw').focus();
})();
