import { useIsMutating, useQuery } from '@tanstack/react-query';
import { useEffect, useRef, useState } from 'react';
import { Link, Navigate, useLocation, useSearchParams } from 'react-router';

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
  const [search, setSearch] = useSearchParams();
  const writeRequested = search.get('write') === '1';
  const [editingUserId, setEditingUserId] = useState<number | null>(() =>
    writeRequested ? (user?.id ?? null) : null,
  );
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
  function closeEditor() {
    setEditingUserId(null);
    if (writeRequested) {
      const next = new URLSearchParams(search);
      next.delete('write');
      setSearch(next, { replace: true });
    }
  }
  const composerSearch = new URLSearchParams(search);
  composerSearch.set('write', '1');
  const signInPath = `/signin?${new URLSearchParams({
    redirectUrl: `${location.pathname}?${composerSearch}`,
  })}`;
  if (writeRequested && !user) return <Navigate to={signInPath} replace />;
  return (
    <>
      <div className={styles.toolbar}>
        {user ? (
          <button
            ref={button}
            className={actions.secondary}
            type="button"
            disabled={writing}
            onClick={() =>
              editing ? closeEditor() : setEditingUserId(user.id)
            }
          >
            {editing
              ? 'Cancel'
              : mine.data?.review
                ? 'Edit my review'
                : 'Write a review'}
          </button>
        ) : (
          <Link className={actions.secondary} to={signInPath}>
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
              onDone={closeEditor}
            />
          )}
        </>
      )}
      <ReviewList guitarId={guitarId} />
    </>
  );
}
