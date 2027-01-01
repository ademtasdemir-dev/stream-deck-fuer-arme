'use strict';
// Oberfläche der Einstellungen im Stil von LAGZERO Pad Studio. Baut nichts nach: Alle Felder, Listen und das Speichern kommen
// aus settings.html, hier werden sie nur anders angeordnet, mit Bildern versehen und erklärt. Die alte Ansicht gibt es mit
// localStorage.setItem('ansicht', 'klassisch') (so laufen auch die Tests des Originals weiter).
(() => {
  const root = document.documentElement;
  if (!root.classList.contains('studio')) return;
  const $id = (x) => document.getElementById(x);
  const D = window.StudioDaten || { w: {} };
  const lang = () => { const l = window.PhoneBoxI18n?.getLang?.() || 'en'; return l === 'de' || l === 'tr' ? l : 'en'; };
  const L = (o) => o[lang()] || o.en;
  const X = {
    tabs: [
      ['pages', '#pages', { de: 'Belegung', en: 'Layout', tr: 'Yerleşim' }], ['shortcuts', '#shortcuts', { de: 'Tasten', en: 'Keys', tr: 'Tuşlar' }],
      ['rules', '#rules', { de: 'Automatik', en: 'Automation', tr: 'Otomasyon' }], ['device', '#s/device/display', { de: 'Anzeige', en: 'Display', tr: 'Ekran' }],
      ['data', '#s/data/weather', { de: 'Inhalte', en: 'Content', tr: 'İçerik' }], ['connections', '#s/connections/obs', { de: 'Verbindungen', en: 'Connections', tr: 'Bağlantılar' }],
      ['ai', '#s/ai/quotas', { de: 'KI', en: 'AI', tr: 'YZ' }], ['system', '#s/system/conn', { de: 'Einstellungen', en: 'Settings', tr: 'Ayarlar' }], ['guide', '#guide', { de: 'Hilfe', en: 'Help', tr: 'Yardım' }]],
    klein: { de: 'FÜR ARME', en: 'FÜR ARME', tr: 'FÜR ARME' },
    gespeichert: { de: 'Alles gespeichert.', en: 'Everything is saved.', tr: 'Her şey kaydedildi.' }, offen: { de: 'Noch nicht gespeichert. Erst mit „Speichern“ kommt es auf das Gerät.', en: 'Not saved yet. Save to send it to the device.', tr: 'Henüz kaydedilmedi. Cihaza göndermek için kaydedin.' },
    waehl: { de: 'Wähl aus, was du einstellen willst.', en: 'Pick what you want to set up.', tr: 'Ayarlamak istediğinizi seçin.' }, pal: { de: 'Anklicken oder auf das Gerät ziehen.', en: 'Click, or drag onto the device.', tr: 'Tıklayın veya cihaza sürükleyin.' },
    zeigt: { de: 'Das siehst du', en: 'What it shows', tr: 'Ne gösterir' }, tipp: { de: 'Das passiert beim Antippen', en: 'When you tap it', tr: 'Dokununca' }, live: { de: 'Live', en: 'Live', tr: 'Canlı' }, echt: { de: 'So sieht es gerade aus. Ändere etwas, dann siehst du es hier sofort.', en: 'This is how it looks now. Change something and see it here at once.', tr: 'Şu an böyle görünüyor. Bir şeyi değiştirin, burada hemen görün.' },
    neu: { de: 'Neue Seite', en: 'New page', tr: 'Yeni sayfa' }, kopie: { de: 'Seite kopieren', en: 'Duplicate page', tr: 'Sayfayı kopyala' }, weg: { de: 'Seite löschen', en: 'Delete page', tr: 'Sayfayı sil' },
  };
  const GRUPPEN = {
    tasten: ['#5ba7ff', { de: 'Tasten und Steuern', en: 'Keys and control', tr: 'Tuşlar ve kontrol' }], musik: ['#35d07f', { de: 'Musik und Ton', en: 'Music and sound', tr: 'Müzik ve ses' }], pc: ['#ff5a64', { de: 'Dein PC', en: 'Your PC', tr: 'Bilgisayar' }],
    spiele: ['#ff7ac6', { de: 'Spiele', en: 'Games', tr: 'Oyunlar' }], chat: ['#a98bff', { de: 'Chat und Besprechung', en: 'Chat and meetings', tr: 'Sohbet ve toplantı' }], obs: ['#ff7b47', { de: 'Aufnehmen mit OBS', en: 'Recording with OBS', tr: 'OBS ile kayıt' }],
    zeit: ['#ffb547', { de: 'Uhr und Termine', en: 'Clock and calendar', tr: 'Saat ve takvim' }], wetter: ['#4fd1e0', { de: 'Wetter', en: 'Weather', tr: 'Hava durumu' }], alltag: ['#ffd84a', { de: 'Notizen und Alltag', en: 'Notes and daily life', tr: 'Notlar ve günlük' }],
    geraet: ['#4fd1e0', { de: 'Handy und Tablet', en: 'Phone and tablet', tr: 'Telefon ve tablet' }], haus: ['#35d07f', { de: 'Zuhause', en: 'Home', tr: 'Ev' }], web: ['#5ba7ff', { de: 'Nachrichten und Web', en: 'News and web', tr: 'Haberler ve web' }], ki: ['#a98bff', { de: 'KI und Entwickeln', en: 'AI and development', tr: 'YZ ve geliştirme' }],
  };
  const ORDNUNG = Object.keys(GRUPPEN);
  const B = '#5ba7ff', G = '#35d07f', R = '#ff5a64', O = '#ffb547', P = '#a98bff', C = '#4fd1e0';
  // Kennung der Einstellung: [Icon, Farbe, Erklärung deutsch, englisch]
  const KARTEN = {
    appearance: ['palette', P, 'Farben, Rundungen und Hintergrund der Anzeige.', 'Colours, corners and background of the panel.'], control: ['sliders-vertical', B, 'Apps, Makros, Sounds und Mixer für die Steuer-Widgets.', 'Apps, macros, sounds and mixers for the control widgets.'],
    weather: ['cloud-sun', C, 'Deine Stadt und die Einheiten.', 'Your city and units.'], ping: ['signal', G, 'Welche Adresse für den Ping gemessen wird.', 'The address used to measure ping.'], stocks: ['trending-up', G, 'Deine Liste mit Aktien.', 'Your watchlist.'], calendars: ['calendar', R, 'Kalender von Google, Outlook oder iCloud einbinden.', 'Add Google, Outlook or iCloud calendars.'],
    photos: ['image', O, 'Ordner für den Fotorahmen.', 'The folder for the photo frame.'], feeds: ['newspaper', B, 'RSS-Adressen für die Schlagzeilen.', 'RSS addresses for the headlines.'], mediaArtwork: ['music', G, 'Welche Programme als Musik-Player zählen.', 'Which programs count as music players.'], camera: ['video', R, 'IP-Kameras im Netzwerk.', 'IP cameras on your network.'],
    console: ['app-window', B, 'Eigene Tasten für jedes Programm.', 'Keys of their own for each program.'], ha: ['house', C, 'Licht, Schalter und Sensoren zu Hause.', 'Lights, switches and sensors at home.'], mqtt: ['radio-tower', P, 'Werte und Schalter über MQTT.', 'Values and switches over MQTT.'], discord: ['headphones', P, 'Sprachkanal, stumm und Nachrichten.', 'Voice channel, mute and messages.'],
    steam: ['gamepad-2', B, 'Freunde und was sie spielen.', 'Friends and what they play.'], slack: ['message-square', P, 'Ungelesene Nachrichten.', 'Unread messages.'], 'microsoft-to-do': ['circle-check', B, 'Aufgaben aus Microsoft To Do.', 'Tasks from Microsoft To Do.'], trello: ['notebook-pen', B, 'Karten aus Trello.', 'Cards from Trello.'], jira: ['notebook-pen', B, 'Vorgänge aus Jira.', 'Issues from Jira.'],
    linear: ['notebook-pen', P, 'Aufgaben aus Linear.', 'Issues from Linear.'], todoist: ['circle-check', R, 'Aufgaben aus Todoist.', 'Tasks from Todoist.'], gitea: ['coffee', G, 'Dein eigener Git-Server.', 'Your own Git server.'], mail: ['mail', O, 'Ungelesene Mails zählen und anzeigen.', 'Count and show unread mail.'], klipper: ['printer', O, '3D-Drucker mit Klipper.', '3D printers with Klipper.'], bambu: ['printer', G, '3D-Drucker von Bambu Lab.', '3D printers by Bambu Lab.'],
    octoprint: ['printer', C, '3D-Drucker mit OctoPrint.', '3D printers with OctoPrint.'], truenas: ['hard-drive', B, 'Zustand und Platz auf deinem NAS.', 'Health and space of your NAS.'], websites: ['globe', G, 'Prüft, ob deine Websites laufen.', 'Checks that your websites are up.'], jellyfin: ['clapperboard', P, 'Dein Film- und Serienserver.', 'Your film and series server.'], isp: ['globe', C, 'Daten deines Routers (bisher nur Freebox).', 'Your router (Freebox only so far).'],
    lights: ['lightbulb', O, 'Lampen von Elgato und Hue, PC-Beleuchtung über OpenRGB.', 'Elgato and Hue lamps, PC lighting through OpenRGB.'], computerTime: ['hourglass', O, 'Misst, wie lange du welches Programm nutzt.', 'Measures how long you use each program.'], obs: ['video', R, 'Szenen, Aufnahme und Stream steuern.', 'Control scenes, recording and streaming.'],
    phoneMic: ['mic', R, 'Das Handy wird zum Mikrofon für den PC.', 'Use the phone as a microphone for the PC.'], night: ['moon', P, 'Wann die Anzeige nachts dunkel wird.', 'When the panel dims at night.'], display: ['tv', B, 'Schrift, Größe, Ausrichtung und Verhalten.', 'Font, size, orientation and behaviour.'], oled: ['sun', O, 'Schont OLED-Displays bei Dauerbetrieb.', 'Protects OLED screens that are always on.'], pageSwitch: ['folders', B, 'Wischen, automatisches Blättern und Rückkehr.', 'Swiping, automatic paging and return.'],
    kiosk: ['lock', R, 'Sperrt das Gerät auf diese App.', 'Locks the device to this app.'], battery: ['battery', G, 'Hält den Akku im gesunden Bereich.', 'Keeps the battery in a healthy range.'], deviceBatteries: ['headphones', G, 'Akkustand von Headset, Maus und Tastatur.', 'Battery of headset, mouse and keyboard.'], bridge: ['smartphone', C, 'Verbindung zu Funktionen des Handys.', 'Link to features of the phone.'], computerNotifications: ['bell', O, 'Windows-Meldungen auf dem Gerät zeigen.', 'Show Windows notifications on the device.'],
    approvals: ['circle-check', G, 'KI-Anfragen direkt am Gerät erlauben oder ablehnen.', 'Allow or deny AI requests on the device.'], quotas: ['chart-column', P, 'Welche KI-Limits angezeigt werden.', 'Which AI limits are shown.'], github: ['github', B, 'Pull Requests und Benachrichtigungen.', 'Pull requests and notifications.'], llamaswap: ['bot', O, 'Lokale Modelle mit llama-swap.', 'Local models with llama-swap.'], basalt: ['bot', R, 'Lokale Basalt-KI.', 'The local Basalt engine.'], hermes: ['bot', C, 'Hermes-Agenten.', 'Hermes agents.'],
    conn: ['plug', G, 'Kabelverbindung und App auf dem Gerät.', 'Cable connection and the app on the device.'], phones: ['smartphone', B, 'Welche Geräte zugreifen dürfen.', 'Which devices may connect.'], wifi: ['radio-tower', C, 'Ohne Kabel verbinden, per QR-Code.', 'Connect without a cable, by QR code.'], plugins: ['puzzle', P, 'Zusätzliche Widgets einbauen.', 'Add more widgets.'], translations: ['globe', O, 'Texte der Oberfläche selbst ändern.', 'Change the words of the interface.'], localPort: ['settings', B, 'Adresse dieser Seite am PC.', 'The address of this page on the PC.'], updates: ['download', G, 'Nach neuen Versionen suchen.', 'Look for new versions.'],
  };
  const ABSCHNITTE = {
    shortcuts: ['keyboard', B, { de: 'Klick links eine Taste an und stell rechts ein, was sie am PC macht. Ziehen ändert die Reihenfolge.', en: 'Click a key and set below what it does on the PC. Drag to reorder.', tr: 'Bir tuşa tıklayın ve aşağıda ne yapacağını seçin.' }],
    rules: ['zap', O, { de: 'Das Gerät reagiert von selbst: Musik läuft, dann kommt die Musikseite.', en: 'The device reacts by itself: music plays, the music page appears.', tr: 'Cihaz kendiliğinden tepki verir.' }],
    webhooks: ['radio-tower', P, { de: 'Skripte und andere Programme können Werte auf das Gerät schicken.', en: 'Scripts and other programs can send values to the device.', tr: 'Betikler cihaza değer gönderebilir.' }],
    general: ['settings', B, { de: 'Alle Einstellungen untereinander.', en: 'All settings on one page.', tr: 'Tüm ayarlar tek sayfada.' }], advanced: ['wrench', R, { de: 'Nur anfassen, wenn du weißt, was du tust.', en: 'Only change this if you know what you are doing.', tr: 'Yalnızca ne yaptığınızı biliyorsanız değiştirin.' }],
  };
  // das Wichtigste zuerst in der Liste rechts
  const ZUERST = ['display', 'pageSwitch', 'night', 'oled', 'kiosk', 'battery', 'conn', 'wifi', 'phones', 'updates', 'appearance', 'control', 'obs', 'discord', 'steam', 'lights', 'ha', 'mail', 'quotas', 'approvals', 'github', 'weather', 'calendars', 'mediaArtwork', 'photos', 'feeds'];
  const KI = ['bot', P, 'Zeigt, ob diese KI gerade arbeitet oder wartet.', 'Shows whether this AI is working or waiting.'];
  const karte = (slug) => KARTEN[slug] || KI;
  const farbig = (el, farbe) => { el.style.setProperty('--c', farbe); return el; };
  const kachel = (ic, farbe) => farbig(h('span', { class: 'st-i', 'aria-hidden': 'true' }, icon(ic)), farbe);
  const wInfo = (type) => { const w = D.w[type]; return w ? { gruppe: w[0], icon: w[1], was: w[2], tipp: w[3], farbe: GRUPPEN[w[0]][0] } : null; };
  const wKachel = (type) => { const w = wInfo(type); return w ? kachel(w.icon, w.farbe) : kachel('puzzle', P); };
  const bildUrl = (type) => `../panel/bilder/${type}.webp`;
  function bild(type, eager) { const i = h('img', { src: bildUrl(type), alt: '', loading: eager ? 'eager' : 'lazy', decoding: 'async' }); i.onerror = () => i.remove(); return i; }
  const wrap = (name, after, before) => { const orig = window[name]; if (typeof orig !== 'function') return; window[name] = function (...a) { before?.(...a); const r = orig.apply(this, a); after?.(...a); return r; }; };

  // ---- Kopf, Reiter und Fußleiste
  const h1 = document.querySelector('#hdr h1');
  const tabs = h('nav', { id: 'stTabs' });
  h1.after(tabs);
  const stand = h('div', { class: 'st-stand', role: 'status' });
  const fuss = h('div', { id: 'stFuss' }, stand, $id('restartBtn'), $id('revert'), $id('save'));
  document.body.append(fuss);
  document.querySelector('#hdr .dirty').hidden = true;
  const kopf = h('div', { id: 'stKopf' });
  document.querySelector('main').prepend(kopf);
  const navKopf = h('div', { id: 'stNavKopf' });
  $id('nav').prepend(navKopf);
  $id('nav').append(h('div', { id: 'stNavFuss' }, ...document.querySelectorAll('#hdr > .hdr-field')));
  tabs.addEventListener('click', (e) => {
    const a = e.target.closest('a');
    if (!a || e.ctrlKey || e.metaKey || e.shiftKey || e.button) return;
    e.preventDefault();
    if (location.hash !== a.hash) history.pushState(null, '', location.pathname + location.search + a.hash);
    route(); scrollTo(0, 0);
  });
  function standText() { const offen = $id('hdr').classList.contains('is-dirty'); fuss.classList.toggle('offen', offen); fuss.classList.toggle('is-dirty', offen); stand.textContent = L(offen ? X.offen : X.gespeichert); }
  new MutationObserver(standText).observe($id('hdr'), { attributes: true, attributeFilter: ['class'] });
  function texte() {
    h1.replaceChildren('STREAM', h('i', {}, '|'), 'DECK', h('small', {}, L(X.klein)));
    tabs.replaceChildren(...X.tabs.map(([id, href, name]) => h('a', { href, 'data-t': id }, L(name))));
    standText(); wo();
  }

  // ---- wo bin ich: Reiter, Überschrift, Liste rechts
  function wo() {
    const r = currentRoute(), id = !r.legacy ? (r.area === 'layout' ? 'pages' : r.area) : r.legacy;
    const bereich = !r.legacy && r.area !== 'layout' ? r.area : ['webhooks', 'general', 'advanced'].includes(id) ? 'system' : '';
    const body = document.body;
    body.dataset.st = bereich || id; body.classList.toggle('st-bereich', !!bereich);
    for (const a of tabs.children) { const an = a.dataset.t === (bereich || id); a.classList.toggle('on', an); if (an) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }
    for (const g of document.querySelectorAll('#idxList [data-area]')) g.classList.toggle('st-weg', g.dataset.area !== bereich && !(bereich === 'system' && g.dataset.area === 'more'));
    const tab = X.tabs.find((t) => t[0] === (bereich || id));
    navKopf.replaceChildren(h('b', {}, tab ? L(tab[2]) : ''), h('span', {}, L(X.waehl)));
    if (!r.legacy && bereich) {
      const c = cardBySlug(r.slug), k = karte(r.slug);
      kopf.replaceChildren(kachel(k[0], k[1]), h('div', {}, h('h2', {}, c ? cardTitle(c) : ''), h('p', {}, lang() === 'de' ? k[2] : k[3])));
    } else if (ABSCHNITTE[id]) { const a = ABSCHNITTE[id]; kopf.replaceChildren(kachel(a[0], a[1]), h('div', {}, h('h2', {}, t('s.nav.' + id)), h('p', {}, L(a[2])))); }
    regler();
  }
  wrap('route', wo);
  wrap('buildIndex', () => {
    for (const a of document.querySelectorAll('#nav a[data-slug]')) {
      const k = karte(a.dataset.slug), rang = ZUERST.indexOf(a.dataset.slug); a.style.order = rang < 0 ? 99 : rang; a.prepend(kachel(k[0], k[1]));
      a.querySelector('.nm')?.after(h('small', { class: 'st-erk' }, lang() === 'de' ? k[2] : k[3]));
    }
    for (const a of document.querySelectorAll('#nav a[data-section]')) { const s = ABSCHNITTE[a.dataset.section]; if (s) { const nm = a.querySelector('.nm'); a.prepend(kachel(s[0], s[1])); nm.append(h('small', { class: 'st-erk' }, L(s[2]))); } }
    wo();
  });
  wrap('refreshIndexStatus', () => { for (const s of document.querySelectorAll('#nav .st')) s.classList.toggle('an', s.textContent === t('s.idx.on')); });
  wrap('filterIndex', (q) => $id('nav').classList.toggle('sucht', !!(q || '').trim()));
  wrap('applyLanguageUi', () => { texte(); });

  // ---- Widgets: eigene Gruppen mit Farbe, Bild und Erklärung
  wrap('localizeCatalog', () => {
    if (!catalog.widgets.length) return;
    const rang = (w) => { const i = wInfo(w.type); return i ? ORDNUNG.indexOf(i.gruppe) : 99; }, platz = new Map(Object.keys(D.w).map((k, i) => [k, i]));
    for (const w of catalog.widgets) { const i = wInfo(w.type); if (i) w.category = L(GRUPPEN[i.gruppe][1]); }
    catalog.widgets.sort((a, b) => rang(a) - rang(b) || (platz.get(a.type) ?? 999) - (platz.get(b.type) ?? 999));
  });
  let zu; try { zu = new Set(JSON.parse(localStorage.getItem('st-zu') || '[]')); } catch (_) { zu = new Set(); }
  const gross = h('div', { id: 'stGross', hidden: true }); document.body.append(gross);
  function erklaerung(type, d) {
    const i = wInfo(type), de = lang() === 'de' && i;
    return h('dl', { class: 'st-was' },
      h('div', {}, kachel('eye', B), h('span', {}, h('dt', {}, L(X.zeigt)), h('dd', {}, de ? i.was : d.desc))),
      de ? h('div', {}, kachel('hand', O), h('span', {}, h('dt', {}, L(X.tipp)), h('dd', {}, i.tipp))) : null);
  }
  let grossTimer = 0;
  function zeigGross(el) {
    clearTimeout(grossTimer);
    grossTimer = setTimeout(() => {
      const d = catalog.widgets.find((w) => w.type === el.dataset.type); if (!d || !el.isConnected) return;
      gross.replaceChildren(bild(d.type, true), h('h4', {}, d.name), erklaerung(d.type, d)); gross.hidden = false;
      const r = el.getBoundingClientRect(), p = $id('palCard').getBoundingClientRect();
      gross.style.left = Math.max(12, p.left - 440 - 12) + 'px';
      gross.style.top = Math.min(innerHeight - gross.offsetHeight - 84, Math.max(84, r.top - 40)) + 'px';
    }, 280);
  }
  const wegGross = () => { clearTimeout(grossTimer); gross.hidden = true; };
  wrap('renderPalette', () => {
    const box = $id('palette'); if (!box) return; wegGross();
    for (const el of box.querySelectorAll('.pal')) {
      const type = el.dataset.type, i = wInfo(type); el.removeAttribute('title');
      el.prepend(h('span', { class: 'st-bild' }, D.w[type] ? bild(type) : null, wKachel(type)));
      if (i && lang() === 'de') { el.querySelector('small').replaceWith(h('small', {}, i.was), h('small', { class: 'st-tap' }, icon('hand'), i.tipp)); }
      el.addEventListener('mouseenter', () => zeigGross(el)); el.addEventListener('mouseleave', wegGross); el.addEventListener('dragstart', wegGross); el.addEventListener('focus', () => { if (el.matches(':focus-visible')) zeigGross(el); }); el.addEventListener('blur', wegGross);
    }
    const sucht = !!palQuery.trim();
    for (const kat of box.querySelectorAll('.pal-cat')) {
      const name = kat.textContent, teile = []; for (let n = kat.nextElementSibling; n && !n.classList.contains('pal-cat'); n = n.nextElementSibling) teile.push(n);
      const stell = () => { const z = zu.has(name) && !sucht; kat.classList.toggle('zu', z); kat.setAttribute('aria-expanded', String(!z)); for (const x of teile) x.classList.toggle('zu', z); };
      kat.append(h('small', {}, String(teile.length))); kat.setAttribute('role', 'button'); kat.tabIndex = 0;
      const um = () => { if (zu.has(name)) zu.delete(name); else zu.add(name); try { localStorage.setItem('st-zu', JSON.stringify([...zu])); } catch (_) {} stell(); };
      kat.onclick = um; kat.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); um(); } }; stell();
    }
  });

  // ---- Gerät: Tasten in der Farbe ihrer Gruppe
  wrap('renderCanvas', () => {
    const p = curPage(); if (!p) return;
    for (const el of document.querySelectorAll('#canvas .wb')) { const w = p.widgets[+el.dataset.i], i = w && wInfo(w.type); if (!i) continue; farbig(el, i.farbe); el.querySelector('.wb-ico').replaceChildren(icon(i.icon)); }
    queueLive();
  });
  wrap('renderPageEditor', () => {
    const bar = document.querySelector('#peHead .pe-bar'), akt = document.querySelector('#pageSettings .pe-actions'); if (!bar || !akt) return;
    const dup = akt.querySelectorAll('.btn.sm')[1], del = akt.querySelector('.danger');
    const knopf = (ic, text, tun, aus) => h('button', { type: 'button', class: 'icon-btn', title: text, 'aria-label': text, disabled: !!aus, onclick: tun }, icon(ic));
    const name = bar.querySelector('input[type=text]:not(.icon-input)');
    name.after(knopf('plus', L(X.neu), () => openTemplates(null)), knopf('folders', L(X.kopie), () => dup.click()), knopf('trash-2', L(X.weg), () => del.click(), del.disabled), h('span', { class: 'st-luft' }));
    const pk = document.querySelector('#palCard h3'); if (pk && !$id('stPalText')) pk.after(h('div', { id: 'stPalText' }, L(X.pal)));
  }, () => { const p = curPage(); if (p?.widgets?.length && !(selWidget >= 0 && selWidget < p.widgets.length)) selWidget = 0; });

  // ---- Erklärung mit Live-Bild: das echte Panel mit genau diesem einen Widget
  const info = h('div', { id: 'stInfo', class: 'card', hidden: true }); const liveBox = h('div', { class: 'st-live' }), infoText = h('div', {});
  info.append(liveBox, infoText); document.querySelector('.pages-layout').append(info);
  let liveFrame = null, liveDa = false, liveTimer = 0;
  const liveW = () => (cfg ? curPage()?.widgets?.[selWidget] : null);
  function passt(w) {
    if (!liveFrame) return; const ww = Math.min(w.w || 4, 12), hh = Math.min(w.h || 3, 6), cw = (780 - 28) / 12, ch = (360 - 27) / 6, b = ww * cw, t0 = hh * ch;
    const k = Math.min(liveBox.clientWidth / (b + 10), liveBox.clientHeight / (t0 + 10)); if (!k) return;
    liveFrame.style.transform = `translate(${(liveBox.clientWidth - b * k) / 2 - 14 * k}px, ${(liveBox.clientHeight - t0 * k) / 2 - 10 * k}px) scale(${k})`;
    liveFrame.style.clipPath = `inset(${6}px ${Math.max(0, 780 - 14 - b - 2)}px ${Math.max(0, 360 - 10 - t0 - 2)}px 10px)`;
  }
  function sendLive() {
    const w = liveW(); if (!w || document.body.dataset.st !== 'pages' || document.hidden) return;
    if (!liveFrame) { liveFrame = h('iframe', { src: '../panel/?preview=1', title: L(X.live), tabindex: '-1', width: 780, height: 360 }); liveBox.append(h('small', {}, L(X.live)), liveFrame); passt(w); return; }
    passt(w); if (!liveDa) return;
    const config = JSON.parse(JSON.stringify(cfg)), c = JSON.parse(JSON.stringify(w)); delete c.upright; delete c.landscapeHidden;
    Object.assign(c, { x: 0, y: 0, w: Math.min(c.w || 4, 12), h: Math.min(c.h || 3, 6) }); config.plugins = previewPlugins(); config.pluginApi = [1]; config.wallpaperRev = wallpaperShown; config.customFont = customFontShown;
    for (const s of config.shortcuts || []) { const pic = deckIcons?.get(s.id); if (pic?.rev != null) { s.iconRev = pic.rev; s.iconUpload = pic.upload; } }
    config.pages = [{ id: 'st-live', title: '', icon: '◻', appearance: curPage().appearance, widgets: [c] }]; config.rules = [];
    liveFrame.contentWindow.postMessage({ type: 'phonebox-preview', config, page: 0 }, location.origin);
  }
  function queueLive() { clearTimeout(liveTimer); liveTimer = setTimeout(sendLive, 160); }
  addEventListener('message', (e) => { if (e.origin === location.origin && e.data?.type === 'phonebox-preview-ready' && e.source === liveFrame?.contentWindow) { liveDa = true; sendLive(); } });
  new ResizeObserver(() => { const w = liveW(); if (w) passt(w); }).observe(liveBox);
  wrap('queuePreview', queueLive);
  wrap('renderInspector', () => {
    const w = liveW(), box = $id('inspector'); info.hidden = !w; if (!box) return; box.classList.toggle('st-voll', !!w); if (!w) return;
    const d = widgetDef(w.type), h3 = box.querySelector('h3'); if (h3 && !d.plugin) h3.replaceChildren(wKachel(w.type), d.name);
    infoText.replaceChildren(h('p', { class: 'st-echt' }, L(X.echt)), erklaerung(w.type, d)); regler(); queueLive();
  });

  // ---- Automatik: die Beispiele als Kacheln, wenn links, dann rechts
  const REGELN = [['bot', P], ['music', G], ['clapperboard', R], ['mic', R], ['calendar', R], ['flame', O], ['moon', P], ['moon', B], ['clock-10', O], ['bell', O], ['target', P], ['eye', B], ['circle-x', R], ['sunrise', O], ['battery', G], ['thermometer', R], ['plus', B]];
  function regelKacheln() {
    [...document.querySelectorAll('#rulePresets .btn')].forEach((b, i) => {
      if (b.querySelector('.st-i')) return; const [wenn, dann] = b.textContent.replace(/^[^\p{L}„"]+/u, '').split('→').map((x) => x.trim()), k = REGELN[i] || ['zap', B];
      b.replaceChildren(kachel(k[0], k[1]), h('span', { class: 'st-regel' }, h('b', {}, wenn), dann ? h('small', {}, '→ ' + dann) : null));
    });
  }
  wrap('renderRules', regelKacheln);

  // ---- rote Regler: der gefüllte Teil folgt dem Wert
  const setz = (r) => { const a = +r.min || 0, b = r.max === '' ? 100 : +r.max; r.style.setProperty('--v', `${b > a ? Math.max(0, Math.min(100, (r.value - a) / (b - a) * 100)) : 0}%`); };
  function regler() { for (const r of document.querySelectorAll('input[type=range]')) setz(r); }
  document.addEventListener('input', (e) => { if (e.target.type === 'range') setz(e.target); }, true);
  let reglerTimer = 0; new MutationObserver(() => { clearTimeout(reglerTimer); reglerTimer = setTimeout(regler, 60); }).observe(document.querySelector('main'), { childList: true, subtree: true });

  texte();
  if (catalogRaw) localizeCatalog();
  buildIndex(); route();
  if (cfg) { renderPages(); renderRules(); }
})();
