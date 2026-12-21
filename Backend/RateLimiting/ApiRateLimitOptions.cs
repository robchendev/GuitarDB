using System.ComponentModel.DataAnnotations;

namespace Backend.RateLimiting;

public sealed class ApiRateLimitOptions : IValidatableObject
{
  public RateLimitWindow Requests { get; set; } = new();
  public RateLimitWindow DetailReads { get; set; } = new();
  public RateLimitWindow DirectoryReads { get; set; } = new();

  [Range(1, int.MaxValue)]
  public int DirectoryConcurrency { get; set; }

  public SignInRateLimitOptions SignIns { get; set; } = new();
  public RevisionPublicationRateLimitOptions RevisionPublications { get; set; } = new();
  public RateLimitWindow Registrations { get; set; } = new();

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    (string Name, RateLimitWindow? Limit)[] windows =
    [
      (nameof(Requests), Requests),
      (nameof(DetailReads), DetailReads),
      (nameof(DirectoryReads), DirectoryReads),
      ($"{nameof(SignIns)}.{nameof(SignInRateLimitOptions.ShortWindow)}", SignIns?.ShortWindow),
      ($"{nameof(SignIns)}.{nameof(SignInRateLimitOptions.LongWindow)}", SignIns?.LongWindow),
      ($"{nameof(RevisionPublications)}.{nameof(RevisionPublicationRateLimitOptions.ShortWindow)}", RevisionPublications?.ShortWindow),
      ($"{nameof(RevisionPublications)}.{nameof(RevisionPublicationRateLimitOptions.LongWindow)}", RevisionPublications?.LongWindow),
      (nameof(Registrations), Registrations)
    ];
    foreach (var (name, limit) in windows)
    {
      if (limit == null)
      {
        yield return new ValidationResult($"{name} is required.", [name]);
        continue;
      }
      if (limit.Value <= 0)
        yield return new ValidationResult($"{name}.value must be positive.", [$"{name}.value"]);
      if (!limit.HasSupportedUnit)
        yield return new ValidationResult($"{name}.unit must be second, minute, hour, or day.", [$"{name}.unit"]);
    }
  }
}

public sealed class SignInRateLimitOptions
{
  public RateLimitWindow ShortWindow { get; set; } = new();
  public RateLimitWindow LongWindow { get; set; } = new();
}

public sealed class RevisionPublicationRateLimitOptions
{
  public RateLimitWindow ShortWindow { get; set; } = new();
  public RateLimitWindow LongWindow { get; set; } = new();
}

public sealed class RateLimitWindow
{
  public int Value { get; set; }
  public string? Unit { get; set; }
  public TimeSpan Window => UnitDuration
    ?? throw new InvalidOperationException($"Unsupported rate-limit unit '{Unit}'.");
  internal bool HasSupportedUnit => UnitDuration.HasValue;

  private TimeSpan? UnitDuration => Unit switch
  {
    "second" => TimeSpan.FromSeconds(1),
    "minute" => TimeSpan.FromMinutes(1),
    "hour" => TimeSpan.FromHours(1),
    "day" => TimeSpan.FromDays(1),
    _ => null
  };
}
