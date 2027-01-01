#!/usr/bin/env python3
"""Trägt die deutschen Texte aus widgets-de.txt und der Liste unten in die Sprachdateien des Panels ein.
Aufruf: apply-de.py raw.json str.json   (raw: Widgets mit en/de, str: Oberflächentexte mit en/de)"""
import json, pathlib, re, sys
H = pathlib.Path(__file__).resolve().parent; W = H.parent / 'android/app/src/main/assets/www'
raw, strs = (json.load(open(p, encoding='utf-8')) for p in sys.argv[1:3])
UI = {
 's.r.then': 'Dann', 's.r.page': 'Seite', 's.r.test': 'Testen', 's.r.resumeRules': 'Regeln wieder einschalten', 's.r.activeNow': 'gerade aktiv', 's.r.everyDayAtOnce': 'jeden Tag, sofort', 's.r.priorityPart': 'Priorität {level}', 's.r.wait': 'Warten', 's.r.actWhenLasts': 'erst, wenn es so lange dauert:', 's.r.thenRest': 'Sek. · danach Pause',
 's.r.minBeforeAgain': 'Min.', 's.r.allDay': 'ganztägig (oder 09:00-18:00)', 's.r.hold': 'Halten', 's.r.holdKeep': 'aktiv bleiben', 's.r.holdAfter': 'Sek. nach dem Ende', 's.r.countdownEmpty': 'Sek. (leer = {n})', 's.r.restMin': 'Pause {n} Min.', 's.r.runOnce': 'Einmal ausprobieren', 's.r.done': 'Fertig, schau auf das Gerät', 's.r.enabled': 'An',
 's.r.onlyWhileGoto': 'Nur solange es dauert, danach zurück zur vorherigen Seite', 's.r.onlyWhileValue': 'Nur solange es dauert, danach den Wert entfernen', 's.r.onlyWhileShortcut': 'Nur solange es dauert, danach wieder ausschalten', 's.r.pickPage': '– Seite wählen –', 's.r.pickShortcut': '– Taste wählen –', 's.r.namePlaceholder': 'Name der Regel', 's.r.textPlaceholder': 'Text ({detail} = was passiert ist)',
 's.r.noRules': 'Noch keine Regeln. Klick oben auf ein Beispiel.', 's.r.runOn': 'Auf', 's.r.runOnHint': 'Nichts gewählt = auf allen Geräten', 's.r.sn.then.goto': 'zeigt das Gerät die Seite „{page}“', 's.r.sn.undo.goto': 'Danach kommt die vorherige Seite zurück.', 's.r.sn.then.notify': 'kommt eine Meldung', 's.r.sn.then.notifyText': 'kommt die Meldung „{text}“', 's.r.sn.then.push': 'wird „{key}“ auf „{value}“ gesetzt', 's.r.sn.undo.push': 'Danach wird der Wert entfernt.',
 's.r.sn.then.shortcut': 'wird die Taste „{name}“ ausgeführt', 's.r.sn.then.night': 'kommt der Nachtbildschirm', 's.r.sn.undo.shortcut': 'Danach wird die Taste zurückgeschaltet.', 's.r.sn.undo.night': 'Danach geht der Nachtbildschirm weg.', 's.r.sn.c.session-waiting': 'eine KI auf dich wartet', 's.r.sn.c.idle': 'du seit {n} Min. nicht am PC warst', 's.r.sn.c.media-playing': 'Musik oder ein Video läuft', 's.r.sn.c.ci-failed': 'bei einem deiner Pull Requests die Prüfung fehlschlägt',
 's.rules.add': 'Fertige Beispiele zum Anklicken', 's.rules.pause1h': 'Alles eine Stunde pausieren',
 's.conn.connected': 'Gerät verbunden',
 's.js.homePage': 'Startseite', 's.js.makeHome': 'Als Startseite', 's.js.shown': 'Sichtbar', 's.js.clear': 'Seite leeren', 's.js.col': 'Spalte', 's.js.row': 'Zeile',
 's.js.dup': 'Kopieren', 's.js.dupPage': 'Seite kopieren', 's.js.earlier': '← Nach vorn', 's.js.later': 'Nach hinten →', 's.js.moveEarlier': 'Weiter nach vorn', 's.js.moveLater': 'Weiter nach hinten',
 's.js.exportPage': 'Seite speichern', 's.js.exportPageHint': 'Speichert diese Seite als Datei, zum Teilen oder für einen anderen PC.', 's.js.export': 'Sichern', 's.js.import': 'Laden',
 's.js.addWidget': 'Widgets', 's.js.clickWidget': 'Klick oben auf ein Widget, um es einzustellen. Neue Widgets findest du rechts.', 's.js.palDropHint': 'Anklicken oder auf das Gerät ziehen.',
 's.js.layoutHint': 'Ziehen verschiebt ein Widget, die rote Ecke ändert die Größe.', 's.js.searchWidgets': 'Suchen …', 's.js.deletePageConfirm': 'Die Seite „{title}“ löschen?', 's.js.doesNotFit': 'Dort ist kein Platz',
 's.js.backHomeAfter': 'Zurück zur Startseite nach ', 's.js.backHomeAfterHint': 'So lange darf niemand das Gerät berühren, dann kommt die Startseite.', 's.js.noFreeSpace': 'Auf dieser Seite ist kein Platz mehr. Mach erst etwas kleiner oder nimm eine neue Seite.',
 's.js.noFreeSpaceCopy': 'Für eine Kopie ist kein Platz', 's.js.newPage': 'Neue Seite', 's.js.replaceTpl': 'Andere Vorlage …', 's.js.pageAppearance': 'Aussehen der Seite', 's.js.widgetAppearance': 'Aussehen des Widgets',
 's.js.openingPanel': 'Wird auf dem Gerät geöffnet', 's.js.notJson': 'Keine JSON-Datei: {error}', 's.js.noPagesInFile': 'In dieser Datei sind keine Seiten', 's.js.noRadio': 'Keine Radiosender eingerichtet',
 's.js.homePageHint': 'Auf diese Seite springt das Gerät zurück, wenn es eine Weile nicht benutzt wird.', 's.js.blankPageHint': 'Mit einer leeren Seite anfangen.', 's.js.showOnPhone': 'Diese Seite auf dem Gerät zeigen', 's.js.saveFirst': 'Erst speichern',
 's.js.saveFirstForId': 'Erst speichern, dann geht es weiter', 's.js.saveThenTest': 'Erst speichern, dann testen', 's.js.newShortcutsId': 'Neue Tasten werden beim Speichern angelegt.', 's.js.pairedWifi': 'Gerät über WLAN gekoppelt',
 's.js.subPageHint': 'Diese Seite öffnet sich nur über eine Taste, nicht beim Wischen.', 's.js.firstShortcut': '(erste Taste)', 's.js.commandHintWindows': 'Programm, Adresse oder eingebauter Befehl. Alles, was unter Windows bei „Ausführen“ geht.',
 's.nav.shortcuts': 'Tasten', 's.nav.pages': 'Belegung', 's.nav.rules': 'Automatik', 's.nav.webhooks': 'Werte von außen senden', 's.nav.advanced': 'Experten-Einstellungen', 's.nav.general': 'Alles auf einer Seite',
 's.area.data': 'Inhalte', 's.area.ai': 'KI', 's.idx.filter': 'Suchen …', 's.idx.setup': 'Fehlt noch', 's.idx.unset': 'Fehlt noch', 's.pages.layout': 'Aufbau', 's.pages.screen.phone': 'Handy',
 's.pages.screenHint': 'Ein Tablet zeigt mehr Zeilen als ein Handy. Was unter Zeile 6 liegt, sieht man nur auf dem Tablet.',
 's.pages.lead': 'Leg fest, was auf dem Gerät zu sehen ist.', 's.shortcuts.lead': 'Klick eine Taste an und stell unten ein, was sie am PC macht. Ziehen ändert die Reihenfolge.',
 's.openOnPhone': 'Auf Gerät öffnen', 's.revert': 'Verwerfen', 's.unsavedChanges': 'Noch nicht gespeichert', 's.noPhoneConnected': 'Kein Gerät verbunden', 's.phoneStatus': 'Gerät …', 's.restartApply': 'Neu starten und übernehmen', 's.restartApplyTitle': 'WLAN-Einstellungen gelten erst nach einem Neustart',
 's.savedToast': 'Gespeichert. Das Gerät zeigt es in wenigen Sekunden.', 's.couldNotSave': 'Speichern hat nicht geklappt', 'lang.auto': 'Automatisch',
 's.k.edit': 'Taste bearbeiten', 's.k.newShortcut': 'Neue Taste', 's.k.label': 'Beschriftung', 's.k.command': 'Befehl', 's.k.keys': 'Tasten', 's.k.newKey': 'Neue Taste', 's.k.cycleAdd': 'Taste hinzufügen', 's.k.whatItDoes': 'Was soll passieren?',
 's.k.longPress': 'Lange drücken', 's.k.longPressNone': 'Nichts Besonderes, wie kurz drücken', 's.k.pressKeys': 'Tastenkombination drücken', 's.k.runMacro': 'Makro mit mehreren Schritten', 's.k.runProgram': 'Programm, Datei oder Webseite öffnen', 's.k.typeText': 'Text eintippen',
 's.k.folder': 'Ordner mit weiteren Tasten öffnen', 's.k.cycle': 'Zwischen Tasten wechseln', 's.k.customIcon': 'Eigenes Bild', 's.k.customIconHint': 'PNG, WEBP oder SVG, höchstens 512 KB. Ersetzt das Symbol auf dem Gerät.', 's.k.customIconSaveFirst': 'Erst speichern, dann kannst du hier ein eigenes Bild hochladen.',
 's.k.iconRemoved': 'Eigenes Bild entfernt.', 's.k.iconUploaded': 'Bild hochgeladen.', 's.k.upload': 'Hochladen', 's.k.noShortcuts': 'Noch keine Tasten. Leg mit „Neue Taste“ die erste an.', 's.k.genOnSave': '(kommt beim Speichern)', 's.k.textHint': '{clipboard} wird durch den Text aus der Zwischenablage ersetzt (höchstens 10.000 Zeichen).',
 's.k.toggleLabel': 'Ein/Aus-Taste: Das Gerät zeigt, ob sie an ist', 's.k.cycleKeys': 'Diese Tasten der Reihe nach, eine pro Antippen', 's.z.iconEmoji': 'Symbol',
 's.rules.lead': 'Das Gerät reagiert von selbst, zum Beispiel: Musik läuft, dann kommt die Musikseite. Mit <b>nur solange</b> geht es danach zurück.',
 's.rules.countdown': 'Bevor die Seite wechselt, zählt das Gerät kurz herunter. Benutzt du es gerade, wartet es.', 's.r.when': 'Wenn',
 's.mediaApps.title': 'Musik-Player', 's.stocks.title': 'Aktien', 's.photos.title': 'Fotos', 's.feeds.title': 'Nachrichten', 's.phoneMic.title': 'Handy als Mikrofon', 's.display.title': 'Anzeige', 's.devBatteries.title': 'Akkus deiner Geräte',
 's.conn.title': 'Gerät per USB verbinden', 's.phones.title': 'Gekoppelte Geräte', 's.wifi.title': 'WLAN', 's.localPort.title': 'Port am PC', 's.approvals.title': 'KI-Freigaben am Gerät', 's.quotas.title': 'KI-Limits', 's.bridge.title': 'Handy-Brücke',
 's.computerNotifications.title': 'Windows-Meldungen am Gerät', 's.oled.title': 'Schutz vor Einbrennen', 's.websites.title': 'Website-Wächter', 's.computerTime.title': 'Zeit am PC', 's.console.title': 'Programm-Konsole',
 's.guide.row': 'Einrichten', 's.guide.lead': 'Drei kurze Schritte. Du kannst jeden überspringen, gelöscht wird nichts.', 's.guide.step1': 'Handy oder Tablet verbinden', 's.guide.step2': 'Aussehen wählen', 's.guide.step3': 'Auf dem Gerät ansehen', 's.guide.city': 'Deine Stadt für das Wetter',
 's.guide.usbNone': 'Über USB ist noch kein Gerät zu sehen.', 's.guide.usbSeen': 'Gerät gefunden. Gleich öffnet sich die Anzeige.', 's.guide.show': 'Speichern und auf dem Gerät öffnen', 's.guide.appMissing': 'Auf dem Gerät fehlt noch die App „Stream Deck für Arme“.',
 's.guide.usbAllow': 'Das Gerät wartet: Tipp bei der Frage zum USB-Debugging auf „Zulassen“.', 's.guide.installing': 'Die App wird installiert. Bestätige es auf dem Gerät, falls es fragt.', 's.guide.lookDeck': 'Steuern',
}
PANEL = {
 'Assign controls in the computer’s Control Deck settings': 'Erst am PC einrichten: Einstellungen › Steuerung', 'Assign radio streams in the computer’s Control Deck settings': 'Erst am PC Sender eintragen: Einstellungen › Steuerung',
 'ON AIR': 'ON AIR', 'Off air': 'Nicht auf Sendung', 'Soundboard': 'Soundboard', 'Loading…': 'Lädt …', 'Waiting…': 'Wartet …', 'Application mixer': 'Mixer', 'Application volume': 'Programm-Lautstärke', 'Device volume': 'Geräte-Lautstärke', 'Channel balance': 'Links und rechts',
 'Emergency mute': 'Alles stumm', 'Microphone selection': 'Mikrofon wählen', 'Output selection': 'Ausgabe wählen', 'Audio Devices': 'Audiogeräte', 'Audio devices': 'Audiogeräte', 'Push to talk': 'Sprechtaste', 'Audio profiles': 'Ton-Profile', 'Audio ducking': 'Leiser beim Sprechen', 'Audio levels': 'Pegel', 'Audio Routing': 'Ton verteilen',
 'Media sources': 'Player wählen', 'Media remote': 'Musik', 'Playback position': 'Spulen', 'Shuffle and repeat': 'Zufall und Wiederholen', 'Music sleep timer': 'Einschlaf-Timer', 'Display brightness': 'Monitor-Helligkeit', 'Power plans': 'Energieplan', 'Lock and displays': 'PC sperren', 'Power controls': 'PC ausschalten', 'Listen to PC audio': 'PC-Ton hören',
 'App Dock': 'Programme', 'Hotkeys': 'Tastenkürzel', 'Macro Pad': 'Makros', 'Window Layouts': 'Fenster anordnen', 'Project Launcher': 'Projekte', 'Snippets': 'Textbausteine', 'Display Profiles': 'Monitor-Profile', 'Focus Profile': 'Abläufe', 'Meeting Controls': 'Besprechung', 'Discord Controls': 'Discord-Tasten', 'Meeting Profile': 'Besprechungs-Profile', 'Task Runner': 'Bauen und testen', 'Dev Servers': 'Entwicklungsserver', 'Services': 'Windows-Dienste', 'Workflow Runner': 'GitHub-Workflows', 'Script Pad': 'Skripte', 'Radio': 'Internetradio', 'Playlists': 'Playlists', 'External Mixer': 'Externes Mischpult', 'Midi Pad': 'MIDI-Tasten', 'Osc Pad': 'OSC-Regler', 'Trackpad': 'Touchpad',
 'OBS mixer': 'OBS-Mixer', 'OBS scenes': 'OBS-Szenen', 'OBS recording and stream': 'Aufnahme und Stream', 'OBS replay buffer': 'OBS-Replay', 'OBS transition': 'OBS-Übergang', 'OBS virtual camera': 'OBS-Kamera', 'Spotify queue': 'Spotify: als Nächstes', 'Spotify favorites': 'Spotify-Favoriten', 'Plex Queue': 'Plex: als Nächstes', 'Plex Playlists': 'Plex-Playlists', 'Phone queue': 'Warteschlange am Handy', 'Meeting timer': 'Besprechungs-Timer',
 'Batteries': 'Akkus', 'Computers': 'PCs', 'Command': 'Befehl', 'Counter': 'Zähler', 'Crypto': 'Krypto', 'CPU TEMP': 'CPU-TEMP', 'CPU temperature': 'CPU-Temperatur', 'GPU temperature': 'GPU-Temperatur', 'GPU clock': 'GPU-Takt', 'GPU CLOCK': 'GPU-TAKT', 'GPU POWER': 'GPU-LEISTUNG', 'GPU power': 'GPU-Leistung', 'GPU TEMP': 'GPU-TEMP', 'Fan {n}%': 'Lüfter {n} %', 'Closed': 'Geschlossen', 'Detected': 'Erkannt', 'DISK': 'LAUFWERK', 'Edge {n}°': 'Rand {n}°', 'Hot spot {n}°': 'Hotspot {n}°', 'hot spot {n}°': 'Hotspot {n}°', 'Memory': 'Speicher',
 'Mute': 'Stumm', 'Unmute': 'Ton an', 'Off': 'Aus', 'On': 'An', 'Open': 'Öffnen', 'PAUSED': 'PAUSE', 'PHONE': 'GERÄT', 'No data': 'Keine Daten', 'No events': 'Keine Termine', 'No second GPU': 'Keine zweite GPU', 'None': 'Aus', 'News': 'Nachrichten', 'Next up': 'Als Nächstes', 'On battery': 'Läuft mit Akku', 'OBS did not do it': 'OBS hat nicht reagiert', 'Power': 'Leistung', 'Recording ': 'Aufnahme ', 'Reset': 'Zurücksetzen', 'Resume': 'Weiter', 'Scene': 'Szene', 'Shared memory': 'Geteilter Speicher', 'Started': 'Gestartet', 'Stop stream': 'Stream stoppen', 'Stop replay buffer': 'Replay-Puffer stoppen', 'Start replay buffer': 'Replay-Puffer starten', 'Time': 'Zeit', 'Top memory': 'Meister Speicher', 'Track': 'Titel', 'Time is up': 'Zeit ist um', 'Volume': 'Lautstärke', 'Week ': 'Woche ', 'Up ': 'Läuft seit ', 'You': 'Du', 'of the power limit': 'der Leistungsgrenze', 'of {n} W limit': 'von {n} W', 'player': 'Player', '{n}% left': '{n} % übrig', '{n}-day': '{n} Tage', '{n}-hour': '{n} Std.', 'Hold for 2 seconds': '2 Sekunden halten', 'The PC did not answer': 'Der PC antwortet nicht', 'Edit': 'Bearbeiten', 'Retry': 'Nochmal',
 'RULES': 'AUTOMATIK', 'This phone': 'Dieses Gerät',
}
TPL = {'AI quotas': 'KI-Limits', 'Sessions': 'KI-Sitzungen', 'Shortcuts': 'Tasten', 'Focus': 'Lernen', 'Feeds': 'Nachrichten', 'Ambient': 'Ruhig', 'Daily': 'Alltag', 'Calm': 'Entspannen', 'Planner': 'Planer', 'Automation': 'Automatik', 'Deep work': 'Konzentration',
 'Audio deck': 'Ton', 'Streaming deck': 'Streamen', 'Meeting deck': 'Besprechung', 'Development deck': 'Entwickeln', 'Music deck': 'Musik steuern', 'Music visualizer': 'Musik-Balken', 'Computer controls': 'PC steuern', 'Status': 'Status', 'Home': 'Start', 'Dashboard': 'Übersicht', 'World': 'Welt'}
