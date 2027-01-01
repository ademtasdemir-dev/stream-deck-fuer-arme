using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
#if WINDOWS
using System.Diagnostics;
using System.IO.MemoryMappedFiles;
using Microsoft.Win32;
#endif

namespace PhoneBox.Agent;

/// <summary>Ein Messwert, wie HWiNFO ihn liefert. <see cref="Max"/> ist der höchste Wert seit dem Start von HWiNFO.</summary>
public sealed record HwReading(string Id, string Sensor, string Label, string Unit, double Num, double Max);

/// <summary>
/// Liest alle Messwerte aus HWiNFO, für die Widgets „PC-Wert“ und „PC-Werte“. Zwei Wege: „Shared Memory Support“ liefert
/// alles (in der Gratis-Version 12 Stunden lang), „HWiNFO Gadget“ nur die angehakten Werte, dafür ohne Grenze. Es wird nur
/// gelesen, und nur, solange ein Gerät danach fragt.
/// </summary>
public sealed class HwInfo(ILogger<HwInfo> log)
{
    public sealed record Snapshot(string? Source, bool Running, IReadOnlyList<HwReading> All, IReadOnlyDictionary<string, HwReading> Known);

    private static readonly Snapshot Nothing = new(null, false, [], new Dictionary<string, HwReading>());
    private readonly Lock _gate = new();
    private Snapshot _last = Nothing;
    private long _at;
    private bool _told;

    /// <summary>For tests: readings in place of HWiNFO's.</summary>
    internal Func<IReadOnlyList<HwReading>?>? Fake { get; init; }

    public Snapshot Get()
    {
        lock (_gate)
        {
            if (_at != 0 && Environment.TickCount64 - _at < 900) return _last; // mehrere Geräte teilen sich eine Messung
            try { _last = Read(); _told = false; }
            catch (Exception e) { if (!_told) { _told = true; log.LogWarning("HWiNFO: {Error}", e.Message); } _last = Nothing; }
            _at = Environment.TickCount64;
            return _last;
        }
    }

    private Snapshot Read()
    {
        if (Fake is { } fake) return fake() is { } made ? new("memory", true, made, HwCatalog.Match(made)) : Nothing;
#if WINDOWS
        var memory = Memory();
        var gadget = Gadget();
        var all = memory is null ? gadget : [.. memory, .. gadget.Where(g => !memory.Any(m => m.Label == g.Label && m.Sensor == g.Sensor))];
        return new(memory is not null ? "memory" : gadget.Count > 0 ? "gadget" : null, memory is not null || Running(), all, HwCatalog.Match(all));
#else
        return Nothing;
#endif
    }

#if WINDOWS
    private static bool Running()
    {
        var found = Process.GetProcessesByName("HWiNFO64");
        foreach (var p in found) p.Dispose();
        return found.Length > 0;
    }

    private const uint Magic = 0x53695748; // „HWiS“

    /// <summary>Alle Werte aus dem gemeinsamen Speicher, null wenn er aus ist.</summary>
    private static List<HwReading>? Memory()
    {
        try
        {
            using var file = MemoryMappedFile.OpenExisting(@"Global\HWiNFO_SENS_SM2", MemoryMappedFileRights.Read);
            using var view = file.CreateViewAccessor(0, 0, MemoryMappedFileAccess.Read);
            var data = new byte[Math.Min(view.Capacity, 16 * 1024 * 1024)];
            view.ReadArray(0, data, 0, data.Length);
            return Parse(data);
        }
        catch (FileNotFoundException) { return null; }
    }

    /// <summary>Die Werte, die in HWiNFO unter „HWiNFO Gadget“ angehakt sind.</summary>
    private static List<HwReading> Gadget()
    {
        var found = new List<HwReading>();
        using var key = Registry.CurrentUser.OpenSubKey(@"Software\HWiNFO64\VSB", false);
        if (key is null) return found;
        foreach (var name in key.GetValueNames().Where(n => n.StartsWith("Label", StringComparison.OrdinalIgnoreCase)))
        {
            var i = name[5..];
            if (key.GetValue("Value" + i) is not string shown || key.GetValue(name) is not string label) continue; // Sensor gerade weg
            if (GadgetValue(shown, key.GetValue("ValueRaw" + i) as string) is not { } v) continue;
            found.Add(new HwReading("", (key.GetValue("Sensor" + i) as string ?? "").Trim(), label.Trim(), v.Unit, v.Num, v.Num));
        }
        return found;
    }
#endif

