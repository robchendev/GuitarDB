using Backend.Common;
using Backend.Data;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class MaterialConstructionGradeRevisionIdentitySource(DataContext context) : IRevisionIdentitySource
{
  public string EntityType => "Construction / Grade";
  public IQueryable<RevisionIdentity> Identities => context.MaterialConstructionGradeRevisions.Select(revision => new RevisionIdentity
  {
    RevisionId = revision.Id,
    EntityId = revision.MaterialConstructionGradeId,
    EntityType = "Construction / Grade",
    EntityName = revision.Name
  });
}
