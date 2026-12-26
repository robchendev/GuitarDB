import { useQuery } from '@tanstack/react-query';
import { useState } from 'react';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';

import { getMySoundProfileQueryOptions } from '../api/get-my-sound-profile';
import { useRemoveSoundProfileVote } from '../api/remove-sound-profile-vote';

function StoredVoteRemoval({
  guitarId,
  userId,
}: {
  guitarId: number;
  userId: number;
}) {
  const [confirming, setConfirming] = useState(false);
  const mine = useQuery(getMySoundProfileQueryOptions(guitarId, userId));
  const remove = useRemoveSoundProfileVote(guitarId, userId);
  return (
    <>
      {mine.isError && (
        <ErrorPanel error={mine.error} retry={() => void mine.refetch()} />
      )}
      {mine.data?.hasStoredVote && (
        <div>
          <p>
            This sound profile vote was added when the guitar was eligible for
            sound profile voting. Now it's not, but you can delete your vote. It
            will not affect this guitar's statistics.
          </p>
          {confirming ? (
            <>
              <p>Remove your sound profile vote?</p>
              <button
                className={actions.secondary}
                type="button"
                disabled={remove.isPending}
                onClick={() =>
                  remove.mutate(undefined, {
                    onSuccess: () => {
                      setConfirming(false);
                      toast.success('Vote removed.');
                    },
                  })
                }
              >
                Confirm delete
              </button>{' '}
              <button
                className={actions.secondary}
                type="button"
                disabled={remove.isPending}
                onClick={() => setConfirming(false)}
              >
                Cancel
              </button>
            </>
          ) : (
            <button
              className={actions.secondary}
              type="button"
              onClick={() => setConfirming(true)}
            >
              Remove my vote
            </button>
          )}
        </div>
      )}
      {remove.isError && <ErrorPanel error={remove.error} />}
    </>
  );
}

export function StoredSoundProfileVote({ guitarId }: { guitarId: number }) {
  const { user } = useAuth();
  return user ? (
    <StoredVoteRemoval key={user.id} guitarId={guitarId} userId={user.id} />
  ) : null;
}
