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
  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }
}

public class LuthierSearchParams : PaginationParams
{
  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}

public class BrandSearchParams : PaginationParams
{
  [MaxLength(100, ErrorMessage = "Name cannot be more than 100 characters long.")]
  public string? Name { get; set; }

  // TODO: country search
}
