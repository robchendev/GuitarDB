using System.ComponentModel.DataAnnotations;
using System.IO.Compression;
using System.Text.Json;
using AlphaTab;
using AlphaTab.Core.EcmaScript;
using AlphaTab.Importer;
using Backend.Entities;

namespace Backend.Services.Notation;

public static class NotationImporter
{
  public const int MaxUploadBytes = 8 * 1024 * 1024;
  public const int MaxExpandedBytes = 32 * 1024 * 1024;
  public const int MaxStaves = 16;
  private const int MaxBars = 1024;
  private const int MaxBeats = 16384;
  private const int MaxNotes = 20000;

  public static NotationScore Import(byte[] data, string fileName)
  {
    if (data.Length is 0 or > MaxUploadBytes)
      throw new ValidationException("Notation files must be between 1 byte and 8 MiB.");
    var extension = Path.GetExtension(fileName).ToLowerInvariant();
    var xml = extension is ".xml" or ".musicxml" or ".mxl";
    if (!xml && extension is not (".gp" or ".gpx" or ".gp3" or ".gp4" or ".gp5"))
      throw new ValidationException("Choose a Guitar Pro or MusicXML file.");
    if (data.AsSpan().StartsWith("PK"u8))
    {
      using var archive = new ZipArchive(new MemoryStream(data, false), ZipArchiveMode.Read);
      if (archive.Entries.Count > 128 || archive.Entries.Sum(e => e.Length) > MaxExpandedBytes)
        throw new ValidationException("The notation archive exceeds the supported expansion limit.");
      if (xml)
      {
        var container = archive.GetEntry("META-INF/container.xml")
          ?? throw new ValidationException("The MusicXML archive has no container.");
        var rootFile = MusicXmlStaffAdapter.ReadXml(ReadEntry(container)).Descendants()
          .FirstOrDefault(e => e.Name.LocalName == "rootfile")?.Attribute("full-path")?.Value;
        var entry = rootFile == null ? null : archive.GetEntry(rootFile);
        data = ReadEntry(entry ?? throw new ValidationException("The MusicXML archive has no score."));
      }
      else if (archive.GetEntry("Content/score.gpif") == null)
        throw new ValidationException("The archive is not a supported Guitar Pro score.");
    }
    else if (!xml && !data.AsSpan().StartsWith("BCFZ"u8) && !data.AsSpan().StartsWith("BCFS"u8)
      && !(data.Length > 1 && data.AsSpan(1).StartsWith("FICHIER GUITAR PRO"u8)))
      throw new ValidationException("The file is not a supported Guitar Pro score.");

    var adapter = xml ? new MusicXmlStaffAdapter(data) : null;
    var settings = new Settings();
    settings.Core.LogLevel = AlphaTab.LogLevel.None;
    settings.Importer.MaxDecodingBufferSize = MaxExpandedBytes;
    settings.Importer.MergePartGroupsInMusicXml = false;
    var score = ScoreLoader.LoadScoreFromBytes(new Uint8Array(adapter?.Data ?? data), settings);
    if (score == null) throw new ValidationException("The notation file contains no score.");
    adapter?.Restore(score);
    score.BackingTrack = null;
    score.Title = "";
    score.SubTitle = "";
    score.Artist = "";
    score.Album = "";
    score.Words = "";
    score.Music = "";
    score.Copyright = "";
    score.Tab = "";
    score.Instructions = "";
    score.Notices = "";
    score.Style?.HeaderAndFooter.Clear();
    var staves = score.Tracks.SelectMany(t => t.Staves).ToArray();
    var beats = staves.SelectMany(s => s.Bars).SelectMany(b => b.Voices).SelectMany(v => v.Beats).ToArray();
    var notes = beats.Sum(b => b.Notes.Count);
    if (score.MasterBars.Count is 0 or > MaxBars || staves.Length is 0 or > MaxStaves
      || beats.Length > MaxBeats || notes > MaxNotes)
      throw new ValidationException("The score exceeds the supported notation complexity (1024 measures, 16 staves, 16384 beats or 20000 notes).");
    var model = AlphaTab.Model.JsonConverter.ScoreToJsObject(score)
      ?? throw new ValidationException("The notation could not be serialized.");
    using var serialized = new MemoryStream();
    using (var writer = new Utf8JsonWriter(serialized))
    {
      writer.WriteStartObject();
      writer.WriteNumber("version", 1);
      writer.WriteString("engine", "alphatab-1.9.0");
      writer.WritePropertyName("score");
      WriteModel(JsonSerializer.SerializeToElement(model, model.GetType()), writer);
      writer.WriteEndObject();
    }
    var text = serialized.ToArray();
    if (text.Length > MaxExpandedBytes)
      throw new ValidationException("The serialized notation exceeds 32 MiB.");
    using var output = new MemoryStream();
    using (var gzip = new GZipStream(output, CompressionLevel.SmallestSize, true)) gzip.Write(text);
    return new NotationScore
    {
      Id = Guid.NewGuid(),
      BarCount = score.MasterBars.Count,
      TrackCount = score.Tracks.Count,
      NoteCount = notes,
      UncompressedBytes = text.Length,
      CompressedData = output.ToArray()
    };
  }

  private static void WriteModel(JsonElement value, Utf8JsonWriter writer)
  {
    if (value.ValueKind == JsonValueKind.Object)
    {
      writer.WriteStartObject();
      foreach (var property in value.EnumerateObject())
      {
        // Optional C# fields are null; the JavaScript model requires them to be absent.
        if (property.Value.ValueKind == JsonValueKind.Null) continue;
        writer.WritePropertyName(property.Name);
        WriteModel(property.Value, writer);
      }
      writer.WriteEndObject();
    }
    else if (value.ValueKind == JsonValueKind.Array)
    {
      writer.WriteStartArray();
      foreach (var item in value.EnumerateArray()) WriteModel(item, writer);
      writer.WriteEndArray();
    }
    else value.WriteTo(writer);
  }

  private static byte[] ReadEntry(ZipArchiveEntry entry)
  {
    if (entry.Length > MaxUploadBytes)
      throw new ValidationException("The notation XML exceeds 8 MiB.");
    using var input = entry.Open();
    using var output = new MemoryStream();
    var buffer = new byte[8192];
    int read;
    while ((read = input.Read(buffer)) > 0)
    {
      if (output.Length + read > MaxUploadBytes)
        throw new ValidationException("The notation XML exceeds 8 MiB.");
      output.Write(buffer, 0, read);
    }
    return output.ToArray();
  }
}
