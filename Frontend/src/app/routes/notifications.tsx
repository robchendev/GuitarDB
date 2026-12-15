import { NotificationInbox } from '@/features/notifications/components/notification-inbox';
import { useAuth } from '@/lib/auth';

export default function NotificationsRoute() {
  const { user } = useAuth();
  return user ? <NotificationInbox userId={user.id} /> : null;
}
