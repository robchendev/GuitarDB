namespace Backend.DTOs;

public sealed record NotationScoreDto(Guid Id, int FormatVersion, int BarCount, int NoteCount, int TrackCount);
