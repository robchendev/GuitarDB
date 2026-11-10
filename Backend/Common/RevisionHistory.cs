using Backend.DTOs;

namespace Backend.Common;

public sealed record RevisionHistory(string EntityName, PagedList<RevisionMetadataExcerptDto> Revisions);
