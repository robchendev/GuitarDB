using System.ComponentModel.DataAnnotations;

namespace Backend.Common.Params;

public class AdminUserParams : UserParams, IValidatableObject
{
  public string? Role { get; set; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (!string.IsNullOrWhiteSpace(Role) && !ApplicationRoles.All.Contains(Role.Trim(), StringComparer.OrdinalIgnoreCase))
      yield return new ValidationResult("Choose a valid user role.", [nameof(Role)]);
  }
}
