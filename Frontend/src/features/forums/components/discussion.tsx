import { useQuery } from '@tanstack/react-query';
import { useEffect, useState, type ReactNode } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router';

import { QueryFeedback } from '@/components/entities/query-feedback';
import { ErrorPanel } from '@/components/errors/error-panel';
import actions from '@/components/ui/actions.module.css';
import { Modal } from '@/components/ui/dialog/modal';
import { PaginationControls } from '@/components/ui/table/pagination-controls';
import { discussionPostPath } from '@/config/paths';
import { useAuth } from '@/lib/auth';
import { readableDate } from '@/utils/dates';
import { boundedInteger, routeId } from '@/utils/pagination';
import { canModerate } from '@/utils/roles';

import { useChangeDiscussion } from '../api/change-discussion';
import { discussionQuery } from '../api/get-discussion';
import type { DiscussionPost } from '../types/discussion';

import styles from './forums.module.css';
import { PostEditor } from './post-editor';

export function Discussion({
  target,
  reviewScope,
  allowFollow = true,
  plainText = false,
  editMethod = 'PUT',
}: {
  target: string;
  reviewScope?: readonly unknown[];
  allowFollow?: boolean;
  plainText?: boolean;
  editMethod?: 'PUT' | 'PATCH';
}) {
  const { user, roles } = useAuth();
  const moderator = canModerate(roles);
  const [search, setSearch] = useSearchParams();
  const location = useLocation();
  const navigate = useNavigate();
  const page = boundedInteger(search.get('p'), 1, 1, 2_147_483_647);
  const anchor = routeId(search.get('post') ?? undefined);
  const isReview = reviewScope !== undefined;
  const endpoint = `${target}/${isReview ? 'comments' : 'posts'}`;
  const scope = reviewScope ?? ['forum-posts'];
  const query = useQuery(
    discussionQuery(scope, endpoint, page, anchor, user?.id ?? null, moderator),
  );
  const result = query.data;
  const change = useChangeDiscussion(endpoint, scope, user?.id, editMethod);
  const [editing, setEditing] = useState<DiscussionPost | null>(null);
  const [deleting, setDeleting] = useState<DiscussionPost | null>(null);
  const [replyTo, setReplyTo] = useState<DiscussionPost | null>(null);
  const dateFormat = isReview ? 'short-month' : 'numeric';
  const deleteThread = !isReview && deleting?.number === 1;
  const focused = anchor && result?.posts.find((post) => post.id === anchor);
  const focusedId = focused ? focused.id : null;

  useEffect(() => {
    if (focusedId !== null) {
      const element = document.getElementById(`post-${focusedId}`);
      element?.focus({ preventScroll: true });
      element?.scrollIntoView?.({ block: 'start', inline: 'nearest' });
    }
  }, [focusedId, location.key]);

  function goToPage(nextPage: number, replace = false) {
    const next = new URLSearchParams(search);
    next.delete('post');
    if (nextPage === 1) next.delete('p');
    else next.set('p', String(nextPage));
    setSearch(next, { replace });
  }

  return (
    <section
      className={styles.discussion}
      aria-label={isReview ? 'Comments' : 'Posts'}
    >
      {isReview && <h2>Comments</h2>}
      <QueryFeedback query={query} loading="Loading posts…" />
      {result && !query.isError && (
        <>
          {allowFollow && (result.canReply || result.isFollowing) && (
            <div>
              <button
                className={actions.secondary}
                type="button"
                disabled={change.isPending}
                onClick={() =>
                  change.mutate({
                    kind: 'follow',
                    target,
                    following: !result.isFollowing,
                  })
                }
              >
                {result.isFollowing ? 'Unfollow' : 'Follow'}{' '}
                {isReview ? 'discussion' : 'thread'}
              </button>
            </div>
          )}
          {result.posts.length === 0 && result.totalPages === 0 && (
            <p>No comments yet.</p>
          )}
          {result.posts.map((post) => (
            <article
              id={`post-${post.id}`}
              key={post.id}
              className={styles.post}
              tabIndex={-1}
            >
              <header className={styles.postHeading}>
                <Link to={discussionPostPath(location.pathname, post.id)}>
                  #{post.number}
                </Link>
                {post.isHidden && !result.canModerate ? (
                  <span>[deleted]</span>
                ) : post.authorName ? (
                  <Link to={`/users/${encodeURIComponent(post.authorName)}`}>
                    {post.authorName}
                  </Link>
                ) : !post.isHidden ? (
                  'Deleted user'
                ) : null}
                <time dateTime={post.createdAt}>
                  {readableDate(post.createdAt, dateFormat)}
                </time>
                {post.editedAt && (
                  <span>
                    Edited{' '}
                    <time dateTime={post.editedAt}>
                      {readableDate(post.editedAt, dateFormat)}
                    </time>
                  </span>
                )}
              </header>
              {post.replyToId !== null && post.replyToNumber !== null && (
                <p className={styles.replyReference}>
                  <Link
                    to={discussionPostPath(location.pathname, post.replyToId)}
                  >
                    Replying to #{post.replyToNumber}
                  </Link>
                </p>
              )}
              {post.isHidden && (
                <p>
                  {result.canModerate
                    ? 'Hidden from public view.'
                    : '[deleted]'}
                </p>
              )}
              {editing?.id === post.id && post.body !== null ? (
                <PostEditor
                  label="Edit message"
                  submitLabel="Save changes"
                  initialBody={editing.body ?? ''}
                  busy={change.isPending}
                  onCancel={() => {
                    change.reset();
                    setEditing(null);
                  }}
                  onSubmit={(input) =>
                    change.mutate(
                      {
                        kind: 'edit',
                        postId: post.id,
                        input: { ...input, editedAt: editing.editedAt },
                      },
                      {
                        onSuccess: () => setEditing(null),
                      },
                    )
                  }
                />
              ) : (
                post.body !== null && (
                  <p className={styles.body}>
                    {plainText
                      ? post.body
                      : renderBody(post.body, post.mentions)}
                  </p>
                )
              )}
              {editing?.id !== post.id &&
                (result.canModerate || (result.canReply && !post.isHidden)) && (
                  <div className={styles.actions}>
                    {result.canReply && !post.isHidden && (
                      <button
                        className={actions.secondary}
                        type="button"
                        disabled={change.isPending}
                        onClick={() => {
                          change.reset();
                          setReplyTo(post);
                        }}
                      >
                        Reply
                      </button>
                    )}
                    {(result.canModerate ||
                      (post.authorId === user?.id &&
                        result.canReply &&
                        !post.isHidden)) && (
                      <button
                        className={actions.secondary}
                        type="button"
                        disabled={change.isPending}
                        onClick={() => {
                          change.reset();
                          setEditing(post);
                        }}
                      >
                        Edit
                      </button>
                    )}
                    {result.canModerate && (
                      <>
                        <button
                          className={actions.secondary}
                          type="button"
                          disabled={change.isPending}
                          onClick={() =>
                            change.mutate({
                              kind: 'visibility',
                              postId: post.id,
                              isHidden: !post.isHidden,
                            })
                          }
                        >
                          {post.isHidden ? 'Restore' : 'Hide'}
                        </button>
                        <button
                          className={actions.secondary}
                          type="button"
                          disabled={change.isPending}
                          onClick={() => {
                            change.reset();
                            setDeleting(post);
                          }}
                        >
                          Delete
                        </button>
                      </>
                    )}
                  </div>
                )}
            </article>
          ))}
          {result.totalPages > 1 && (
            <PaginationControls
              page={result.page}
              pageSize={25}
              pagination={{
                currentPage: result.page,
                itemsPerPage: 25,
                totalPages: result.totalPages,
                totalItems: result.totalCount,
              }}
              loading={query.isFetching}
              onPage={goToPage}
            />
          )}
          {result.canReply && (replyTo || result.page >= result.totalPages) && (
            <PostEditor
              label={
                replyTo
                  ? `Reply to post #${replyTo.number}`
                  : isReview
                    ? 'Write a comment'
                    : 'Write a reply'
              }
              submitLabel={isReview ? 'Post comment' : 'Post reply'}
              busy={change.isPending}
              focus={replyTo !== null}
              focusKey={replyTo?.id}
              {...(replyTo && { onCancel: () => setReplyTo(null) })}
              onSubmit={(input, reset) =>
                change.mutate(
                  {
                    kind: 'reply',
                    input: { ...input, replyToId: replyTo?.id ?? null },
                  },
                  {
                    onSuccess: (id) => {
                      if (id !== null) {
                        reset();
                        setReplyTo(null);
                        void navigate(
                          discussionPostPath(location.pathname, id),
                        );
                      }
                    },
                  },
                )
              }
            />
          )}
          {!user && (
            <p>
              <Link
                to={`/signin?${new URLSearchParams({ redirectUrl: `${location.pathname}${location.search}${location.hash}` })}`}
              >
                Sign in to {isReview ? 'comment' : 'reply'}
              </Link>
            </p>
          )}
        </>
      )}
      {change.error && !deleting && <ErrorPanel error={change.error} />}
      {deleting && (
        <Modal
          title={deleteThread ? 'Delete thread?' : 'Delete reply?'}
          busy={change.isPending}
          onClose={() => setDeleting(null)}
        >
          <p>
            {deleteThread
              ? 'This permanently deletes the thread and all its replies.'
              : 'Deleting this reply is permanent and can disrupt the conversation. Use Hide to remove it from public view.'}
          </p>
          <button
            className={actions.secondary}
            type="button"
            disabled={change.isPending}
            onClick={() =>
              change.mutate(
                { kind: 'delete', postId: deleting.id },
                {
                  onSuccess: () => {
                    setDeleting(null);
                    if (deleteThread)
                      void navigate('/forums', { replace: true });
                    else goToPage(result?.page ?? page, true);
                  },
                },
              )
            }
          >
            Delete permanently
          </button>
          {change.error && <ErrorPanel error={change.error} />}
        </Modal>
      )}
    </section>
  );
}

function renderBody(body: string, mentions: DiscussionPost['mentions']) {
  if (mentions.length === 0) return body;

  const parts: ReactNode[] = [];
  let end = 0;
  for (const { start, length, username } of mentions) {
    parts.push(body.slice(end, start));
    end = start + length;
    parts.push(
      <Link key={start} to={`/users/${encodeURIComponent(username)}`}>
        {body.slice(start, end)}
      </Link>,
    );
  }
  parts.push(body.slice(end));
  return parts;
}
