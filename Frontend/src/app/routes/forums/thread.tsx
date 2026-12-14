import { Link, useParams } from 'react-router';

import { EntityDetails } from '@/components/ui/details/entity-details';
import { ForumThread } from '@/features/forums/components/forum-thread';
import { routeId } from '@/utils/pagination';

export default function ForumThreadRoute() {
  const { id } = useParams();
  const threadId = routeId(id);
  return threadId === null ? (
    <EntityDetails
      title="Thread not found"
      navigation={<Link to="/forums">Forums</Link>}
    />
  ) : (
    <ForumThread id={threadId} />
  );
}
