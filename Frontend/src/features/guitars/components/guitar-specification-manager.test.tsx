import { screen, waitFor, within } from '@testing-library/react';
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

import {
  definitionLabels,
  type GuitarSpecificationResource,
} from '../api/get-specification-values';
import { GuitarSpecificationManager } from './guitar-specification-manager';

const resources: GuitarSpecificationResource[] = [
  'guitar-body-shapes',
  'guitar-bracing-types',
  'materials',
  'material-construction-grades',
];
const hasDescription = (resource: GuitarSpecificationResource) =>
  resource === 'materials' || resource === 'material-construction-grades';
const rows = (
  resource: GuitarSpecificationResource,
  values: { id: number; name: string; description?: string | null }[],
) => (hasDescription(resource) ? page(values) : json(values));

it.each(resources)(
  'validates and creates a %s definition with its content',
  async (resource) => {
    setCurrentUser(sessionUser(['Admin']));
    const user = userEvent.setup();
    const created = {
      id: 7,
      name: 'New definition',
      ...(hasDescription(resource) ? { description: 'Description' } : {}),
    };
    let inserted = false;
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) => {
        if (options?.method === 'POST') {
          inserted = true;
          return Promise.resolve(json(created, 201));
        }
        return Promise.resolve(rows(resource, inserted ? [created] : []));
      });
    queryClient.setQueryData(
      [resource, 'management', { page: 1, pageSize: 20 }],
      { items: [], pagination: undefined },
    );
    renderRoute(<GuitarSpecificationManager resource={resource} />);
    await user.click(
      screen.getByRole('button', {
        name: `Create ${definitionLabels[resource].label}`,
      }),
    );
    expect(await screen.findByText('Please enter a name')).toBeVisible();
    expect(
      screen.getByRole('textbox', { name: 'Name' }),
    ).toHaveAccessibleDescription('Please enter a name');
    expect(
      fetch.mock.calls.filter(([, options]) => options?.method === 'POST'),
    ).toHaveLength(0);
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'New definition',
    );
    if (hasDescription(resource))
      await user.type(
        screen.getByRole('textbox', { name: 'Description' }),
        'Description',
      );
    await user.click(
      screen.getByRole('button', {
        name: `Create ${definitionLabels[resource].label}`,
      }),
    );
    await screen.findByRole('button', { name: 'Edit New definition' });
    expect(
      fetch.mock.calls.filter(([, options]) => options?.method === 'POST'),
    ).toHaveLength(1);
    const request = fetch.mock.calls.find(
      ([, options]) => options?.method === 'POST',
    );
    expect(new URL(requestUrl(request?.[0])).pathname).toBe(`/api/${resource}`);
    expect(requestBody(request?.[1])).toEqual(
      hasDescription(resource)
        ? { name: 'New definition', description: 'Description' }
        : { name: 'New definition' },
    );
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue('');
  },
);

it.each(resources)(
  'renames a %s definition and keeps in-use deletion failures visible',
  async (resource) => {
    setCurrentUser(sessionUser(['Admin']));
    const user = userEvent.setup();
    const original = {
      id: 7,
      name: 'Original definition',
      description: 'Original description',
    };
    let saved = original;
    const fetch = vi
      .mocked(globalThis.fetch)
      .mockImplementation((_input, options) => {
        if (options?.method === 'PUT') {
          saved = { ...original, name: 'Correct definition' };
          return Promise.resolve(json(saved));
        }
        if (options?.method === 'DELETE')
          return Promise.resolve(
            json('This definition is referenced by a guitar or revision.', 409),
          );
        return Promise.resolve(rows(resource, [saved]));
      });
    queryClient.setQueryData(
      [resource, 'management', { page: 1, pageSize: 20 }],
      { items: [original], pagination: undefined },
    );
    queryClient.setQueryData(['guitar-specifications'], {});
    renderRoute(<GuitarSpecificationManager resource={resource} />);
    await user.click(
      screen.getByRole('button', { name: 'Edit Original definition' }),
    );
    expect(screen.getByRole('textbox', { name: 'Name' })).toHaveValue(
      'Original definition',
    );
    if (hasDescription(resource))
      expect(screen.getByRole('textbox', { name: 'Description' })).toHaveValue(
        'Original description',
      );
    await user.clear(screen.getByRole('textbox', { name: 'Name' }));
    await user.type(
      screen.getByRole('textbox', { name: 'Name' }),
      'Correct definition',
    );
    await user.click(screen.getByRole('button', { name: 'Save changes' }));
    await user.click(
      await screen.findByRole('button', { name: 'Delete Correct definition' }),
    );
    const confirmation = within(
      screen.getByRole('group', { name: 'Delete Correct definition' }),
    );
    await user.click(confirmation.getByRole('button', { name: 'Delete' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'referenced by a guitar or revision',
    );
    expect(
      screen.getByRole('group', { name: 'Delete Correct definition' }),
    ).toBeVisible();
    const update = fetch.mock.calls.find(
      ([, options]) => options?.method === 'PUT',
    );
    expect(new URL(requestUrl(update?.[0])).pathname).toBe(
      `/api/${resource}/7`,
    );
    expect(requestBody(update?.[1])).toEqual(
      hasDescription(resource)
        ? { name: 'Correct definition', description: 'Original description' }
        : { name: 'Correct definition' },
    );
    await waitFor(() =>
      expect(
        queryClient.getQueryState(['guitar-specifications'])?.isInvalidated,
      ).toBe(true),
    );
  },
);
