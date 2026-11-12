using Backend.Common;
using Backend.Data;
using Backend.DTOs;
using Backend.Enums;
using Backend.Interfaces.Repository;
using Backend.Interfaces.Services;
using Backend.Services;
using Backend.Services.RevisionContent;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging.Abstractions;
using Moq;

namespace Backend.Tests.Services;

public sealed class RevisionDiffTests : IDisposable
{
  private static readonly DateTime Epoch = new(2026, 1, 1, 0, 0, 0, DateTimeKind.Utc);
  private static readonly RevisionActor Actor = new(42, false);
  private readonly DataContext context = new(new DbContextOptionsBuilder<DataContext>().Options);

  public void Dispose() => context.Dispose();

  private BrandService Service(params BrandRevisionSnapshotDto[] snapshots)
  {
    var repository = new Mock<IBrandRepository>(MockBehavior.Strict);
    repository.Setup(r => r.GetRevisionSnapshotAsync(It.IsAny<int>(), false, 42))
      .ReturnsAsync((int id, bool _, int? userId) => snapshots.SingleOrDefault(snapshot => snapshot.Id == id));
    return new BrandService(repository.Object, context, new Mock<IRevisionService>(MockBehavior.Strict).Object,
      new BrandRevisionContent(context, repository.Object, new Mock<ICountryRepository>(MockBehavior.Strict).Object),
      NullLogger<BrandService>.Instance);
  }

  private static BrandRevisionSnapshotDto Snapshot(int id) => new()
  {
    Id = id,
    BrandId = 7,
    Name = "Brand",
    Description = "Original",
    Status = nameof(RevisionStatus.Pending),
    CreatedAt = Epoch,
    CreatedBy = "Author",
    Comment = "Explain this change",
    RowVersion = 31
  };

