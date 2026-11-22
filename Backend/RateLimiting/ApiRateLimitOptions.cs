using System.ComponentModel.DataAnnotations;

namespace Backend.RateLimiting;

public sealed class ApiRateLimitOptions
{
  [Range(1, int.MaxValue)]
  public int RequestsPerMinute { get; set; }

  [Range(1, int.MaxValue)]
  public int DetailReadsPerMinute { get; set; }

  [Range(1, int.MaxValue)]
  public int DirectoryReadsPerMinute { get; set; }

  [Range(1, int.MaxValue)]
  public int DirectoryConcurrency { get; set; }

  [Range(1, int.MaxValue)]
  public int SignInsPerMinute { get; set; }

  [Range(1, int.MaxValue)]
  public int SignInsPerHour { get; set; }

  [Range(1, int.MaxValue)]
  public int RegistrationsPerDay { get; set; }
}
