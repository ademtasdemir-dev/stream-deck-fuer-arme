using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Xunit;

namespace PhoneBox.Agent.Tests;

/// <summary>HWiNFO: gemeinsamer Speicher, Zuordnung der Messwerte und die Antwort für das Gerät. Namen und Zahlen wie auf Adems PC.</summary>
public class HwInfoTests
{
    private static readonly (string Sensor, string Label, string Unit, double Value)[] Pc =
    [
        ("System: ASRock Z790M PG Lightning/D4", "Physikalischer Speicher verfügbar", "MB", 24050),
        ("System: ASRock Z790M PG Lightning/D4", "Auslastung des physikalischen Speichers", "%", 26),
        ("CPU [#0]: Intel Core i7-13700K", "P-core 0 Takt", "MHz", 5287),
        ("CPU [#0]: Intel Core i7-13700K", "Gesamte CPU-Auslastung", "%", 1.16),
        ("CPU [#0]: Intel Core i7-13700K: DTS", "CPU-Paket", "°C", 99),
        ("CPU [#0]: Intel Core i7-13700K: DTS", "Thermische Paket-/Ring-Drosselung", "Yes/No", 0),
        ("CPU [#0]: Intel Core i7-13700K: Enhanced", "CPU-Paket", "°C", 36),
        ("Speicher-Zeitangaben", "Tcas", "T", 18), ("Speicher-Zeitangaben", "Trc", "T", 64), ("Speicher-Zeitangaben", "Trfc", "T", 630),
        ("ASRock Z790M PG Lightning/D4 (Nuvoton NCT6796D)", "CPU", "°C", 8),
        ("ASRock Z790M PG Lightning/D4 (Nuvoton NCT6796D)", "CPU1", "RPM", 796),
        ("ASRock Z790M PG Lightning/D4 (Nuvoton NCT6796D)", "Gehäuse3", "RPM", 900),
        ("DIMM Temperatur-Sensor", "DIMM[1] Temperatur (BANK 0/Controller0-ChannelA-DIMM1)", "°C", 33.5),
        ("dGPU [#0]: NVIDIA GeForce RTX 4080", "GPU-Hot-Spot-Temperatur", "°C", 40.19),
        ("dGPU [#0]: NVIDIA GeForce RTX 4080", "GPU Lüfter1", "RPM", 1100), ("dGPU [#0]: NVIDIA GeForce RTX 4080", "GPU Lüfter1", "%", 30),
        ("PresentMon [cod.exe]", "Bildrate angezeigt (avg)", "FPS", 165), ("PresentMon [cod.exe]", "Bildrate angezeigt (1%)", "FPS", 1), ("PresentMon [cod.exe]", "Bildrate angezeigt (1% low)", "FPS", 118),
    ];

    /// <summary>Baut den Speicher so auf, wie HWiNFO ihn schreibt.</summary>
    private static byte[] Memory()
    {
        const int sensorSize = 392, valueSize = 460, start = 48;
        var sensors = Pc.Select(p => p.Sensor).Distinct().ToList();
        var d = new byte[start + sensors.Count * sensorSize + Pc.Length * valueSize];
        void U(int o, long v) => BitConverter.GetBytes((uint)v).CopyTo(d, o);
        void S(int o, string s) => Encoding.Latin1.GetBytes(s).CopyTo(d, o);
        var values = start + sensors.Count * sensorSize;
        U(0, 0x53695748); U(20, start); U(24, sensorSize); U(28, sensors.Count); U(32, values); U(36, valueSize); U(40, Pc.Length);
        for (var i = 0; i < sensors.Count; i++) { U(start + i * sensorSize, 1000 + i); S(start + i * sensorSize + 8, sensors[i]); }
        for (var i = 0; i < Pc.Length; i++)
        {
            var o = values + i * valueSize;
            U(o, 1); U(o + 4, sensors.IndexOf(Pc[i].Sensor)); U(o + 8, 500 + i);
            S(o + 12, Pc[i].Label); S(o + 268, Pc[i].Unit);
            BitConverter.GetBytes(Pc[i].Value).CopyTo(d, o + 284); BitConverter.GetBytes(Pc[i].Value * 2).CopyTo(d, o + 300);
        }
        return d;
    }

