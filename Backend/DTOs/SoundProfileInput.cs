using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class SoundProfileInput : IValidatableObject
{
  public virtual short? Tone { get; set; }
  public virtual short? Sustain { get; set; }
  public virtual short? Attack { get; set; }
  public virtual short? NoteSeparation { get; set; }
  public virtual short? Overtones { get; set; }
  public virtual short? Fullness { get; set; }
  public virtual short? DynamicRange { get; set; }
  public virtual short? AcousticVolume { get; set; }

  protected short?[] Ratings => [Tone, Sustain, Attack, NoteSeparation, Overtones, Fullness, DynamicRange, AcousticVolume];

  public virtual IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    var values = Ratings;
    if (values.Any(value => value is < 0 or > 10))
      yield return new ValidationResult("Ratings must be whole numbers from 0 to 10.");
    if (values.All(value => value == null))
      yield return new ValidationResult("Rate at least one trait.");
  }
}

public sealed class SoundProfilePatchInput : SoundProfileInput
{
  private readonly HashSet<string> suppliedTraits = [];

  public override short? Tone { get; set { field = value; suppliedTraits.Add(nameof(Tone)); } }
  public override short? Sustain { get; set { field = value; suppliedTraits.Add(nameof(Sustain)); } }
  public override short? Attack { get; set { field = value; suppliedTraits.Add(nameof(Attack)); } }
  public override short? NoteSeparation { get; set { field = value; suppliedTraits.Add(nameof(NoteSeparation)); } }
  public override short? Overtones { get; set { field = value; suppliedTraits.Add(nameof(Overtones)); } }
  public override short? Fullness { get; set { field = value; suppliedTraits.Add(nameof(Fullness)); } }
  public override short? DynamicRange { get; set { field = value; suppliedTraits.Add(nameof(DynamicRange)); } }
  public override short? AcousticVolume { get; set { field = value; suppliedTraits.Add(nameof(AcousticVolume)); } }

  public bool HasTrait(string trait) => suppliedTraits.Contains(trait);

  public override IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
    => suppliedTraits.Count != 0 && Ratings.All(value => value is null)
      ? []
      : base.Validate(validationContext);
}
