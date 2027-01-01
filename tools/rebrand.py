#!/usr/bin/env python3
"""Macht aus einem PhoneBox-Quellbaum "Stream Deck für Arme".

Einmalig gelaufen auf PhoneBox 0.13.11. Nützlich, falls später ein neuerer Stand des Originals übernommen werden soll.
Technische Namen (Namespaces, HTTP-Kopfzeilen, User-Agent, Mac-Teile) bleiben absichtlich wie im Original.
"""
import os, re, shutil, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NAME, ASCII, FILE = "Stream Deck für Arme", "Stream Deck fuer Arme", "StreamDeckFuerArme"
OLD_ID, NEW_ID = "net.oxog.phonebox.deskpanel", "dev.ademtasdemir.streamdeckarm"
REPO = "ademtasdemir-dev/stream-deck-fuer-arme"
EXT = {".cs", ".kt", ".kts", ".xml", ".js", ".mjs", ".cjs", ".html", ".css", ".json", ".resx", ".csproj", ".iss", ".ps1", ".sh", ".pro", ".py", ".txt", ".properties", ".webmanifest"}
DIRS = ["agent", "android", "scripts", "tools", "packaging/windows", "tests", "extras"]
SKIP = {"THIRD-PARTY-NOTICES.txt", "rebrand.py"}

def display(line, name):
    if "X-Plex-Product" in line or "CN=PhoneBox" in line: return line
    if re.search(r'\bLog\.\w+\("PhoneBox"|"PhoneBox:S"', line): return line  # Android-Logmarken
    # nicht anfassen: Bezeichner, Pfade, User-Agent (PhoneBox/1.0), PhoneBox.Agent, PhoneBox.app
    return re.sub(r"(?<![A-Za-z0-9_./%-])(?<!\w\\)PhoneBox(?![A-Za-z0-9_/]|:[a-z]|\.[A-Za-z]|-(?:\$|\{|%|update|old|USB 1))",
                  lambda m: name, line)

def convert(text, path):
    ext = os.path.splitext(path)[1]
    text = text.replace(OLD_ID, NEW_ID).replace(OLD_ID.replace(".", "\\."), NEW_ID.replace(".", "\\."))
    text = text.replace(OLD_ID.replace(".", "/"), NEW_ID.replace(".", "/")).replace(OLD_ID.replace(".", "\\"), NEW_ID.replace(".", "\\"))
    text = text.replace("PhoneBoxAgent", FILE)
    # Ordner und Verknüpfungen
    text = re.sub(r"((?:APPDATA[%)}]?|localappdata\}|userprograms\}|userstartup\}|LocalDir|Programs|Startup)\\{1,2})PhoneBox\b", lambda m: m[1] + FILE, text)
    text = re.sub(r"((?:\.config|\.local/share|Application Support)/)PhoneBox\b", lambda m: m[1] + FILE, text)
    # Release-Dateien
    text = re.sub(r"PhoneBox-(?=[\"'{$%<*]|\d)", FILE + "-", text)
    name = ASCII if ext in {".ps1", ".sh", ".iss", ".py", ".pro", ".properties"} else NAME
    out = []
    for line in text.split("\n"):
        s = line.lstrip()
        comment = s.startswith(("//", "///", "*", "/*", "#", ";")) and ext in {".cs", ".kt", ".kts", ".js", ".mjs", ".ps1", ".sh", ".iss", ".py"}
        line = line if comment else display(line, name)
        if "/www/locale" in path or path.endswith(("/i18n.js", "/strings.xml")):  # gebeugte oder angeklebte Formen
            line = re.sub(r"(?<=[^\W\d_]\.)PhoneBox\b", " " + name, line)
            line = re.sub(r"(?<=\\n)PhoneBox\b", name, line)
            line = re.sub(r"(?<![\w.])PhoneBox(?:u|em)\b", name, line)
        out.append(line)
    return "\n".join(out)

def main():
    n = 0
    for d in DIRS:
        for base, sub, files in os.walk(os.path.join(ROOT, d)):
            sub[:] = [x for x in sub if x not in {"bin", "obj", "build", ".gradle", "node_modules"}]
            for f in files:
                p = os.path.join(base, f)
                if f in SKIP or os.path.splitext(f)[1] not in EXT: continue
                raw = open(p, "rb").read()
                try: old = raw.decode("utf-8")
                except UnicodeDecodeError: continue
                new = convert(old, p)
                if new != old:
                    open(p, "wb").write(new.encode("utf-8")); n += 1
    src, dst = OLD_ID.replace(".", "/"), NEW_ID.replace(".", "/")
    for base, sub, _ in list(os.walk(ROOT)):
        if base.endswith("/" + src):
            to = base[: -len(src)] + dst
            os.makedirs(os.path.dirname(to), exist_ok=True); shutil.move(base, to)
            old = os.path.dirname(base)
            while os.path.isdir(old) and not os.listdir(old): os.rmdir(old); old = os.path.dirname(old)
    print(n, "Dateien geändert")

if __name__ == "__main__": main()
