import { zodResolver } from '@hookform/resolvers/zod';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { FormProvider, useForm } from 'react-hook-form';
import { describe, expect, it } from 'vitest';
import { z } from 'zod';

import {
  MAX_EXTERNAL_URL_LENGTH,
  MAX_WEBSITES,
  websitesFieldSchema,
} from '@/utils/external-link';

import { WebsiteLinkFields } from './website-link-fields';

const schema = z.object({ websites: websitesFieldSchema });
type FormValues = z.infer<typeof schema>;

function Harness({ initial = [] }: { initial?: string[] }) {
  const methods = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { websites: initial.map((url) => ({ url })) },
  });
  return (
    <FormProvider {...methods}>
      <form
        noValidate
        onSubmit={(event) => {
          void methods.handleSubmit(() => undefined)(event);
        }}
      >
        <WebsiteLinkFields label="Websites" />
        <button type="submit">Validate</button>
      </form>
    </FormProvider>
  );
}

describe('WebsiteLinkFields', () => {
  it('adds websites up to the 10-link cap', async () => {
    const user = userEvent.setup();
    render(<Harness />);
    const addButton = screen.getByRole('button', {
      name: `Add website (0/${MAX_WEBSITES})`,
    });
    for (let i = 0; i < MAX_WEBSITES; i += 1) {
      await user.click(addButton);
    }
    expect(
      screen.getByRole('button', {
        name: `Add website (${MAX_WEBSITES}/${MAX_WEBSITES})`,
      }),
    ).toBeDisabled();
    expect(screen.getAllByRole('textbox')).toHaveLength(MAX_WEBSITES);
  });

  it('reorders websites and updates the visible live status announcement', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initial={['https://first.example.test', 'https://second.example.test']}
      />,
    );
    expect(
      screen.getByRole('button', { name: 'Move website 1 up' }),
    ).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Move website 2 down' }),
    ).toBeDisabled();

    await user.click(screen.getByRole('button', { name: 'Move website 2 up' }));
    expect(screen.getByRole('textbox', { name: 'Website 1 URL' })).toHaveValue(
      'https://second.example.test',
    );
    expect(screen.getByRole('textbox', { name: 'Website 2 URL' })).toHaveValue(
      'https://first.example.test',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Website moved to position 1.',
    );

    await user.click(
      screen.getByRole('button', { name: 'Move website 1 down' }),
    );
    expect(screen.getByRole('textbox', { name: 'Website 1 URL' })).toHaveValue(
      'https://first.example.test',
    );
    expect(screen.getByRole('status')).toHaveTextContent(
      'Website moved to position 2.',
    );
  });

  it('moves focus to an adjacent input or the add button when removing websites', async () => {
    const user = userEvent.setup();
    render(
      <Harness
        initial={['https://first.example.test', 'https://second.example.test']}
      />,
    );
    await user.click(screen.getByRole('button', { name: 'Remove website 1' }));
    expect(
      screen.getByRole('textbox', { name: 'Website 1 URL' }),
    ).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Website 1 URL' })).toHaveValue(
      'https://second.example.test',
    );

    await user.click(screen.getByRole('button', { name: 'Remove website 1' }));
    expect(
      screen.getByRole('button', { name: 'Add website (0/10)' }),
    ).toHaveFocus();
  });

  it.each([
    'ftp://example.test',
    'https://user:pass@example.test',
    'https://example.test/a b',
    'https://example.test\\path',
    `https://example.test/${'a'.repeat(MAX_EXTERNAL_URL_LENGTH - 'https://example.test/'.length + 1)}`,
  ])('rejects invalid URL %s with an accessible field error', async (url) => {
    const user = userEvent.setup();
    render(<Harness initial={[url]} />);
    await user.click(screen.getByRole('button', { name: 'Validate' }));
    const input = screen.getByRole('textbox', { name: 'Website 1 URL' });
    expect(input).toHaveAttribute('maxlength', String(MAX_EXTERNAL_URL_LENGTH));
    expect(input).toHaveAttribute('aria-invalid', 'true');
    expect(await screen.findByRole('alert')).toHaveTextContent(
      `Use a full HTTP or HTTPS URL (up to ${MAX_EXTERNAL_URL_LENGTH} characters) without credentials, whitespace or backslashes.`,
    );
    expect(input).toHaveAccessibleDescription(
      `Use a full HTTP or HTTPS URL (up to ${MAX_EXTERNAL_URL_LENGTH} characters) without credentials, whitespace or backslashes.`,
    );
  });

  it('accepts a valid 2048-character URL', async () => {
    const user = userEvent.setup();
    const maxLengthUrl = `https://example.test/${'a'.repeat(MAX_EXTERNAL_URL_LENGTH - 'https://example.test/'.length)}`;
    expect(maxLengthUrl).toHaveLength(MAX_EXTERNAL_URL_LENGTH);
    render(<Harness initial={[maxLengthUrl]} />);
    await user.click(screen.getByRole('button', { name: 'Validate' }));
    expect(
      screen.getByRole('textbox', { name: 'Website 1 URL' }),
    ).toHaveAttribute('aria-invalid', 'false');
    expect(screen.queryByRole('alert')).not.toBeInTheDocument();
  });
});