    /// <summary>„47,0 °C“ und der rohe Wert „47.0“ (je nach Windows mit Komma oder Punkt) als Zahl und Einheit.</summary>
    internal static (double Num, string Unit)? GadgetValue(string shown, string? raw)
    {
        shown = shown.Trim();
        var cut = shown.LastIndexOf(' ');
        var unit = cut > 0 ? shown[(cut + 1)..] : "";
        var text = (raw ?? (cut > 0 ? shown[..cut] : shown)).Trim().Replace(',', '.');
        if (shown is "Yes" or "No" or "Ja" or "Nein") return (shown is "Yes" or "Ja" ? 1 : 0, "Yes/No");
        return double.TryParse(text, NumberStyles.Float, CultureInfo.InvariantCulture, out var n) ? (n, unit) : null;
    }

    /// <summary>Zerlegt den gemeinsamen Speicher von HWiNFO. Alle Längen und Stellen kommen von dort und werden geprüft.</summary>
    internal static List<HwReading>? Parse(byte[] d)
    {
        uint U(long o) => o >= 0 && o + 4 <= d.Length ? BitConverter.ToUInt32(d, (int)o) : 0;
        double F(long o) => o >= 0 && o + 8 <= d.Length ? BitConverter.ToDouble(d, (int)o) : double.NaN;
        string S(long o, int n)
        {
            if (o < 0 || o + n > d.Length) return "";
            var end = Array.IndexOf(d, (byte)0, (int)o, n);
            return Encoding.Latin1.GetString(d, (int)o, end < 0 ? n : end - (int)o).Trim(); // HWiNFO schreibt ANSI
        }
        if (U(0) != 0x53695748) return null;
        long sensors = U(20), sensorSize = U(24), sensorCount = U(28), values = U(32), valueSize = U(36), valueCount = U(40);
        if (sensorSize < 264 || valueSize < 316 || sensorCount > 2000 || valueCount > 20000) return null;
        var names = new string[sensorCount];
        var ids = new ulong[sensorCount];
        for (long i = 0; i < sensorCount; i++)
        {
            var o = sensors + i * sensorSize;
            ids[i] = U(o) * 100UL + U(o + 4);
            names[i] = S(o + 136, 128) is { Length: > 0 } own ? own : S(o + 8, 128);
        }
        var found = new List<HwReading>();
        for (long i = 0; i < valueCount; i++)
        {
            var o = values + i * valueSize;
            var sensor = U(o + 4);
            if (U(o) == 0 || sensor >= sensorCount) continue;
            var label = S(o + 140, 128) is { Length: > 0 } own ? own : S(o + 12, 128);
            found.Add(new HwReading($"{ids[sensor]}/{U(o + 8)}", names[sensor], label, S(o + 268, 16), F(o + 284), F(o + 300)));
        }
        return found;
    }

    /// <summary>Die Antwort für ein Gerät: die bekannten Werte und die frei gewählten aus <paramref name="extra"/>.</summary>
    internal static object Answer(Snapshot s, string? front, long? claude5, long? claude7, IEnumerable<string> extra, long now)
    {
        static object?[] Cell(HwReading r) => [Num(r.Num), r.Unit, Num(r.Max)];
        static double? Num(double v) => double.IsFinite(v) ? Math.Round(v, 3) : null;
        var v = s.Known.ToDictionary(k => k.Key, k => Cell(k.Value));
        var names = s.Known.Where(k => HwCatalog.ShowsOwnName(k.Key)).ToDictionary(k => k.Key, k => k.Value.Label);
        if (claude5 is { } a) v["claude5"] = [a, "tok", null];
        if (claude7 is { } b) v["claude7"] = [b, "tok", null];
        foreach (var id in extra.Distinct().Take(60))
            if (s.All.FirstOrDefault(r => r.Id == id) is { Id.Length: > 0 } r) { v["#" + id] = Cell(r); names["#" + id] = r.Label; }
        // „PresentMon [cod.exe]“: von welchem Programm die FPS stammen
        var game = s.Known.TryGetValue("fps", out var fps) && Regex.Match(fps.Sensor, @"\[([^\]]+)\]") is { Success: true } m ? m.Groups[1].Value : null;
        return new { source = s.Source, running = s.Running, front, game, at = now, values = v, names };
    }
}

/// <summary>
/// Welcher Messwert ist welcher? Findet die üblichen Werte unter den deutschen und englischen Namen von HWiNFO. Die Liste
/// stammt aus LAGZERO Studio (Sensors.cs). Titel, Grenzen und Erklärungen stehen im Panel (widgets/hwinfo-daten.js).
/// </summary>
internal static class HwCatalog
{
    private sealed record Spec(string Id, Regex Sensor, Regex Label, string Unit);

