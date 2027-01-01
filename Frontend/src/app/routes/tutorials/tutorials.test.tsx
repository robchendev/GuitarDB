import {
  act,
  fireEvent,
  screen,
  waitFor,
  within,
} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { gzipSync, strToU8 } from 'fflate';
import { Outlet } from 'react-router';
import { expect, it, vi } from 'vitest';

import { RequireAdmin } from '@/components/auth/require-admin';
import {
  filterGroupLabels,
  filterMatching,
} from '@/config/filter-match-labels';
import { queryClient } from '@/lib/react-query';
import { serializeFilterTree } from '@/lib/entities/filter-tree';
import type { FilterGroup } from '@/types/entity-filters';
import { setCurrentUser } from '@/stores/session';
import {
  json,
  page,
  requestBody,
  requestUrl,
  requestFilters,
  sessionUser,
} from '@/testing/fixtures';
import { renderRoute } from '@/testing/render';

import CreateTutorialRoute from './create';
import EditTutorialRoute from './edit';
import TutorialRoute from './tutorial';
import TutorialsRoute from './tutorials';
import TutorialRevisionRoute from './revision';
import TutorialTagsRoute from '../admin/tutorial-tags';

const tags = [
  { id: 2, name: 'Technique', parentId: null, isGroupOnly: true },
  { id: 3, name: 'Fingerstyle', parentId: 2, isGroupOnly: false },
];
const tutorial = {
  id: 7,
  baseRevisionId: 11,
  name: 'Fingerstyle basics',
  body: 'Start **slowly**.\n\n```youtube\nhttps://youtu.be/abcdefghijk\nRight hand\n```\n\nKeep practicing.\n\nÉtude 🎸\t  ',
  tags: [tags[1]],
  prerequisites: [],
  continueLearning: [],
  createdAt: '2026-12-01T10:00:00Z',
  createdById: 1,
  createdBy: 'Author',
  likeCount: 4,
  isLiked: false,
};
const compressedBody = (body: string) =>
  btoa(String.fromCharCode(...gzipSync(strToU8(body))));
const tutorialResponse = {
  ...tutorial,
  body: compressedBody(tutorial.body),
};

it('preserves nested tag filters when changing the like ranking', async () => {
  const filters: FilterGroup = {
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
        page([tutorialResponse], Number(url.searchParams.get('page')), 20, 100),
      );
    throw new Error(`Unexpected request: ${url.pathname}`);
  });

  const user = userEvent.setup();
  const { router, unmount } = renderRoute(
    <TutorialsRoute />,
    `/tutorials?${new URLSearchParams({ filters: serializeFilterTree(filters), p: '3' })}`,
  );
  expect(
    await screen.findByRole('link', { name: tutorial.name }),
  ).toBeVisible();
  await user.click(
    await screen.findByRole('button', { name: 'Tag: Fingerstyle' }),
  );
  expect(screen.getByRole('checkbox', { name: 'Fingerstyle' })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Group Tag filter' }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const wrapped: FilterGroup = {
    ...filters,
    items: [{ operator: 'or', items: [filters.items[0]!] }, filters.items[1]!],
  };
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual(wrapped);
  const saved = router.state.location.pathname + router.state.location.search;
  unmount();
  renderRoute(<TutorialsRoute />, saved);
  const wrapper = screen
    .getAllByRole('group', { name: 'Filter subgroup' })
    .find((group) =>
      within(group).queryByRole('button', { name: 'Tag: Fingerstyle' }),
    )!;
  expect(
    within(wrapper).getByRole('button', { name: 'Group operator' }),
  ).toHaveTextContent(filterGroupLabels.or);
  expect(
    within(wrapper).getByRole('button', { name: 'Add field' }),
  ).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Tag: Fingerstyle' }));
  expect(
    screen.getByRole('button', { name: 'Ungroup Tag filter' }),
  ).toBeEnabled();
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  const all = filterMatching.choices.find(({ value }) => value === 'and')!;
  expect(
    screen.getByRole('radio', {
      name: `${all.label} (${all.description})`,
    }),
  ).toBeChecked();
  await user.keyboard('{Escape}');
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
    expect(ranked?.searchParams.get('filters')).toBe(
      serializeFilterTree(wrapped),
    );
    expect(ranked?.searchParams.get('page')).toBe('1');
  });
});

