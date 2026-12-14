import { useIsMutating, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';

import { getMyReviewQueryOptions } from '../api/get-my-review';
import { soundProfileKeys } from '../api/sound-profile-query-keys';

import { ReviewEditor } from './review-editor';
import { ReviewList } from './review-list';
import styles from './sound-profiles.module.css';

export function Reviews({ guitarId }: { guitarId: number }) {
  const { user } = useAuth();
  const location = useLocation();
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const editing = user?.id === editingUserId;
  const button = useRef<HTMLButtonElement>(null);
  const [drafts] = useState(() => new Map<string, string>());
  const wasEditing = useRef(false);
  const mine = useQuery({
    ...getMyReviewQueryOptions(guitarId, user?.id),
    enabled: editing && Boolean(user),
  });
  const writing =
    useIsMutating({
      mutationKey: soundProfileKeys.reviewWrite(guitarId, user?.id),
    }) > 0;
  useEffect(() => {
    if (wasEditing.current && !editing) button.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  return (
    <>
      <div className={styles.toolbar}>
        {user ? (
          <button
            ref={button}
            className={actions.secondary}
            type="button"
            disabled={writing}
            onClick={() => setEditingUserId(editing ? null : user.id)}
          >
            {editing
              ? 'Cancel'
              : mine.data?.review
                ? 'Edit my review'
                : 'Write a review'}
          </button>
        ) : (
          <Link
            className={actions.secondary}
            to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search })}`}
          >
            Write a review
          </Link>
        )}
      </div>
      {editing && user && (
        <>
          {mine.isPending && <p role="status">Loading your review...</p>}
          {mine.isError && (
            <ErrorPanel error={mine.error} retry={() => void mine.refetch()} />
          )}
          {mine.data && (
            <ReviewEditor
              key={`${guitarId}:${user.id}`}
              guitarId={guitarId}
              userId={user.id}
              profile={mine.data}
              drafts={drafts}
              onDone={() => setEditingUserId(null)}
            />
          )}
        </>
      )}
      <ReviewList guitarId={guitarId} />
    </>
  );
}