    private static readonly Spec[] All = [.. Lines("""
        cpuT	^CPU.*Enhanced|^CPU	^(CPU-Paket|CPU Package)$	°C
        cpuL	^CPU	^(Gesamte CPU-Auslastung|Total CPU Usage)$
        cpuK	^CPU	^(Maximale CPU-/Thread-Auslastung|Max CPU/Thread Usage)$
        cpuW	^CPU	^(CPU-Gesamt-Leistungsaufnahme|CPU Package Power)$	W
        cpuC	^CPU	^(P-core 0 Takt|P-core 0 Clock|Core 0 Clock|Kern 0 Takt)
        cpuE	^CPU	^(Durchschnittlicher effektiver Takt|Average Effective Clock)$
        cpuM	^CPU	^(Kern-Maximum|Core Max)$	°C
        cpuD	^CPU	^(Thermische Paket-/Ring-Drosselung|Package/Ring Thermal Throttling)$
        cpuP	^CPU	^(Paket-/Ring-Leistungsgrenze überschritten|Package/Ring Power Limit Exceeded)$
        vcore		^Vcore$	V
        cpuA	^CPU	^(VR VCC Strom|VR VCC Current)	A
        fanC1		^(CPU1|CPU|CPU Fan)$	RPM
        fanC2		^(CPU2|CPU_OPT)$	RPM
        gpuT	GPU	^(GPU-Temperatur|GPU Temperature)$	°C
        gpuH	GPU	Hot.?Spot	°C
        gpuJ	GPU	^(GPU-Speicher Sperrschicht-Temperatur|GPU Memory Junction Temperature)$	°C
        gpuL	GPU	^(GPU Kernlast|GPU Core Load)$
        vramP	GPU	^(GPU Speichernutzung|GPU Memory Usage)$	%
        vramU	GPU	^(Zugeteilter GPU-Speicher|GPU Memory Allocated)$
        vramF	GPU	^(Verfügbarer GPU-Speicher|GPU Memory Available)$
        gpuW	GPU	^(GPU Leistung|GPU Power)$	W
        gpuC	GPU	^(GPU-Takt|GPU Clock)$
        gpuV	GPU	^(GPU-Kern-Spannung|GPU Core Voltage)$	V
        gpuF	GPU	^(GPU Lüfter1|GPU Fan1|GPU Lüfter|GPU Fan)$	%
        gpuR	GPU	^(GPU Lüfter1|GPU Fan1|GPU Lüfter|GPU Fan)$	RPM
        gpuR2	GPU	^(GPU Lüfter2|GPU Fan2)$	RPM
        enc	GPU	^GPU Video Encode 0
        dec	GPU	^GPU Video Decode 0
        gpuP	GPU	^(Leistungsgrenzwert - Leistung|Performance Limit - Power)$
        gpuTh	GPU	^(Leistungsgrenzwert - Thermisch|Performance Limit - Thermal)$
        hpwr	GPU	^GPU 12VHPWR (Spannung|Voltage)|^GPU 12V-2x6.*(Spannung|Voltage)	V
        ramP		^(Auslastung des physikalischen Speichers|Physical Memory Load)$
        ramU		^(Physikalischer Speicher verwendet|Physical Memory Used)$
        ramF		^(Physikalischer Speicher verfügbar|Physical Memory Available)$
        virP		^(Auslastung des virtuellen Speichers|Virtual Memory Load)$
        virF		^(Virtueller Speicher verfügbar|Virtual Memory Available)$
        pagP		^(Auslastung der Auslagerungsdatei|Page File Usage)$
        pagU		^(Page File Used|Auslagerungsdatei verwendet)$
        ramC		^(Speichertakt|Memory Clock)$
        tCL	Speicher-Zeitangaben|Memory Timings	^Tcas
        tRCD	Speicher-Zeitangaben|Memory Timings	^Trcd
        tRP	Speicher-Zeitangaben|Memory Timings	^Trp
        tRAS	Speicher-Zeitangaben|Memory Timings	^Tras
        tRC	Speicher-Zeitangaben|Memory Timings	^Trc$|^Trc 
        tRFC	Speicher-Zeitangaben|Memory Timings	^Trfc
        tCR	Speicher-Zeitangaben|Memory Timings	^Command Rate|^Befehlsrate
        gear	Speicher-Zeitangaben|Memory Timings	^Gear Mode|^Getriebe
        fps	^PresentMon	^(Bildrate angezeigt|Framerate Displayed) \(avg\)
        fps1	^PresentMon	^(Bildrate angezeigt|Framerate Displayed) \(1% low\)
        fps01	^PresentMon	^(Bildrate angezeigt|Framerate Displayed) \(0\.1% low\)
        ft	^PresentMon	^Frame Time Presented \(avg\)
        gBusy	^PresentMon	^GPU Busy \(avg\)
        cBusy	^PresentMon	^CPU Busy \(avg\)
        ssdR	^Drive|^Laufwerk	^(Leserate|Read Rate)$
        ssdW	^Drive|^Laufwerk	^(Schreibrate|Write Rate)$
        ssdA	^Drive|^Laufwerk	^(Gesamtaktivität|Total Activity)$
        ssdT	^S\.M\.A\.R\.T	^(Laufwerkstemperatur|Drive Temperature)$	°C
        ssdT2	^S\.M\.A\.R\.T	^(Laufwerkstemperatur|Drive Temperature) [23]$	°C
        ssdL	^S\.M\.A\.R\.T	^(Verbleibende Lebensdauer|Drive Remaining Life)
        ssdE	^S\.M\.A\.R\.T	^(Festplattenfehler|Drive Failure)$
        ssdN	^S\.M\.A\.R\.T	^(Festplattenwarnung|Drive Warning)$
        ssdG	^S\.M\.A\.R\.T	^(Host-Schreibvorgänge insgesamt|Total Host Writes)$
        netD	^Net	^(Aktuelle Download-Rate|Current DL rate)$
        netU	^Net	^(Aktuelle Upload-Rate|Current UP rate)$
        netDs	^Net	^(Summe Download|Total DL)$
        netUs	^Net	^(Summe Upload|Total UP)$
        v12		^\+12V$	V
        v5		^\+5V$	V
        v3		^\+3[.,]3V	V
        mb		^(Hauptplatine|Motherboard)$	°C
        pch		^(PCH Temperatur|PCH Temperature)$	°C
        whea	WHEA	^(Gesamtfehler|Total Errors)$
        """)];

