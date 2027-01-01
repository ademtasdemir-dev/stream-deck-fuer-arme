// Die Messwerte für „PC-Wert“ und „PC-Werte“: Titel, Grenzen und was sie bedeuten. Gleiche Kennungen wie HwInfo.cs am PC.
// Grenzen und Zusammenstellung stammen aus LAGZERO Studio. Läuft im Panel und in der Einstellungsseite.
// Kennung | Gruppe | Farbe | Titel de | Titel en | Art (z Zahl, b Balken, k Kurve) | voll bei | rot ab (Minus: rot darunter) | Erklärung de | Erklärung en
(() => {
  const ROWS = `
cpuT|cpu|--cputemp|CPU Temperatur|CPU temperature|k|100|95|So heiß ist der Prozessor. Bis etwa 80 °C ist beim Zocken normal.|How hot the processor is. Up to about 80 °C is normal while gaming.
cpuL|cpu|--cpu|CPU Last|CPU load|k|100|0|So viel arbeitet der ganze Prozessor gerade.|How busy the whole processor is.
cpuK|cpu|--cpu|Stärkster Kern|Busiest core|b|100|0|Auslastung des Kerns, der am meisten arbeitet. Nahe 100 % bremst die CPU dein Spiel.|Load of the busiest core. Close to 100 % means the CPU holds your game back.
cpuW|cpu|--cpupower|CPU Watt|CPU power|b|253|250|So viel Strom zieht der Prozessor.|How much power the processor draws.
cpuC|cpu|--gpuclock|CPU Takt|CPU clock|b|5500|0|Takt des ersten schnellen Kerns.|Clock of the first fast core.
cpuE|cpu|--gpuclock|Takt effektiv|Effective clock|b|5500|0|Takt mit eingerechneten Schlafpausen. Im Leerlauf ist er sehr niedrig, das ist gut.|Clock including sleep time. Very low when idle, which is good.
cpuM|cpu|--cputemp|Heißester Kern|Hottest core|b|100|95|Der wärmste einzelne Kern.|The warmest single core.
cpuD|cpu|--cputemp|CPU gedrosselt?|CPU throttling?|z|0|1|„Ja“ heißt: Die CPU ist zu heiß und macht sich langsamer.|“Yes” means the CPU is too hot and slows itself down.
cpuP|cpu|--cpupower|Watt am Limit?|Power limit?|z|0|1|„Ja“ heißt: Die CPU darf nicht mehr Strom ziehen und taktet herunter.|“Yes” means the CPU may not draw more power and clocks down.
vcore|cpu|--net|CPU Spannung|CPU voltage|z|1.6|1.45|Spannung an den Kernen (Vcore).|Voltage at the cores (Vcore).
cpuA|cpu|--net|CPU Ampere|CPU current|b|300|0|Strom, der in die Kerne fließt.|Current flowing into the cores.
fanC1|fan|--ping|CPU Lüfter|CPU fan|b|2200|0|Drehzahl am CPU-Lüfter.|Speed of the CPU fan.
fanC2|fan|--ping|CPU Lüfter 2|CPU fan 2|b|2200|0|Drehzahl am zweiten CPU-Anschluss, oft die Pumpe.|Speed at the second CPU header, often the pump.
gpuT|gpu|--gputemp|GPU Temperatur|GPU temperature|k|90|83|So heiß ist die Grafikkarte. Bis etwa 80 °C ist normal.|How hot the graphics card is. Up to about 80 °C is normal.
gpuH|gpu|--gputemp|GPU Hotspot|GPU hot spot|b|110|100|Die heißeste Stelle im Grafikchip. 10 bis 15 °C über der GPU-Temperatur ist normal.|The hottest spot on the chip. 10 to 15 °C above the GPU temperature is normal.
gpuJ|gpu|--gputemp|VRAM Temp.|VRAM temp.|b|110|100|So heiß ist der Speicher der Grafikkarte.|How hot the graphics memory is.
gpuL|gpu|--gpu|GPU Last|GPU load|k|100|0|So viel arbeitet die Grafikkarte. Beim Zocken sind 95 % und mehr gut.|How busy the graphics card is. 95 % and more is good while gaming.
vramP|gpu|--gpu|VRAM voll|VRAM used|b|100|95|So voll ist der Speicher der Grafikkarte. Bei 100 % ruckelt es.|How full the graphics memory is. At 100 % games stutter.
vramU|gpu|--gpu|VRAM belegt|VRAM in use|z|0|0|Belegter Speicher der Grafikkarte.|Graphics memory in use.
vramF|gpu|--gpu|VRAM frei|VRAM free|z|0|-1000|So viel Speicher hat die Grafikkarte noch, wichtig für KI-Modelle.|Graphics memory left, important for AI models.
gpuW|gpu|--gpupower|GPU Watt|GPU power|b|355|350|So viel Strom zieht die Grafikkarte.|How much power the graphics card draws.
gpuC|gpu|--gpuclock|GPU Takt|GPU clock|b|3000|0|Takt des Grafikchips.|Clock of the graphics chip.
gpuV|gpu|--net|GPU Spannung|GPU voltage|z|0|0|Spannung am Grafikchip.|Voltage at the graphics chip.
gpuF|gpu|--ping|GPU Lüfter|GPU fan|b|100|0|Lüfter der Grafikkarte in Prozent.|Graphics card fan in percent.
gpuR|fan|--ping|GPU Lüfter 1|GPU fan 1|b|3000|0|Drehzahl des ersten Lüfters der Grafikkarte.|Speed of the card's first fan.
gpuR2|fan|--ping|GPU Lüfter 2|GPU fan 2|b|3000|0|Drehzahl des zweiten Lüfters der Grafikkarte.|Speed of the card's second fan.
enc|gpu|--up|Encoder|Encoder|b|100|0|Video-Aufnahme und Export auf der Grafikkarte.|Video recording and export on the graphics card.
dec|gpu|--up|Decoder|Decoder|b|100|0|Video-Wiedergabe auf der Grafikkarte.|Video playback on the graphics card.
gpuP|gpu|--gpupower|GPU am Watt-Limit?|GPU power limit?|z|0|1|„Ja“ heißt: Die Grafikkarte zieht so viel Strom, wie sie darf. Beim Zocken ist das normal.|“Yes” means the card draws as much power as it may. Normal while gaming.
gpuTh|gpu|--gputemp|GPU gedrosselt?|GPU throttling?|z|0|1|„Ja“ heißt: Die Grafikkarte ist zu heiß und macht sich langsamer.|“Yes” means the card is too hot and slows itself down.
hpwr|volt|--net|GPU Stecker|GPU connector|z|0|-11.4|Spannung am Stromstecker der Grafikkarte. Soll um 12 V liegen.|Voltage at the card's power connector. Should be about 12 V.
ramP|ram|--ram|RAM voll|RAM used|k|100|92|So voll ist der Arbeitsspeicher.|How full the memory is.
ramU|ram|--ram|RAM belegt|RAM in use|z|0|0|Belegter Arbeitsspeicher.|Memory in use.
ramF|ram|--ram|RAM frei|RAM free|z|0|-2048|Freier Arbeitsspeicher.|Memory left.
virP|ram|--swap|RAM + Datei|RAM + page file|b|100|95|Arbeitsspeicher und Auslagerungsdatei zusammen.|Memory and page file together.
virF|ram|--swap|Noch zuteilbar|Still available|z|0|-2048|So viel können Programme noch anfordern. Bei 0 stürzen sie ab.|What programs can still ask for. At 0 they crash.
pagP|ram|--swap|Auslagerung|Page file|b|100|80|Wie stark Windows auf die SSD auslagert. Niedrig ist gut.|How much Windows swaps to the SSD. Low is good.
pagU|ram|--swap|Ausgelagert|Swapped out|z|0|0|Daten, die auf der SSD statt im RAM liegen.|Data on the SSD instead of in memory.
ramC|ram|--gpuclock|RAM Takt|RAM clock|z|0|0|Echter Takt. Bei DDR zählt er doppelt: 1800 MHz sind DDR4-3600.|Real clock. DDR counts double: 1800 MHz is DDR4-3600.
ramMain|ram|--ram|RAM Timings|RAM timings|z|0|0|Die Haupttimings tCL, tRCD, tRP und tRAS. Kleiner ist schneller.|The main timings tCL, tRCD, tRP and tRAS. Lower is faster.
tRC|ram|--ram|tRC|tRC|z|0|0|Zeit, bis eine Speicherzeile wieder geöffnet werden darf.|Time before a memory row may be opened again.
tRFC|ram|--ram|tRFC|tRFC|z|0|0|Dauer einer Auffrischung. Hat viel Einfluss auf die Leistung.|Length of a refresh. Matters a lot for performance.
tCR|ram|--ram|Command Rate|Command rate|z|0|0|1T ist schneller, 2T ist stabiler.|1T is faster, 2T is more stable.
gear|ram|--ram|Gear|Gear|z|0|0|Gear 1: Speicher-Controller und RAM laufen gleich schnell. Das ist bei DDR4 am besten.|Gear 1: controller and memory run at the same speed, best for DDR4.
dimm1|ram|--cputemp|RAM Riegel 1|RAM stick 1|b|95|80|Temperatur des ersten Riegels.|Temperature of the first stick.
dimm2|ram|--cputemp|RAM Riegel 2|RAM stick 2|b|95|80|Temperatur des zweiten Riegels.|Temperature of the second stick.
dimm3|ram|--cputemp|RAM Riegel 3|RAM stick 3|b|95|80|Temperatur des dritten Riegels.|Temperature of the third stick.
dimm4|ram|--cputemp|RAM Riegel 4|RAM stick 4|b|95|80|Temperatur des vierten Riegels.|Temperature of the fourth stick.
fps|game|--ok|FPS|FPS|k|240|0|Bilder pro Sekunde, im Schnitt. Darunter steht das gemessene Programm.|Average frames per second. The measured program is shown below.
fps1|game|--ok|1 % Low|1 % low|k|240|-50|FPS in den langsamsten 1 % der Zeit. Weit unter den FPS heißt: Es ruckelt.|FPS in the slowest 1 % of the time. Far below the FPS means stutter.
fps01|game|--ok|0,1 % Low|0.1 % low|b|240|-30|FPS bei den schlimmsten Rucklern.|FPS during the worst stutters.
ft|game|--net|Bildzeit|Frame time|k|33|20|Zeit pro Bild. Eine ruhige Linie heißt: Es läuft flüssig.|Time per frame. A flat line means it runs smoothly.
gBusy|game|--gpu|GPU rechnet|GPU busy|b|20|0|So lange rechnet die Grafikkarte an einem Bild. Länger als die CPU heißt: Die GPU bremst.|Time the card needs per frame. Longer than the CPU means the GPU is the limit.
cBusy|game|--cpu|CPU rechnet|CPU busy|b|20|0|So lange rechnet der Prozessor an einem Bild. Länger als die GPU heißt: Die CPU bremst.|Time the processor needs per frame. Longer than the GPU means the CPU is the limit.
ssdR|ssd|--disk|SSD liest|SSD read|k|3000|0|So schnell liest die SSD gerade.|How fast the SSD is reading.
ssdW|ssd|--disk|SSD schreibt|SSD write|k|3000|0|So schnell schreibt die SSD gerade.|How fast the SSD is writing.
ssdA|ssd|--disk|SSD Last|SSD load|b|100|0|So beschäftigt ist die SSD.|How busy the SSD is.
ssdT|ssd|--cputemp|SSD Temperatur|SSD temperature|b|85|70|Ab 70 °C wird die SSD langsamer.|Above 70 °C the SSD slows down.
ssdT2|ssd|--cputemp|SSD Controller|SSD controller|b|95|85|Temperatur des Steuerchips. Er ist immer wärmer als der Rest.|Temperature of the controller chip, always warmer than the rest.
ssdL|ssd|--ok|SSD Leben|SSD life left|b|100|-10|Restliche Lebensdauer. 100 % ist neu.|Remaining life. 100 % is new.
ssdE|ssd|--disk|SSD Fehler?|SSD failure?|z|0|1|„Ja“ heißt: sofort Daten sichern.|“Yes” means back up your data now.
ssdN|ssd|--disk|SSD Warnung?|SSD warning?|z|0|1|„Ja“ heißt: Die SSD meldet ein Problem.|“Yes” means the SSD reports a problem.
ssdG|ssd|--disk|SSD geschrieben|SSD written|z|0|0|Alles, was je auf die SSD geschrieben wurde.|Everything ever written to the SSD.
netD|net|--net|Download|Download|k|125000|0|So schnell lädt der PC gerade herunter.|Current download speed.
netU|net|--up|Upload|Upload|k|50000|0|So schnell lädt der PC gerade hoch.|Current upload speed.
netDs|net|--net|Geladen|Downloaded|z|0|0|Heruntergeladen, seit HWiNFO läuft.|Downloaded since HWiNFO started.
netUs|net|--up|Gesendet|Uploaded|z|0|0|Hochgeladen, seit HWiNFO läuft.|Uploaded since HWiNFO started.
v12|volt|--net|Netzteil 12 V|PSU 12 V|z|0|-11.4|Soll um 12 V liegen. Unter 11,4 V stimmt etwas nicht.|Should be about 12 V. Below 11.4 V something is wrong.
v5|volt|--net|Netzteil 5 V|PSU 5 V|z|0|-4.75|Soll um 5 V liegen.|Should be about 5 V.
v3|volt|--net|Netzteil 3,3 V|PSU 3.3 V|z|0|-3|Soll um 3,3 V liegen.|Should be about 3.3 V.
mb|board|--cputemp|Mainboard|Mainboard|b|90|70|Temperatur der Hauptplatine.|Temperature of the mainboard.
pch|board|--cputemp|Chipsatz|Chipset|b|105|90|Temperatur des Chipsatzes auf der Hauptplatine.|Temperature of the mainboard's chipset.
whea|board|--disk|Hardware-Fehler|Hardware errors|z|0|1|Fehler, die Windows an der Hardware gezählt hat. Soll 0 sein.|Hardware errors counted by Windows. Should be 0.
fan1|fan|--ping|Lüfter 1|Fan 1|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
fan2|fan|--ping|Lüfter 2|Fan 2|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
fan3|fan|--ping|Lüfter 3|Fan 3|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
fan4|fan|--ping|Lüfter 4|Fan 4|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
fan5|fan|--ping|Lüfter 5|Fan 5|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
fan6|fan|--ping|Lüfter 6|Fan 6|b|2200|0|Weiterer Lüfter mit dem Namen aus HWiNFO.|Another fan, named as in HWiNFO.
claude5|ai|--net|Claude Code 5 Std.|Claude Code 5 h|z|0|0|Tokens von Claude Code auf diesem PC in den letzten 5 Stunden. Die Claude-App und dein Limit sind nicht dabei.|Claude Code tokens on this PC in the last 5 hours. Not the Claude app, not your limit.
claude7|ai|--net|Claude Code 7 Tage|Claude Code 7 d|z|0|0|Tokens von Claude Code auf diesem PC in den letzten 7 Tagen. Die Claude-App und dein Limit sind nicht dabei.|Claude Code tokens on this PC in the last 7 days. Not the Claude app, not your limit.`;
  const values = {};
  for (const line of ROWS.trim().split('\n')) {
    const [id, group, color, de, en, style, full, warn, whatDe, whatEn] = line.split('|');
    values[id] = { id, group, color, title: { de, en }, style: { z: 'number', b: 'bar', k: 'graph' }[style], full: +full, warn: +warn, what: { de: whatDe, en: whatEn } };
  }
  const groups = { game: { de: 'Zocken', en: 'Gaming' }, cpu: { de: 'Prozessor', en: 'Processor' }, gpu: { de: 'Grafikkarte', en: 'Graphics card' }, ram: { de: 'Arbeitsspeicher', en: 'Memory' },
    ssd: { de: 'SSD', en: 'SSD' }, fan: { de: 'Lüfter', en: 'Fans' }, volt: { de: 'Strom', en: 'Power supply' }, net: { de: 'Internet', en: 'Network' }, board: { de: 'Mainboard', en: 'Mainboard' }, ai: { de: 'KI', en: 'AI' } };
  const boards = {
    gaming: { de: 'Gaming', en: 'Gaming', tiles: 'fps fps1 fps01 ft gpuL cpuK gBusy cBusy gpuW ramP cpuT gpuT gpuH vramP' },
    coding: { de: 'KI + Coding', en: 'AI + coding', tiles: 'gpuL vramP vramF gpuT gpuJ gpuW ramP ramF virF cpuL cpuT ssdR claude5 claude7' },
    video: { de: 'Video', en: 'Video', tiles: 'enc dec gpuL cpuL gpuT cpuT vramP ramP ssdT cpuD ssdW ssdR cpuW gpuW' },
    daily: { de: 'Alltag', en: 'Everyday', tiles: 'cpuT gpuT cpuL ramP ramF ssdT ssdL gpuR fanC1 whea netD netU cpuW gpuW' },
    cpu: { de: 'CPU', en: 'CPU', tiles: 'cpuT cpuL cpuW cpuC cpuK cpuM cpuE cpuA vcore mb fanC1 fanC2 cpuD cpuP' },
    gpu: { de: 'GPU', en: 'GPU', tiles: 'gpuT gpuL gpuW vramP gpuH gpuJ vramU vramF gpuC gpuV gpuF gpuR gpuTh gpuP' },
    ram: { de: 'RAM', en: 'RAM', tiles: 'ramP ramU ramF ramMain dimm1 dimm2 ramC tRFC tRC gear virP virF pagP pagU' },
    fans: { de: 'Lüfter', en: 'Fans', tiles: 'fanC1 fanC2 fan1 fan2 gpuR gpuR2 gpuF cpuT gpuT mb' },
    power: { de: 'Strom', en: 'Power', tiles: 'cpuW gpuW cpuA v12 v5 v3 hpwr vcore gpuV' },
    ssd: { de: 'SSD', en: 'SSD', tiles: 'ssdT ssdT2 ssdL ssdA ssdR ssdW ssdG ssdE ssdN' },
    net: { de: 'Netz', en: 'Network', tiles: 'netD netU netDs netUs pch mb whea' },
  };
  for (const b of Object.values(boards)) b.tiles = b.tiles.split(' ');
  const say = (o, lang) => o?.[lang === 'de' ? 'de' : 'en'] ?? '';
  globalThis.HWINFO = { values, groups, boards, say };
})();
