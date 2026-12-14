import type { UserActivityKind } from '@/features/users/api/get-user-activity';
import { UserActivity } from '@/features/users/components/user-activity';

export default function UserActivityRoute({
  kind,
}: {
  kind: UserActivityKind;
}) {
  return <UserActivity kind={kind} />;
}