    private static IEnumerable<Spec> Lines(string text) => text.Split('\n', StringSplitOptions.RemoveEmptyEntries).Select(l =>
    {
        var p = l.TrimEnd('\r').Split('\t');
        return new Spec(p[0].Trim(), new Regex(p[1], RegexOptions.CultureInvariant), new Regex(p[2], RegexOptions.CultureInvariant), p.Length > 3 ? p[3] : "");
    });

    internal static IReadOnlyList<string> Ids { get; } = [.. All.Select(s => s.Id), .. Numbered("fan", 6), .. Numbered("dimm", 4), "claude5", "claude7"];

    /// <summary>Bei Lüftern und Riegeln ist der Name von HWiNFO der bessere Titel.</summary>
    internal static bool ShowsOwnName(string id) => Regex.IsMatch(id, "^fan[1-6]$");

    private static IEnumerable<string> Numbered(string name, int n) => Enumerable.Range(1, n).Select(i => name + i);

    private static readonly Regex Dimm = new(@"DIMM\[?\d", RegexOptions.CultureInvariant);

    internal static Dictionary<string, HwReading> Match(IReadOnlyList<HwReading> all)
    {
        var found = new Dictionary<string, HwReading>(StringComparer.Ordinal);
        foreach (var s in All)
        {
            // die Teile eines Sensor-Musters gelten der Reihe nach: „Enhanced“ geht vor jedem anderen CPU-Sensor
            foreach (var part in s.Sensor.ToString().Split('|').Select(p => p == "" ? null : new Regex(p, RegexOptions.CultureInvariant)))
                if (all.FirstOrDefault(r => (part is null || part.IsMatch(r.Sensor)) && s.Label.IsMatch(r.Label) && (s.Unit == "" || r.Unit == s.Unit)) is { } hit)
                {
                    found[s.Id] = hit;
                    break;
                }
        }
        var used = found.Values.ToHashSet();
        var n = 0;
        foreach (var r in all.Where(r => r.Unit == "RPM" && r.Num > 0 && !used.Contains(r)).Take(6)) found["fan" + ++n] = r;
        n = 0;
        foreach (var r in all.Where(r => r.Unit == "°C" && Dimm.IsMatch(r.Label)).Take(4)) found["dimm" + ++n] = r;
        return found;
    }
}

