namespace Backend.Common.Interfaces;

public interface IRevisableEntity : IHasId
{
  bool IsLocked { get; set; }
  uint RowVersion { get; set; }
}
