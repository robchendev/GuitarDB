using Backend.Entities;
using Backend.Enums;

namespace Backend.Common;

public static class SoundProfileEligibility
{
  public const string IneligibleMessage = "Sound profiles are available only for acoustic and classical guitars.";

  public static IQueryable<Guitar> EligibleForSoundProfiles(this IQueryable<Guitar> guitars)
    => guitars.Where(guitar => guitar.GuitarType == GuitarType.Acoustic || guitar.GuitarType == GuitarType.Classical);

  public static IQueryable<SoundProfileVote> EligibleForSoundProfiles(this IQueryable<SoundProfileVote> votes)
    => votes.Where(vote => vote.Guitar.GuitarType == GuitarType.Acoustic || vote.Guitar.GuitarType == GuitarType.Classical);
}
