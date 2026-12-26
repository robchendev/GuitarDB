using Backend.Common;
using Backend.Data;
using Backend.Interfaces.Services;

namespace Backend.Services.RevisionContent;

public class MaterialRevisionIdentitySource(DataContext context) : IRevisionIdentitySource
{
  public string EntityType => "Material";
  public IQueryable<RevisionIdentity> Identities => context.MaterialRevisions.Select(revision => new RevisionIdentity
  {
    RevisionId = revision.Id,
    EntityId = revision.MaterialId,
    EntityType = "Material",
    EntityName = revision.Name
  });
}
