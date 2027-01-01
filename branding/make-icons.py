#!/usr/bin/env python3
"""Zeichnet das Icon (altes Handy, mit Panzertape auf Pappe geklebt) und schreibt alle Größen. Braucht rsvg-convert und Pillow."""
import io, os, subprocess
from PIL import Image
H = os.path.dirname(os.path.abspath(__file__)); R = os.path.dirname(H)
KEYS = [("#FF5A5F", "play"), ("#FFB020", "mic"), ("#35D07F", "vol"), ("#3FA9FF", "bolt"), ("#A878FF", "cam"), ("#FF7AC6", "heart")]
def glyph(k, x, y):  # Mitte der Taste
    g = {"play": '<path d="M-9,-13 L14,0 L-9,13Z"/>',
         "mic": '<rect x="-6" y="-16" width="12" height="20" rx="6"/><path d="M-12,-2a12,12 0 0 0 24,0M0,10v7M-7,17h14" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
         "vol": '<path d="M-15,-6h7l10,-9v30l-10,-9h-7z"/><path d="M8,-8a11,11 0 0 1 0,16" fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"/>',
         "bolt": '<path d="M4,-17 L-11,3 H-1 L-4,17 L11,-4 H1Z"/>',
         "cam": '<path d="M-16,-9h7l4,-5h10l4,5h7v21h-32z"/><circle cy="1" r="6" fill="#7C4BE0"/>',
         "heart": '<path d="M0,15C-22,0 -15,-15 -6,-14C-2,-14 0,-10 0,-8C0,-10 2,-14 6,-14C15,-15 22,0 0,15Z"/>'}[k]
    return f'<g transform="translate({x},{y})" fill="#fff">{g}</g>'
def phone(small):
    s = '<g transform="rotate(-7 256 256)"><rect x="62" y="140" width="388" height="240" rx="38" fill="#000" opacity=".28" transform="translate(8 14)"/>'
    s += '<rect x="62" y="136" width="388" height="240" rx="38" fill="#20252E"/><rect x="66" y="140" width="380" height="232" rx="34" fill="none" stroke="#56606F" stroke-width="5"/>'
    s += '<rect x="100" y="154" width="312" height="204" rx="14" fill="#0B0E13"/><circle cx="82" cy="256" r="6" fill="#56606F"/><rect x="425" y="236" width="8" height="40" rx="4" fill="#56606F"/>'
    for i, (c, k) in enumerate(KEYS):
        x, y = 114 + (i % 3) * 98, 166 + (i // 3) * 94
        s += f'<rect x="{x}" y="{y}" width="88" height="86" rx="18" fill="{c}"/><rect x="{x+5}" y="{y+4}" width="78" height="34" rx="14" fill="#fff" opacity=".20"/>'
        if not small: s += f'<g transform="translate({x+44} {y+44}) scale(1.35) translate({-x-44} {-y-44})">' + glyph(k, x+44, y+44) + '</g>'
    if not small: s += '<path d="M412,154 L372,186 L384,206 L352,232 M372,186 L350,176 M384,206 L406,216" fill="none" stroke="#fff" stroke-width="4" stroke-linejoin="round" opacity=".9"/>'
    return s + '</g>'
def tape(x, y, rot, w=150):
    z = "".join(f"L{w if i%2 else w-7},{i*8}" for i in range(1, 8)); zl = "".join(f"L{0 if i%2 else 7},{56-i*8}" for i in range(1, 8))
    lines = "".join(f'<path d="M{i},3v50" stroke="#8D96A3" stroke-width="2" opacity=".55"/>' for i in range(16, w-8, 12))
    return f'<g transform="translate({x} {y}) rotate({rot})"><path d="M7,0L{w-7},0{z}L0,56{zl}Z" fill="#B9C0CA"/><path d="M8,6H{w-9}" stroke="#E3E7EC" stroke-width="5" opacity=".8"/>{lines}</g>'
def card():
    s = '<rect width="512" height="512" fill="#D3A26B"/>'
    s += "".join(f'<rect y="{y}" width="512" height="10" fill="#C08D55" opacity=".45"/>' for y in range(6, 512, 26))
    return s + '<path d="M0,0H512V70L0,120Z" fill="#fff" opacity=".10"/>'
def svg(body, clip=True):
    c = '<clipPath id="c"><rect width="512" height="512" rx="112"/></clipPath>'
    return f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512">{c if clip else ""}<g {"clip-path=%surl(#c)%s" % (chr(34),chr(34)) if clip else ""}>{body}</g></svg>'
def png(s, n): return Image.open(io.BytesIO(subprocess.run(["rsvg-convert", "-w", str(n), "-h", str(n)], input=s.encode(), capture_output=True, check=True).stdout)).convert("RGBA")
art = lambda small=False: phone(small) + tape(26, 172, -48) + tape(352, 414, -48)
full, tiny = svg(card() + art()), svg(card() + f'<g transform="translate(256 256) scale(1.12) translate(-256 -256)">{phone(True)}</g>')
open(f"{H}/icon.svg", "w").write(full); png(full, 1024).save(f"{H}/icon.png")
A = f"{R}/agent/PhoneBox.Agent"
ims = {n: png(tiny if n <= 32 else full, n) for n in (16, 24, 32, 48, 64, 128, 256)}
ims[256].save(f"{A}/phonebox.ico", sizes=[(n, n) for n in ims], append_images=[ims[n] for n in ims if n != 256]); ims[32].save(f"{A}/favicon-32.png")
for n in (180, 192, 512): png(svg(card() + art(), False) if n == 180 else full, n).save(f"{R}/android/app/src/main/assets/www/icon-{n}.png")
res = f"{R}/android/app/src/main/res"
fg = svg(f'<g transform="translate(256 256) scale(.62) translate(-256 -256)">{art()}</g>', False); bg = svg(card(), False)
for d, n in (("mdpi", 48), ("hdpi", 72), ("xhdpi", 96), ("xxhdpi", 144), ("xxxhdpi", 192)):
    os.makedirs(f"{res}/mipmap-{d}", exist_ok=True)
    png(full, n).save(f"{res}/mipmap-{d}/ic_launcher.png")
    png(fg, n * 9 // 4).save(f"{res}/mipmap-{d}/ic_launcher_fg.png"); png(bg, n * 9 // 4).save(f"{res}/mipmap-{d}/ic_launcher_bg.png")
# Vorschau: groß, klein, und wie Android rund ausschneidet
sheet = Image.new("RGBA", (1100, 560), "#F2F2F2"); sheet.alpha_composite(png(full, 512), (24, 24)); x = 560
for n in (128, 64, 48, 32, 24, 16): sheet.alpha_composite(ims[n], (x, 40)); x += n + 20
from PIL import ImageDraw
a = Image.alpha_composite(png(bg, 432), png(fg, 432)).crop((72, 72, 360, 360)); m = Image.new("L", a.size, 0); ImageDraw.Draw(m).ellipse((0, 0, 287, 287), fill=255)
sheet.paste(a, (600, 220), m); sheet.save("/tmp/icon-preview.png")
