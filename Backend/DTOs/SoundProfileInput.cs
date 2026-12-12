using System.ComponentModel.DataAnnotations;

namespace Backend.DTOs;

public class SoundProfileInput : IValidatableObject
{
  public short? Tone { get; set; }
  public short? Sustain { get; set; }
  public short? Attack { get; set; }
  public short? NoteSeparation { get; set; }
  public short? Overtones { get; set; }
  public short? Fullness { get; set; }
  public short? DynamicRange { get; set; }
  public short? AcousticVolume { get; set; }

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    short?[] values = [Tone, Sustain, Attack, NoteSeparation, Overtones, Fullness, DynamicRange, AcousticVolume];
    if (values.Any(value => value is < -5 or > 5))
      yield return new ValidationResult("Ratings must be whole numbers from -5 to 5.");
    if (values.All(value => value == null))
      yield return new ValidationResult("Answer at least one trait, or delete your sound profile.");
  }
}
