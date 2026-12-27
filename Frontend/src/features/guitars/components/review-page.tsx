import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import type { ReactNode } from 'react';
import { Link, useNavigate, useParams } from 'react-router';

import { EntityFrame } from '@/components/entities/entity-frame';
import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import { SoundProfileRatings } from '@/components/sound-profile/sound-profile-ratings';
import actions from '@/components/ui/actions.module.css';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { ApiError } from '@/utils/errors';
import { routeId } from '@/utils/pagination';
import { canModerate } from '@/utils/roles';

import { getGuitarQueryOptions } from '../api/get-guitar';
import { getReviewQueryOptions } from '../api/get-review';
import { useSetReviewVisibility } from '../api/set-review-visibility';
import type { GuitarReview } from '../types/reviews';
import { isAcousticGuitar } from '../types/specifications';

import { DeleteSoundProfile } from './delete-sound-profile';
import { guitarDefinition } from './guitar-definition';
import { ReviewEditor } from './review-editor';
import styles from './sound-profiles.module.css';

export function ReviewPage({
  renderComments,
}: {
  renderComments: (reviewId: number, guitarId: number) => ReactNode;
}) {
  const { id: rawId, userId: rawUserId } = useParams();
  const id = routeId(rawId);
  const authorId = routeId(rawUserId);
  const { user, roles } = useAuth();
  const navigate = useNavigate();
  const guitar = useQuery({
    ...getGuitarQueryOptions(id ?? 0),
    enabled: id !== null,
  });
  const review = useQuery(
    getReviewQueryOptions(id, authorId, user?.id ?? null),
  );
  const visibility = useSetReviewVisibility(id ?? 0);
  const [editing, setEditing] = useState<{
    guitarId: number;
    profile: GuitarReview;
  } | null>(null);
  const [drafts] = useState(() => new Map<string, string>());
  const editingOwn =
    editing?.guitarId === id &&
    editing.profile.userId === authorId &&
    user?.id === authorId;
  const missing =
    review.error instanceof ApiError && review.error.status === 404;
  if (
    id === null ||
    authorId === null ||
    (guitar.error instanceof ApiError && guitar.error.status === 404)
  )
    return (
      <EntityDetails
        title="Review Not Found"
        navigation={<Link to="/guitars">All Guitars</Link>}
      />
    );
  const data = review.data;
  const rowVersion = data?.rowVersion;
  const author = data?.username ?? `User #${authorId}`;
  return (
    <>
      <EntityDetails
        title={guitar.data?.name}
        navigation={<EntityFrame entity={guitarDefinition} id={id} />}
        feedback={<QueryFeedback query={guitar} loading="Loading guitar..." />}
      >
        <h2>Review by {author}</h2>
      </EntityDetails>
      <QueryFeedback query={review} loading="Loading review..." />
      {data && !missing && !editingOwn && (
        <article className={styles.editor} aria-label={`Review by ${author}`}>
          <div className={styles.reviewHeading}>
            {data.username ? (
              <Link to={`/users/${encodeURIComponent(data.username)}`}>
                {author}
              </Link>
            ) : (
              author
            )}
            <time dateTime={data.updatedAt}>
              {readableDate(data.updatedAt, 'short-month')}
            </time>
          </div>
          <p className={styles.review}>{data.review}</p>
          {data.isHidden && <p>Hidden from public view.</p>}
          {data.soundProfile && isAcousticGuitar(guitar.data?.guitarType) && (
            <SoundProfileRatings
              profile={data.soundProfile}
              label={`Sound profile by ${author}`}
            />
          )}
          {(user?.id === authorId || canModerate(roles)) && (
            <div className={styles.actions}>
              {user?.id === authorId && (
                <button
                  className={actions.secondary}
                  type="button"
                  onClick={() => setEditing({ guitarId: id, profile: data })}
                >
                  Edit my review
                </button>
              )}
              {canModerate(roles) && rowVersion !== undefined && (
                <button
                  className={actions.secondary}
                  type="button"
                  disabled={visibility.isPending}
                  onClick={() =>
                    visibility.mutate({
                      userId: authorId,
                      isHidden: !data.isHidden,
                      rowVersion,
                    })
                  }
                >
                  {data.isHidden ? 'Restore review' : 'Hide review'}
                </button>
              )}
              <DeleteSoundProfile
                guitarId={id}
                profile={data}
                onDeleted={() => void navigate(`/guitars/${id}/reviews`)}
              />
            </div>
          )}
        </article>
      )}
      {editingOwn && editing && user && (
        <>
          <button
            className={actions.secondary}
            type="button"
            onClick={() => setEditing(null)}
          >
            Cancel
          </button>
          <ReviewEditor
            key={`${id}:${user.id}`}
            guitarId={id}
            userId={user.id}
            profile={editing.profile}
            drafts={drafts}
            onDone={() => setEditing(null)}
            onRemoved={() => void navigate(`/guitars/${id}/reviews`)}
          />
        </>
      )}
      {visibility.isError && <ErrorPanel error={visibility.error} />}
      {id !== null &&
        data &&
        !review.isError &&
        !editingOwn &&
        renderComments(data.id, id)}
    </>
  );
}
