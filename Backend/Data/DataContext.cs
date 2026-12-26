using Backend.Entities;
using Backend.Entities.Catalog;
using Backend.Entities.Revision;
using Backend.Interfaces.Entities;
using Microsoft.AspNetCore.DataProtection.EntityFrameworkCore;
using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
namespace Backend.Data;

public class DataContext(DbContextOptions options) : IdentityDbContext<
  // order matters here
  User,
  Role,
  int,
  IdentityUserClaim<int>,
  UserRole,
  IdentityUserLogin<int>,
  IdentityRoleClaim<int>,
  IdentityUserToken<int>
>(options), IDataProtectionKeyContext
{
  public DbSet<DataProtectionKey> DataProtectionKeys { get; set; }

  // revisionable entitites
  public DbSet<Guitar> Guitars { get; set; }
  public DbSet<Luthier> Luthiers { get; set; }
  public DbSet<Tutorial> Tutorials { get; set; }
  public DbSet<TutorialTag> TutorialTags { get; set; }
  public DbSet<TutorialLike> TutorialLikes { get; set; }
  public DbSet<TutorialImportRecord> TutorialImportRecords { get; set; }
  public DbSet<Pickup> Pickups { get; set; }
  public DbSet<StringSet> StringSets { get; set; }
  public DbSet<TunerMachineHead> TunerMachineHeads { get; set; }
  public DbSet<Brand> Brands { get; set; } // Equipment Brands
  public DbSet<Guitarist> Guitarists { get; set; }
  public DbSet<Material> Materials { get; set; }
  public DbSet<MaterialConstructionGrade> MaterialConstructionGrades { get; set; }

  // catalog entities (do not have navigation nor revision)
  public DbSet<GuitarBodyShape> GuitarBodyShapes { get; set; }
  public DbSet<GuitarBracingType> GuitarBracingTypes { get; set; }
  public DbSet<Country> Countries { get; set; }

  public DbSet<ModerationSettings> ModerationSettings { get; set; }
  public DbSet<ModerationAudit> ModerationAudits { get; set; }
  public DbSet<GuitaristAccountLink> GuitaristAccountLinks { get; set; }
  public DbSet<GuitaristLinkRequest> GuitaristLinkRequests { get; set; }

  // one off entities (do not have revision)
  public DbSet<SoundProfileVote> SoundProfileVotes { get; set; }
  public DbSet<UserSoundProfilePreference> UserSoundProfilePreferences { get; set; }
  public DbSet<GuitarReview> GuitarReviews { get; set; }
  public DbSet<ForumThread> ForumThreads { get; set; }
  public DbSet<ForumPost> ForumPosts { get; set; }
  public DbSet<ReviewComment> ReviewComments { get; set; }
  public DbSet<DiscussionNotification> DiscussionNotifications { get; set; }
  public DbSet<DiscussionFollow> DiscussionFollows { get; set; }

  // revision system
  public DbSet<RevisionMetadata> RevisionMetadatas { get; set; }
  public DbSet<GuitarRevision> GuitarRevisions { get; set; }
  public DbSet<LuthierRevision> LuthierRevisions { get; set; }
  public DbSet<TutorialRevision> TutorialRevisions { get; set; }
  public DbSet<PickupRevision> PickupRevisions { get; set; }
  public DbSet<StringSetRevision> StringSetRevisions { get; set; }
  public DbSet<TunerMachineHeadRevision> TunerMachineHeadRevisions { get; set; }
  public DbSet<BrandRevision> BrandRevisions { get; set; }
  public DbSet<GuitaristRevision> GuitaristRevisions { get; set; }
  public DbSet<MaterialRevision> MaterialRevisions { get; set; }
  public DbSet<MaterialConstructionGradeRevision> MaterialConstructionGradeRevisions { get; set; }

  protected override void OnModelCreating(ModelBuilder builder)
  {
    base.OnModelCreating(builder);

    /***** Setup Relations on Entities with Audit Data *****/
    ConfigureAuditableEntity(builder.Entity<RevisionMetadata>());

    /***** Setup Relations on Entities *****/
    builder.ApplyConfigurationsFromAssembly(typeof(DataContext).Assembly);
    builder.Entity<Guitar>().Property(e => e.RowVersion).IsRowVersion();
    builder.Entity<Brand>().Property(e => e.RowVersion).IsRowVersion();
    builder.Entity<Luthier>().Property(e => e.RowVersion).IsRowVersion();
    builder.Entity<Guitarist>().Property(e => e.RowVersion).IsRowVersion();
    builder.Entity<User>().Property(u => u.CanEdit).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.CanVote).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.CanReview).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.CanPostInForum).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.CountVotes).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.NotifyMentions).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.NotifyReplies).HasDefaultValue(true).HasSentinel(true);
    builder.Entity<User>().Property(u => u.NotifyReviewComments).HasDefaultValue(true).HasSentinel(true);
  }

  private static void ConfigureAuditableEntity<TEntity>(EntityTypeBuilder<TEntity> builder) where TEntity : class, IAuditable
  {
    builder.HasOne(ae => ae.CreatedBy)
        .WithMany()
        .HasForeignKey(ae => ae.CreatedById)
        .OnDelete(DeleteBehavior.SetNull);

    builder.HasOne(ae => ae.UpdatedBy)
        .WithMany()
        .HasForeignKey(ae => ae.UpdatedById)
        .OnDelete(DeleteBehavior.SetNull);
  }
}
