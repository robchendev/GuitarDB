import { WebsiteLinks } from './website-links';

export function websitesField<T extends { websites: string[] }>(label: string) {
  return {
    key: 'websites',
    label,
    value: (record: T) =>
      record.websites.length ? (
        <WebsiteLinks websites={record.websites} />
      ) : null,
    compare: (before: T, after: T) => ({
      before: before.websites.length ? (
        <WebsiteLinks
          websites={before.websites}
          comparison={{ websites: after.websites, side: 'before' }}
        />
      ) : null,
      after: after.websites.length ? (
        <WebsiteLinks
          websites={after.websites}
          comparison={{ websites: before.websites, side: 'after' }}
        />
      ) : null,
    }),
  };
}
