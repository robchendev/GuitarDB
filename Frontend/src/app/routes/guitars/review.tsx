import { Discussion } from '@/features/forums/components/discussion';
import { soundProfileKeys } from '@/features/guitars/api/sound-profile-query-keys';
import { ReviewPage } from '@/features/guitars/components/review-page';

export default function GuitarReviewRoute() {
  return (
    <ReviewPage
      renderComments={(reviewId, guitarId) => (
        <Discussion
          key={reviewId}
          endpoint={`reviews/${reviewId}/comments`}
          reviewScope={[...soundProfileKeys.all(guitarId), 'comments']}
        />
      )}
    />
  );
}
