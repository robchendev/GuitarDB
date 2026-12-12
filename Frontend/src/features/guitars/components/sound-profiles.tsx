import { useQuery } from '@tanstack/react-query';
import { useId } from 'react';
import { Link, useLocation } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { useAuth } from '@/lib/auth';

import { getMySoundProfileQueryOptions } from '../api/get-my-sound-profile';
import { getSoundProfileSummaryQueryOptions } from '../api/get-sound-profile-summary';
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
  const summary = useQuery(getSoundProfileSummaryQueryOptions(guitarId));
  const mine = useQuery(getMySoundProfileQueryOptions(guitarId, user?.id));
  return (
    <section className={styles.soundProfiles} aria-labelledby={id}>
      <h2 id={id}>Sound profiles</h2>
      <p>
        Community impressions of this guitar, on eight optional scales. Each
        person contributes one profile; the count for each trait includes only
        people who answered it.
      </p>
      {summary.isPending && <p role="status">Loading sound summary...</p>}
      {summary.isError && (
        <ErrorPanel
          error={summary.error}
          retry={() => void summary.refetch()}
        />
      )}
      {summary.data && <SoundProfileSummary summary={summary.data} />}
      <section className={styles.section} aria-label="Your sound profile">
        <h3>Your sound profile</h3>
        {!user ? (
          <p>
            <Link
              to={`/signin?${new URLSearchParams({ redirectUrl: location.pathname + location.search })}`}
            >
              Sign in
            </Link>{' '}
            to publish your sound profile.
          </p>
        ) : (
          <>
            {mine.isPending && (
              <p role="status">Loading your sound profile...</p>
            )}
            {mine.isError && (
              <ErrorPanel
                error={mine.error}
                retry={() => void mine.refetch()}
              />
            )}
            {mine.data && (
              <SoundProfileEditor
                key={`${guitarId}:${user.id}`}
                guitarId={guitarId}
                userId={user.id}
                profile={mine.data.profile}
                drafts={drafts}
              />
            )}
          </>
        )}
      </section>
      <SoundProfileList guitarId={guitarId} />
    </section>
  );
}