  [Theory]
  [InlineData("parent", false)]
  [InlineData("parent", true)]
  [InlineData("version", false)]
  [InlineData("version", true)]
  [InlineData("created", false)]
  [InlineData("created", true)]
  public async Task Diff_uses_parent_then_committed_version_then_creation_time_regardless_of_argument_order(string ordering, bool reverse)
  {
    var older = Snapshot(20);
    var newer = Snapshot(10);
    older.Name = "Before";
    newer.Name = "After";
    newer.Description = "Updated description";
    older.Country = new CountryExcerptDto { Id = "US", Name = "United States" };
    newer.Country = new CountryExcerptDto { Id = "JP", Name = "Japan" };
    newer.RowVersion = 41;
    older.CreatedAt = Epoch.AddDays(2);
    newer.CreatedAt = Epoch.AddDays(1);
    switch (ordering)
    {
      case "parent":
        older.Status = nameof(RevisionStatus.Committed);
        older.Version = 2;
        newer.ParentRevisionId = older.Id;
        break;
      case "version":
        older.Status = newer.Status = nameof(RevisionStatus.Committed);
        older.Version = 2;
        newer.Version = 4;
        older.ParentRevisionId = 1;
        newer.ParentRevisionId = 3;
        break;
      case "created":
        older.CreatedAt = Epoch.AddDays(1);
        newer.CreatedAt = Epoch.AddDays(2);
        older.ParentRevisionId = newer.ParentRevisionId = 1;
        break;
      default:
        throw new ArgumentOutOfRangeException(nameof(ordering));
    }

    var result = await Service(older, newer).GetRevisionDiffAsync(
      reverse ? newer.Id : older.Id, reverse ? older.Id : newer.Id, 7, Actor);

    Assert.True(result.IsSuccess, result.Message);
    var diff = Assert.IsType<RevisionDiffDto>(result.Data);
    Assert.Equal(7, diff.EntityId);
    Assert.Equal(newer.RowVersion, diff.RowVersion);
    Assert.Equal(older.Id, diff.Changes["id"].Old);
    Assert.Equal(newer.Id, diff.Changes["id"].New);
    Assert.Equal("Before", diff.Changes["name"].Old);
    Assert.Equal("After", diff.Changes["name"].New);
    Assert.Equal("Original", diff.Changes["description"].Old);
    Assert.Equal("Updated description", diff.Changes["description"].New);
    Assert.Equal("US", Assert.IsType<CountryExcerptDto>(diff.Changes["country"].Old).Id);
    Assert.Equal("JP", Assert.IsType<CountryExcerptDto>(diff.Changes["country"].New).Id);
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task Revisions_with_equal_creation_times_have_a_stable_direction(bool missingTimes)
  {
    var first = Snapshot(10);
    var second = Snapshot(20);
    second.Name = "Updated brand";
    first.ParentRevisionId = second.ParentRevisionId = 1;
    if (missingTimes) first.CreatedAt = second.CreatedAt = null;
    var service = Service(first, second);

    var forward = await service.GetRevisionDiffAsync(first.Id, second.Id, 7, Actor);
    var reverse = await service.GetRevisionDiffAsync(second.Id, first.Id, 7, Actor);

    Assert.True(forward.IsSuccess, forward.Message);
    Assert.True(reverse.IsSuccess, reverse.Message);
    var forwardDiff = Assert.IsType<RevisionDiffDto>(forward.Data);
    var reverseDiff = Assert.IsType<RevisionDiffDto>(reverse.Data);
    Assert.Equal(first.Id, forwardDiff.Changes["id"].Old);
    Assert.Equal(second.Id, forwardDiff.Changes["id"].New);
    Assert.Equal(forwardDiff.Changes["id"].Old, reverseDiff.Changes["id"].Old);
    Assert.Equal(forwardDiff.Changes["id"].New, reverseDiff.Changes["id"].New);
    Assert.Equal("Brand", reverseDiff.Changes["name"].Old);
    Assert.Equal("Updated brand", reverseDiff.Changes["name"].New);
  }

  [Theory]
  [InlineData(false)]
  [InlineData(true)]
  public async Task A_missing_creation_time_does_not_make_direction_depend_on_argument_order(bool reverse)
  {
    var older = Snapshot(10);
    var newer = Snapshot(20);
    older.CreatedAt = null;
    newer.Name = "Updated brand";
    older.ParentRevisionId = newer.ParentRevisionId = 1;

    var result = await Service(older, newer).GetRevisionDiffAsync(
      reverse ? newer.Id : older.Id, reverse ? older.Id : newer.Id, 7, Actor);

    Assert.True(result.IsSuccess, result.Message);
    var diff = Assert.IsType<RevisionDiffDto>(result.Data);
    Assert.Equal(older.Id, diff.Changes["id"].Old);
    Assert.Equal(newer.Id, diff.Changes["id"].New);
    Assert.Equal("Brand", diff.Changes["name"].Old);
    Assert.Equal("Updated brand", diff.Changes["name"].New);
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task Country_addition_and_removal_are_returned_as_changes(bool adding)
  {
    var older = Snapshot(10);
    var newer = Snapshot(20);
    newer.ParentRevisionId = older.Id;
    var country = new CountryExcerptDto { Id = "JP", Name = "Japan" };
    older.Country = adding ? null : country;
    newer.Country = adding ? country : null;

    var result = await Service(older, newer).GetRevisionDiffAsync(10, 20, 7, Actor);

    Assert.True(result.IsSuccess, result.Message);
    var change = Assert.IsType<RevisionDiffDto>(result.Data).Changes["country"];
    if (adding)
    {
      Assert.Null(change.Old);
      Assert.Equal("JP", Assert.IsType<CountryExcerptDto>(change.New).Id);
    }
    else
    {
      Assert.Equal("JP", Assert.IsType<CountryExcerptDto>(change.Old).Id);
      Assert.Null(change.New);
    }
  }

  [Fact]
  public async Task Separately_projected_countries_with_the_same_identity_are_not_reported_as_changes()
  {
    var older = Snapshot(10);
    var newer = Snapshot(20);
    newer.ParentRevisionId = older.Id;
    older.Country = new CountryExcerptDto { Id = "JP", Name = "Japan" };
    newer.Country = new CountryExcerptDto { Id = "JP", Name = "Japan" };

    var result = await Service(older, newer).GetRevisionDiffAsync(10, 20, 7, Actor);

    Assert.True(result.IsSuccess, result.Message);
    var diff = Assert.IsType<RevisionDiffDto>(result.Data);
    Assert.Equal(10, diff.Changes["id"].Old);
    Assert.Equal(20, diff.Changes["id"].New);
    Assert.DoesNotContain("country", diff.Changes.Keys);
  }

  [Theory]
  [InlineData(true)]
  [InlineData(false)]
  public async Task An_unavailable_snapshot_on_either_side_returns_an_error_without_a_diff(bool firstMissing)
  {
    var result = await Service(Snapshot(10)).GetRevisionDiffAsync(
      firstMissing ? 99 : 10, firstMissing ? 10 : 99, 7, Actor);

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Null(result.Data);
    Assert.Contains("not found for Brand", result.Message);
  }

  [Theory]
  [InlineData(true, 8)]
  [InlineData(false, 8)]
  [InlineData(true, null)]
  [InlineData(false, null)]
  public async Task Unrelated_or_detached_snapshots_on_either_side_do_not_leak_a_diff(bool firstInvalid, int? entityId)
  {
    var first = Snapshot(10);
    var second = Snapshot(20);
    (firstInvalid ? first : second).BrandId = entityId;

    var result = await Service(first, second).GetRevisionDiffAsync(10, 20, 7, Actor);

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Null(result.Data);
    Assert.Contains("not found for Brand", result.Message);
  }

  [Fact]
  public async Task Comparing_a_revision_with_itself_returns_an_error_without_a_diff()
  {
    var result = await Service(Snapshot(10)).GetRevisionDiffAsync(10, 10, 7, Actor);

    Assert.False(result.IsSuccess);
    Assert.Equal(400, result.StatusCode);
    Assert.Null(result.Data);
    Assert.Contains("cannot be compared with itself", result.Message);
  }
}