    [Fact]
    public void TheSharedMemoryIsRead()
    {
        var all = HwInfo.Parse(Memory())!;
        Assert.Equal(Pc.Length, all.Count);
        var hot = Assert.Single(all, r => r.Label == "GPU-Hot-Spot-Temperatur");
        Assert.Equal(("dGPU [#0]: NVIDIA GeForce RTX 4080", "°C", 40.19, 80.38), (hot.Sensor, hot.Unit, hot.Num, hot.Max));
        Assert.Equal(all.Count, all.Select(r => r.Id).Distinct().Count());
    }

    [Fact]
    public void BrokenMemoryNeverThrows()
    {
        Assert.Null(HwInfo.Parse([]));
        Assert.Null(HwInfo.Parse(new byte[64]));
        var good = Memory();
        foreach (var cut in new[] { 44, 60, 900, good.Length / 2, good.Length - 1 }) Assert.NotNull(HwInfo.Parse(good[..cut]));
        foreach (var at in new[] { 20, 32 }) { var bad = Memory(); BitConverter.GetBytes(uint.MaxValue).CopyTo(bad, at); Assert.NotNull(HwInfo.Parse(bad)); }
        foreach (var at in new[] { 28, 40 }) { var bad = Memory(); BitConverter.GetBytes(uint.MaxValue).CopyTo(bad, at); Assert.Null(HwInfo.Parse(bad)); }
    }

    [Fact]
    public void EveryValueFindsItsSensor()
    {
        var k = HwCatalog.Match(HwInfo.Parse(Memory())!);
        Assert.Equal(36, k["cpuT"].Num); // „Enhanced“ geht vor
        Assert.Equal(796, k["fanC1"].Num); // nicht die 8 °C, die auch „CPU“ heißen
        Assert.Equal((1100.0, 30.0), (k["gpuR"].Num, k["gpuF"].Num));
        Assert.Equal((165.0, 118.0), (k["fps"].Num, k["fps1"].Num));
        Assert.Equal((18.0, 64.0, 630.0), (k["tCL"].Num, k["tRC"].Num, k["tRFC"].Num));
        Assert.Equal(900, k["fan1"].Num); // jeder weitere Lüfter
        Assert.Equal(33.5, k["dimm1"].Num);
        Assert.Equal(0, k["cpuD"].Num);
        Assert.False(k.ContainsKey("ssdT"));
        Assert.False(k.ContainsKey("fan2"));
    }

    [Fact]
    public void TheAnswerHoldsValuesTheGameAndChosenSensors()
    {
        var all = HwInfo.Parse(Memory())!;
        var hw = new HwInfo(NullLogger<HwInfo>.Instance) { Fake = () => all };
        var own = all.First(r => r.Label == "P-core 0 Takt").Id;
        var j = JsonSerializer.SerializeToElement(HwInfo.Answer(hw.Get(), "cod", 1234, 5678, [own, "gibt/es nicht", own], 1));
        Assert.Equal(("memory", "cod", "cod.exe"), (j.GetProperty("source").GetString(), j.GetProperty("front").GetString(), j.GetProperty("game").GetString()));
        var v = j.GetProperty("values");
        Assert.Equal(40.19, v.GetProperty("gpuH")[0].GetDouble());
        Assert.Equal(1234, v.GetProperty("claude5")[0].GetInt64());
        Assert.Equal(5287, v.GetProperty("#" + own)[0].GetDouble());
        Assert.Equal("Gehäuse3", j.GetProperty("names").GetProperty("fan1").GetString());
        Assert.Single(v.EnumerateObject(), p => p.Name.StartsWith('#'));
    }

    [Fact]
    public void WithoutHwInfoTheAnswerIsEmptyAndSaysSo()
    {
        var hw = new HwInfo(NullLogger<HwInfo>.Instance) { Fake = () => throw new InvalidOperationException("kaputt") };
        var j = JsonSerializer.SerializeToElement(HwInfo.Answer(hw.Get(), null, null, null, [], 1));
        Assert.Equal(JsonValueKind.Null, j.GetProperty("source").ValueKind);
        Assert.Empty(j.GetProperty("values").EnumerateObject());
    }

