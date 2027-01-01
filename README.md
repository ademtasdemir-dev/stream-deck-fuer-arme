<p align="center"><img src="branding/icon.png" width="160" alt="Icon: altes Handy, mit Panzertape auf Pappe geklebt"></p>

# Stream Deck für Arme

Macht aus einem alten Android-Handy oder Tablet ein Touch-Bedienfeld für den Windows-PC: Tasten, Makros, Ton, OBS, PC-Werte, Uhr, Wetter und mehr.

## Installieren

Alles liegt unter [Releases](../../releases/latest).

1. **PC:** `StreamDeckFuerArme-<Version>-win-x64-setup.exe` starten. Danach sitzt das Programm unten rechts in der Taskleiste.
2. **Handy oder Tablet (ab Android 5.0):** `StreamDeckFuerArme-<Version>.apk` installieren. Es ist dieselbe Datei für beide.
3. **Verbinden über USB:** Auf dem Gerät die Entwickleroptionen öffnen, USB-Debugging einschalten, per Datenkabel anschließen und die Abfrage auf dem Gerät erlauben.
4. **Einrichten:** Am PC `http://127.0.0.1:8765` im Browser öffnen und das Layout zusammenstellen.

WLAN geht auch: in den Einstellungen am PC einschalten und den QR-Code scannen.

## Gut zu wissen

- Das PC-Programm ist nicht signiert. Windows kann deshalb beim ersten Start warnen.
- Das Programm kann Tasten drücken und Programme starten. Nur eigene Geräte koppeln.
- Der QR-Code für WLAN öffnet die Kopplungsseite des Originalprojekts, die an die App weiterleitet.
- Updates holt das Programm aus diesem Repo. Solange es privat ist, braucht der PC dafür die angemeldete GitHub-CLI (`gh`).

## Selbst bauen

- App: `cd android`, dann `gradlew assembleGithubRelease` (JDK 17 oder neuer, Android SDK 36)
- PC-Programm: `dotnet publish agent/PhoneBox.Agent -c Release -f net10.0-windows10.0.19041.0 -r win-x64 --self-contained true -p:PublishSingleFile=true -o out`
- Installer: `tools/make-windows-installer.ps1` (Inno Setup 6)
- Icon: `python3 branding/make-icons.py`

## Herkunft und Lizenz

Basiert auf [PhoneBox](https://github.com/ersinkoc/phonebox) von Ersin KOÇ, Stand `eaf8f64` (0.13.11), MIT-Lizenz, siehe [LICENSE](LICENSE). Die Original-Anleitung liegt in [docs/README-PhoneBox.md](docs/README-PhoneBox.md).

„Stream Deck“ ist eine Marke von Elgato/Corsair. Dieses Projekt hat damit nichts zu tun.
