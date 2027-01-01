using System.Diagnostics;

namespace PhoneBox.Agent;

/// <summary>
/// Sieht nach, ob das Spotify-Programm auf diesem PC seine Musik vor Windows versteckt. Ist in Spotify das Overlay für
/// Medientasten aus, meldet es Windows nichts, und kein anderes Programm sieht oder steuert, was läuft. Gelesen wird nur
/// diese eine Zeile der Spotify-Einstellungen.
/// </summary>
internal static class SpotifyLocal
{
    private const string Line = "ui.system_media_controls_enabled=";

    internal static bool HiddenIn(IEnumerable<string> prefs) =>
        prefs.LastOrDefault(l => l.StartsWith(Line, StringComparison.Ordinal)) is { } set && set[Line.Length..].Trim().Equals("false", StringComparison.OrdinalIgnoreCase);

    /// <summary>Der zuletzt benutzte Spotify-Nutzer zählt.</summary>
    internal static bool Hidden(IEnumerable<string> folders)
    {
        var latest = folders.Select(f => Path.Combine(f, "Users")).Where(Directory.Exists).SelectMany(Directory.GetDirectories)
            .Select(d => new FileInfo(Path.Combine(d, "prefs"))).Where(f => f.Exists).MaxBy(f => f.LastWriteTimeUtc);
        return latest is not null && HiddenIn(File.ReadLines(latest.FullName));
    }

    internal static object Status()
    {
        if (!OperatingSystem.IsWindows()) return new { running = false, hidden = false };
        try
        {
            var found = Process.GetProcessesByName("Spotify");
            foreach (var p in found) p.Dispose();
            var packages = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "Packages");
            string[] folders = [Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.ApplicationData), "Spotify"),
                .. Directory.Exists(packages) ? Directory.GetDirectories(packages, "SpotifyAB.SpotifyMusic_*").Select(d => Path.Combine(d, "LocalState", "Spotify")) : []];
            return new { running = found.Length > 0, hidden = Hidden(folders) };
        }
        catch (Exception e) when (e is IOException or UnauthorizedAccessException) { return new { running = false, hidden = false }; }
    }
}
