using System.ComponentModel.DataAnnotations;

namespace Backend.Common.Params;

public abstract class PaginationParams
{
  [Range(1, int.MaxValue)]
  public int Page { get; set; } = 1;

  [Range(1, 50)]
  public int PageSize { get; set; } = 10;
}

public class GuitarSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [Range(1, int.MaxValue)]
  public int? BrandId { get; set; }
  [Range(1, int.MaxValue)]
  public int? LuthierId { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }
}

public class LuthierSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}

public class BrandSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? RevisionId { get; set; }
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}

public class GuitaristSearchParams : PaginationParams
{
  [Range(1, int.MaxValue)]
  public int? Id { get; set; }

  [MaxLength(100)]
  public string? Name { get; set; }
}
