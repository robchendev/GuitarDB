using Backend.DTOs.Interfaces;
using Backend.Enums;

namespace Backend.Common;

public static class RevisionMetadataPrivacy
{
  public static async Task<T?> ForViewerAsync<T>(this Task<T?> read, RevisionActor actor)
    where T : class, IRevisionMetadataDto
  {
    var metadata = await read;
    if (metadata != null) Protect(metadata, actor);
    return metadata;
  }

  public static async Task<PagedList<T>> ForViewerAsync<T>(this Task<PagedList<T>> read, RevisionActor actor)
    where T : class, IRevisionMetadataDto
  {
    var page = await read;
    foreach (var metadata in page) Protect(metadata, actor);
    return page;
  }

  private static void Protect(IRevisionMetadataDto metadata, RevisionActor actor)
  {
    metadata.IsModerated = metadata.IsModerated || (metadata.Status == nameof(RevisionStatus.Committed)
      && metadata.UpdatedById.HasValue && metadata.UpdatedById != metadata.CreatedById);
    if (metadata.IsModerated && (actor.UserId == null || !actor.IsModerator))
    {
      metadata.UpdatedBy = null;
      metadata.UpdatedById = null;
    }
  }
}
