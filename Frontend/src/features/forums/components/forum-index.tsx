import { useQuery } from '@tanstack/react-query';
import { Link, useSearchParams } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import actions from '@/components/ui/actions.module.css';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import table from '@/components/ui/table/table.module.css';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { boundedInteger } from '@/utils/pagination';
import { canModerate } from '@/utils/roles';

import { boardsQuery } from '../api/get-boards';
import { topicsQuery } from '../api/get-topics';
import { postLink } from '../paths';
import type { Board } from '../types/discussion';

import styles from './forums.module.css';

export function ForumIndex() {
  const { user, roles } = useAuth();
  const [search, setSearch] = useSearchParams();
  const boardId = search.get('board');
  const page = boundedInteger(search.get('p'), 1, 1, 2_147_483_647);
  const boards = useQuery(boardsQuery);
  const board = boards.data?.find((item) => item.id === boardId);
  const isIndex = boardId === null;
  const createPath = `/forums/new${board ? `?board=${board.id}` : ''}`;

  return (
    <EntityDetails
      title={
        isIndex
          ? 'Forums'
          : (board?.name ?? (boardId === 'all' ? 'All boards' : 'Board'))
      }
      feedback={<QueryFeedback query={boards} loading="Loading boards…" />}
      navigation={
        <nav className={styles.boardLinks} aria-label="Forum boards">
          <Link to="/forums" aria-current={isIndex ? 'page' : undefined}>
            Index
          </Link>
          <Link
            to="/forums?board=all"
            aria-current={boardId === 'all' ? 'page' : undefined}
          >
            All boards
          </Link>
          {boards.data?.map((item) => (
            <Link
              key={item.id}
              to={`/forums?board=${item.id}`}
              aria-current={item.id === boardId ? 'page' : undefined}
            >
              {item.name}
            </Link>
          ))}
        </nav>
      }
    >
      {boards.data && (
        <div className={styles.boardIndex}>
          <div>
            <Link
              className={actions.secondary}
              to={
                user
                  ? createPath
                  : `/signin?${new URLSearchParams({ redirectUrl: createPath })}`
              }
            >
              Start a new thread
            </Link>
          </div>
          {isIndex ? (
            boards.data.map((item) => (
              <section key={item.id}>
                <h2>
                  <Link to={`/forums?board=${item.id}`}>{item.name}</Link>
                </h2>
                <Topics
                  board={item.id}
                  boards={boards.data}
                  page={1}
                  moderator={canModerate(roles)}
                />
              </section>
            ))
          ) : (
            <Topics
              board={boardId === 'all' ? null : boardId}
              boards={boards.data}
              page={page}
              moderator={canModerate(roles)}
              onPage={(next) => {
                setSearch({
                  board: boardId,
                  ...(next > 1 ? { p: String(next) } : {}),
                });
              }}
            />
          )}
        </div>
      )}
    </EntityDetails>
  );
}

function Topics({
  board,
  boards,
  page,
  moderator,
  onPage,
}: {
  board: string | null;
  boards: Board[];
  page: number;
  moderator: boolean;
  onPage?: (page: number) => void;
}) {
  const pageSize = onPage ? 25 : 5;
  const query = useQuery(topicsQuery(board, page, pageSize, moderator));
  const topics = query.data?.items;
  return (
    <>
      <QueryFeedback query={query} loading="Loading topics…" />
      {topics?.length === 0 && <p>No topics on this page.</p>}
      {topics && topics.length > 0 && (
        <div
          className={table.scroll}
          role="region"
          aria-label="Topics"
          // eslint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- Allow keyboard scrolling on narrow screens.
          tabIndex={0}
        >
          <table className={`${table.base} ${styles.topics}`}>
            <thead>
              <tr>
                <th scope="col">Topic</th>
                <th scope="col">Replies</th>
                <th scope="col">Starter</th>
                <th scope="col">Last post</th>
              </tr>
            </thead>
            <tbody>
              {topics.map((topic) => {
                const path = `/forums/threads/${topic.id}`;
                const otherBoards = boards.filter(
                  (item) => item.id !== board && topic.boards.includes(item.id),
                );
                return (
                  <tr key={topic.id}>
                    <th scope="row">
                      <div className={styles.topicLine}>
                        <Link
                          className={styles.topicTitle}
                          to={path}
                          title={topic.title}
                        >
                          {topic.title}
                        </Link>
                        {topic.isHidden && <span>(hidden)</span>}
                      </div>
                      {otherBoards.length > 0 && (
                        <div
                          className={`${styles.boardLinks} ${styles.topicBoards}`}
                        >
                          {otherBoards.map((item) => (
                            <Link key={item.id} to={`/forums?board=${item.id}`}>
                              {item.name}
                            </Link>
                          ))}
                        </div>
                      )}
                    </th>
                    <td>{topic.replyCount}</td>
                    <td>{topic.starter ?? 'Deleted user'}</td>
                    <td>
                      {topic.lastPoster && <>{topic.lastPoster} · </>}
                      <Link to={postLink(path, topic.lastPostId)}>
                        <time dateTime={topic.lastPostAt}>
                          {readableDate(topic.lastPostAt, 'compact')}
                        </time>
                      </Link>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      {onPage &&
        query.data &&
        (page > 1 || query.data.pagination.totalPages > 1) && (
          <PaginationControls
            page={page}
            pageSize={pageSize}
            pagination={query.data.pagination}
            loading={query.isFetching}
            onPage={onPage}
          />
        )}
    </>
  );
}
