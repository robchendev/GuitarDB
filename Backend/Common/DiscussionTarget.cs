namespace Backend.Common;

public readonly record struct DiscussionTarget(int Id, bool IsReview, bool IsTutorial = false);

public readonly record struct DiscussionActor(int? Id, bool CanModerate);
