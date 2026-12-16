using System.ComponentModel.DataAnnotations;
using System.Globalization;
using System.Text;
using System.Xml;
using System.Xml.Linq;
using AlphaTab.Model;

namespace Backend.Services.Notation;

internal sealed class MusicXmlStaffAdapter
{
  private readonly List<List<(bool Tab, int Lines)>> roles = [];
  public byte[] Data { get; }

  public static XDocument ReadXml(byte[] bytes)
  {
    using var stream = new MemoryStream(bytes, false);
    using var reader = XmlReader.Create(stream, new XmlReaderSettings
    {
      DtdProcessing = DtdProcessing.Ignore,
      XmlResolver = null,
      MaxCharactersInDocument = NotationImporter.MaxUploadBytes
    });
    return XDocument.Load(reader);
  }

  public MusicXmlStaffAdapter(byte[] bytes)
  {
    var document = ReadXml(bytes);
    var root = document.Root ?? throw new ValidationException("The MusicXML score is empty.");
    if (root.Name.LocalName != "score-partwise")
      throw new ValidationException("Only partwise MusicXML scores are currently supported.");
    var partIds = root.Elements().Where(e => e.Name.LocalName == "part-list")
      .Elements().Where(e => e.Name.LocalName == "score-part")
      .Select(e => (string?)e.Attribute("id")).ToArray();
    foreach (var id in partIds)
    {
      var part = root.Elements().SingleOrDefault(e => e.Name.LocalName == "part" && (string?)e.Attribute("id") == id)
        ?? throw new ValidationException("A MusicXML part is missing.");
      var attributes = part.Elements().Where(e => e.Name.LocalName == "measure")
        .Elements().Where(e => e.Name.LocalName == "attributes").ToArray();
      var count = attributes.Elements().Where(e => e.Name.LocalName == "staves")
        .Select(e => Number(e.Value)).DefaultIfEmpty(1).Max();
      if (count > NotationImporter.MaxStaves) throw new ValidationException("The score contains too many staves.");
      var partRoles = new List<(bool Tab, int Lines)>();
      for (var index = 1; index <= count; index++)
      {
        var clefs = attributes.Elements().Where(e => e.Name.LocalName == "clef"
          && Number((string?)e.Attribute("number") ?? "1") == index).ToArray();
        var signs = clefs.Select(e => e.Elements().SingleOrDefault(c => c.Name.LocalName == "sign")?.Value)
          .Select(value => string.Equals(value, "TAB", StringComparison.OrdinalIgnoreCase)).Distinct().ToArray();
        if (signs.Length > 1)
          throw new ValidationException("Changing between standard notation and TAB on the same MusicXML staff is not supported.");
        var tab = signs.FirstOrDefault();
        var details = attributes.Elements().Where(e => e.Name.LocalName == "staff-details"
          && Number((string?)e.Attribute("number") ?? "1") == index).ToArray();
        var lineCounts = details.Elements().Where(e => e.Name.LocalName == "staff-lines")
          .Select(e => Number(e.Value)).Distinct().ToArray();
        if (lineCounts.Length > 1)
          throw new ValidationException("Changing MusicXML staff line counts within a score is not supported.");
        var lines = lineCounts.FirstOrDefault(tab ? 6 : 5);
        partRoles.Add((tab, lines));
        foreach (var detail in details)
        {
          var tuning = detail.Elements().Where(e => e.Name.LocalName == "staff-tuning").ToArray();
          if (tuning.Length == 0) continue;
          var strings = tuning.Max(e => Number((string?)e.Attribute("line") ?? "0"));
          // The pinned importer allocates tuning from staff-lines, including for a standard staff.
          detail.Elements().Where(e => e.Name.LocalName == "staff-lines").Remove();
          detail.AddFirst(new XElement(detail.Name.Namespace + "staff-lines", Math.Max(lines, strings)));
        }
      }
      roles.Add(partRoles);
    }
    Data = Encoding.UTF8.GetBytes(document.ToString(SaveOptions.DisableFormatting));
  }

  public void Restore(Score score)
  {
    if (score.Tracks.Count != roles.Count)
      throw new ValidationException("The MusicXML staff structure could not be preserved.");
    for (var track = 0; track < roles.Count; track++)
    {
      if (score.Tracks[track].Staves.Count != roles[track].Count)
        throw new ValidationException("The MusicXML staff structure could not be preserved.");
      for (var staff = 0; staff < roles[track].Count; staff++)
      {
        var target = score.Tracks[track].Staves[staff];
        var role = roles[track][staff];
        if (role.Tab && target.Tuning.Count == 0)
          throw new ValidationException("MusicXML TAB staves must specify string tuning.");
        target.ShowTablature = role.Tab;
        target.ShowStandardNotation = !role.Tab;
        target.StandardNotationLineCount = role.Lines;
      }
    }
  }

  private static int Number(string value)
    => int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var number)
      && number is > 0 and <= NotationImporter.MaxStaves ? number
      : throw new ValidationException("The MusicXML staff numbering is not supported.");
}
