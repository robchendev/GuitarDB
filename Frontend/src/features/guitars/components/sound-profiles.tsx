import { useIsMutating, useQuery } from '@tanstack/react-query';
import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';

import { getMySoundProfileQueryOptions } from '../api/get-my-sound-profile';
import { getSoundProfileSummaryQueryOptions } from '../api/get-sound-profile-summary';
import { soundProfileKeys } from '../api/sound-profile-query-keys';
import type { SoundProfileDrafts } from '../types/sound-profile';

import { SoundProfileEditor } from './sound-profile-editor';
import { SoundProfileList } from './sound-profile-list';
import { SoundProfileSummary } from './sound-profile-summary';
import styles from './sound-profiles.module.css';

export function SoundProfiles({
  guitarId,
  drafts,
}: {
  guitarId: number;
  drafts: SoundProfileDrafts;
}) {
  const id = useId();
  const { user } = useAuth();
  const location = useLocation();
  const [editingUserId, setEditingUserId] = useState<number | null>(null);
  const [recentVotesOpen, setRecentVotesOpen] = useState(false);
  const editing = user?.id === editingUserId;
  const voteButton = useRef<HTMLButtonElement>(null);
  const wasEditing = useRef(false);
  useEffect(() => {
    if (wasEditing.current && !editing) voteButton.current?.focus();
    wasEditing.current = editing;
  }, [editing]);
  const summary = useQuery(getSoundProfileSummaryQueryOptions(guitarId));
  const mine = useQuery(getMySoundProfileQueryOptions(guitarId, user?.id));
  const writing =
    useIsMutating({
      mutationKey: soundProfileKeys.write(guitarId, user?.id),
    }) > 0;
  return (
    <section className={styles.soundProfiles} aria-labelledby={id}>
      <div className={styles.toolbar}>
        <h2 id={id}>Sound profiles</h2>
        {user ? (
          <button
            ref={voteButton}
            className={actions.secondary}
            type="button"
            disabled={writing}
            onClick={() => {
              if (editing) {
                drafts.delete(`${guitarId}:${user.id}`);
                setEditingUserId(null);
              } else setEditingUserId(user.id);
            }}
          >
            {editing ? 'Cancel' : 'Vote'}
          </button>
        ) : (
          <Link
            className={actions.secondary}
            to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search })}`}
          >
            Vote
          </Link>
        )}
      </div>
      <p>
        Each person contributes one public profile. Counts include only answered
        traits.
      </p>
      {editing && user ? (
        <>
          {mine.isPending && <p role="status">Loading your sound profile...</p>}
          {mine.isError && (
            <ErrorPanel error={mine.error} retry={() => void mine.refetch()} />
          )}
          {mine.data && (
            <SoundProfileEditor
              key={`${guitarId}:${user.id}`}
              guitarId={guitarId}
              userId={user.id}
              profile={mine.data.profile}
              drafts={drafts}
              onDone={() => setEditingUserId(null)}
            />
          )}
        </>
      ) : (
        <>
          {summary.isPending && <p role="status">Loading sound summary...</p>}
          {summary.isError && (
            <ErrorPanel
              error={summary.error}
              retry={() => void summary.refetch()}
            />
          )}
          {summary.data && <SoundProfileSummary summary={summary.data} />}
        </>
      )}
      <div className={styles.actions}>
        <button
          className={actions.secondary}
          type="button"
          aria-expanded={recentVotesOpen}
          aria-controls={`${id}-recent-votes`}
          onClick={() => setRecentVotesOpen((open) => !open)}
        >
          Recent votes
        </button>
      </div>
      <div id={`${id}-recent-votes`} hidden={!recentVotesOpen}>
        {recentVotesOpen && <SoundProfileList guitarId={guitarId} />}
      </div>
    </section>
  );
}
