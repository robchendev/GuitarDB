using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace Backend.Data.Configurations;

internal static class SoundProfileConstraints
{
  private static readonly string[] columns =
    ["tone", "sustain", "attack", "note_separation", "overtones", "fullness", "dynamic_range", "acoustic_volume"];

  public static void AddSoundProfileChecks<TEntity>(this TableBuilder<TEntity> table, string tableName) where TEntity : class
  {
    foreach (var column in columns)
      table.HasCheckConstraint($"ck_{tableName}_{column}", $"{column} BETWEEN 0 AND 10");
    table.HasCheckConstraint($"ck_{tableName}_answered", $"COALESCE({string.Join(", ", columns)}) IS NOT NULL");
  }
}
