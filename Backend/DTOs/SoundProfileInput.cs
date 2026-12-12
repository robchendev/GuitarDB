using System.ComponentModel.DataAnnotations;
using Backend.Entities;

namespace Backend.DTOs;

public class SoundProfileInput : IValidatableObject
{
  public string? Review { get; set; }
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
    if (values.Any(value => value is < 0 or > 10))
      yield return new ValidationResult("Ratings must be whole numbers from 0 to 10.");
    if (Review?.Length > SoundProfileVote.MaxReviewLength)
      yield return new ValidationResult("Reviews must be at most 10,000 characters, including spaces.");
    if (values.All(value => value == null) && string.IsNullOrWhiteSpace(Review))
      yield return new ValidationResult("Answer at least one trait or write a review.");
  }
}
