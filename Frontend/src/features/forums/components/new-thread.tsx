import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { Link, useNavigate, useSearchParams } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { TextArea } from '@/components/ui/form/text-area';
import { TextInput } from '@/components/ui/form/text-input';
import { useAuth } from '@/lib/auth';

import { useChangeDiscussion } from '../api/change-discussion';
import { boardsQuery } from '../api/get-boards';
import {
  bodyLimit,
  titleLimit,
  topicInputSchema,
  type Board,
  type TopicInput,
} from '../types/discussion';

import styles from './forums.module.css';

export function NewThread() {
  const boards = useQuery(boardsQuery);
  return (
    <EntityDetails
      title="Start a new thread"
      navigation={<Link to="/forums">Forums</Link>}
      feedback={<QueryFeedback query={boards} loading="Loading boards…" />}
    >
      {boards.data && <ThreadForm boards={boards.data} />}
    </EntityDetails>
  );
}

function ThreadForm({ boards }: { boards: Board[] }) {
  const { user } = useAuth();
  const [search] = useSearchParams();
  const navigate = useNavigate();
  const initialBoard =
    boards.find(({ id }) => id === search.get('board')) ?? boards[0];
  const { register, handleSubmit, formState } = useForm<TopicInput>({
    resolver: zodResolver(topicInputSchema),
    defaultValues: {
      title: '',
      body: '',
      boards: initialBoard ? [initialBoard.id] : [],
    },
  });
  const create = useChangeDiscussion(
    'forums/threads',
    ['forum-topics'],
    user?.id,
  );

  if (!user) {
    const redirectUrl = `/forums/new${search.size ? `?${search}` : ''}`;
    return (
      <Link to={`/signin?${new URLSearchParams({ redirectUrl })}`}>
        Sign in to start a thread
      </Link>
    );
  }

  return (
    <form
      className={styles.form}
      noValidate
      onSubmit={(event) => {
        void handleSubmit((input) =>
          create.mutate(
            { kind: 'topic', input },
            {
              onSuccess: (id) => {
                if (id !== null)
                  void navigate(`/forums/threads/${id}`, { replace: true });
              },
            },
          ),
        )(event);
      }}
    >
      <TextInput
        {...register('title')}
        label="Topic title"
        required
        maxLength={titleLimit}
        readOnly={create.isPending}
        error={formState.errors.title?.message}
      />
      <fieldset className={styles.boardChoices} disabled={create.isPending}>
        <legend>Boards</legend>
        {boards.map((board) => (
          <label key={board.id}>
            <input {...register('boards')} type="checkbox" value={board.id} />{' '}
            {board.name}
          </label>
        ))}
        {formState.errors.boards?.message && (
          <p role="alert">{formState.errors.boards.message}</p>
        )}
      </fieldset>
      <TextArea
        {...register('body')}
        label="Message"
        hint="Use @username to notify someone."
        required
        rows={7}
        maxLength={bodyLimit}
        readOnly={create.isPending}
        error={formState.errors.body?.message}
      />
      <div className={styles.actions}>
        <button
          className={actions.primary}
          type="submit"
          disabled={create.isPending}
        >
          Post thread
        </button>
        <Link to="/forums">Cancel</Link>
      </div>
      {create.error && <ErrorPanel error={create.error} />}
    </form>
  );
}