CAT = {'🔴 On air while the mic is on': '🔴 Mikrofon ist an → „On Air“ leuchtet', '📆 In a meeting → on air': '📆 Besprechung läuft → „On Air“ leuchtet', '✳️ Claude needs me → AI page': '✳️ Claude wartet auf dich → KI-Seite', '🎵 Music plays → music page': '🎵 Musik läuft → Musikseite', '🎬 Video plays → video page': '🎬 Video läuft → Videoseite',
 '🔥 CPU busy → notification': '🔥 CPU stark ausgelastet → Meldung', '🌙 Away → ambient page': '🌙 Du bist nicht am PC → ruhige Seite', '🌑 Away → night screen': '🌑 Du bist nicht am PC → Nachtbildschirm', '🕙 Evenings → calm page': '🕙 Es ist Abend → entspannte Seite', '🔔 Doorbell → notification': '🔔 Es klingelt → Meldung', '🎯 Quota above 80 % → warning': '🎯 KI-Limit über 80 % → Warnung',
 '👀 Review requested → work page': '👀 GitHub-Review angefragt → Arbeitsseite', '❌ CI failed → notification': '❌ GitHub-Prüfung fehlgeschlagen → Meldung', '🌅 Workday mornings → daily page': '🌅 Werktags am Morgen → Tagesseite', '🔋 Mouse battery low': '🔋 Mausakku fast leer → Meldung',
 'Tu': 'Di', 'We': 'Mi', 'Th': 'Do', 'Su': 'So', 'Control bindings': 'Belegungen', 'Control Bindings': 'Belegungen', 'Pick a preset…': 'Fertigen Befehl wählen …', 'Time': 'Zeit', 'Personal': 'Alltag', 'Control Deck': 'Steuern', 'Audio Visualizer': 'Musik-Balken', 'Shown': 'Sichtbar', 'Column': 'Spalte', 'Row': 'Zeile', 'Command': 'Befehl'}
