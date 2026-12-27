using System.ComponentModel.DataAnnotations;

namespace Backend.Common;

[AttributeUsage(AttributeTargets.Property | AttributeTargets.Parameter)]
public sealed class SingleLineTextAttribute : ValidationAttribute
{
  public SingleLineTextAttribute() : base("{0} cannot contain control characters.") { }

  public override bool IsValid(object? value)
    => value is not string text || !text.Trim().Any(char.IsControl);
}
