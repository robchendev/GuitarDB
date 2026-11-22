export function EditorSignInNotice({ userId }: { userId: number }) {
  return (
    <section aria-label="Sign in again">
      <p role="status">
        Sign in again to save. Keep this tab open so you don't lose your
        changes.
      </p>
      <a href={editorSignInPath(userId)} target="_blank" rel="noopener">
        Sign in with the same account (opens in a new tab)
      </a>
    </section>
  );
}
import { editorSignInPath } from '@/config/paths';