it('defaults tags to AND, restores a selected OR group and rejects negation', async () => {
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(
        json([
          ...tags,
          { id: 4, name: 'Strumming', parentId: 2, isGroupOnly: false },
        ]),
      );
    return Promise.resolve(page([tutorialResponse]));
  });
  let { router, unmount } = renderRoute(<TutorialsRoute />, '/tutorials');
  const user = userEvent.setup();
  const all = filterMatching.choices.find(({ value }) => value === 'and')!;
  const any = filterMatching.choices.find(({ value }) => value === 'eq')!;
  const allLabel = `${all.label} (${all.description})`;
  const anyLabel = `${any.label} (${any.description})`;
  await user.click(screen.getByRole('button', { name: 'Tag: Tag' }));
  await user.click(
    await screen.findByRole('checkbox', { name: 'Fingerstyle' }),
  );
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(screen.getByRole('radio', { name: allLabel })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: anyLabel }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const singletonSaved =
    router.state.location.pathname + router.state.location.search;
  unmount();
  ({ router, unmount } = renderRoute(<TutorialsRoute />, singletonSaved));
  await user.click(
    await screen.findByRole('button', { name: 'Tag: Fingerstyle' }),
  );
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(screen.getByRole('radio', { name: anyLabel })).toBeChecked();
  await user.click(screen.getByRole('radio', { name: allLabel }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [{ field: 'tagId', value: 3, choiceOperator: 'and' }],
  });
  const singletonAndSaved =
    router.state.location.pathname + router.state.location.search;
  unmount();
  ({ router, unmount } = renderRoute(<TutorialsRoute />, singletonAndSaved));
  await user.click(
    await screen.findByRole('button', { name: 'Tag: Fingerstyle' }),
  );
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(screen.getByRole('radio', { name: allLabel })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  await user.click(screen.getByRole('checkbox', { name: 'Strumming' }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual({
    operator: 'and',
    items: [
      {
        operator: 'and',
        items: [
          { field: 'tagId', value: 3 },
          { field: 'tagId', value: 4 },
        ],
      },
    ],
  });
  await user.click(screen.getByRole('button', { name: 'Tag: Tag (2)' }));
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  await user.click(screen.getByRole('radio', { name: anyLabel }));
  await user.click(screen.getByRole('button', { name: 'Search' }));
  const expected: FilterGroup = {
    operator: 'and',
    items: [
      {
        operator: 'or',
        items: [
          { field: 'tagId', value: 3 },
          { field: 'tagId', value: 4 },
        ],
      },
    ],
  };
  expect(
    requestFilters(new URLSearchParams(router.state.location.search)),
  ).toEqual(expected);
  const saved = `/tutorials${router.state.location.search}`;
  unmount();
  const restored = renderRoute(<TutorialsRoute />, saved);
  await user.click(await screen.findByRole('button', { name: 'Tag: Tag (2)' }));
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(screen.getByRole('radio', { name: anyLabel })).toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(screen.getByRole('checkbox', { name: 'Fingerstyle' })).toBeChecked();
  expect(screen.getByRole('checkbox', { name: 'Strumming' })).toBeChecked();
  const invalid: FilterGroup = {
    operator: 'and',
    items: [{ field: 'tagId', value: 3, comparison: 'ne' }],
  };
  await act(() =>
    restored.router.navigate(
      `/tutorials?${new URLSearchParams({ filters: serializeFilterTree(invalid) })}`,
    ),
  );
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Invalid value for the Tag filter.',
  );
});

it('resets applied and draft Tag filters, ranking and paging through the default search', async () => {
  const queries: URL[] = [];
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    queries.push(url);
    const currentPage = Number(url.searchParams.get('page'));
    const size = Number(url.searchParams.get('pageSize'));
    return Promise.resolve(
      page(
        [
          {
            ...tutorialResponse,
            name: url.searchParams.has('filters')
              ? 'Applied tutorial'
              : 'Default tutorial',
          },
        ],
        currentPage,
        size,
        currentPage * size,
      ),
    );
  });
  const initial: FilterGroup = {
    operator: 'or',
    items: [{ field: 'tagId', value: 3, choiceOperator: 'or' }],
  };
  const { router } = renderRoute(
    <TutorialsRoute />,
    `/tutorials?${new URLSearchParams({
      filters: serializeFilterTree(initial),
      n: 'Applied',
      p: '2',
      s: '5',
      sort: 'likes',
    })}`,
  );
  await screen.findByRole('link', { name: 'Applied tutorial' });
  const user = userEvent.setup();
  await user.click(
    await screen.findByRole('button', { name: 'Tag: Fingerstyle' }),
  );
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  const all = filterMatching.choices.find(({ value }) => value === 'and')!;
  await user.click(
    screen.getByRole('radio', {
      name: `${all.label} (${all.description})`,
    }),
  );
  await user.click(screen.getByRole('button', { name: 'Reset' }));
  expect(
    Object.fromEntries(new URLSearchParams(router.state.location.search)),
  ).toEqual({ p: '1' });
  expect(
    await screen.findByRole('link', { name: 'Default tutorial' }),
  ).toBeVisible();
  expect(Object.fromEntries(queries.at(-1)!.searchParams)).toEqual({
    page: '1',
    pageSize: '20',
    sort: 'newest',
  });
  expect(screen.getByRole('textbox', { name: 'Title' })).toHaveValue('');
  expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('newest');
  expect(
    within(screen.getByRole('group', { name: 'Tutorial filters' })).getByRole(
      'combobox',
      { name: 'Group operator' },
    ),
  ).toHaveValue('and');
  await user.click(screen.getByRole('button', { name: 'Tag: Tag' }));
  expect(
    screen.getByRole('checkbox', { name: 'Fingerstyle' }),
  ).not.toBeChecked();
  await user.click(screen.getByRole('button', { name: 'Tag mode' }));
  expect(
    screen.getByRole('radio', {
      name: `${all.label} (${all.description})`,
    }),
  ).toBeChecked();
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
          ...tutorialResponse,
          id: 11,
          tutorialId: 7,
          rowVersion: 1,
          status: 'Committed',
          version: 1,
          parentRevisionId: null,
          updatedAt: null,
          updatedBy: null,
          updatedById: null,
          isModerated: false,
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

