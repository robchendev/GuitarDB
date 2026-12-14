namespace Backend.Common;

public readonly record struct DiscussionTarget(int Id, bool IsReview);

public readonly record struct DiscussionActor(int? Id, bool CanModerate);
