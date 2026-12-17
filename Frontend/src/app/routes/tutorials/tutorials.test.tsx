import { fireEvent, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { expect, it, vi } from 'vitest';

import { queryClient } from '@/lib/react-query';
import { setCurrentUser } from '@/stores/session';
import {
  json,
  page,
  requestBody,
  requestUrl,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import CreateTutorialRoute from './create';
import EditTutorialRoute from './edit';
import TutorialRoute from './tutorial';
import TutorialsRoute from './tutorials';
import TutorialRevisionRoute from './revision';
import TutorialTagsRoute from '../moderation/tutorial-tags';

const tags = [
  { id: 2, name: 'Technique', parentId: null, isGroupOnly: true },
  { id: 3, name: 'Fingerstyle', parentId: 2, isGroupOnly: false },
];
const tutorial = {
  id: 7,
  baseRevisionId: 11,
  name: 'Fingerstyle basics',
  body: 'Start **slowly**.\n\n```youtube\nhttps://youtu.be/abcdefghijk\nRight hand\n```\n\nKeep practicing.',
  tags: [tags[1]],
  createdAt: '2026-12-01T10:00:00Z',
  createdById: 1,
  createdBy: 'Author',
  likeCount: 4,
  isLiked: false,
};

it('preserves nested tag filters when changing the like ranking', async () => {
  const filters = {
    operator: 'and',
    items: [
      { field: 'tagId', value: 3 },
      {
        operator: 'or',
        items: [{ field: 'createdAfter', value: '2026-12-01T00:00:00Z' }],
      },
    ],
  };
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    if (url.pathname === '/api/tutorials')
      return Promise.resolve(
        page([tutorial], Number(url.searchParams.get('page')), 20, 100),
      );
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(
    <TutorialsRoute />,
    `/tutorials?${new URLSearchParams({ filters: JSON.stringify(filters), p: '3' })}`,
  );
  expect(
    await screen.findByRole('link', { name: tutorial.name }),
  ).toBeVisible();
  await user.click(
    await screen.findByRole('button', { name: 'Tag: Fingerstyle' }),
  );
  await user.keyboard('{Enter}');
  await user.click(await screen.findByRole('option', { name: 'Fingerstyle' }));
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Sort' }),
    'likes7d',
  );
  await waitFor(() => {
    const urls = vi
      .mocked(fetch)
      .mock.calls.map(([input]) => new URL(requestUrl(input)));
    const ranked = urls.find(
      (url) => url.searchParams.get('sort') === 'likes7d',
    );
    expect(ranked?.searchParams.get('filters')).toBe(JSON.stringify(filters));
    expect(ranked?.searchParams.get('page')).toBe('1');
  });
});

it('previews Markdown and publishes direct numeric tag IDs through the shared editor', async () => {
  setCurrentUser(sessionUser());
  let published: unknown;
  vi.mocked(fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    if (url.pathname === '/api/tutorials' && options?.method === 'POST') {
      published = requestBody(options);
      return Promise.resolve(
        json({
          ...tutorial,
          id: 11,
          tutorialId: 7,
          rowVersion: 1,
          status: 'Committed',
          version: 1,
          parentRevisionId: null,
          updatedAt: null,
          updatedBy: null,
          comment: 'Initial revision',
        }),
      );
    }
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(
    <CreateTutorialRoute />,
    '/tutorials/create',
    '/tutorials/create',
    [
      {
        path: '/tutorials/7/revisions/11',
        element: <h1>Published tutorial</h1>,
      },
    ],
  );
  await user.type(
    screen.getByRole('textbox', { name: 'Title' }),
    'Fingerstyle basics',
  );
  fireEvent.change(
    screen.getByRole('textbox', { name: 'Body (markdown supported)' }),
    {
      target: { value: tutorial.body },
    },
  );
  await user.click(
    await screen.findByRole('checkbox', { name: 'Fingerstyle' }),
  );
  await user.click(screen.getByText('Preview'));
  expect(screen.getByTitle('Right hand')).toHaveAttribute(
    'src',
    'https://www.youtube-nocookie.com/embed/abcdefghijk',
  );
  await user.click(screen.getByRole('button', { name: 'Create tutorial' }));
  expect(
    await screen.findByRole('heading', { name: 'Published tutorial' }),
  ).toBeVisible();
  expect(published).toMatchObject({
    name: tutorial.name,
    body: tutorial.body,
    tagIds: [3],
    comment: 'Initial revision',
  });
});

it('enables publishing when an existing tutorial title or tags change', async () => {
  setCurrentUser(sessionUser());
  queryClient.setQueryData(['entity-lock', 'Tutorial', 7], {
    isLocked: false,
    rowVersion: 1,
  });
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    if (url.pathname === '/api/tutorials/7')
      return Promise.resolve(json(tutorial));
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(
    <EditTutorialRoute />,
    '/tutorials/7/edit',
    '/tutorials/:id/edit',
  );
  const title = await screen.findByRole('textbox', { name: 'Title' });
  expect(screen.getByRole('heading', { name: 'Edit Tutorial' })).toBeVisible();
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeDisabled();
  await user.clear(title);
  await user.type(title, 'Updated tutorial');
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeEnabled();
  await user.clear(title);
  await user.type(title, tutorial.name);
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeDisabled();
  await user.click(screen.getByRole('checkbox', { name: 'Fingerstyle' }));
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeEnabled();
});

it('renders the public body and plaintext comments, and toggles a like without subscriptions', async () => {
  setCurrentUser(sessionUser());
  queryClient.setQueryData(['entity-lock', 'Tutorial', 7], {
    isLocked: false,
    rowVersion: 1,
  });
  let liked = false;
  vi.mocked(fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    if (url.pathname === '/api/tutorials/7/like') {
      liked = options?.method === 'PUT';
      return Promise.resolve(new Response(null, { status: 204 }));
    }
    if (url.pathname === '/api/tutorials/7')
      return Promise.resolve(
        json({ ...tutorial, isLiked: liked, likeCount: liked ? 5 : 4 }),
      );
    if (url.pathname === '/api/tutorials/7/comments')
      return Promise.resolve(
        json({
          posts: [
            {
              id: 9,
              number: 1,
              authorId: 2,
              authorName: 'Reader',
              body: '**Useful** practice',
              createdAt: tutorial.createdAt,
              editedAt: null,
              isHidden: false,
              replyToId: null,
              replyToNumber: null,
              mentions: [],
            },
          ],
          page: 1,
          totalPages: 1,
          totalCount: 1,
          canReply: true,
          canModerate: false,
          isFollowing: false,
        }),
      );
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(<TutorialRoute />, '/tutorials/7', '/tutorials/:id');
  expect(await screen.findByText('Keep practicing.')).toBeVisible();
  expect(await screen.findByText('**Useful** practice')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Like · 4' }));
  expect(
    await screen.findByRole('button', { name: 'Unlike · 5' }),
  ).toHaveAttribute('aria-pressed', 'true');
  expect(
    screen.queryByRole('button', { name: /follow/i }),
  ).not.toBeInTheDocument();
});

it('preserves Markdown source on both sides of a revision comparison', async () => {
  const newer = {
    ...tutorial,
    id: 12,
    tutorialId: 7,
    rowVersion: 1,
    comment: 'Add video',
    status: 'Committed',
    version: 2,
    parentRevisionId: 11,
    updatedAt: null,
    updatedBy: null,
  };
  const older = {
    ...newer,
    id: 11,
    body: 'Earlier **practice**.',
    version: 1,
    parentRevisionId: null,
  };
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorials/revisions/12')
      return Promise.resolve(json(newer));
    if (url.pathname === '/api/tutorials/revisions/11')
      return Promise.resolve(json(older));
    if (url.pathname === '/api/tutorials/7/revisions/diff')
      return Promise.resolve(
        json({
          rowVersion: 1,
          changes: {
            id: { old: 11, new: 12 },
            body: { old: older.body, new: newer.body },
          },
        }),
      );
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  renderRoute(
    <TutorialRevisionRoute />,
    '/tutorials/7/revisions/12/11',
    '/tutorials/:id/revisions/:revisionId1/:revisionId2',
  );
  const before = await screen.findByText(
    (_, element) =>
      element?.tagName === 'PRE' && element.textContent === older.body,
  );
  const after = screen.getByText(
    (_, element) =>
      element?.tagName === 'PRE' && element.textContent === newer.body,
  );
  expect(before.textContent).toBe(older.body);
  expect(after.textContent).toBe(newer.body);
  expect(screen.getByRole('heading', { name: 'Revision v2' })).toBeVisible();
  expect(
    screen.getByText(`Tutorial: ${tutorial.name} · Committed`),
  ).toBeVisible();
});

it('renames and moves a tag while excluding its descendants as parents', async () => {
  setCurrentUser(sessionUser(['Moderator']));
  let updated: unknown;
  vi.mocked(fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags/3' && options?.method === 'PUT') {
      updated = requestBody(options);
      return Promise.resolve(
        json({
          id: 3,
          name: 'Playing technique',
          parentId: null,
          isGroupOnly: false,
        }),
      );
    }
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(<TutorialTagsRoute />, '/moderation/tutorial-tags');
  await user.click(
    (await screen.findAllByRole('button', { name: 'Edit' }))[0]!,
  );
  expect(
    screen.getByRole('combobox', { name: 'Parent tag' }).children,
  ).toHaveLength(1);
  await user.click(screen.getAllByRole('button', { name: 'Edit' })[1]!);
  await user.selectOptions(
    screen.getByRole('combobox', { name: 'Parent tag' }),
    '',
  );
  const name = screen.getByRole('textbox', { name: 'Name' });
  await user.clear(name);
  await user.type(name, 'Playing technique');
  await user.click(screen.getByRole('button', { name: 'Save changes' }));
  await waitFor(() =>
    expect(updated).toEqual({
      name: 'Playing technique',
      parentId: null,
      isGroupOnly: false,
    }),
  );
  expect(
    await screen.findByRole('heading', { name: 'Create tag' }),
  ).toBeVisible();
});
