namespace Backend.Entities;

public class GuitarSoundProfileSummary
{
  public int GuitarId { get; set; }
  public Guitar Guitar { get; set; } = null!;
  public int PublicVoteCount { get; set; }
  public int ToneCount { get; set; }
  public double? ToneAverage { get; set; }
  public double? ToneMedian { get; set; }
  public int SustainCount { get; set; }
  public double? SustainAverage { get; set; }
  public double? SustainMedian { get; set; }
  public int AttackCount { get; set; }
  public double? AttackAverage { get; set; }
  public double? AttackMedian { get; set; }
  public int NoteSeparationCount { get; set; }
  public double? NoteSeparationAverage { get; set; }
  public double? NoteSeparationMedian { get; set; }
  public int OvertonesCount { get; set; }
  public double? OvertonesAverage { get; set; }
  public double? OvertonesMedian { get; set; }
  public int FullnessCount { get; set; }
  public double? FullnessAverage { get; set; }
  public double? FullnessMedian { get; set; }
  public int DynamicRangeCount { get; set; }
  public double? DynamicRangeAverage { get; set; }
  public double? DynamicRangeMedian { get; set; }
  public int AcousticVolumeCount { get; set; }
  public double? AcousticVolumeAverage { get; set; }
  public double? AcousticVolumeMedian { get; set; }
}
