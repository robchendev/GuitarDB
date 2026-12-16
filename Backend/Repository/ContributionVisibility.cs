using Backend.Entities;

namespace Backend.Repository;

internal static class ContributionVisibility
{
  public static IQueryable<ForumThread> PublicThreads(this IQueryable<ForumThread> threads)
    => threads.Where(thread => !thread.Posts.Any(post => post.Number == 1 && post.IsHidden));

  public static IQueryable<GuitarReview> VisibleReviews(this IQueryable<GuitarReview> reviews, bool includeHidden)
    => includeHidden ? reviews : reviews.Where(review => !review.IsHidden);
}