q = lambda s: json.dumps(s, ensure_ascii=False)
missing = {}
def put(key, old, new, catalog): missing.setdefault('catalog' if catalog else 'strings', {})[key] = new
T = {l.split('|')[0]: l.rstrip('\n').split('|') for l in open(H / 'widgets-de.txt', encoding='utf-8') if l.strip() and l[0] != '#'}
for w in raw['w']:
    _, _, _, name, was, tap = T[w['type']]
    put(w['en'], w['de'], name, True)
    d = was + ('' if tap.startswith('Nur Anzeige.') and len(tap) < 13 else ' ' + tap)
    put(w['end'], w['ded'], d, True)
for t in raw['t']:
    if t['en'] in TPL and t['de'] != TPL[t['en']] and t['en'] not in missing.get('catalog', {}): put(t['en'], t['de'], TPL[t['en']], True)
for k, v in CAT.items(): missing.setdefault('catalog', {}).setdefault(k, v)
# Kataloge aus katalog-de.txt. Der englische Text kann selbst ein | enthalten, darum gilt: linke und rechte Seite haben gleich viele.
for l in open(H / 'katalog-de.txt', encoding='utf-8'):
    l = l.rstrip('\n')
    if not l or l[0] == '#': continue
    t = l.split('|'); m = len(t) // 2
    assert len(t) % 2 == 0, l
    missing.setdefault('catalog', {}).setdefault('|'.join(t[:m]), '|'.join(t[m:]))
for k, v in UI.items():
    missing.setdefault('strings', {})[k] = v
missing['panel'] = {k: v for k, v in PANEL.items()}
(W / 'locale-zz-deutsch.js').write_text("'use strict';\n// Bessere deutsche Texte für Stream Deck für Arme (erzeugt von branding/apply-de.py). Muss als letzte Sprachdatei geladen werden.\n"
  "window.PhoneBoxLocaleData = Object.assign(pbNightMerge(window.PhoneBoxLocaleData || {}, " + json.dumps({'de': missing}, ensure_ascii=False, indent=1) + "));\n", encoding='utf-8')
print({k: len(v) for k, v in missing.items()})
(W / 'studio-daten.js').write_text("'use strict';\n// Erzeugt von branding/apply-de.py aus widgets-de.txt: Gruppe, Icon, was es zeigt, was beim Antippen passiert.\nwindow.StudioDaten = " + json.dumps({'w': {k: [v[1], v[2], v[4], v[5]] for k, v in T.items()}}, ensure_ascii=False, indent=0) + ';\n', encoding='utf-8')
