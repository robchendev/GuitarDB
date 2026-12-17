using System.ComponentModel.DataAnnotations;
using System.Xml;
using AlphaTab.Model;
using Backend.Common;
using Backend.Data;
using Backend.Repository;
using Backend.Services.Notation;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class NotationScoreService(DataContext context, NotationScoreRepository scores)
{
  // alphaTab resets process-global model IDs while importing.
  private static readonly SemaphoreSlim importGate = new(1, 1);

  public const int MaxTotalUploadBytes = 16 * 1024 * 1024;
  public const int MaxRequestBytes = MaxTotalUploadBytes + 1024 * 1024;

  private static ServiceResult<int> Invalid(string message) => ServiceResult<int>.Failure(400, message);

  public async Task<ServiceResult<int>?> PrepareAsync(string body, IReadOnlyList<IFormFile> files,
    RevisionActor actor, CancellationToken ct)
  {
    if (TutorialMarkdown.Validate(body) is { } bodyError) return Invalid(bodyError);
    if (files.Count > 20 || files.Sum(file => file.Length) > MaxTotalUploadBytes)
      return Invalid("Notation files exceed the supported save limit (20 files, 16 MiB total).");
    var pending = new HashSet<Guid>();
    var references = TutorialMarkdown.NotationIds(body);
    foreach (var file in files)
    {
      if (!Guid.TryParseExact(file.Name, "D", out var id) || !pending.Add(id)
        || !references.Contains(id))
        return Invalid("Every pending notation file must have a unique ID referenced in the body.");
      if (file.Length is 0 or > NotationImporter.MaxUploadBytes)
        return Invalid("Notation files must be between 1 byte and 8 MiB.");
    }
    if (pending.Count > 0 && await context.NotationScores.AnyAsync(score => pending.Contains(score.Id), ct))
      return Invalid("A pending notation ID already exists.");
    if (await scores.ValidateReferencesAsync(body, actor, ct, pending) is { } referenceError) return Invalid(referenceError);
    if (files.Count == 0) return null;
    if (context.Database.CurrentTransaction == null)
      throw new InvalidOperationException("Notation imports require the revision transaction.");
    if (actor.UserId is not int userId
      || !await context.Users.AnyAsync(user => user.Id == userId && user.CanEdit, ct))
      return ServiceResult<int>.Failure(403, "Editing is not permitted.");
    try
    {
      foreach (var file in files)
      {
        using var input = new MemoryStream();
        await file.CopyToAsync(input, ct);
        Backend.Entities.NotationScore score;
        await importGate.WaitAsync(ct);
        try
        {
          score = NotationImporter.Import(input.ToArray(), file.FileName);
        }
        finally
        {
          importGate.Release();
        }
        score.Id = Guid.Parse(file.Name);
        score.CreatedById = userId;
        context.NotationScores.Add(score);
      }
      // The revision service owns the enclosing transaction and its commit.
      await context.SaveChangesAsync(ct);
      return null;
    }
    catch (ValidationException error)
    {
      return Invalid(error.Message);
    }
    catch (Exception error) when (error is InvalidDataException or XmlException
      || error.GetType().Assembly == typeof(Score).Assembly)
    {
      return Invalid("The file could not be read as a supported Guitar Pro or MusicXML score.");
    }
  }

  public Task<Backend.Entities.NotationScore?> GetAsync(Guid id, RevisionActor actor, CancellationToken ct)
    => scores.Visible(actor).AsNoTracking().IgnoreAutoIncludes().SingleOrDefaultAsync(score => score.Id == id, ct);
}
