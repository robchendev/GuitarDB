using System.ComponentModel.DataAnnotations;
using Backend.Entities;

namespace Backend.DTOs;

public class GuitarReviewInput : IValidatableObject
{
  public string Review { get; set; } = string.Empty;

  public IEnumerable<ValidationResult> Validate(ValidationContext validationContext)
  {
    if (Review?.Length > SoundProfileVote.MaxReviewLength)
      yield return new ValidationResult("Reviews must be at most 10,000 characters, including spaces.");
    if (string.IsNullOrWhiteSpace(Review))
      yield return new ValidationResult("Write a review.");
  }
}
