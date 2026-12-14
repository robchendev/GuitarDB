import { useQuery } from '@tanstack/react-query';
import { Link } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { useAuth } from '@/lib/auth';
import { ApiError } from '@/utils/errors';
import { canModerate } from '@/utils/roles';

import { boardsQuery } from '../api/get-boards';
import { topicQuery } from '../api/get-topics';

import { Discussion } from './discussion';
import styles from './forums.module.css';

export function ForumThread({ id }: { id: number }) {
  const { roles } = useAuth();
  const topic = useQuery(topicQuery(id, canModerate(roles)));
  const boards = useQuery(boardsQuery);
  const missing = topic.error instanceof ApiError && topic.error.status === 404;
  const thread = topic.isError ? undefined : topic.data;
  return (
    <EntityDetails
      title={missing ? 'Thread not found' : thread?.title}
      navigation={
        thread ? (
          boards.data && (
            <div className={styles.postedIn}>
              <h2>Posted in</h2>
              <ul>
                {boards.data
                  .filter((board) => thread.boards.includes(board.id))
                  .map((board) => (
                    <li key={board.id}>
                      <Link to={`/forums?board=${board.id}`}>{board.name}</Link>
                    </li>
                  ))}
              </ul>
            </div>
          )
        ) : (
          <Link to="/forums">Back to forums</Link>
        )
      }
      feedback={
        <>
          {!missing && (
            <QueryFeedback query={topic} loading="Loading thread…" />
          )}
          {thread && <QueryFeedback query={boards} loading="Loading boards…" />}
        </>
      }
    >
      {thread && (
        <Discussion key={id} endpoint={`forums/threads/${id}/posts`} />
      )}
    </EntityDetails>
  );
}