    [Theory]
    [InlineData("47,0 °C", "47.0", 47.0, "°C")]
    [InlineData("1.250 V", "1,25", 1.25, "V")]
    [InlineData("Yes", "1", 1.0, "Yes/No")]
    [InlineData("12 RPM", null, 12.0, "RPM")]
    public void GadgetValuesAreUnderstood(string shown, string? raw, double number, string unit) => Assert.Equal((number, unit), HwInfo.GadgetValue(shown, raw));

    [Fact]
    public void ThePhoneMayReadTheValuesButNotTheList()
    {
        Assert.True(Lan.AllowedOverLan("/api/hwinfo"));
        Assert.False(Lan.AllowedOverLan("/api/hwinfo/list"));
    }

    /// <summary>Jede Kennung im Panel muss es am PC geben und umgekehrt, und jede Kachel der Vorlagen muss eine sein.</summary>
    [Fact]
    public void ThePanelAndTheTemplatesKnowTheSameValues()
    {
        var root = AppContext.BaseDirectory;
        while (!File.Exists(Path.Combine(root, "CHANGELOG.md"))) root = Path.GetDirectoryName(root)!;
        var rows = File.ReadAllLines(Path.Combine(root, "android/app/src/main/assets/www/widgets/hwinfo-daten.js")).Where(l => l.Split('|').Length == 10 && !l.StartsWith("//")).Select(l => l.Split('|')).ToList();
        string[] parts = ["tCL", "tRCD", "tRP", "tRAS"]; // stecken zusammen in „RAM Timings“
        Assert.Equal(HwCatalog.Ids.Except(parts).Append("ramMain").Order(), rows.Select(r => r[0]).Order());
        Assert.All(rows, r => Assert.All(r, cell => Assert.NotEqual("", cell)));
        using var t = JsonDocument.Parse(File.ReadAllText(Path.Combine(root, "agent/PhoneBox.Agent/templates.json")));
        var used = t.RootElement.EnumerateArray().SelectMany(x => x.GetProperty("widgets").EnumerateArray()).Where(w => w.GetProperty("type").GetString() == "hwtile").Select(w => w.GetProperty("options").GetProperty("sensor").GetString()).ToList();
        Assert.Equal(133, used.Count);
        Assert.All(used, id => Assert.Contains(rows, r => r[0] == id));
    }

    [Fact]
    public void ClaudeTokensAreCountedOncePerAnswer()
    {
        var dir = Directory.CreateTempSubdirectory("sda-tokens-").FullName;
        try
        {
            var now = new DateTime(2027, 1, 1, 12, 0, 0, DateTimeKind.Utc);
            static string Row(string id, string at, int input, int output) => JsonSerializer.Serialize(new { type = "assistant", timestamp = at,
                message = new { id = "msg_" + id, usage = new { input_tokens = input, cache_creation_input_tokens = 5, cache_read_input_tokens = 99999, output_tokens = output } } });
            var file = Path.Combine(dir, "a.jsonl");
            File.WriteAllText(file, string.Join('\n', Row("1", "2027-01-01T11:00:00Z", 10, 1), Row("1", "2027-01-01T11:00:01Z", 10, 20), Row("2", "2026-12-30T11:00:00Z", 100, 0), Row("3", "2026-12-01T11:00:00Z", 7000, 0), """{"type":"user"}""") + "\n");
            File.SetLastWriteTimeUtc(file, now);
            var t = new ClaudeTokens { Root = dir };
            Assert.Equal((35L, 140L), t.Count(now));
            File.AppendAllText(file, Row("4", "2027-01-01T11:30:00Z", 1, 1)); // halbe Zeile: zählt erst mit dem Umbruch
            File.SetLastWriteTimeUtc(file, now);
            Assert.Equal((35L, 140L), t.Count(now));
            File.AppendAllText(file, "\n");
            File.SetLastWriteTimeUtc(file, now);
            Assert.Equal((42L, 147L), t.Count(now));
            Assert.Null(new ClaudeTokens { Root = Path.Combine(dir, "nein") }.Count(now));
        }
        finally { Directory.Delete(dir, true); }
    }
}
