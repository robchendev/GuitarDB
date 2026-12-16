import { useQuery } from '@tanstack/react-query';
import { Link, useOutletContext, useParams } from 'react-router';

import { ErrorPanel } from '@/components/errors/error-panel';
import { EntityDetails } from '@/components/ui/details/entity-details';
import { useAuth } from '@/lib/auth';

import { getUserProfileQueryOptions } from '../api/get-user-profile';
import type { Member } from '../types/user';

import { UserSoundProfile } from './user-sound-profile';

const joinDateFormat = new Intl.DateTimeFormat('en-US', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

export function UserProfile() {
  const member = useOutletContext<Member>();
  const { username: routeUsername } = useParams();
  const { user } = useAuth();
  const isOwner = member.id === user?.id;
  const username = member.username ?? routeUsername ?? '';
  const base = `/users/${encodeURIComponent(username)}`;
  const query = useQuery(getUserProfileQueryOptions(username));
  const profile = query.data;
  return (
    <EntityDetails
      title={member.username ?? 'Username unavailable'}
      navigation={null}
      feedback={
        query.isError ? (
          <ErrorPanel error={query.error} retry={() => void query.refetch()} />
        ) : query.isPending ? (
          <p role="status">Loading profile...</p>
        ) : null
      }
      metadata={
        profile && (
          <>
            <dt>Joined</dt>
            <dd>
              <time dateTime={profile.createdAt}>
                {joinDateFormat.format(new Date(profile.createdAt))}
              </time>
            </dd>
            <dt>Published edits</dt>
            <dd>
              {profile.publishedEdits}{' '}
              <Link to={`${base}/contributions`}>Browse edits</Link>
            </dd>
            <dt>Sound profile votes</dt>
            <dd>
              {profile.soundProfileVotes}{' '}
              <Link to={`${base}/sound-profile-votes`}>Browse votes</Link>
            </dd>
            <dt>Forum posts</dt>
            <dd>
              {profile.forumPosts}{' '}
              <Link to={`${base}/forum-posts`}>Browse posts</Link>
            </dd>
            <dt>Reviews</dt>
            <dd>
              {profile.reviews}{' '}
              <Link to={`${base}/reviews`}>Browse reviews</Link>
            </dd>
          </>
        )
      }
    >
      {profile && (isOwner || !query.isError) && (
        <UserSoundProfile
          key={member.id}
          userId={member.id}
          username={username}
          isOwner={isOwner}
          publicPreference={profile.soundProfilePreference}
        />
      )}
    </EntityDetails>
  );
}