it('saves and submits changed tutorial drafts with plaintext input', async () => {
  setCurrentUser(sessionUser());
  queryClient.setQueryData(['entity-lock', 'Tutorial', 7], {
    isLocked: false,
    rowVersion: 1,
  });
  const writes: unknown[] = [];
  vi.mocked(fetch).mockImplementation((input, options) => {
    const url = new URL(requestUrl(input));
    if (options?.method === 'POST' || options?.method === 'PATCH') {
      writes.push(requestBody(options));
      return Promise.resolve(
        json({
          ...tutorialResponse,
          id: 12,
          tutorialId: 7,
          rowVersion: 1,
          tags: [],
          status: options.method === 'PATCH' ? 'Committed' : 'Draft',
          version: options.method === 'PATCH' ? 2 : null,
          parentRevisionId: 11,
          updatedAt: null,
          updatedBy: null,
          updatedById: null,
          isModerated: false,
          comment: 'Remove tag',
        }),
      );
    }
    if (url.pathname === '/api/tutorialtags')
      return Promise.resolve(json(tags));
    if (url.pathname === '/api/tutorials/7')
      return Promise.resolve(json(tutorialResponse));
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(
    <EditTutorialRoute />,
    '/tutorials/7/edit',
    '/tutorials/:id/edit',
    [
      {
        path: '/tutorials/7/revisions/12',
        element: <h1>Submitted tutorial</h1>,
      },
    ],
  );
  const title = await screen.findByRole('textbox', { name: 'Title' });
  expect(
    screen.getByRole('textbox', { name: 'Body (markdown supported)' }),
  ).toHaveValue(tutorial.body);
  expect(
    screen.getByRole('heading', { name: `Edit ${tutorial.name}` }),
  ).toBeVisible();
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeDisabled();
  await user.clear(title);
  await user.type(title, 'Updated tutorial');
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeEnabled();
  await user.clear(title);
  await user.type(title, tutorial.name);
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeDisabled();
  await user.click(screen.getByRole('checkbox', { name: 'Fingerstyle' }));
  expect(screen.getByRole('button', { name: 'Edit tutorial' })).toBeEnabled();
  await user.type(
    screen.getByRole('textbox', { name: 'Edit summary' }),
    'Remove tag',
  );
  await user.click(screen.getByRole('button', { name: 'Save draft' }));
  const submit = await screen.findByRole('button', {
    name: 'Submit revision',
  });
  await user.click(submit);
  expect(
    await screen.findByRole('heading', { name: 'Submitted tutorial' }),
  ).toBeVisible();
  expect(writes).toHaveLength(2);
  for (const body of writes)
    expect(body).toMatchObject({
      body: tutorial.body,
      tagIds: [],
      comment: 'Remove tag',
      baseRevisionId: 11,
    });
});

it('renders the public body and toggles a like', async () => {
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
        json({ ...tutorialResponse, isLiked: liked, likeCount: liked ? 5 : 4 }),
      );
    throw new Error(`Unexpected request: ${url.pathname}`);
  });
  const user = userEvent.setup();
  renderRoute(<TutorialRoute />, '/tutorials/7', '/tutorials/:id');
  expect(await screen.findByText('Keep practicing.')).toBeVisible();
  await user.click(screen.getByRole('button', { name: 'Like · 4' }));
  expect(
    await screen.findByRole('button', { name: 'Unlike · 5' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

it('reports invalid gzip reads and renders stored Markdown source after retrying', async () => {
  const user = userEvent.setup();
  const newer = {
    ...tutorial,
    body: `\uFEFF${tutorial.body.replaceAll('\n', '\r\n')}\r\n\r\n  Étude 🎸\t  \r\n`,
    id: 12,
    tutorialId: 7,
    rowVersion: 1,
    comment: 'Add video',
    status: 'Committed',
    version: 2,
    parentRevisionId: 11,
    updatedAt: null,
    updatedBy: null,
    updatedById: null,
    isModerated: false,
  };
  const older = {
    ...newer,
    id: 11,
    body: newer.body.replace('slowly', 'steadily'),
    version: 1,
    parentRevisionId: null,
  };
  let invalidBody = true;
  vi.mocked(fetch).mockImplementation((input) => {
    const url = new URL(requestUrl(input));
    if (url.pathname === '/api/tutorials/revisions/12')
      return Promise.resolve(
        json({
          ...newer,
          body: invalidBody ? btoa('invalid gzip') : compressedBody(newer.body),
        }),
      );
    if (url.pathname === '/api/tutorials/revisions/11')
      return Promise.resolve(
        json({ ...older, body: compressedBody(older.body) }),
      );
    if (url.pathname === '/api/tutorials/7/revisions/diff')
      return Promise.resolve(
        json({
          rowVersion: 1,
          changes: {
            id: { old: 11, new: 12 },
            body: {
              old: compressedBody(older.body),
              new: compressedBody(newer.body),
            },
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
  expect(
    await screen.findByText('Error: GuitarDB returned an unexpected response.'),
  ).toBeVisible();
  invalidBody = false;
  await user.click(screen.getByRole('button', { name: 'Try again' }));
  await screen.findByText(
    (_, element) =>
      element?.tagName === 'PRE' && element.textContent === older.body,
  );
  screen.getByText(
    (_, element) =>
      element?.tagName === 'PRE' && element.textContent === newer.body,
  );
  expect(screen.getByRole('heading', { name: 'Revision v2' })).toBeVisible();
  expect(
    queryClient.getQueryData(['tutorials', 'diff', 7, 12, 11]),
  ).toMatchObject({
    changes: { body: { old: older.body, new: newer.body } },
  });
  expect(screen.getByText('steadily')).toHaveProperty('tagName', 'SPAN');
  expect(screen.getByText('slowly')).toHaveProperty('tagName', 'SPAN');
  older.body =
    '\uFEFF' +
    'Use a relaxed right hand to play this pattern. Count each beat slowly, then add the bass note.\r\n\r\n'.repeat(
      60,
    );
  newer.body =
    '\uFEFF' +
    'Practice the melody with even timing. Keep the thumb steady while moving the fingers across adjacent strings.\r\n\r\n'.repeat(
      60,
    ) +
    'Étude 🎸\t  \r\n';
  await queryClient.invalidateQueries();
  for (const body of [older.body, newer.body]) {
    const source = await screen.findByText(
      (_, element) =>
        element?.tagName === 'PRE' && element.textContent === body,
    );
    expect(source.children).toHaveLength(1);
    expect(source.firstElementChild?.textContent).toBe(body);
  }
});

it('renames and moves a tag while excluding its descendants as parents', async () => {
  setCurrentUser(sessionUser(['Admin']));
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
  renderRoute(<Outlet />, '/admin/tutorial-tags', '/', [
    {
      element: <RequireAdmin />,
      children: [
        { path: '/admin/tutorial-tags', element: <TutorialTagsRoute /> },
      ],
    },
  ]);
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

it.each([{ roles: [] }, { roles: ['Moderator'] }])(
  'denies tutorial tag management to non-admin roles $roles',
  async ({ roles }) => {
    setCurrentUser(sessionUser(roles));
    renderRoute(<Outlet />, '/admin/tutorial-tags', '/', [
      {
        element: <RequireAdmin />,
        children: [
          { path: '/admin/tutorial-tags', element: <TutorialTagsRoute /> },
        ],
      },
    ]);
    expect(await screen.findByRole('alert')).toHaveTextContent('Access denied');
    expect(screen.queryByRole('button', { name: 'Create tag' })).toBeNull();
    expect(vi.mocked(fetch).mock.calls).toHaveLength(0);
  },
);

it.each([{ roles: [] }, { roles: ['Moderator'] }, { roles: ['Admin'] }])(
  'offers the tutorial directory management link to admin roles only ($roles)',
  async ({ roles }) => {
    setCurrentUser(sessionUser(roles));
    vi.mocked(fetch).mockImplementation((input) => {
      const url = new URL(requestUrl(input));
      if (url.pathname === '/api/tutorialtags')
        return Promise.resolve(json(tags));
      if (url.pathname === '/api/tutorials') return Promise.resolve(page([]));
      throw new Error(`Unexpected request: ${url.pathname}`);
    });
    renderRoute(<TutorialsRoute />, '/tutorials');
    await screen.findByRole('heading', { name: 'Tutorials' });
    const link = screen.queryByRole('link', { name: 'Manage tutorial tags' });
    if (roles.includes('Admin'))
      expect(link).toHaveAttribute('href', '/admin/tutorial-tags');
    else expect(link).toBeNull();
  },
);