/// <summary>
/// Zählt Tokens aus den lokalen Protokollen von Claude Code (~/.claude/projects). Gelesen werden nur Zahlen und Zeiten, nie
/// Texte oder Zugangsdaten. Die Claude-App und das eigentliche Limit stehen dort nicht.
/// </summary>
public sealed partial class ClaudeTokens
{
    private sealed class LogFile { public long At; public readonly Dictionary<string, (DateTime Time, long Tokens)> Hits = []; }

    private readonly Dictionary<string, LogFile> _files = [];
    private readonly Lock _gate = new();
    private (long Five, long Week)? _last;
    private long _at;
    private Task? _work;

    internal string Root { get; init; } = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.UserProfile), ".claude", "projects");

    /// <summary>Tokens der letzten 5 Stunden und 7 Tage. Null, solange zum ersten Mal gezählt wird oder wenn es keine Protokolle gibt.</summary>
    public (long Five, long Week)? Get()
    {
        lock (_gate)
        {
            if ((_work is null || _work.IsCompleted) && (_at == 0 || Environment.TickCount64 - _at > 30_000))
            {
                _at = Environment.TickCount64;
                _work = Task.Run(() => { var n = Count(DateTime.UtcNow); lock (_gate) _last = n; }); // viele MB beim ersten Mal: nie in der Anfrage
            }
            return _last;
        }
    }

    internal (long Five, long Week)? Count(DateTime now)
    {
        if (!Directory.Exists(Root)) return null;
        var edge = now.AddDays(-7);
        try
        {
            foreach (var path in Directory.EnumerateFiles(Root, "*.jsonl", SearchOption.AllDirectories))
                try { Scan(path, edge); } catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { }
        long Sum(DateTime from) => _files.Values.SelectMany(f => f.Hits).Where(h => h.Value.Time >= from)
            .GroupBy(h => h.Key).Sum(g => g.Max(h => h.Value.Tokens)); // eine Antwort steht oft mehrfach im Protokoll
        return (Sum(now.AddHours(-5)), Sum(edge));
    }

    private void Scan(string path, DateTime edge)
    {
        var info = new FileInfo(path);
        if (info.LastWriteTimeUtc < edge) { _files.Remove(path); return; }
        if (!_files.TryGetValue(path, out var file) || info.Length < file.At) _files[path] = file = new LogFile();
        if (info.Length == file.At) return;
        using var stream = new FileStream(path, FileMode.Open, FileAccess.Read, FileShare.ReadWrite | FileShare.Delete);
        stream.Position = file.At;
        using var line = new MemoryStream();
        var block = new byte[1 << 20];
        int n;
        while ((n = stream.Read(block, 0, block.Length)) > 0)
        {
            var from = 0;
            for (var k = 0; k < n; k++)
            {
                if (block[k] != '\n') continue;
                line.Write(block, from, k - from);
                Line(Encoding.UTF8.GetString(line.GetBuffer(), 0, (int)line.Length), file);
                file.At += line.Length + 1;
                line.SetLength(0);
                from = k + 1;
            }
            line.Write(block, from, n - from); // eine halbe letzte Zeile kommt beim nächsten Mal dran
        }
    }

    private static void Line(string s, LogFile file)
    {
        var usage = s.IndexOf("\"usage\":{", StringComparison.Ordinal);
        if (usage < 0 || !s.Contains("\"type\":\"assistant\"", StringComparison.Ordinal)) return;
        var times = Stamp().Matches(s);
        if (times.Count == 0 || !DateTime.TryParse(times[^1].Groups[1].Value, CultureInfo.InvariantCulture,
            DateTimeStyles.AdjustToUniversal | DateTimeStyles.AssumeUniversal, out var time)) return;
        long tokens = 0;
        var seen = new HashSet<string>();
        foreach (Match m in Count().Matches(s, usage))
            if (seen.Add(m.Groups[1].Value)) tokens += long.Parse(m.Groups[2].Value, CultureInfo.InvariantCulture);
        if (tokens == 0) return;
        var key = Message().Match(s) is { Success: true } id ? id.Groups[1].Value : $"{time.Ticks}/{tokens}";
        if (!file.Hits.TryGetValue(key, out var old) || tokens > old.Tokens) file.Hits[key] = (time, tokens);
    }

    [GeneratedRegex("\"timestamp\":\"([^\"]+)\"")] private static partial Regex Stamp();
    [GeneratedRegex("\"id\":\"(msg_[^\"]+)\"")] private static partial Regex Message();
    [GeneratedRegex("\"(input_tokens|output_tokens|cache_creation_input_tokens)\":(\\d{1,15})")] private static partial Regex Count();
}
