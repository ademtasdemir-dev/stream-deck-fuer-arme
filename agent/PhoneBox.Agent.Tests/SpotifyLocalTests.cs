using Xunit;

namespace PhoneBox.Agent.Tests;

public class SpotifyLocalTests
{
    [Theory]
    [InlineData(true, "ui.system_media_controls_enabled=false")]
    [InlineData(false, "ui.system_media_controls_enabled=true")]
    [InlineData(false, "audio.normalize_v2=false")] // ohne Zeile gilt der Standard: an
    public void TheLineDecides(bool hidden, string line) => Assert.Equal(hidden, SpotifyLocal.HiddenIn(["app.x=1", line]));

    [Fact]
    public void TheLastUserCounts()
    {
        var dir = Directory.CreateTempSubdirectory("sda-spotify-").FullName;
        try
        {
            Assert.False(SpotifyLocal.Hidden([dir, Path.Combine(dir, "nein")]));
            foreach (var (user, on, day) in new[] { ("alt-user", "true", 1), ("neu-user", "false", 2) })
            {
                var d = Directory.CreateDirectory(Path.Combine(dir, "Users", user)).FullName;
                File.WriteAllText(Path.Combine(d, "prefs"), $"ui.system_media_controls_enabled={on}\n");
                File.SetLastWriteTimeUtc(Path.Combine(d, "prefs"), new DateTime(2027, 1, day, 0, 0, 0, DateTimeKind.Utc));
            }
            Assert.True(SpotifyLocal.Hidden([dir]));
        }
        finally { Directory.Delete(dir, true); }
    }
}
