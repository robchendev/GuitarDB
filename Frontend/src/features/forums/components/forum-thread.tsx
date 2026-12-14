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
        <nav className={styles.boardLinks} aria-label="Thread boards">
          <Link to="/forums">Forums</Link>
          {boards.data
            ?.filter((board) => thread?.boards.includes(board.id))
            .map((board) => (
              <Link key={board.id} to={`/forums?board=${board.id}`}>
                {board.name}
              </Link>
            ))}
        </nav>
      }
      feedback={
        !missing && <QueryFeedback query={topic} loading="Loading thread…" />
      }
    >
      {thread && (
        <Discussion key={id} endpoint={`forums/threads/${id}/posts`} />
      )}
    </EntityDetails>
  );
}
