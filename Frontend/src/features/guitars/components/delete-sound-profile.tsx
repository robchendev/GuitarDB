import { useState } from 'react';
import toast from 'react-hot-toast';

import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { useAuth } from '@/lib/auth';
import { canModerate } from '@/utils/roles';

import { useDeleteSoundProfile } from '../api/delete-sound-profile';
import type { SoundProfileVote } from '../types/sound-profile';

import styles from './sound-profiles.module.css';

type Props = {
  guitarId: number;
  profile: Pick<SoundProfileVote, 'userId' | 'username'>;
  onDeleted?: () => void;
};

export function DeleteSoundProfile(props: Props) {
  const { user, roles } = useAuth();
  return user && canModerate(roles) && props.profile.userId !== user.id ? (
    <Deletion {...props} actorId={user.id} />
  ) : null;
}

function Deletion({
  guitarId,
  profile,
  actorId,
  onDeleted,
}: Props & { actorId: number }) {
  const [confirm, setConfirm] = useState(false);
  const name = profile.username ?? `User #${profile.userId}`;
  const remove = useDeleteSoundProfile(guitarId, actorId, () => {
    setConfirm(false);
    toast.success('Sound profile deleted.');
    onDeleted?.();
  });
  return (
    <>
      {confirm ? (
        <div className={styles.confirmation}>
          <p>Delete the sound profile by {name}?</p>
          <div className={styles.actions}>
            <button
              className={actions.secondary}
              type="button"
              disabled={remove.isPending}
              onClick={() => remove.mutate(profile.userId)}
            >
              Confirm delete
            </button>
            <button
              className={actions.secondary}
              type="button"
              disabled={remove.isPending}
              onClick={() => setConfirm(false)}
            >
              Cancel
            </button>
          </div>
        </div>
      ) : (
        <button
          className={actions.secondary}
          type="button"
          disabled={remove.isPending}
          onClick={() => setConfirm(true)}
        >
          Delete sound profile by {name}
        </button>
      )}
      {remove.isError && <ErrorPanel error={remove.error} />}
    </>
  );
}
