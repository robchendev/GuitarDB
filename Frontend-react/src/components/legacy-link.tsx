import type { ReactNode } from 'react';
import { useLocation } from 'react-router';
import { legacyAppUrl } from '../lib/config';

export function LegacyLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  if (!legacyAppUrl) {
    return (
      <span className="unavailable">{children} (Angular; not configured)</span>
    );
  }
  const url = new URL(to.replace(/^\//, ''), legacyAppUrl);
  return (
    <a href={url.href}>
      {children} <span className="legacy-label">(Angular)</span>
    </a>
  );
}

export function LegacyPage() {
  const location = useLocation();
  return (
    <>
      <h1>This page is still in Angular</h1>
      <p>
        This feature has not been migrated. Continue in the existing
        application.
      </p>
      <LegacyLink to={location.pathname + location.search + location.hash}>
        Open this page
      </LegacyLink>
      <p className="legacy-note">
        Angular on a different origin has a separate browser session; sign in
        there if needed.
      </p>
    </>
  );
}
