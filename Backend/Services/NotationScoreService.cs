using System.ComponentModel.DataAnnotations;
using System.Xml;
using AlphaTab.Model;
using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Repository;
using Backend.Services.Notation;
using Microsoft.EntityFrameworkCore;

namespace Backend.Services;

public class NotationScoreService(DataContext context, NotationScoreRepository scores)
{
  // alphaTab resets process-global model IDs while importing.
  private static readonly SemaphoreSlim importGate = new(1, 1);

  public async Task<ServiceResult<NotationScoreDto>> CreateAsync(IFormFile file, RevisionActor actor, CancellationToken ct)
  {
    if (actor.UserId is not int userId)
      return ServiceResult<NotationScoreDto>.Failure(401, "Sign in to continue.");
    if (!await context.Users.AnyAsync(user => user.Id == userId && user.CanEdit, ct))
      return ServiceResult<NotationScoreDto>.Failure(403, "Editing is not permitted.");
    if (file.Length is 0 or > NotationImporter.MaxUploadBytes)
      return ServiceResult<NotationScoreDto>.Failure(413, "Notation files must be between 1 byte and 8 MiB.");
    try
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
      score.CreatedById = userId;
      context.NotationScores.Add(score);
      await context.SaveChangesAsync(ct);
      return ServiceResult<NotationScoreDto>.Success(201,
        new(score.Id, score.FormatVersion, score.BarCount, score.NoteCount, score.TrackCount));
    }
    catch (ValidationException error)
    {
      return ServiceResult<NotationScoreDto>.Failure(400, error.Message);
    }
    catch (Exception error) when (error is InvalidDataException or XmlException
      || error.GetType().Assembly == typeof(Score).Assembly)
    {
      return ServiceResult<NotationScoreDto>.Failure(400, "The file could not be read as a supported Guitar Pro or MusicXML score.");
    }
  }

  public Task<Backend.Entities.NotationScore?> GetAsync(Guid id, RevisionActor actor, CancellationToken ct)
    => scores.Visible(actor).AsNoTracking().IgnoreAutoIncludes().SingleOrDefaultAsync(score => score.Id == id, ct);
}
